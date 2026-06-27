import { unduckBGM } from './audioMixer';

const TTS_ENDPOINT = '/v1/audio/speech';
const CHINESE_VOICE = 'zh-CN-XiaoshuangNeural';

let currentAudio: HTMLAudioElement | null = null;
let currentAbort: AbortController | null = null;

export function cancelLocalTTS() {
  let hadActive = !!(currentAudio || currentAbort);
  if (currentAbort) {
    currentAbort.abort();
    currentAbort = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (hadActive) unduckBGM();
  window.dispatchEvent(new CustomEvent('tts-end'));
}

function dispatchTTSStart() {
  window.dispatchEvent(new CustomEvent('tts-start'));
}

function dispatchTTSEnd() {
  window.dispatchEvent(new CustomEvent('tts-end'));
}

export async function localTTS(text: string, lang: string): Promise<boolean> {
  if (lang !== 'zh') return false;

  cancelLocalTTS();
  window.speechSynthesis?.cancel();

  const abort = new AbortController();
  currentAbort = abort;
  const timeout = setTimeout(() => abort.abort(), 10000);

  try {
    const res = await fetch(TTS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'chattts',
        input: text,
        voice: CHINESE_VOICE,
        response_format: 'wav',
        speed: 1.0,
      }),
      signal: abort.signal,
    });

    clearTimeout(timeout);
    if (abort.signal.aborted) return false;
    if (!res.ok) return false;

    const blob = await res.blob();
    if (abort.signal.aborted) return false;

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.volume = 0.8;
    currentAudio = audio;
    currentAbort = null;

    dispatchTTSStart();

    return new Promise(resolve => {
      audio.onended = () => { currentAudio = null; URL.revokeObjectURL(url); dispatchTTSEnd(); resolve(true); };
      audio.onerror = () => { currentAudio = null; URL.revokeObjectURL(url); dispatchTTSEnd(); resolve(false); };
      audio.play().catch(() => { currentAudio = null; URL.revokeObjectURL(url); dispatchTTSEnd(); resolve(false); });
    });
  } catch (e: unknown) {
    clearTimeout(timeout);
    if (e instanceof DOMException && e.name === 'AbortError') return false;
    dispatchTTSEnd();
    return false;
  }
}

const BGM_VOLUME = 0.10;
const BGM_DUCKED_VOLUME = 0.02;
const DUCK_RELEASE_DELAY = 500;

const BGM_DEFAULT = '/songs/ABC_song.mp3';
const BGM_MATH = '/songs/童话数学主题曲.mp3';

let bgmAudio: HTMLAudioElement | null = null;
let bgmEnabled = false;
let currentSrc = BGM_DEFAULT;
let duckTimer: ReturnType<typeof setTimeout> | null = null;
let duckCount = 0;
let audioCtx: AudioContext | null = null;
let gainNode: GainNode | null = null;

function ensureCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = BGM_VOLUME;
    gainNode.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function setVolume(v: number) {
  if (gainNode) gainNode.gain.setValueAtTime(v, audioCtx!.currentTime);
}

function connectAudio() {
  if (!bgmAudio || !audioCtx || !gainNode) return;
  try {
    // Disconnect any existing connections by creating fresh nodes
    const source = audioCtx.createMediaElementSource(bgmAudio);
    source.connect(gainNode);
  } catch {
    // Already connected, that's fine
  }
}

export function setBGMEnabled(enabled: boolean) {
  bgmEnabled = enabled;
  if (enabled) {
    ensureCtx();
    if (!bgmAudio) {
      bgmAudio = new Audio(currentSrc);
      bgmAudio.loop = true;
      connectAudio();
    }
    setVolume(BGM_VOLUME);
    bgmAudio.play().catch(() => { });
  } else {
    if (bgmAudio) {
      bgmAudio.pause();
    }
  }
}

export function setBGMMode(mode: string) {
  const src = mode === 'number' ? BGM_MATH : BGM_DEFAULT;
  if (src === currentSrc) return;
  currentSrc = src;
  if (!bgmEnabled || !bgmAudio) return;

  const wasPlaying = !bgmAudio.paused;
  bgmAudio.pause();
  bgmAudio.src = src;
  bgmAudio.load();
  if (wasPlaying) bgmAudio.play().catch(() => { });
}

export function setBGMVolume(v: number) {
  if (gainNode) setVolume(v);
}

export function duckBGM() {
  duckCount++;
  if (!gainNode || !bgmEnabled) return;
  if (duckTimer) clearTimeout(duckTimer);
  setVolume(BGM_DUCKED_VOLUME);
}

export function unduckBGM() {
  duckCount = Math.max(0, duckCount - 1);
  if (duckCount > 0) return;
  if (!gainNode || !bgmEnabled) return;
  if (duckTimer) clearTimeout(duckTimer);
  duckTimer = setTimeout(() => {
    if (bgmEnabled) setVolume(BGM_VOLUME);
  }, DUCK_RELEASE_DELAY);
}

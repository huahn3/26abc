// Dedicated Client-side Sound Synthesizer and Speech Engine
import { getSettings } from './settings';
import { localTTS, cancelLocalTTS } from './tts';
import { duckBGM, unduckBGM } from './audioMixer';

// Keep track of active audio context
let audioCtx: AudioContext | null = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// 1. Play synthesized Game Sounds using Web Audio API
export const playSound = {
  // Bubbles popping
  pop: () => {
    duckBGM();
    setTimeout(() => unduckBGM(), 300);
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      // Pitch sweep up quickly for popping bubble effect
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {
      console.warn('Audio Context error:', e);
    }
  },

  // Success chime
  success: () => {
    duckBGM();
    setTimeout(() => unduckBGM(), 500);
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
        
        osc.start(start);
        osc.stop(start + duration);
      };

      // Play a lovely major triad (C5 -> E5 -> G5)
      playTone(523.25, now, 0.15); // C5
      playTone(659.25, now + 0.1, 0.15); // E5
      playTone(783.99, now + 0.2, 0.3); // G5
    } catch (e) {
      console.warn(e);
    }
  },

  // Correct match bell
  bell: () => {
    duckBGM();
    setTimeout(() => unduckBGM(), 500);
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {}
  },

  // Failure/wrong choice sound
  error: () => {
    duckBGM();
    setTimeout(() => unduckBGM(), 400);
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.25);
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (e) {}
  },

  // Drawing swoosh indicator
  draw: () => {
    duckBGM();
    setTimeout(() => unduckBGM(), 200);
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(450, ctx.currentTime + 0.08);
      
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {}
  }
};


function dispatchTTSStart() { window.dispatchEvent(new CustomEvent('tts-start')); }
function dispatchTTSEnd() { window.dispatchEvent(new CustomEvent('tts-end')); }

function speakBrowser(text: string, lang: 'en' | 'zh', onEndCallback?: () => void) {
  if (!('speechSynthesis' in window)) {
    onEndCallback?.();
    return;
  }

  window.speechSynthesis.cancel();
  dispatchTTSStart();

  const utterance = new SpeechSynthesisUtterance(text);

  if (lang === 'en') {
    utterance.lang = 'en-US';
    utterance.rate = 0.85;
    utterance.pitch = 1.25;
  } else {
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    utterance.pitch = 1.15;
  }

  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    const matchedVoice = voices.find(v =>
      v.lang.toLowerCase().startsWith(lang.toLowerCase()) &&
      (v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('natural') || v.name.toLowerCase().includes('premium'))
    );
    if (matchedVoice) utterance.voice = matchedVoice;
  }

  utterance.onend = () => { dispatchTTSEnd(); onEndCallback?.(); };
  utterance.onerror = () => { dispatchTTSEnd(); onEndCallback?.(); };

  window.speechSynthesis.speak(utterance);
}

function doneSpeaking(onEnd?: () => void) {
  unduckBGM();
  onEnd?.();
}

// 2. High-fidelity Speech Synthesis for Letter and Word Pronunciations
export function speak(text: string, lang: 'en' | 'zh' = 'en', onEndCallback?: () => void) {
  if (!getSettings().ttsEnabled && lang === 'en') {
    onEndCallback?.();
    return;
  }

  duckBGM();
  window.speechSynthesis?.cancel();

  if (lang === 'zh') {
    localTTS(text, lang).then(() => doneSpeaking(onEndCallback));
    return;
  }

  cancelLocalTTS();
  const wrappedCallback = onEndCallback ? () => doneSpeaking(onEndCallback) : () => doneSpeaking();
  speakBrowser(text, lang, wrappedCallback);
}

// Speak spelling letter by letter
export function speakSpelling(word: string, onEnd?: () => void) {
  const letters = word.toLowerCase().split('');
  let index = 0;

  function speakNext() {
    if (index < letters.length) {
      speak(letters[index], 'en', () => {
        setTimeout(() => {
          index++;
          speakNext();
        }, 150);
      });
    } else {
      setTimeout(() => {
        speak(word, 'en', onEnd);
      }, 300);
    }
  }

  speakNext();
}

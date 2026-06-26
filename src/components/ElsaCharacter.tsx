import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Snowflake, Heart, AlertCircle } from 'lucide-react';
import FrameAnimator, { elsaAnimations } from './FrameAnimator';
import { useSettings } from '../contexts/SettingsContext';
import { getSettings } from '../utils/settings';

type ElsaState = 'idle' | 'success' | 'wrong';

const idleAudioHiSrc = '/vioce/嗨.mp3';
const idleAudioWOWSrc = '/vioce/哇哦.mp3';
const successAudioSrc = '/vioce/太棒了.mp3';
const wrongAudioSrc = '/vioce/要加油.mp3';

function playAudio(src: string) {
  try {
    const audio = new Audio(src);
    audio.volume = 0.8;
    audio.play().catch(() => { });
  } catch { }
}

// Global trigger function to make integrations easy from any game mode!
export function triggerElsa(reaction: 'success' | 'wrong') {
  const event = new CustomEvent('elsa-react', { detail: reaction });
  window.dispatchEvent(event);
}

export default function ElsaCharacter() {
  const { settings, setSetting } = useSettings();
  const [elsaState, setElsaState] = useState<ElsaState>('idle');
  const [spriteError, setSpriteError] = useState<boolean>(false);
  const [ttsActive, setTTSActive] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hiPlayedRef = useRef(false);
  const wowPlayedRef = useRef(false);
  const elsaStateRef = useRef(elsaState);
  elsaStateRef.current = elsaState;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Listen to TTS events for speaking indicator
  useEffect(() => {
    const onStart = () => setTTSActive(true);
    const onEnd = () => setTTSActive(false);
    window.addEventListener('tts-start', onStart);
    window.addEventListener('tts-end', onEnd);
    return () => {
      window.removeEventListener('tts-start', onStart);
      window.removeEventListener('tts-end', onEnd);
    };
  }, []);

  // Play success/wrong audio with 1s delay (sync with mid-animation)
  useEffect(() => {
    if (!settingsRef.current.characterVoice) return;
    if (elsaState === 'success') {
      const t = setTimeout(() => playAudio(successAudioSrc), 1000);
      return () => clearTimeout(t);
    }
    if (elsaState === 'wrong') {
      const t = setTimeout(() => playAudio(wrongAudioSrc), 1000);
      return () => clearTimeout(t);
    }
  }, [elsaState]);

  // Listen to custom 'elsa-react' events from game modes
  useEffect(() => {
    const handleReaction = (e: Event) => {
      const customEvent = e as CustomEvent<ElsaState>;
      const reactionType = customEvent.detail;

      setElsaState(reactionType);
      setSpriteError(false);

      // Clear any pending timeout reverting to idle
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Revert to idle after 3.5 seconds (or once completed based on callback)
      timeoutRef.current = setTimeout(() => {
        setElsaState('idle');
      }, 3500);
    };

    window.addEventListener('elsa-react', handleReaction as EventListener);
    return () => {
      window.removeEventListener('elsa-react', handleReaction as EventListener);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleAnimComplete = useCallback(() => {
    if (elsaState !== 'idle') {
      setElsaState('idle');
    }
  }, [elsaState]);

  const handleFrame = useCallback((frame: number) => {
    if (elsaStateRef.current !== 'idle') return;
    if (frame === 0) {
      hiPlayedRef.current = false;
      wowPlayedRef.current = false;
    }
    if (!wowPlayedRef.current && frame >= 18 && frame <= 38) {
      wowPlayedRef.current = true;
      if (settingsRef.current.characterVoice && settingsRef.current.wowEnabled) {
        playAudio(idleAudioWOWSrc);
      }
    }
    if (!hiPlayedRef.current && frame >= 101) {
      hiPlayedRef.current = true;
      if (settingsRef.current.characterVoice) {
        playAudio(idleAudioHiSrc);
      }
    }
  }, []);

  if (!settings.showCharacter) return null;

  const toggleSize = () => {
    setSetting('characterSize', settings.characterSize === 'large' ? 'small' : 'large');
  };

  const sizeClass = settings.characterSize === 'large'
    ? 'w-40 h-64 sm:w-44 sm:h-72'
    : 'w-24 h-36 sm:w-28 sm:h-40';

  return (
    <motion.div
      drag
      dragMomentum={false}
      dragElastic={0.1}
      whileDrag={{ scale: 1.05, cursor: 'grabbing' }}
      whileHover={{ scale: 1.02 }}
      onDoubleClick={toggleSize}
      initial={{ x: 0, y: 0, opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed bottom-24 right-6 z-40 select-none cursor-grab"
      style={{ touchAction: 'none' }}
    >
      {/* Speaking bubble indicator */}
      {ttsActive && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="absolute -top-2 -right-2 z-50"
        >
          <div className="flex items-center gap-0.5 px-2 py-1 bg-white/90 rounded-full shadow-md border border-sky-200">
            <motion.span
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="text-xs"
            >
              🔊
            </motion.span>
            <span className="flex gap-0.5">
              {[0, 1, 2].map(i => (
                <motion.span
                  key={i}
                  animate={{ height: [4, 8 + i * 3, 4] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                  className="w-0.5 bg-sky-400 rounded-full"
                  style={{ display: 'inline-block' }}
                />
              ))}
            </span>
          </div>
        </motion.div>
      )}

      {/* Decorative Ice Halo/Backdrop */}
      <div className={`absolute -inset-2 rounded-[32px] bg-gradient-to-tr ${elsaState === 'success'
          ? 'from-emerald-400/30 to-teal-300/30 blur-md animate-pulse'
          : elsaState === 'wrong'
            ? 'from-rose-400/30 to-red-400/30 blur-md'
            : 'from-sky-300/20 to-blue-300/20 blur-sm'
        }`} />

      {/* Main Glassmorphism Border/Frame */}
      <div className={`relative ${sizeClass} bg-white/95 rounded-[28px] border-4 p-1 shadow-2xl flex flex-col justify-between overflow-hidden transition-all duration-300 ${elsaState === 'success'
          ? 'border-emerald-400 shadow-emerald-200/50'
          : elsaState === 'wrong'
            ? 'border-rose-400 shadow-rose-200/50'
            : 'border-sky-300 shadow-indigo-100'
        }`}>

        {/* Playful Floating Tags / Indicators */}
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between ">
          <span className={`${settings.characterSize === 'small' ? 'hidden' : ''} text-[10px] font-black px-2 py-0.5 rounded-full border flex items-center gap-1 leading-none shadow-xs uppercase tracking-wide transition-colors duration-300 ${elsaState === 'success'
              ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
              : elsaState === 'wrong'
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : 'bg-sky-50 text-sky-600 border-sky-200'
            }`}>
            <span className={`w-2 h-2 rounded-full ${elsaState === 'success' ? 'bg-emerald-500 animate-ping' : elsaState === 'wrong' ? 'bg-rose-500' : 'bg-sky-400 animate-pulse'
              }`} />
            {elsaState === 'success' ? '太棒啦' : elsaState === 'wrong' ? '加油哦' : '艾莎伙伴'}
          </span>
          <div className={`${settings.characterSize === 'small' ? 'hidden' : ''} text-sky-300 animate-spin-slow`}>
            <Snowflake className="w-4 h-4 fill-sky-100" />
          </div>
        </div>

        {/* Video or Graphic Container */}
        <div className="flex-1 w-full h-full rounded-[20px] overflow-hidden bg-gradient-to-b from-sky-50 to-blue-50 relative mt-0.5">
          {(!spriteError) ? (
            <div key={elsaState} className="w-full h-full">
              <FrameAnimator
                sheet={elsaAnimations[elsaState]}
                loop={elsaState === 'idle'}
                onComplete={handleAnimComplete}
                onError={() => setSpriteError(true)}
                onFrame={handleFrame}
                className="w-full h-full"
              />
            </div>
          ) : (
            /* Premium Draggable Fallback Vector Display if spritesheet is not placed yet */
            <AnimatePresence mode="wait">
              {elsaState === 'success' && (
                <motion.div
                  key="success-fallback"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center"
                >
                  {/* Glowing, spinning success icon representing Elsa's magic */}
                  <motion.div
                    animate={{ rotate: 360, scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                    className="w-16 h-16 bg-emerald-100 border-3 border-emerald-300 rounded-full flex items-center justify-center text-emerald-500 text-3xl shadow-lg"
                  >
                    ⭐
                  </motion.div>
                  <p className="mt-3 text-xs font-black text-emerald-600 tracking-wide animate-bounce">
                    答对啦！🎉
                  </p>
                  <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1">
                    <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                    <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />
                  </div>
                </motion.div>
              )}

              {elsaState === 'wrong' && (
                <motion.div
                  key="wrong-fallback"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center"
                >
                  {/* Shaking sad state */}
                  <motion.div
                    animate={{ x: [-4, 4, -4, 4, 0] }}
                    transition={{ repeat: Infinity, duration: 0.5 }}
                    className="w-16 h-16 bg-rose-100 border-3 border-rose-300 rounded-full flex items-center justify-center text-rose-500 text-3xl shadow-lg"
                  >
                    ❄️
                  </motion.div>
                  <p className="mt-3 text-xs font-black text-rose-600 tracking-wide">
                    再试一次吧! 💕
                  </p>
                  <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1 text-sky-400">
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  </div>
                </motion.div>
              )}

              {elsaState === 'idle' && (
                <motion.div
                  key="idle-fallback"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center"
                >
                  {/* Soft floating princess representative */}
                  <motion.div
                    animate={{ y: [-5, 5, -5] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="w-20 h-20 bg-sky-100 border-3 border-sky-300 rounded-full flex items-center justify-center text-sky-600 text-4xl shadow-md relative"
                  >
                    👑
                    <span className="absolute -bottom-1 -right-1 text-xl">❄️</span>
                  </motion.div>
                  <p className="mt-4 text-[11px] font-bold text-slate-500 tracking-wide">
                    看，它是字母吗？
                  </p>
                  {/* Tiny sparkles blinking */}
                  <div className="absolute bottom-3 left-4 text-sky-300 animate-pulse">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="absolute top-12 right-4 text-pink-300 animate-pulse">
                    <Heart className="w-3.5 h-3.5 fill-pink-100" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Action instruction or prompt note */}
        <div className={`${settings.characterSize === 'small' ? 'hidden' : ''} py-1 px-2 text-center bg-sky-50/50 rounded-b-[20px]`}>
          <span className="text-[10px] font-black text-slate-500 select-none block">
            {elsaState === 'success' ? '真聪明！' : elsaState === 'wrong' ? '找错啦，加油！' : '可以随意拖动我'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

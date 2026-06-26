import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, Volume2, BookOpen, Gamepad2, Highlighter, Blocks, Lock, Unlock, Settings } from 'lucide-react';
import BoardMode from './components/BoardMode';
import BalloonsMode from './components/BalloonsMode';
import MatchMode from './components/MatchMode';
import DrawMode from './components/DrawMode';
import ElsaCharacter from './components/ElsaCharacter';
import SettingsPanel from './components/SettingsPanel';
import { SettingsProvider } from './contexts/SettingsContext';
import { GameMode } from './types';
import { speak, playSound } from './utils/audio';
import { t } from './utils/lang';

export default function App() {
  const [activeMode, setActiveMode] = useState<GameMode>('board');
  const [hasWelcomed, setHasWelcomed] = useState<boolean>(false);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(true);
  const [settingsOpen, setSettingsOpen] = useState(false); // Engaged by default for stationary iPad experience

  // Greet children nicely upon starting the applet
  useEffect(() => {
    if (!hasWelcomed) {
      // Small timeout to let voice engines prepare in browser threads
      const timer = setTimeout(() => {
        const { text: welcomeText, lang: welcomeLang } = t("欢迎来到字母乐园！一起来学习26个字母吧！", "Welcome to the Alphabet Playland! Let's learn twenty-six letters together!");
        speak(welcomeText, welcomeLang);
        setHasWelcomed(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [hasWelcomed]);

  // Lock the entire webpage viewport on iPad / mobile Safari to disable rubber-band dragging
  useEffect(() => {
    if (isAppLocked) {
      // Lock viewport to disable elasticity / scrolling of outer Safari browser
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.height = '100%';
      document.body.style.overscrollBehavior = 'none';
      document.documentElement.style.overflow = 'hidden';
      document.documentElement.style.overscrollBehavior = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.body.style.overscrollBehavior = '';
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.body.style.overscrollBehavior = '';
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    };
  }, [isAppLocked]);

  const handleModeChange = (mode: GameMode) => {
    playSound.pop();
    setActiveMode(mode);

    // Speak mode intro
    const modeTexts: Record<string, [string, string]> = {
      board: ["我们来看看字母板吧！", "Let's read the alphabet board!"],
      balloons: ["我们来玩气球消消乐吧！", "Let's play Balloon Pop game!"],
      match: ["我们来玩配对游戏吧！", "Let's match the words!"],
      draw: ["我们来学写字母吧！", "Let's write some letters!"],
    };
    const entry = modeTexts[mode];
    if (entry) {
      const { text, lang } = t(entry[0], entry[1]);
      speak(text, lang);
    }
  };

  const handleWelcomeSpeech = () => {
    playSound.success();
    speak("你好，小朋友！欢迎来到英语字母拼读乐园，快选择你最喜欢的模式开始学习吧！", 'zh');
  };

  // Dedicated app drag lock trigger 
  const toggleAppLock = () => {
    playSound.pop();
    setIsAppLocked(prev => !prev);
  };

  return (
    <SettingsProvider>
    <div className={isAppLocked 
      ? "h-screen w-screen bg-sky-100 text-indigo-950 font-sans p-2 sm:p-3 overflow-hidden flex flex-col fixed inset-0 select-none"
      : "min-h-screen bg-sky-100 text-indigo-950 font-sans p-4 sm:p-6 md:p-8 pb-12 select-none"
    }>
      
      {/* Decorative Pastel Background Bubbles */}
      <div className="absolute top-20 left-10 w-44 h-44 bg-pink-200/40 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-40 right-20 w-52 h-52 bg-sky-200/40 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-10 left-1/3 w-36 h-36 bg-amber-200/40 rounded-full blur-2xl pointer-events-none" />

      {/* Main Responsive Wrapper */}
      <div className={isAppLocked 
        ? "flex-1 flex flex-col min-h-0 h-full max-w-7xl mx-auto space-y-3 relative z-10 w-full"
        : "max-w-7xl mx-auto space-y-6 relative z-10"
      }>
        
        {/* Playful Header Banner */}
        {!isAppLocked && (
          <header className="flex flex-col md:flex-row items-center justify-between gap-6 bg-white p-6 md:px-12 md:py-6 rounded-3xl shadow-sm border-b-4 border-indigo-100/80 overflow-hidden relative group">
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left">
              {/* Animated Mascot / Badge from Vibrant Palette */}
              <motion.div 
                animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.05, 0.95, 1] }}
                transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                className="w-14 h-14 sm:w-16 sm:h-16 bg-pink-400 rounded-2xl flex items-center justify-center text-white text-3xl font-black italic shadow-md select-none cursor-pointer shrink-0"
                onClick={handleWelcomeSpeech}
              >
                A
              </motion.div>

              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-indigo-900 tracking-tight">
                    26字母益智乐园
                  </h1>
                  <span className="bg-amber-100 text-amber-800 border-2 border-amber-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider select-none shrink-0 animate-pulse">
                    Vibrant!
                  </span>
                </div>
                <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1">
                  有声卡片、吹气球、连连看配对、极光描红笔迹快照——完美契合iPad防晃动！
                </p>
              </div>
            </div>

            {/* Bilingual Audio Help trigger and Playful Settings button */}
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <button
                id="speak-welcome-btn"
                onClick={handleWelcomeSpeech}
                className="flex items-center gap-2 bg-amber-100 hover:bg-amber-150 text-amber-800 border-4 border-amber-200 font-extrabold px-5 py-1.5 sm:py-2 rounded-full shadow-xs transition duration-150 cursor-pointer text-xs sm:text-sm"
              >
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 animate-pulse" />
                <span>点我读中文</span>
              </button>

              <button
                onClick={() => {
                  playSound.success();
                  const { text: enjoyText, lang: enjoyLang } = t("让我们一起快乐学英语吧！", "Let's enjoy learning English!");
                  speak(enjoyText, enjoyLang);
                }}
                className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-500 hover:bg-indigo-600 rounded-full text-white flex items-center justify-center text-lg sm:text-xl shadow-lg border-b-4 border-indigo-700 active:border-b-0 cursor-pointer transition-all"
                title="欢笑音效"
              >
                🎉
              </button>
            </div>
          </header>
        )}

        {/* Playful Multi-mode Tabs Dashboard as chunky 3D buttons */}
        {!isAppLocked && (
          <nav className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-indigo-50/50 p-4 rounded-3xl border border-indigo-100">
            
            {/* Board Mode Tab */}
            <button
              id="tab-mode-board"
              onClick={() => handleModeChange('board')}
              className={`flex items-center gap-2 sm:gap-3 px-3 py-2 sm:py-3.5 rounded-xl sm:rounded-2xl transition-all duration-155 cursor-pointer ${
                activeMode === 'board'
                  ? 'bg-pink-500 text-white font-black shadow-lg border-b-4 border-pink-700 translate-y-0.5'
                  : 'bg-white border-4 border-indigo-100 hover:border-indigo-200 text-indigo-900 font-bold hover:bg-indigo-50/50'
              }`}
            >
              <div className={`p-1.5 rounded-xl shrink-0 ${activeMode === 'board' ? 'bg-white/20' : 'bg-pink-50 text-pink-500'}`}>
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="text-left leading-tight">
                <span className="text-xs sm:text-sm md:text-base font-black block">字母点读板</span>
              </div>
            </button>

            {/* Balloons Game Tab */}
            <button
              id="tab-mode-balloons"
              onClick={() => handleModeChange('balloons')}
              className={`flex items-center gap-2 sm:gap-3 px-3 py-2 sm:py-3.5 rounded-xl sm:rounded-2xl transition-all duration-155 cursor-pointer ${
                activeMode === 'balloons'
                  ? 'bg-emerald-500 text-white font-black shadow-lg border-b-4 border-emerald-700 translate-y-0.5'
                  : 'bg-white border-4 border-indigo-100 hover:border-indigo-200 text-indigo-900 font-bold hover:bg-indigo-50/50'
              }`}
            >
              <div className={`p-1.5 rounded-xl shrink-0 ${activeMode === 'balloons' ? 'bg-white/20' : 'bg-emerald-50 text-emerald-500'}`}>
                <Gamepad2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="text-left leading-tight">
                <span className="text-xs sm:text-sm md:text-base font-black block">气球消消乐</span>
              </div>
            </button>

            {/* Connect Cards Mode Tab */}
            <button
              id="tab-mode-match"
              onClick={() => handleModeChange('match')}
              className={`flex items-center gap-2 sm:gap-3 px-3 py-2 sm:py-3.5 rounded-xl sm:rounded-2xl transition-all duration-155 cursor-pointer ${
                activeMode === 'match'
                  ? 'bg-violet-500 text-white font-black shadow-lg border-b-4 border-violet-700 translate-y-0.5'
                  : 'bg-white border-4 border-indigo-100 hover:border-indigo-200 text-indigo-900 font-bold hover:bg-indigo-50/50'
              }`}
            >
              <div className={`p-1.5 rounded-xl shrink-0 ${activeMode === 'match' ? 'bg-white/20' : 'bg-violet-50 text-violet-500'}`}>
                <Blocks className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="text-left leading-tight">
                <span className="text-xs sm:text-sm md:text-base font-black block">配对连连看</span>
              </div>
            </button>

            {/* Draw Marker Mode Tab */}
            <button
              id="tab-mode-draw"
              onClick={() => handleModeChange('draw')}
              className={`flex items-center gap-2 sm:gap-3 px-3 py-2 sm:py-3.5 rounded-xl sm:rounded-2xl transition-all duration-155 cursor-pointer ${
                activeMode === 'draw'
                  ? 'bg-amber-500 text-white font-black shadow-lg border-b-4 border-amber-700 translate-y-0.5'
                  : 'bg-white border-4 border-indigo-100 hover:border-indigo-200 text-indigo-900 font-bold hover:bg-indigo-50/50'
              }`}
            >
              <div className={`p-1.5 rounded-xl shrink-0 ${activeMode === 'draw' ? 'bg-white/20' : 'bg-amber-50 text-amber-500'}`}>
                <Highlighter className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="text-left leading-tight">
                <span className="text-xs sm:text-sm md:text-base font-black block">炫彩描红本</span>
              </div>
            </button>

          </nav>
        )}

        {/* Dynamic Display Active Section with Transitions & Thick Border Showcase style */}
        <main className={isAppLocked
          ? "flex-1 min-h-0 overflow-y-auto bg-white rounded-3xl sm:rounded-[36px] shadow-xl border-4 sm:border-8 border-indigo-100 p-4 sm:p-5 relative overflow-x-hidden"
          : "bg-white rounded-[40px] shadow-xl border-8 border-indigo-100 p-6 md:p-8 relative overflow-hidden"
        }>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeMode}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className={isAppLocked ? "h-full flex flex-col justify-between" : ""}
            >
              {activeMode === 'board' && <BoardMode />}
              {activeMode === 'balloons' && <BalloonsMode />}
              {activeMode === 'match' && <MatchMode />}
              {activeMode === 'draw' && <DrawMode />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Cheerful Footer Credit Lines */}
        {!isAppLocked && (
          <footer className="text-center py-4 text-xs text-indigo-900/60 font-black uppercase tracking-wide select-none">
            <span>🎈 快乐英文启蒙，从有趣好玩的26个字母游戏开始吧 🎈</span>
          </footer>
        )}

      </div>

      {/* Floating Draggable iPad防拖防推锁 Button */}
      <motion.div
        drag
        dragMomentum={false}
        dragElastic={0.05}
        whileDrag={{ scale: 1.15 }}
        whileHover={{ scale: 1.1 }}
        onClick={toggleAppLock}
        className={`fixed bottom-8 right-8 z-50 w-12 h-12 rounded-full shadow-2xl flex items-center justify-center cursor-pointer border-4 select-none ${
          isAppLocked
            ? "bg-indigo-600 border-indigo-200 text-white"
            : "bg-rose-500 border-rose-200 text-white"
        }`}
        title={isAppLocked ? "防拖拽锁定中（拖动我挪位置，点击解锁）" : "点击启动iPad防拖拽防拉伸锁定"}
      >
        {isAppLocked ? (
          <Lock className="w-5 h-5 text-white animate-pulse pointer-events-none" />
        ) : (
          <Unlock className="w-5 h-5 text-white pointer-events-none" />
        )}
      </motion.div>

      {/* Floating Companion Elsa Character */}
      <ElsaCharacter />

      {/* Settings gear button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        onClick={() => setSettingsOpen(true)}
        className="fixed bottom-8 left-8 z-50 w-10 h-10 rounded-full bg-white/90 shadow-lg border border-sky-200 flex items-center justify-center cursor-pointer hover:bg-sky-50 transition"
      >
        <Settings className="w-5 h-5 text-sky-500" />
      </motion.button>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
    </SettingsProvider>
  );
}

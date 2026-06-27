import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, Volume2, BookOpen, Gamepad2, Highlighter, Blocks, Lock, Unlock, Settings, Calculator } from 'lucide-react';
import BoardMode from './components/BoardMode';
import BalloonsMode from './components/BalloonsMode';
import MatchMode from './components/MatchMode';
import DrawMode from './components/DrawMode';
import NumberMode from './components/NumberMode';
import ElsaCharacter from './components/ElsaCharacter';
import SettingsPanel from './components/SettingsPanel';
import { SettingsProvider } from './contexts/SettingsContext';
import { GameMode } from './types';
import { speak, playSound } from './utils/audio';
import { t } from './utils/lang';
import { getSettings, updateSettings } from './utils/settings';
import { setBGMEnabled, setBGMMode, setBGMVolume } from './utils/audioMixer';

export default function App() {
  const [activeMode, setActiveMode] = useState<GameMode>('board');
  const [hasWelcomed, setHasWelcomed] = useState<boolean>(false);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showBGMPrompt, setShowBGMPrompt] = useState(true);
  const [bgmEnabled, setBgmEnabledLocal] = useState(false);
  const [bgmVolume, setBgmVolume] = useState(20);

  // Greet children nicely upon starting the applet
  useEffect(() => {
    if (!hasWelcomed) {
      // Small timeout to let voice engines prepare in browser threads
      const timer = setTimeout(() => {
        const { text: welcomeText, lang: welcomeLang } = t("欢迎来到学习乐园！一起来快乐学习吧！", "Welcome to Learning Paradise! Let's have fun learning together!");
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
    setBGMMode(mode);

    // Speak mode intro
    const modeTexts: Record<string, [string, string]> = {
      board: ["我们来看看字母板吧！", "Let's read the alphabet board!"],
      balloons: ["我们来玩气球消消乐吧！", "Let's play Balloon Pop game!"],
      match: ["我们来玩配对游戏吧！", "Let's match the words!"],
      draw: ["我们来学写字母吧！", "Let's write some letters!"],
      number: ["我们来玩数学游戏吧！", "Let's play number games!"],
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
            <header className="flex flex-row items-center justify-between gap-1 bg-white px-2 sm:px-3 py-1.5 rounded-2xl shadow-sm border-b border-indigo-100/80 overflow-hidden relative group">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <motion.div
                  animate={{ rotate: [0, 8, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                  className="w-6 h-6 sm:w-7 sm:h-7 bg-pink-400 rounded-lg flex items-center justify-center text-white text-sm sm:text-base font-black italic shadow-sm select-none cursor-pointer shrink-0"
                  onClick={handleWelcomeSpeech}
                >
                  A
                </motion.div>

                <h1 className="text-sm sm:text-base font-black text-indigo-900 tracking-tight leading-tight">
                  学习乐园
                </h1>
                <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[7px] font-black px-1 py-0 rounded-full uppercase tracking-wider select-none shrink-0 leading-tight hidden sm:inline-block">
                  Learning Paradise
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={bgmVolume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBgmVolume(v);
                    setBGMVolume(v / 100);
                  }}
                  className="w-12 sm:w-16 h-1 accent-emerald-500 cursor-pointer"
                />

                <button
                  onClick={() => {
                    if (bgmEnabled) {
                      setBGMEnabled(false);
                      setBgmEnabledLocal(false);
                    } else {
                      setBGMEnabled(true);
                      setBgmEnabledLocal(true);
                    }
                  }}
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs shadow-sm border-b active:border-b-0 cursor-pointer transition-all ${
                    bgmEnabled
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-700'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-400 border-slate-300'
                  }`}
                  title={bgmEnabled ? '关闭背景音乐' : '开启背景音乐'}
                >
                  {bgmEnabled ? '🎵' : '🔇'}
                </button>
              </div>
            </header>
          )}

          {/* Playful Multi-mode Tabs Dashboard as chunky 3D buttons */}
          {!isAppLocked && (
            <nav className="grid grid-cols-5 gap-2 bg-indigo-50/50 px-3 py-2.5 rounded-2xl border border-indigo-100">

              {[
                { id: 'board', icon: BookOpen, activeCls: 'bg-pink-500 border-pink-700', label: '字母点读板', iconCls: 'bg-pink-50 text-pink-500' },
                { id: 'balloons', icon: Gamepad2, activeCls: 'bg-emerald-500 border-emerald-700', label: '气球消消乐', iconCls: 'bg-emerald-50 text-emerald-500' },
                { id: 'match', icon: Blocks, activeCls: 'bg-violet-500 border-violet-700', label: '配对连连看', iconCls: 'bg-violet-50 text-violet-500' },
                { id: 'draw', icon: Highlighter, activeCls: 'bg-amber-500 border-amber-700', label: '炫彩描红本', iconCls: 'bg-amber-50 text-amber-500' },
                { id: 'number', icon: Calculator, activeCls: 'bg-orange-500 border-orange-700', label: '数学乐园', iconCls: 'bg-orange-50 text-orange-500' },
              ].map(tab => {
                const Icon = tab.icon;
                const isActive = activeMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-mode-${tab.id}`}
                    onClick={() => handleModeChange(tab.id as GameMode)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl transition-all duration-150 cursor-pointer ${isActive
                        ? `${tab.activeCls} text-white font-black shadow-sm border-b-2 translate-y-0`
                        : 'bg-white border-2 border-indigo-100 hover:border-indigo-200 text-indigo-900 font-bold hover:bg-indigo-50/50'
                      }`}
                  >
                    <div className={`p-1 rounded shrink-0 ${isActive ? 'text-white' : tab.iconCls}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs sm:text-sm font-black block leading-tight">{tab.label}</span>
                  </button>
                );
              })}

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
                {activeMode === 'number' && <NumberMode />}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Cheerful Footer Credit Lines */}
          {!isAppLocked && (
            <footer className="text-center py-4 text-xs text-indigo-900/60 font-black uppercase tracking-wide select-none">
              <span>🎈 快乐启蒙，从有趣好玩的游戏开始学习吧 🎈</span>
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
          className={`fixed bottom-8 right-8 z-50 w-12 h-12 rounded-full shadow-2xl flex items-center justify-center cursor-pointer border-4 select-none ${isAppLocked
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

        {/* BGM user-gesture prompt (required by modern browsers every refresh) */}
        {showBGMPrompt && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="bg-white/95 rounded-3xl shadow-2xl border border-sky-100 px-8 py-6 flex flex-col items-center gap-4 max-w-xs"
            >
              <span className="text-4xl">🎵</span>
              <p className="text-sm font-black text-slate-700 text-center">
                {getSettings().bgmEnabled ? '点击播放背景音乐' : '开启背景音乐'}
              </p>
              <p className="text-[11px] text-slate-400 text-center -mt-2">让学习更有乐趣</p>
              <button
                onClick={() => {
                  updateSettings({ bgmEnabled: true });
                  setBGMEnabled(true);
                  setBgmEnabledLocal(true);
                  setShowBGMPrompt(false);
                }}
                className="w-full py-2.5 bg-sky-500 text-white text-sm font-black rounded-xl hover:bg-sky-600 transition shadow-md active:scale-95"
              >
                {getSettings().bgmEnabled ? '播放音乐' : '开启音乐'}
              </button>
              <button
                onClick={() => {
                  updateSettings({ bgmEnabled: false });
                  setBgmEnabledLocal(false);
                  setShowBGMPrompt(false);
                }}
                className="w-full py-2 text-slate-400 text-xs font-black rounded-xl hover:bg-slate-50 transition active:scale-95"
              >
                不用了
              </button>
            </motion.div>
          </motion.div>
        )}
      </div>
    </SettingsProvider>
  );
}

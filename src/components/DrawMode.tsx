import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Trash2, ChevronLeft, ChevronRight, Volume2, Highlighter, Check, BookMarked, Award, Calendar, X, Eye } from 'lucide-react';
import { alphabetData } from '../data/alphabet';
import { speak, playSound } from '../utils/audio';
import { t } from '../utils/lang';

// Custom brushes configuration
const BRUSHES = [
  { id: 'rainbow', name: '🌈 炫彩七彩', gradient: 'linear-gradient(45deg, #EF4444, #3B82F6, #10B981, #F59E0B)', strokeColor: 'rainbow' },
  { id: 'strawberry', name: '🍓 甜心草莓', gradient: 'linear-gradient(135deg, #f43f5e, #ec4899)', strokeColor: '#f43f5e' },
  { id: 'orange', name: '🍊 阳光橙园', gradient: 'linear-gradient(135deg, #f97316, #f59e0b)', strokeColor: '#f97316' },
  { id: 'lemon', name: '🍋 耀眼柠檬', gradient: 'linear-gradient(135deg, #eab308, #84cc16)', strokeColor: '#eab308' },
  { id: 'forest', name: '🍀 森林秘境', gradient: 'linear-gradient(135deg, #10b981, #06b6d4)', strokeColor: '#10b981' },
  { id: 'ocean', name: '🐳 蔚蓝海洋', gradient: 'linear-gradient(135deg, #3b82f6, #6366f1)', strokeColor: '#3b82f6' },
  { id: 'grape', name: '🍇 梦幻葡萄', gradient: 'linear-gradient(135deg, #a855f7, #f43f5e)', strokeColor: '#a855f7' },
  { id: 'charcoal', name: '🕶️ 极客黑灰', gradient: 'linear-gradient(135deg, #4b5563, #1f2937)', strokeColor: '#4b5563' }
];

interface TracingRecord {
  id: string;
  letter: string;
  word: string;
  emoji: string;
  timestamp: string;
  snapshot?: string; // Base64 png dataURL of the letter traced stroke
}

export default function DrawMode() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [brushColor, setBrushColor] = useState<string>(() => localStorage.getItem('draw_brushColor') || '#4b5563');
  const [lineWidth, setLineWidth] = useState<number>(() => {
    const saved = localStorage.getItem('draw_lineWidth');
    return saved ? parseInt(saved) : 20;
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const lastX = useRef<number>(0);
  const lastY = useRef<number>(0);
  const rainbowHue = useRef<number>(0);

  // Parent configuration settings & progression state
  const [requiredTraces, setRequiredTraces] = useState<number>(1);
  const [sessionMode, setSessionMode] = useState<'free' | 'sequence' | 'random'>('sequence');
  const [randomTargetCount, setRandomTargetCount] = useState<number>(5);
  const [currentTraceProgress, setCurrentTraceProgress] = useState<number>(0);
  const [sessionSchedule, setSessionSchedule] = useState<number[]>(
    Array.from({ length: alphabetData.length }, (_, i) => i)
  );
  const [scheduleIndex, setScheduleIndex] = useState<number>(0);

  // Homework diary logging state
  const [records, setRecords] = useState<TracingRecord[]>([]);
  const [showStamp, setShowStamp] = useState<boolean>(false);
  const [zoomedRecord, setZoomedRecord] = useState<TracingRecord | null>(null);
  const [showParentSettings, setShowParentSettings] = useState<boolean>(false);

  const activeItem = alphabetData[activeIndex];

  // Helper to start/reset homework missions
  const startSession = (mode: 'free' | 'sequence' | 'random', count: number = 5) => {
    playSound.success();
    setSessionMode(mode);
    setCurrentTraceProgress(0);
    setScheduleIndex(0);

    if (mode === 'sequence') {
      const arr = Array.from({ length: alphabetData.length }, (_, i) => i);
      setSessionSchedule(arr);
      setActiveIndex(0);
      const { text: seqText, lang: seqLang } = t("太棒了！从字母A开始挑战描红吧！", "Great! Let's start the alphabet sequencing challenge from letter A!");
      speak(seqText, seqLang);
    } else if (mode === 'random') {
      const pool = Array.from({ length: alphabetData.length }, (_, i) => i);
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, count);
      setSessionSchedule(selected);
      if (selected.length > 0) {
        setActiveIndex(selected[0]);
      }
      const { text: rndText, lang: rndLang } = t(`准备好随机挑战${count}个字母了吗？开始描红吧！`, `Get ready for your random challenge of ${count} letters! Let's trace!`);
      speak(rndText, rndLang);
    } else {
      setSessionSchedule([]);
      const { text: freeText, lang: freeLang } = t("自由练习模式已开启，选择字母开始练习吧！", "Free practice mode enabled. Choose any letter to practice!");
      speak(freeText, freeLang);
    }
  };

  // Load records from local storage on component mount
  useEffect(() => {
    const saved = localStorage.getItem('tracing_homework_records');
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading tracing records', e);
      }
    }
  }, []);

  // Initialize and handle canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset validation stamp on index change
    setShowStamp(false);

    // Make canvas sharp on device retina displays
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    // Initial canvas setup
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Sound greeting when letter changes
    const { text: traceText, lang: traceLang } = t(`我们来描字母${activeItem.letter}吧！`, `Let's trace the letter ${activeItem.letter}!`);
    speak(traceText, traceLang);
  }, [activeIndex]);

  // Clean the canvas board
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Play brush swoosh sound
    playSound.draw();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setShowStamp(false);
  };

  // Get coordinates adjusted for responsive scaling inside parent
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  // Trigger drawing start
  const handleStartDraw = (e: React.MouseEvent | React.TouchEvent) => {
    // Prevent default scrolling on mobile screens to draw smoothly
    if (e.cancelable) {
      e.preventDefault();
    }

    const coords = getCoordinates(e);
    if (!coords) return;

    setIsDrawing(true);
    lastX.current = coords.x;
    lastY.current = coords.y;
    playSound.draw();
  };

  // Drawing mouse/touch movement
  const handleDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    if (e.cancelable) {
      e.preventDefault();
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const coords = getCoordinates(e);
    if (!coords) return;

    ctx.beginPath();
    ctx.moveTo(lastX.current, lastY.current);
    ctx.lineTo(coords.x, coords.y);

    // Setup color
    if (brushColor === 'rainbow') {
      ctx.strokeStyle = `hsl(${rainbowHue.current}, 90%, 60%)`;
      rainbowHue.current = (rainbowHue.current + 8) % 360;
    } else {
      ctx.strokeStyle = brushColor;
    }

    ctx.lineWidth = lineWidth;
    ctx.stroke();

    lastX.current = coords.x;
    lastY.current = coords.y;
  };

  // Stop drawing trigger
  const handleStopDraw = () => {
    setIsDrawing(false);
  };

  const navigateLetter = (direction: 'prev' | 'next') => {
    playSound.pop();
    setCurrentTraceProgress(0); // Reset repetitions count for the new letter
    
    if (sessionMode === 'sequence' || sessionMode === 'random') {
      if (sessionSchedule.length > 0) {
        let nextSchedIdx = scheduleIndex;
        if (direction === 'prev') {
          nextSchedIdx = scheduleIndex === 0 ? sessionSchedule.length - 1 : scheduleIndex - 1;
        } else {
          nextSchedIdx = scheduleIndex === sessionSchedule.length - 1 ? 0 : scheduleIndex + 1;
        }
        setScheduleIndex(nextSchedIdx);
        setActiveIndex(sessionSchedule[nextSchedIdx]);
      }
    } else {
      let nextIdx = activeIndex;
      if (direction === 'prev') {
        nextIdx = activeIndex === 0 ? alphabetData.length - 1 : activeIndex - 1;
      } else {
        nextIdx = activeIndex === alphabetData.length - 1 ? 0 : activeIndex + 1;
      }
      setActiveIndex(nextIdx);
    }
  };

  const handleHearWord = () => {
    speak(activeItem.word.toLowerCase(), 'en');
  };

  // Log completed homework and stamp the layout with confetti sound
  const handleSaveHomework = () => {
    playSound.success();
    setShowStamp(true);

    let snapshotUrl = '';
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        snapshotUrl = canvas.toDataURL('image/png');
      } catch (e) {
        console.error('Error rendering canvas snapshot for parents', e);
      }
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timestampStr = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

    const newRecord: TracingRecord = {
      id: Date.now().toString(),
      letter: activeItem.letter,
      word: activeItem.word,
      emoji: activeItem.emoji,
      timestamp: timestampStr,
      snapshot: snapshotUrl
    };

    const updated = [newRecord, ...records].slice(0, 50);
    setRecords(updated);
    localStorage.setItem('tracing_homework_records', JSON.stringify(updated));

    // Handle trace progression counting
    const nextProgress = currentTraceProgress + 1;
    if (nextProgress < requiredTraces) {
      setCurrentTraceProgress(nextProgress);
      const { text: excellentText, lang: excellentLang } = t(`写得真棒！这是第${nextProgress}组，再写一次就完成啦！`, `Excellent writing! That is list number ${nextProgress}! Write one more time to finish!`);
      speak(excellentText, excellentLang);
      
      // Auto-clear current board for child to write again
      setTimeout(() => {
        const ctx = canvas?.getContext('2d');
        if (ctx && canvas) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        setShowStamp(false);
      }, 1500);
    } else {
      // Completed required count for this letter
      setCurrentTraceProgress(0);
      const { text: awesomeText, lang: awesomeLang } = t(`太棒了！你成功完成了字母${activeItem.letter}的描红！`, `Awesome! You have successfully completed tracing the letter ${activeItem.letter}!`);
      speak(awesomeText, awesomeLang);

      setTimeout(() => {
        const ctx = canvas?.getContext('2d');
        if (ctx && canvas) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        setShowStamp(false);

        // Auto-advance logic for sequential or randomized schedule lists
        if (sessionMode === 'sequence' || sessionMode === 'random') {
          const nextSchedIdx = scheduleIndex + 1;
          if (nextSchedIdx < sessionSchedule.length) {
            setScheduleIndex(nextSchedIdx);
            setActiveIndex(sessionSchedule[nextSchedIdx]);
            const { text: nextLetterText, lang: nextLetterLang } = t(`现在来写下一个字母${alphabetData[sessionSchedule[nextSchedIdx]].letter}吧！`, `Now, let's write the next letter, ${alphabetData[sessionSchedule[nextSchedIdx]].letter}!`);
            speak(nextLetterText, nextLetterLang);
          } else {
            // Completed all listed items in schedule!
            playSound.success();
            const { text: magnificentText, lang: magnificentLang } = t("太厉害了！你完成了今天所有的字母，真棒！", "Magnificent! You completed all requested letters today! Well done!");
            speak(magnificentText, magnificentLang);
            alert(`🎉 哇太棒啦！你已经把家长留的作业和指定的字母全部描完啦！你真是一个爱学习的超级宝贝！🏆`);
            setSessionMode('free');
            setSessionSchedule([]);
          }
        }
      }, 1500);
    }
  };

  const deleteRecord = (id: string) => {
    playSound.pop();
    const updated = records.filter(item => item.id !== id);
    setRecords(updated);
    localStorage.setItem('tracing_homework_records', JSON.stringify(updated));
  };

  const clearAllRecords = () => {
    if (window.confirm('确定要清空这本作业本中的所有记录吗？')) {
      playSound.pop();
      setRecords([]);
      localStorage.removeItem('tracing_homework_records');
    }
  };

  return (
    <div id="draw-mode-root" className="space-y-6">
      {/* Settings Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-indigo-50/40 px-6 py-4 rounded-3xl border-4 border-indigo-100">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-black text-indigo-900 flex items-center gap-2">
              <Highlighter className="w-5 h-5 text-amber-500 animate-pulse" />
              <span>炫彩字母描红板</span>
            </h2>
            <p className="text-xs text-indigo-950/70 font-semibold">挑选你喜欢的七彩画笔，跟着背景虚线一笔一画练习字母书写吧！</p>
          </div>

          {/* Parents settings Button trigger */}
          <button
            onClick={() => {
              playSound.pop();
              setShowParentSettings(true);
            }}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-4 py-2 rounded-2xl shadow-md border-b-4 border-indigo-800 active:border-b-0 active:translate-y-0.5 cursor-pointer transition shrink-0"
            title="点击配置每个字母练习次数、顺序或随机排卡模式"
          >
            <span>🎒 家长作业设置</span>
          </button>
        </div>

        {/* Previous / Next Letter Toggles */}
        <div className="flex items-center gap-3">
          <button
            id="prev-letter-btn"
            onClick={() => navigateLetter('prev')}
            className="w-10 h-10 bg-white border-4 border-indigo-100 hover:border-indigo-200 text-indigo-900 flex items-center justify-center rounded-2xl transition cursor-pointer"
            title="前一个字母"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <span className="text-2.5xl font-black font-mono text-indigo-900 bg-white border-4 border-indigo-100 w-12 h-12 flex items-center justify-center rounded-2xl select-none">
            {activeItem.letter}
          </span>

          <button
            id="next-letter-btn"
            onClick={() => navigateLetter('next')}
            className="w-10 h-10 bg-white border-4 border-indigo-100 hover:border-indigo-200 text-indigo-900 flex items-center justify-center rounded-2xl transition cursor-pointer"
            title="后一个字母"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Side canvas brushes and utilities */}
        <div className="md:col-span-3 md:h-[420px] flex flex-col justify-between md:space-y-0 space-y-4 font-sans select-none">
          
          {/* Brush Color Picker */}
          <div className="bg-white p-3.5 rounded-[24px] border-4 border-indigo-100 shadow-xs space-y-2.5">
            <h4 id="brush-colors-title" className="text-xs font-black text-indigo-900/60 uppercase tracking-wider">选择画笔颜色</h4>
            <div className="grid grid-cols-2 gap-1.5">
              {BRUSHES.map((b) => {
                const isActive = brushColor === b.strokeColor;
                return (
                  <button
                    id={`brush-select-${b.id}`}
                    key={b.id}
                    onClick={() => {
                      playSound.pop();
                      setBrushColor(b.strokeColor);
                      localStorage.setItem('draw_brushColor', b.strokeColor);
                    }}
                    className={`px-1.5 py-1.5 rounded-lg text-[10px] font-black transition cursor-pointer border-3 relative overflow-hidden text-white flex flex-col items-center justify-center min-h-[44px] leading-tight ${
                      isActive
                        ? 'border-indigo-650 scale-102 shadow-sm'
                        : 'border-white hover:scale-101 shadow-xs'
                    }`}
                    style={{ background: b.gradient }}
                  >
                    <span className="drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.85)] text-center text-[10px] font-bold">
                      {b.name.split(' ')[1] || b.name}
                    </span>
                    {isActive && (
                      <div className="absolute top-0.5 right-0.5 bg-white rounded-full p-0.5 text-indigo-600 shadow-xs scale-75">
                        <Check className="w-2.5 h-2.5 stroke-[4]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brush Stroke thickness selector */}
          <div className="bg-white p-3.5 rounded-[24px] border-4 border-indigo-100 shadow-xs space-y-2">
            <h4 id="brush-size-title" className="text-xs font-black text-indigo-900/60 uppercase tracking-wider flex justify-between items-center">
              <span>画笔粗细</span>
              <span className="text-indigo-900 text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded-md">{lineWidth} 像素</span>
            </h4>
            <div className="flex items-center gap-2 text-[10px] font-black text-indigo-200">
              <span className="shrink-0 text-slate-400">细画笔</span>
              <input 
                id="stroke-thickness-range"
                type="range" 
                min="6" 
                max="24" 
                value={lineWidth}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setLineWidth(v);
                  localStorage.setItem('draw_lineWidth', String(v));
                }}
                className="w-full h-1.5 bg-indigo-50 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <span className="shrink-0 text-slate-400">粗画笔</span>
            </div>
          </div>

          {/* Action buttons */}
          <button
            id="clear-canvas-btn"
            onClick={clearCanvas}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-black text-xs rounded-2xl shadow-md border-b-4 border-rose-700 active:border-b-0 active:translate-y-0.5 cursor-pointer transition transform active:scale-98"
          >
            <Trash2 className="w-4 h-4" />
            <span>重新描画</span>
          </button>

        </div>

        {/* Right Side: Large high fidelity interactive canvas tracing zone */}
        <div className="md:col-span-9 flex flex-col space-y-3">
          
          <div 
            ref={containerRef}
            id="canvas-draw-board" 
            className="relative h-[420px] w-full bg-white rounded-[32px] border-8 border-dashed border-indigo-100 shadow-lg overflow-hidden select-none touch-none cursor-crosshair"
          >
            {/* Template Letter overlay in background */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
              <span className="text-[280px] font-black font-mono text-slate-100/90 tracking-tighter uppercase select-none leading-none opacity-90 select-none">
                {activeItem.letter}
              </span>
            </div>

            {/* Micro lowercase hint guide floating */}
            <div className="absolute top-4 right-4 bg-white/95 px-3 py-1.5 rounded-xl border border-slate-200 pointer-events-none select-none z-0 text-center">
              <span className="text-xs text-slate-400 font-bold">小写指南: </span>
              <span className="text-lg font-black font-mono text-slate-600">{activeItem.letter.toLowerCase()}</span>
            </div>

            {/* Left reference illustration floating - Now Interactive Word Clicker */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleHearWord();
              }}
              className="absolute bottom-4 left-4 bg-white/95 hover:bg-indigo-50/50 p-3 rounded-2xl border-2 border-indigo-100 flex items-center gap-3 cursor-pointer shadow-xs transition transform hover:scale-102 active:scale-98 z-20"
              title="点击整词拼读发音"
            >
              <span className="text-4xl select-none">{activeItem.emoji}</span>
              <div className="text-left">
                <h5 className="text-[10px] font-black text-indigo-500 uppercase tracking-wide flex items-center gap-1">
                  <span>🔊 单词点读</span>
                </h5>
                <p className="text-xs font-black text-slate-800">{activeItem.word} • {activeItem.translation}</p>
              </div>
            </button>

            {/* Parent Task Tracking Instruction overlay in top-left */}
            <div className="absolute top-4 left-4 z-20 pointer-events-none select-none flex flex-col gap-1.5 max-w-[280px]">
              
              {/* Write instruction */}
              <div className="bg-amber-100/95 backdrop-blur-xs font-black text-[11px] text-amber-900 px-3 py-1.5 rounded-xl border-2 border-amber-300 flex items-center gap-1 shadow-xs">
                <span>✍️ 描虚线写：</span>
                <span className="text-sm font-mono text-indigo-950 font-black">{activeItem.letter}</span>
              </div>

              {/* repetitions progress tracking */}
              <div className="bg-indigo-600/95 backdrop-blur-xs text-white font-black text-[10px] px-3 py-1.5 rounded-xl border-2 border-indigo-400 flex items-center justify-between gap-3 shadow-xs">
                <span>每字要求笔数:</span>
                <span className="text-yellow-300 font-extrabold font-mono">
                  {currentTraceProgress} / {requiredTraces} 遍
                </span>
              </div>

              {/* Total Challenge sequence progress */}
              {(sessionMode === 'sequence' || sessionMode === 'random') && (
                <div className="bg-pink-500/95 backdrop-blur-xs text-white font-black text-[10px] px-3 py-1.5 rounded-xl border-2 border-pink-400 flex items-center justify-between gap-3 shadow-xs">
                  <span>
                    {sessionMode === 'sequence' ? '📖 A-Z 顺序进度:' : '🎯 随机练习进度:'}
                  </span>
                  <span className="text-yellow-200 font-extrabold font-mono animate-bounce">
                    {scheduleIndex + 1} / {sessionSchedule.length}
                  </span>
                </div>
              )}

            </div>

            {/* Excellent correction stamp displayed as feedback overlay when signed */}
            {showStamp && (
              <motion.div 
                initial={{ scale: 3, opacity: 0, rotate: -45 }}
                animate={{ scale: 1, opacity: 1, rotate: -15 }}
                className="absolute inset-0 m-auto w-44 h-44 rounded-full border-8 border-dashed border-rose-500 bg-rose-50/90 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none select-none z-20 shadow-lg"
              >
                <div className="text-2xl font-black text-rose-500 tracking-wider">真聪明</div>
                <div className="text-xs font-black text-rose-500 uppercase tracking-widest mt-0.5">EXCELLENT</div>
                <div className="text-[10px] font-black text-rose-450 mt-1">作业已登记</div>
              </motion.div>
            )}

            {/* Register Completed Homework Button inside Canvas lower right */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSaveHomework();
              }}
              className="absolute bottom-4 right-4 bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-3.5 rounded-2xl text-xs font-black shadow-lg border-b-4 border-emerald-700 active:border-b-0 active:translate-y-0.5 z-20 flex items-center gap-1.5 hover:scale-104 cursor-pointer transition transform"
              title="写完啦？点击这儿登记宝贝的作业并打印完美评语！"
            >
              <Check className="w-4 h-4 text-white stroke-[3px]" />
              <span>登记完成作业</span>
            </button>

            {/* Actual Interactive drawing board */}
            <canvas
              ref={canvasRef}
              id="tracing-canvas"
              onMouseDown={handleStartDraw}
              onMouseMove={handleDrawing}
              onMouseUp={handleStopDraw}
              onMouseLeave={handleStopDraw}
              onTouchStart={handleStartDraw}
              onTouchMove={handleDrawing}
              onTouchEnd={handleStopDraw}
              className="absolute inset-0 w-full h-full z-10"
            />
          </div>

        </div>

      </div>

      {/* Parents Settings Modal/Popup Overlay */}
      {showParentSettings && (
        <div className="fixed inset-0 bg-indigo-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[32px] border-8 border-indigo-100 shadow-2xl p-6 max-w-sm w-full space-y-5 relative select-none"
          >
            {/* Close trigger */}
            <button 
              onClick={() => {
                playSound.pop();
                setShowParentSettings(false);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5 animate-pulse" />
            </button>

            <div className="flex items-center gap-2 border-b border-indigo-50 pb-3">
              <span className="text-2xl">🎒</span>
              <h4 className="text-base font-black text-indigo-900 uppercase">家长作业设置</h4>
            </div>

            {/* Trace Count Selector */}
            <div className="space-y-2">
              <label className="text-xs font-black text-indigo-950 block">各字母练习次数：</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      playSound.pop();
                      setRequiredTraces(num);
                      setCurrentTraceProgress(0);
                      const { text: setText, lang: setLang } = t(`描红要求设置为每个字母${num}遍。`, `Set tracing requirement to ${num} repetitions per letter.`);
                      speak(setText, setLang);
                    }}
                    className={`py-2 rounded-xl text-xs font-black border-2 transition cursor-pointer text-center ${
                      requiredTraces === num
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm shadow-indigo-200'
                        : 'bg-white text-slate-700 border-indigo-100 hover:bg-slate-50'
                    }`}
                  >
                    {num}次
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Picker segmented triggers */}
            <div className="space-y-2">
              <label className="text-xs font-black text-indigo-950 block">选择学习阶段任务：</label>
              <div className="flex flex-col gap-2">
                
                {/* Free practice Mode button */}
                <button
                  type="button"
                  onClick={() => {
                    startSession('free');
                    setShowParentSettings(false);
                  }}
                  className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-black border-2 transition cursor-pointer flex justify-between items-center ${
                    sessionMode === 'free'
                      ? 'bg-indigo-55 border-indigo-300 text-indigo-900 shadow-inner'
                      : 'bg-white border-indigo-50 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span>🆓</span>
                    <span>自由练习模式</span>
                  </span>
                  {sessionMode === 'free' && <span className="text-indigo-600 text-[10px] font-black bg-white rounded-full px-1.5 py-0.5 border border-indigo-200">正在练</span>}
                </button>

                {/* Sequence A-Z complete list */}
                <button
                  type="button"
                  onClick={() => {
                    startSession('sequence');
                    setShowParentSettings(false);
                  }}
                  className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-black border-2 transition cursor-pointer flex justify-between items-center ${
                    sessionMode === 'sequence'
                      ? 'bg-emerald-55 border-emerald-300 text-emerald-950 shadow-inner'
                      : 'bg-white border-indigo-50 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span>📖</span>
                    <span>顺序写完 26字母</span>
                  </span>
                  {sessionMode === 'sequence' && <span className="text-emerald-700 text-[10px] font-black bg-white rounded-full px-1.5 py-0.5 border border-emerald-250">A ➔ Z</span>}
                </button>

                {/* Randomly select N letters */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      startSession('random', randomTargetCount);
                      setShowParentSettings(false);
                    }}
                    className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-black border-2 transition cursor-pointer flex justify-between items-center ${
                      sessionMode === 'random'
                        ? 'bg-rose-50 border-rose-300 text-rose-950 shadow-inner'
                        : 'bg-white border-indigo-50 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>🎲</span>
                      <span>指定随机字母挑战</span>
                    </span>
                    {sessionMode === 'random' && <span className="text-rose-700 text-[10px] font-black bg-white rounded-full px-1.5 py-0.5 border border-rose-250">随机练</span>}
                  </button>

                  <div className="bg-slate-50 p-2.5 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-500">随机字母数量：</span>
                    <select
                      value={randomTargetCount}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        setRandomTargetCount(num);
                        startSession('random', num);
                      }}
                      className="text-xs font-black text-rose-600 bg-white border-2 border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-rose-300"
                    >
                      {[3, 5, 8, 10, 15, 20].map((num) => (
                        <option key={num} value={num}>{num} 个字母</option>
                      ))}
                    </select>
                  </div>

                </div>

              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => {
                  playSound.pop();
                  setShowParentSettings(false);
                }}
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-black text-sm py-2.5 rounded-xl transition cursor-pointer shadow-md"
              >
                确定设置 / 返回
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Homework Diary & Records list */}
      <div className="bg-white rounded-[32px] border-4 border-indigo-100 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-indigo-50 pb-4">
          <div className="flex items-center gap-3">
            <BookMarked className="w-6 h-6 text-indigo-600" />
            <div>
              <h3 className="text-lg font-black text-indigo-900">📖 宝贝的描红作业登记本</h3>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">记录孩子练习英文字母描红的成长时间足迹（保留最近50条记录）</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="bg-indigo-50 text-indigo-700 text-xs font-black px-3.5 py-1.5 rounded-full select-none border border-indigo-100">
              累计练习: <span className="text-sm text-pink-500">{records.length}</span> 次
            </span>

            {records.length > 0 && (
              <button
                onClick={clearAllRecords}
                className="text-xs font-bold text-rose-500 hover:text-rose-600 bg-rose-50 hover:bg-rose-100 px-3.5 py-1.5 rounded-full border border-rose-100 transition cursor-pointer animate-pulse"
              >
                清空作业本
              </button>
            )}
          </div>
        </div>

        {records.length === 0 ? (
          <div className="text-center py-12 flex flex-col items-center justify-center space-y-2">
            <div className="text-4xl text-indigo-200">✍️</div>
            <h4 className="font-bold text-indigo-900 text-sm">还没有登记过作业哦</h4>
            <p className="text-xs text-indigo-950/65 max-w-sm mx-auto leading-relaxed">
              在上方画布写完字母后，点击右下角绿色的 <strong>【登记完成作业】</strong> 按钮，系统就会把带时间的练习状态和<strong>您的书写轨迹快照</strong>永久记录在作作业本里，家长可以随时查看。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto pr-1">
            {records.map((r) => (
              <div 
                key={r.id}
                className="bg-slate-50 hover:bg-indigo-50/20 px-4 py-3 rounded-2xl border-2 border-indigo-50 flex items-center justify-between gap-2 shadow-xs group transition relative overflow-hidden"
              >
                <div className="flex items-center gap-3">
                  {/* Miniature Snapshot Preview Card mimicking the actual canvas */}
                  {r.snapshot ? (
                    <div 
                      onClick={() => {
                        playSound.pop();
                        setZoomedRecord(r);
                      }}
                      className="relative w-12 h-12 bg-white rounded-xl border-2 border-indigo-100 hover:border-indigo-400 flex items-center justify-center overflow-hidden shrink-0 shadow-xs cursor-zoom-in group transition duration-150"
                      title="点击放大检查孩子的笔迹"
                    >
                      {/* Faint base letter template inside preview box */}
                      <span className="text-xl font-black font-mono text-indigo-100 select-none absolute pointer-events-none">
                        {r.letter}
                      </span>
                      {/* Traced stroke layer */}
                      <img 
                        src={r.snapshot} 
                        className="w-full h-full object-contain absolute inset-0 z-10 pointer-events-none" 
                        alt={r.letter} 
                        referrerPolicy="no-referrer"
                      />
                      {/* Interactive hover eye indicator */}
                      <div className="absolute inset-0 bg-indigo-950/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition z-20">
                        <Eye className="w-3.5 h-3.5 text-white animate-pulse" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-12 h-12 bg-indigo-550 text-white rounded-xl flex items-center justify-center text-lg font-black font-mono select-none shadow-xs shrink-0">
                      {r.letter}
                    </div>
                  )}

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 font-black text-indigo-950 text-xs select-none">
                      <span>{r.emoji}</span>
                      <span>{r.word}</span>
                      <Award className="w-3.5 h-3.5 text-amber-500 fill-amber-300" />
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold">
                      <Calendar className="w-3 h-3" />
                      <span>{r.timestamp}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {r.snapshot && (
                    <button
                      onClick={() => {
                        playSound.pop();
                        setZoomedRecord(r);
                      }}
                      className="p-1 px-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-white hover:bg-indigo-55 rounded-lg border border-indigo-100 transition duration-150 cursor-pointer text-[10px]"
                      title="查看笔迹"
                    >
                      看笔迹
                    </button>
                  )}
                  <button
                    onClick={() => deleteRecord(r.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-rose-500 bg-white hover:bg-rose-50 rounded-lg border border-slate-100 transition duration-150 cursor-pointer shrink-0"
                    title="删除本条记录"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Zoom Modal to inspect child's canvas strokes closer */}
      {zoomedRecord && (
        <div 
          onClick={() => setZoomedRecord(null)}
          className="fixed inset-0 bg-indigo-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[32px] border-8 border-indigo-200/90 shadow-2xl p-6 max-w-lg w-full space-y-4 relative"
          >
            {/* Close button */}
            <button 
              onClick={() => {
                playSound.pop();
                setZoomedRecord(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Header / Meta */}
            <div className="flex items-center gap-3 border-b border-indigo-50 pb-3">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-700 font-black text-xl rounded-xl flex items-center justify-center font-mono">
                {zoomedRecord.letter}
              </div>
              <div>
                <h4 className="font-extrabold text-indigo-950 text-base flex items-center gap-1.5">
                  <span>孩子写的字母：{zoomedRecord.letter}</span>
                  <span>{zoomedRecord.emoji}</span>
                  <Award className="w-4 h-4 text-amber-500" />
                </h4>
                <p className="text-xs text-slate-400 font-semibold">{zoomedRecord.timestamp} 登记归档</p>
              </div>
            </div>

            {/* Large stroke sheet */}
            <div className="aspect-video relative bg-slate-50 rounded-2xl border-2 border-dashed border-indigo-100 overflow-hidden flex items-center justify-center select-none shadow-inner p-4 min-h-[220px]">
              {/* Massive background template */}
              <span className="text-[170px] font-black font-mono text-indigo-100/50 absolute select-none pointer-events-none uppercase">
                {zoomedRecord.letter}
              </span>
              {/* Kids actual canvas snapshot overlay */}
              {zoomedRecord.snapshot ? (
                <img 
                  src={zoomedRecord.snapshot} 
                  className="w-full h-full object-contain absolute inset-0 z-10 pointer-events-none filter drop-shadow-md"
                  alt="Actual Traced strokes"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-slate-400 text-xs font-semibold z-10">未提取到手写轨迹</span>
              )}
            </div>

            {/* Teacher rating / Parent advice card */}
            <div className="bg-amber-50 rounded-2xl p-3 text-xs text-amber-900 font-bold flex gap-2 border border-amber-100">
              <Sparkles className="w-5 h-5 text-amber-500 animate-pulse shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-850">家长批改意见: 写的太棒啦！一笔一画非常认真，保持棒棒的握笔和书写习惯哦！💯</p>
                <p className="text-[10px] text-amber-600/70 mt-1">💡 提示: 描红快照直接提取了孩子刚才在画布上的彩色线条轨迹，能准确反映孩子有没有偷懒或画错哦！</p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  playSound.pop();
                  setZoomedRecord(null);
                }}
                className="bg-indigo-500 hover:bg-indigo-600 text-white font-black text-xs px-6 py-2.5 rounded-xl cursor-pointer shadow-md transition active:scale-95"
              >
                我知道啦 / 返回
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}

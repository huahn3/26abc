import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Play, Volume2, Trophy, Star, Sparkles, Maximize2, Minimize2 } from 'lucide-react';
import { BalloonState } from '../types';
import { alphabetData } from '../data/alphabet';
import { speak, playSound } from '../utils/audio';
import { triggerElsa } from './ElsaCharacter';

const BALLOON_COLORS = [
  'bg-red-400 shadow-red-200 text-white',
  'bg-sky-400 shadow-sky-200 text-white',
  'bg-amber-400 shadow-amber-200 text-white',
  'bg-emerald-400 shadow-emerald-200 text-white',
  'bg-purple-400 shadow-purple-200 text-white',
  'bg-pink-400 shadow-pink-200 text-white',
  'bg-orange-400 shadow-orange-200 text-white',
  'bg-teal-400 shadow-teal-200 text-white'
];

export default function BalloonsMode() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [targetLetter, setTargetLetter] = useState<string>('');
  const [score, setScore] = useState<number>(0);
  const [balloons, setBalloons] = useState<BalloonState[]>([]);
  const [isGameFullscreen, setIsGameFullscreen] = useState<boolean>(false);
  const [highScore, setHighScore] = useState<number>(() => {
    return Number(localStorage.getItem('alphabet_balloon_highscore') || '0');
  });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const balloonIdCounter = useRef<number>(0);
  const isTransitioningRef = useRef<boolean>(false);

  // Helper to read question in Chinese followed by the letter in English
  const speakQuestion = (letter: string) => {
    speak('请找到字母 ' + letter, 'zh');
  };

  // Pick a random letter from the alphabet
  const pickNewTarget = (currentBalloons?: BalloonState[]) => {
    const list = currentBalloons || balloons;
    if (list.length > 0) {
      // Pick one that is definitely on screen
      const randomIndex = Math.floor(Math.random() * list.length);
      const chosen = list[randomIndex].letter;
      setTargetLetter(chosen);
      speakQuestion(chosen);
    } else {
      const randomIndex = Math.floor(Math.random() * alphabetData.length);
      const chosen = alphabetData[randomIndex].letter;
      setTargetLetter(chosen);
      speakQuestion(chosen);
    }
  };

  // Generate a random balloon
  const generateRandomBalloon = (forceLetter?: string): BalloonState => {
    let letter = '';
    if (forceLetter) {
      letter = forceLetter;
    } else {
      const randomIdx = Math.floor(Math.random() * alphabetData.length);
      letter = alphabetData[randomIdx].letter;
    }

    balloonIdCounter.current += 1;
    return {
      id: balloonIdCounter.current,
      letter,
      x: Math.random() * 80 + 10, // 10% to 90%
      y: 105, // Start below container
      speed: Math.random() * 8 + 6, // speed of movement (per second in %)
      colorClass: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
      size: Math.floor(Math.random() * 20) + 70 // size: 70px to 90px
    };
  };

  // Start the game
  const startGame = () => {
    playSound.success();
    // Add 8 initial balloons
    const initialBalloons: BalloonState[] = [];
    const pool = [...alphabetData];
    
    // Choose 8 distinct letters
    for (let i = 0; i < 8; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const item = pool.splice(idx, 1)[0] || alphabetData[0];
      // staggered starting height
      const b = {
        id: balloonIdCounter.current + i,
        letter: item.letter,
        x: (i * 11) + 10, // distribute horizontally
        y: Math.random() * 40 + 70, // staggered heights
        speed: Math.random() * 7 + 5,
        colorClass: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
        size: Math.floor(Math.random() * 15) + 75
      };
      initialBalloons.push(b);
    }
    balloonIdCounter.current += 8;

    setBalloons(initialBalloons);
    setScore(0);
    setIsPlaying(true);
    isTransitioningRef.current = false;
    
    // Pick the target letter from the initial set of balloons
    const targetIdx = Math.floor(Math.random() * initialBalloons.length);
    const target = initialBalloons[targetIdx].letter;
    setTargetLetter(target);
    
    setTimeout(() => {
      speak('游戏开始咯！请找到字母 ' + target, 'zh');
    }, 400);
  };

  // Loop update balloons location
  const updateBalloons = (timestamp: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const delta = (timestamp - lastTimeRef.current) / 1000; // seconds
    lastTimeRef.current = timestamp;

    if (isPlaying) {
      setBalloons((prev) => {
        let hasTarget = false;
        const nextBalloons = prev.map((b) => {
          let nextY = b.y - b.speed * delta;
          if (b.letter === targetLetter) {
            hasTarget = true;
          }
          // Wrap if float past the top (-20)
          if (nextY < -15) {
            nextY = 105;
            // randomize letter & speed again
            const randomVal = Math.floor(Math.random() * alphabetData.length);
            return {
              ...b,
              letter: alphabetData[randomVal].letter,
              y: 105,
              x: Math.random() * 80 + 10,
              speed: Math.random() * 7 + 5,
              colorClass: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)]
            };
          }
          return { ...b, y: nextY };
        });

        // Safety: If the target letter drifted off and no balloons contain our target, force insert one
        const isTargetStillPresent = nextBalloons.some(b => b.letter === targetLetter);
        if (!isTargetStillPresent && targetLetter) {
          // Replace the lowest balloon with the target letter
          let lowestIdx = 0;
          let maxVal = -1;
          nextBalloons.forEach((b, i) => {
            if (b.y > maxVal) {
              maxVal = b.y;
              lowestIdx = i;
            }
          });
          nextBalloons[lowestIdx].letter = targetLetter;
        }

        return nextBalloons;
      });
    }

    requestRef.current = requestAnimationFrame(updateBalloons);
  };

  useEffect(() => {
    if (isPlaying) {
      lastTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(updateBalloons);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, targetLetter]);

  // Handle keyboard interaction for children
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying || isTransitioningRef.current) return;
      
      const key = e.key.toUpperCase();
      // Check if it's a single uppercase English letter
      if (!/^[A-Z]$/.test(key)) return;

      // Find if any balloons on screen match the typed letter
      const matchingBalloon = balloons.find(b => b.letter.toUpperCase() === key);
      if (matchingBalloon) {
        handleBalloonPop(matchingBalloon);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPlaying, balloons, targetLetter, score, highScore]);

  // Handle pop action
  const handleBalloonPop = (balloon: BalloonState) => {
    if (isTransitioningRef.current) return;

    if (balloon.letter === targetLetter) {
      // SUCCESS!
      isTransitioningRef.current = true;
      playSound.pop();
      playSound.success();
      triggerElsa('success');
      const newScore = score + 10;
      setScore(newScore);
      
      if (newScore > highScore) {
        setHighScore(newScore);
        localStorage.setItem('alphabet_balloon_highscore', String(newScore));
      }

      // Remove popped and replace with a brand new one starting from bottom
      const filtered = balloons.filter(b => b.id !== balloon.id);
      const replacement = generateRandomBalloon();
      const combined = [...filtered, replacement];
      setBalloons(combined);

      const poppedLetter = targetLetter;

      let callbackCalled = false;
      const proceedToNext = () => {
        if (callbackCalled) return;
        callbackCalled = true;
        isTransitioningRef.current = false;
        pickNewTarget(combined);
      };

      // Speak the popped letter once, and once complete, transition after a comfortable pause
      speak(poppedLetter.toLowerCase(), 'en', () => {
        setTimeout(proceedToNext, 300);
      });

      // Failsafe timeout in case speechSynthesis takes overly long, suspends, or fails to emit onend event
      setTimeout(proceedToNext, 1800);

    } else {
      // WRONG CHANCE
      playSound.error();
      triggerElsa('wrong');
      speak(balloon.letter.toLowerCase(), 'en');
    }
  };

  const handleHearTarget = () => {
    if (targetLetter) {
      speakQuestion(targetLetter);
    }
  };

  return (
    <div id="balloons-game-root" className="space-y-6">
      {/* Score and Target Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-indigo-50/40 px-6 py-4 rounded-3xl border-4 border-indigo-100">
        <div>
          <h2 className="text-xl font-black text-indigo-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500 animate-bounce" />
            <span>字母气球消消乐</span>
          </h2>
          <p className="text-xs text-indigo-950/70 font-semibold">点击并击破写着正确字母的漂浮气球，获得闪亮星星！</p>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2 bg-amber-100 px-4 py-2 rounded-full border-2 border-amber-200 font-black text-amber-800">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            <span className="text-sm">分数: {score}</span>
          </div>

          <div className="text-sm font-bold text-indigo-900/60 bg-white/60 px-3 py-1 rounded-full border border-indigo-100">
            最高纪录: <span className="font-black text-indigo-900">{highScore}</span>
          </div>
        </div>
      </div>

      {/* Main Canvas Game Area */}
      <div 
        ref={containerRef}
        id="balloon-game-container" 
        className={isGameFullscreen 
          ? "fixed inset-0 z-40 bg-gradient-to-b from-sky-100 via-sky-50 to-indigo-50 flex flex-col justify-between overflow-hidden w-screen h-screen p-4 select-none"
          : "relative h-[500px] w-full rounded-[32px] border-8 border-indigo-100 overflow-hidden bg-gradient-to-b from-sky-100 via-sky-50 to-indigo-50 shadow-inner flex flex-col justify-between"
        }
      >
        {/* Sky Background Clouds */}
        <div className="absolute top-12 left-10 w-24 h-8 bg-white/70 rounded-full blur-xs pointer-events-none" />
        <div className="absolute top-24 right-20 w-32 h-10 bg-white/60 rounded-full blur-xs pointer-events-none" />
        <div className="absolute top-1/2 left-2/3 w-28 h-8 bg-white/50 rounded-full blur-xs pointer-events-none animate-pulse" />

        {/* Immersive Game level Fullscreen Toggle Button */}
        <button
          onClick={() => {
            playSound.pop();
            setIsGameFullscreen(prev => !prev);
          }}
          className="absolute top-4 right-4 bg-white/95 hover:bg-white border-4 border-indigo-200 text-indigo-900 shadow-lg w-12 h-12 flex items-center justify-center rounded-2xl transition z-30 cursor-pointer hover:scale-105 active:scale-95"
          title={isGameFullscreen ? "退出游戏全屏" : "进入游戏全屏 (最佳沉浸感知体验)"}
        >
          {isGameFullscreen ? (
            <Minimize2 className="w-5 h-5 text-rose-500 hover:rotate-90 transition duration-300" />
          ) : (
            <Maximize2 className="w-5 h-5 text-indigo-600 hover:scale-110 transition duration-300" />
          )}
        </button>

        <AnimatePresence>
          {!isPlaying ? (
            /* Start Menu Screen overlay */
            <motion.div 
              id="balloon-start-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-indigo-950/30 backdrop-blur-xs flex flex-col items-center justify-center text-center p-6 z-10"
            >
              <div className="bg-white p-8 rounded-[32px] shadow-2xl max-w-sm space-y-6 border-8 border-indigo-100">
                <div className="w-20 h-20 bg-pink-100 hover:scale-110 transition duration-300 rounded-2xl flex items-center justify-center mx-auto text-4xl shadow-md select-none">
                  🎈
                </div>
                <div>
                  <h3 className="text-2xl font-black text-indigo-900">气球字母挑战</h3>
                  <p className="text-sm font-semibold text-slate-500 mt-2 leading-relaxed">
                    在漂浮的气球中找出指定的英文大写字母，点击把它“啵”地吹灭并得分！
                  </p>
                </div>
                <button
                  id="start-balloon-game-btn"
                  onClick={startGame}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-400 hover:bg-emerald-500 text-white font-black text-lg py-3 rounded-2xl shadow-md border-b-4 border-emerald-600 hover:translate-y-0.5 active:border-b-0 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-white text-white" />
                  <span>开始游戏</span>
                </button>
              </div>
            </motion.div>
          ) : (
            /* Active Game Screen Elements */
            <>
              {/* Floating Target Overlay instruction */}
              <div id="game-balloon-target-card" className="absolute top-4 left-1/2 -translate-x-1/2 bg-white px-6 py-2.5 rounded-full shadow-lg border-4 border-indigo-100 z-10 flex items-center gap-4">
                <span className="text-xs font-black text-indigo-500 uppercase tracking-wider">请找到字母：</span>
                <div className="flex items-center gap-2">
                  <motion.span 
                    key={targetLetter}
                    initial={{ scale: 0.5, rotate: -20 }}
                    animate={{ scale: [1, 1.3, 1], rotate: 0 }}
                    className="text-4xl font-black text-pink-500 font-sans"
                  >
                    {targetLetter}
                  </motion.span>
                  <button
                    id="hear-balloon-voice-btn"
                    onClick={handleHearTarget}
                    className="p-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-full transition cursor-pointer group"
                    title="重新阅读"
                  >
                    <Volume2 className="w-4 h-4 text-indigo-600 group-hover:scale-110" />
                  </button>
                </div>
              </div>

              {/* End / Restart Level trigger */}
              <button
                id="quit-balloon-game-btn"
                onClick={() => {
                  playSound.pop();
                  setIsPlaying(false);
                }}
                className="absolute bottom-4 right-4 bg-white/90 hover:bg-white border-2 border-slate-200 px-4 py-1.5 rounded-xl font-black text-xs text-slate-600 shadow-sm transition cursor-pointer z-10"
              >
                结束本局
              </button>

              {/* Floating Balloons Render */}
              <div className="absolute inset-0 select-none overflow-hidden">
                {balloons.map((b) => (
                  <motion.button
                    id={`game-balloon-${b.id}`}
                    key={b.id}
                    onPointerDown={() => handleBalloonPop(b)}
                    style={{
                      left: `${b.x}%`,
                      top: `${b.y}%`,
                      width: `${b.size}px`,
                      height: `${b.size * 1.25}px`, // Oval balloon look
                      marginLeft: `-${b.size / 2}px`,
                      marginTop: `-${(b.size * 1.25) / 2}px`,
                    }}
                    className="absolute cursor-pointer group"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    {/* Balloon Body */}
                    <div className={`relative w-full h-[80%] rounded-full shadow-md flex items-center justify-center border-b-4 border-black/10 ${b.colorClass} transition-colors overflow-hidden`}>
                      {/* Inner Shine Detail */}
                      <div className="absolute top-[10%] left-[15%] w-3 h-6 bg-white/30 rounded-full transform -rotate-12" />
                      
                      {/* Letter content */}
                      <span className="text-3xl sm:text-4xl font-black tracking-tight select-none pointer-events-none drop-shadow-sm font-sans">
                        {b.letter}
                      </span>
                    </div>

                    {/* Balloon Knot/String */}
                    <div className="flex flex-col items-center -mt-0.5">
                      {/* Triangle Knot */}
                      <div className="w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-b-6 border-b-slate-400 group-hover:scale-125" />
                      {/* Wavering thread line */}
                      <div className="w-0.5 h-10 bg-slate-400/70 border-dashed rounded-full group-hover:bg-slate-500" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Helpful Instructions */}
      <div className="bg-amber-100/40 rounded-2xl p-4 border-2 border-amber-250/50 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs font-semibold text-amber-800 leading-relaxed">
          <strong>学习与键盘玩法：</strong>看着顶部的目标字样，仔细辨别气球上的字母。点击气球，或<strong>直接按下键盘上对应的字母键</strong>，即可啵地吹破它！若需重新听发音，可点击目标旁的 <span className="font-black">“白色小喇叭”</span> 按钮！
        </div>
      </div>
    </div>
  );
}

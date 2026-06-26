import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Star, RefreshCw, Trophy, Heart, ArrowRight } from 'lucide-react';
import { alphabetData } from '../data/alphabet';
import { speak, playSound } from '../utils/audio';
import { triggerElsa } from './ElsaCharacter';
import { t } from '../utils/lang';

interface MatchCard {
  id: string; // "emoji-X" or "letter-X"
  type: 'emoji' | 'letter';
  letter: string;
  display: string; // Emoji symbols or A/B/C letter characters
  bgColor: string;
  textColor: string;
}

export default function MatchMode() {
  const [level, setLevel] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [emojiCards, setEmojiCards] = useState<MatchCard[]>([]);
  const [letterCards, setLetterCards] = useState<MatchCard[]>([]);
  const [selectedEmoji, setSelectedEmoji] = useState<MatchCard | null>(null);
  const [selectedLetter, setSelectedLetter] = useState<MatchCard | null>(null);
  const [matchedLetters, setMatchedLetters] = useState<string[]>([]); // list of successfully matched letters in this round
  const [isVictory, setIsVictory] = useState<boolean>(false);
  const [connectorLines, setConnectorLines] = useState<Array<{ letter: string; x1: number; y1: number; x2: number; y2: number; color: string }>>([]);

  const updateConnectorLines = () => {
    const board = document.getElementById('match-board-container');
    if (!board) return;
    const boardRect = board.getBoundingClientRect();
    
    const lines = matchedLetters.map(letter => {
      const emojiEl = document.getElementById(`match-btn-emoji-${letter}`);
      const letterEl = document.getElementById(`match-btn-letter-${letter}`);
      
      if (emojiEl && letterEl) {
        const emojiRect = emojiEl.getBoundingClientRect();
        const letterRect = letterEl.getBoundingClientRect();
        
        const x1 = (emojiRect.left - boardRect.left) + emojiRect.width - 12;
        const y1 = (emojiRect.top - boardRect.top) + emojiRect.height / 2;
        
        const x2 = (letterRect.left - boardRect.left) + 12;
        const y2 = (letterRect.top - boardRect.top) + letterRect.height / 2;
        
        const item = alphabetData.find(a => a.letter === letter);
        const color = item?.themeColor.text || '#6366f1';
        
        return { letter, x1, y1, x2, y2, color };
      }
      return null;
    }).filter(Boolean) as Array<{ letter: string; x1: number; y1: number; x2: number; y2: number; color: string }>;
    
    setConnectorLines(lines);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      updateConnectorLines();
    }, 60);

    window.addEventListener('resize', updateConnectorLines);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateConnectorLines);
    };
  }, [matchedLetters, isVictory, emojiCards, letterCards]);

  // Generate a level with 4 random alphabet items
  const generateLevel = () => {
    // Reset selections
    setSelectedEmoji(null);
    setSelectedLetter(null);
    setMatchedLetters([]);
    setIsVictory(false);

    // Shuffle the alphabet, pick 4 items
    const shuffled = [...alphabetData].sort(() => 0.5 - Math.random());
    const selectedItems = shuffled.slice(0, 4);

    // Create Emoji Cards (Left candidates)
    const emojis: MatchCard[] = selectedItems.map(item => ({
      id: `emoji-${item.letter}`,
      type: 'emoji' as const,
      letter: item.letter,
      display: `${item.emoji} ${item.word}`,
      bgColor: item.themeColor.bg,
      textColor: item.themeColor.text
    }));

    // Create Letter Cards (Right candidates), shuffle them separately
    const letters: MatchCard[] = selectedItems.map(item => ({
      id: `letter-${item.letter}`,
      type: 'letter' as const,
      letter: item.letter,
      display: item.letter,
      bgColor: 'bg-white',
      textColor: item.themeColor.text
    })).sort(() => 0.5 - Math.random());

    setEmojiCards(emojis);
    setLetterCards(letters);

    // Prompt greeting
    const { text: matchIntroText, lang: matchIntroLang } = t("把图片和正确的字母连起来吧！", "Match the pictures with the correct letters!");
    speak(matchIntroText, matchIntroLang);
  };

  useEffect(() => {
    generateLevel();
  }, [level]);

  // Handle choice of an emoji card
  const handleEmojiClick = (card: MatchCard) => {
    if (matchedLetters.includes(card.letter)) return; // already solved
    
    playSound.pop();
    const alphabetItem = alphabetData.find(item => item.letter === card.letter);
    if (alphabetItem) {
      speak(alphabetItem.word, 'en');
    }

    if (selectedEmoji?.id === card.id) {
      setSelectedEmoji(null); // click again to toggle off
    } else {
      setSelectedEmoji(card);
      // If we already have a letter selected, run checking
      if (selectedLetter) {
        checkMatch(card, selectedLetter);
      }
    }
  };

  // Handle choice of a letter card
  const handleLetterClick = (card: MatchCard) => {
    if (matchedLetters.includes(card.letter)) return; // already solved
    
    playSound.pop();
    speak(card.letter.toLowerCase(), 'en');

    if (selectedLetter?.id === card.id) {
      setSelectedLetter(null);
    } else {
      setSelectedLetter(card);
      // If we already have an emoji selected, run checking
      if (selectedEmoji) {
        checkMatch(selectedEmoji, card);
      }
    }
  };

  // Check if selections match
  const checkMatch = (emojiCard: MatchCard, letterCard: MatchCard) => {
    if (emojiCard.letter === letterCard.letter) {
      // CORRECT MATCH!
      playSound.success();
      triggerElsa('success');
      speak(emojiCard.letter.toLowerCase(), 'en');

      setMatchedLetters(prev => {
        const next = [...prev, emojiCard.letter];
        // If all 4 matched, then complete round
        if (next.length === 4) {
          setTimeout(() => {
            playSound.bell();
            setIsVictory(true);
            setScore(s => s + 40);
            const { text: matchWinText, lang: matchWinLang } = t("太棒了！你配对了所有字母！", "Great job! You matched all letters!");
            speak(matchWinText, matchWinLang);
          }, 800);
        }
        return next;
      });

      // Clear selection states
      setSelectedEmoji(null);
      setSelectedLetter(null);
    } else {
      // INCORRECT MATCH
      playSound.error();
      triggerElsa('wrong');
      
      // Flash or shake elements (we can use temporary states to style wrong selection, or simple reset)
      setSelectedEmoji(null);
      setSelectedLetter(null);
    }
  };

  const handleNextLevel = () => {
    playSound.pop();
    setLevel(l => l + 1);
  };

  return (
    <div id="match-puzzle-root" className="space-y-6">
      {/* Game Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-indigo-50/40 px-6 py-4 rounded-3xl border-4 border-indigo-100">
        <div>
          <h2 className="text-xl font-black text-indigo-900 flex items-center gap-2">
            <Heart className="w-5 h-5 text-pink-500 fill-pink-100 animate-pulse" />
            <span>字母连连看配对</span>
          </h2>
          <p className="text-xs text-indigo-950/70 font-semibold">点击左边的图案卡片，再点击右边对应的首字母，把它们连在一起！</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-indigo-100 text-indigo-800 border-2 border-indigo-200 text-xs font-black px-4 py-1.5 rounded-full">
            关卡: {level}
          </div>

          <div className="flex items-center gap-1.5 bg-amber-100 px-4 py-1.5 rounded-full border-2 border-amber-200 text-sm font-black text-amber-800">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span>奖励星: {score}</span>
          </div>

          <button
            id="reset-match-game-btn"
            onClick={generateLevel}
            className="p-2 bg-white border-2 border-indigo-100 hover:bg-slate-50 hover:border-indigo-200 rounded-xl transition cursor-pointer"
            title="换一盘"
          >
            <RefreshCw className="w-4 h-4 text-indigo-750" />
          </button>
        </div>
      </div>

      <div id="match-board-container" className="relative min-h-[380px] bg-white p-6 rounded-[32px] border-8 border-indigo-100 shadow-xl overflow-hidden">
        
        {/* Matched Connection Lines SVG connector layer */}
        {!isVictory && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
            {connectorLines.map((line) => (
              <g key={line.letter}>
                {/* Thick smooth dark border curve background shadow */}
                <motion.path
                  d={`M ${line.x1} ${line.y1} C ${(line.x1 + line.x2) / 2} ${line.y1}, ${(line.x1 + line.x2) / 2} ${line.y2}, ${line.x2} ${line.y2}`}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
                {/* Dynamic colored inner dashed ribbon */}
                <motion.path
                  d={`M ${line.x1} ${line.y1} C ${(line.x1 + line.x2) / 2} ${line.y1}, ${(line.x1 + line.x2) / 2} ${line.y2}, ${line.x2} ${line.y2}`}
                  fill="none"
                  stroke={line.color}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="6 4"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
                {/* Micro bounce-animated yellow star on center intersection of the line */}
                <foreignObject
                  x={(line.x1 + line.x2) / 2 - 14}
                  y={(line.y1 + line.y2) / 2 - 14}
                  width="28"
                  height="28"
                  className="overflow-visible"
                >
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ duration: 0.35, ease: "easeInOut" }}
                    className="w-7 h-7 bg-amber-450 text-white rounded-full border-3 border-white flex items-center justify-center shadow-lg select-none"
                  >
                    <span className="text-xs leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)] select-none">⭐</span>
                  </motion.div>
                </foreignObject>
              </g>
            ))}
          </svg>
        )}

        {/* Confetti Sparkles in background */}
        <div className="absolute top-8 left-1/4 w-32 h-32 bg-pink-100/50 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-8 right-1/4 w-32 h-32 bg-indigo-100/50 rounded-full blur-2xl pointer-events-none" />

        <AnimatePresence mode="wait">
          {isVictory ? (
            /* Victory screen layout */
            <motion.div
              id="match-victory-overlay"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center justify-center text-center space-y-6 pt-12"
            >
              <div className="relative inline-block">
                <span className="text-8xl select-none animate-bounce block">🎉🏆🎉</span>
                <span className="absolute -top-3 -left-3 text-3xl animate-pulse">🌟</span>
                <span className="absolute -bottom-3 -right-3 text-3xl animate-pulse">✨</span>
              </div>

              <div>
                <h3 className="text-3xl font-black text-indigo-900">真棒！全部连对啦！</h3>
                <p className="text-sm font-semibold text-slate-500 mt-2 max-w-sm mx-auto">
                  你完美地把所有漂亮的图案和它们对应的字母连在了一起！继续下一关吧！
                </p>
              </div>

              <button
                id="next-level-btn"
                onClick={handleNextLevel}
                className="inline-flex items-center gap-2 bg-emerald-400 hover:bg-emerald-500 text-white font-black px-8 py-3.5 rounded-2xl shadow-md border-b-4 border-emerald-600 active:border-b-0 active:translate-y-0.5 transition-all cursor-pointer"
              >
                <span>进入下一关</span>
                <ArrowRight className="w-5 h-5 animate-pulse" />
              </button>
            </motion.div>
          ) : (
            /* Active Game Matcher Board */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center max-w-3xl mx-auto py-4">
              
              {/* Left Column: Emoji Description Cards */}
              <div className="col-span-1 md:col-span-5 space-y-4">
                <div className="text-left text-xs font-black text-indigo-900/60 tracking-wider mb-2 uppercase pr-2">
                  第一步：选个好玩的图案
                </div>
                
                {emojiCards.map((card) => {
                  const isMatched = matchedLetters.includes(card.letter);
                  const isSelected = selectedEmoji?.id === card.id;

                  return (
                    <motion.button
                      id={`match-btn-${card.id}`}
                      key={card.id}
                      onClick={() => handleEmojiClick(card)}
                      className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl border-4 text-left transition duration-200 cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-250 opacity-60 line-through text-emerald-800 cursor-default'
                          : isSelected
                            ? `${card.bgColor} border-pink-500 ring-4 ring-pink-100 shadow-md`
                            : 'bg-white border-indigo-100 hover:border-indigo-250 shadow-xs'
                      }`}
                      whileHover={isMatched ? {} : { x: 5 }}
                      whileTap={isMatched ? {} : { scale: 0.98 }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3.5xl select-none">{card.display.split(' ')[0]}</span>
                        <div className="flex flex-col">
                          <span className="text-sm font-black text-indigo-950">{card.display.split(' ')[1]}</span>
                          <span className="text-xs font-semibold text-slate-500">
                            {alphabetData.find(item => item.letter === card.letter)?.translation}
                          </span>
                        </div>
                      </div>

                      {/* Matching bullet status indicator */}
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        isMatched 
                          ? 'bg-emerald-400 border-white' 
                          : isSelected 
                            ? 'bg-pink-400 border-white ring-2 ring-pink-200' 
                            : 'bg-slate-50 border-slate-350'
                      }`} />
                    </motion.button>
                  );
                })}
              </div>

              {/* Center Connection Indicator lines / design fillers */}
              <div className="hidden md:flex col-span-2 flex-col items-center justify-center space-y-6">
                <div className="w-12 h-12 bg-indigo-50 rounded-full shadow-sm border-2 border-indigo-100 flex items-center justify-center text-xl text-indigo-500 font-bold select-none animate-bounce">
                  ➜
                </div>
                <div className="h-20 w-0.5 bg-dashed border-l-2 border-indigo-200" />
              </div>

              {/* Right Column: Scrambled Letters Cards */}
              <div className="col-span-1 md:col-span-5 space-y-4">
                <div className="text-left text-xs font-black text-indigo-900/60 tracking-wider mb-2 uppercase pl-2">
                  第二步：找对首写字母
                </div>

                {letterCards.map((card) => {
                  const isMatched = matchedLetters.includes(card.letter);
                  const isSelected = selectedLetter?.id === card.id;

                  return (
                    <motion.button
                      id={`match-btn-${card.id}`}
                      key={card.id}
                      onClick={() => handleLetterClick(card)}
                      className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl border-4 text-right transition duration-200 cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-250 opacity-60 text-emerald-800 cursor-default'
                          : isSelected
                            ? 'bg-indigo-50 border-violet-500 ring-4 ring-violet-100 shadow-md'
                            : 'bg-white border-indigo-100 hover:border-indigo-250 shadow-xs'
                      }`}
                      whileHover={isMatched ? {} : { x: -5 }}
                      whileTap={isMatched ? {} : { scale: 0.98 }}
                    >
                      {/* Matching bullet status indicator */}
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        isMatched 
                          ? 'bg-emerald-400 border-white' 
                          : isSelected 
                            ? 'bg-violet-400 border-white ring-2 ring-violet-200' 
                            : 'bg-slate-50 border-slate-350'
                      }`} />

                      <div className="flex items-center gap-3">
                        <span className={`text-2xl font-black font-mono select-none ${isMatched ? 'text-emerald-500' : card.textColor}`}>
                          {card.display}
                        </span>
                        <span className="text-xs text-slate-400 font-black font-mono leading-none">
                          {card.display.toLowerCase()}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Matching Tip */}
      <div className="bg-amber-100/40 rounded-2xl p-4 border-2 border-amber-250/50 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
        <div className="text-xs font-semibold text-amber-850 leading-relaxed">
          <strong>拼读配对提示：</strong>在左侧看一看图案并念念它的英文名称。比如：看到苹果 <strong>🍎 Apple</strong>，首字母就是 <strong>A</strong>！在右边点选大写字母 A 就能碰对并获得大星星啦！
        </div>
      </div>
    </div>
  );
}

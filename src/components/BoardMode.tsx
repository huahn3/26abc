import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, Sparkles, Languages } from 'lucide-react';
import { AlphabetItem } from '../types';
import { alphabetData } from '../data/alphabet';
import { speak, speakSpelling, playSound } from '../utils/audio';

export default function BoardMode() {
  const [isUppercase, setIsUppercase] = useState<boolean>(true);
  const [selectedLetter, setSelectedLetter] = useState<AlphabetItem | null>(null);
  const [isSpelling, setIsSpelling] = useState<boolean>(false);

  const handleLetterClick = (item: AlphabetItem) => {
    setSelectedLetter(item);
    playSound.bell();
    // Speak letter, then object
    speak(`${item.letter}! ${item.word}`, 'en');
  };

  const handleSpeakTranslation = (item: AlphabetItem, e: React.MouseEvent) => {
    e.stopPropagation();
    speak(item.translation, 'zh');
  };

  const handleSpellingClick = (item: AlphabetItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSpelling) return;
    setIsSpelling(true);
    speakSpelling(item.word, () => {
      setIsSpelling(false);
    });
  };

  return (
    <div id="board-mode-root" className="space-y-6">
      {/* Settings / Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-indigo-50/40 px-6 py-4 rounded-3xl border-4 border-indigo-100">
        <div>
          <h2 className="text-xl font-black text-indigo-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
            <span>字母有声点读板</span>
          </h2>
          <p className="text-xs text-indigo-950/70 font-semibold">点击任意字母，听一听有趣的发音和单词拼读吧！</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Toggle Letter Case */}
          <button
            id="toggle-case-btn"
            onClick={() => {
              setIsUppercase(!isUppercase);
              playSound.pop();
            }}
            className="flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white font-black px-5 py-2.5 rounded-2xl transition shadow-md border-b-4 border-rose-700 active:border-b-0 active:translate-y-0.5 cursor-pointer text-sm"
          >
            <span>大小写切换:</span>
            <span className="font-mono font-black bg-white/20 px-2.5 py-0.5 rounded-lg text-xs select-none">
              {isUppercase ? 'AA' : 'aa'}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Alphabet Board Grid */}
        <div className="lg:col-span-8 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 sm:gap-4">
          {alphabetData.map((item, idx) => {
            const isSelected = selectedLetter?.letter === item.letter;
            return (
              <motion.button
                id={`alphabet-card-${item.letter}`}
                key={item.letter}
                onClick={() => handleLetterClick(item)}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.015, type: 'spring', stiffness: 300, damping: 20 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`relative flex flex-col items-center justify-between p-4 rounded-3xl aspect-square border-4 ${
                  isSelected 
                    ? `${item.themeColor.lightBg} border-indigo-400 ring-4 ring-indigo-200 shadow-md` 
                    : `bg-white border-indigo-100 hover:border-indigo-300 hover:bg-indigo-50/20`
                } shadow-sm transition-all duration-300 cursor-pointer overflow-hidden group`}
              >
                {/* Floating mini decorative circle background */}
                <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-indigo-50/60 group-hover:scale-150 transition-transform duration-300 pointer-events-none" />

                {/* Big Letter Label */}
                <div className={`text-4xl sm:text-5xl font-black tracking-tight ${item.themeColor.text}`}>
                  {isUppercase ? item.letter : item.letter.toLowerCase()}
                </div>

                {/* Micro Emoji / Icon & Word Label */}
                <div className="flex flex-col items-center gap-0.5 mt-2">
                  <span className="text-2.5xl sm:text-3xl select-none group-hover:animate-bounce">
                    {item.emoji}
                  </span>
                  <span className="text-xs font-black text-indigo-900 mt-1 select-none">
                    {item.word}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Dynamic Detail Card View */}
        <div className="lg:col-span-4">
          <AnimatePresence mode="wait">
            {selectedLetter ? (
              <motion.div
                id="letter-detail-sidebar"
                key={selectedLetter.letter}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={`p-6 rounded-[32px] border-8 border-indigo-100 bg-white shadow-xl sticky top-6 text-center space-y-6 overflow-hidden`}
              >
                <div className="absolute top-3 right-3 bg-indigo-50 text-indigo-700 text-xs px-3.5 py-1 rounded-full font-black">
                  点读面板
                </div>

                <div className="relative inline-block mt-4">
                  {/* Circular visual wave backdrops */}
                  <div className="absolute -inset-4 bg-pink-100 rounded-full animate-ping opacity-30 pointer-events-none" />
                  <div className="relative text-8xl sm:text-9xl select-none text-slate-800 drop-shadow-md">
                    {selectedLetter.emoji}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-center gap-4">
                    <span className={`text-6xl font-black ${selectedLetter.themeColor.text}`}>
                      {selectedLetter.letter}
                    </span>
                    <span className="text-5xl font-black text-indigo-200">
                      {selectedLetter.letter.toLowerCase()}
                    </span>
                  </div>

                  <h3 className="text-3xl font-black text-indigo-900 mt-2 select-text">
                    {selectedLetter.word}
                  </h3>

                  <button
                    id="pronounce-cn-btn"
                    onClick={(e) => handleSpeakTranslation(selectedLetter, e)}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-100 border-2 border-amber-200 text-amber-800 text-sm font-black rounded-full shadow-xs hover:bg-amber-150 transition duration-150 cursor-pointer"
                  >
                    <Languages className="w-4 h-4 text-pink-500" />
                    <span>{selectedLetter.translation}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    id="standard-voice-read-btn"
                    onClick={() => {
                      speak(selectedLetter.letter.toLowerCase(), 'en');
                      setTimeout(() => speak(selectedLetter.word, 'en'), 800);
                      setTimeout(() => speak(selectedLetter.translation, 'zh'), 1600);
                    }}
                    className="flex flex-col items-center justify-center p-4 bg-emerald-400 text-white font-black rounded-2xl border-b-4 border-emerald-600 hover:translate-y-0.5 active:border-b-0 cursor-pointer gap-1.5 shadow-md active:translate-y-1.5 transition-all text-sm"
                  >
                    <Volume2 className="w-6 h-6 text-white group-hover:scale-110" />
                    <span>整词发音</span>
                  </button>

                  <button
                    id="spelling-by-letter-btn"
                    disabled={isSpelling}
                    onClick={(e) => handleSpellingClick(selectedLetter, e)}
                    className={`flex flex-col items-center justify-center p-4 font-black rounded-2xl border-b-4 text-sm cursor-pointer transition-all ${
                      isSpelling 
                        ? 'bg-slate-100 text-slate-400 border-b-0 cursor-not-allowed'
                        : 'bg-indigo-500 text-white border-indigo-700 hover:translate-y-0.5 active:border-b-0 active:translate-y-1.5 shadow-md'
                    }`}
                  >
                    <motion.span 
                      animate={isSpelling ? { scale: [1, 1.2, 1] } : {}}
                      transition={{ repeat: Infinity, duration: 1 }}
                      className="font-black text-center"
                    >
                      A-B-C
                    </motion.span>
                    <span>
                      {isSpelling ? '正在读...' : '拼读助手'}
                    </span>
                  </button>
                </div>

                <div className="text-xs font-bold text-slate-500 bg-slate-50 py-2.5 px-3 rounded-2xl border-2 border-dashed border-slate-200">
                  “{selectedLetter.letter} is for {selectedLetter.word}.”
                </div>
              </motion.div>
            ) : (
              <div className="bg-white border-4 border-dashed border-indigo-200 rounded-[32px] p-8 text-center py-20 flex flex-col items-center justify-center space-y-4">
                <div className="text-6xl text-indigo-300 animate-bounce">🎈</div>
                <div>
                  <h4 className="font-black text-indigo-900 text-lg">点点看！</h4>
                  <p className="text-sm font-semibold text-indigo-950/60 max-w-xs mx-auto mt-1 leading-relaxed">
                    点击左边的任意一个写着字母的卡片，即可在这里展开大图，学习英文发音、拼写和中文含义哦！
                  </p>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, Heart, RefreshCw, Calculator, Hash, Scale, Puzzle } from 'lucide-react';
import { speak, playSound } from '../utils/audio';
import { triggerElsa } from './ElsaCharacter';
import { getAIHint } from '../utils/ai';
import { t } from '../utils/lang';
import { generateQuestion, type MathQuizType, type MathQuestion } from '../data/math';

const tabs: { key: MathQuizType; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
  { key: 'count', icon: Hash, label: '数一数' },
  { key: 'compare', icon: Scale, label: '比一比' },
  { key: 'decompose', icon: Puzzle, label: '分一分' },
];

function QuestionDisplay({ q }: { q: MathQuestion }) {
  const emojiSize = q.type === 'count' && q.countA > 6 ? 'text-xl' : 'text-2xl sm:text-3xl';

  if (q.type === 'count') {
    return (
      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 py-4">
        {Array.from({ length: q.countA }).map((_, i) => (
          <span key={i} className={emojiSize}>{q.emoji}</span>
        ))}
      </div>
    );
  }

  if (q.type === 'compare') {
    return (
      <div className="flex items-center justify-center gap-4 sm:gap-8 py-4">
        <div className="flex flex-wrap justify-center gap-1.5 max-w-[140px]">
          {Array.from({ length: q.countA }).map((_, i) => (
            <span key={`a${i}`} className="text-xl sm:text-2xl">{q.emoji}</span>
          ))}
        </div>
        <span className="text-2xl sm:text-3xl font-black text-amber-500">VS</span>
        <div className="flex flex-wrap justify-center gap-1.5 max-w-[140px]">
          {Array.from({ length: q.countB! }).map((_, i) => (
            <span key={`b${i}`} className="text-xl sm:text-2xl">{q.emoji}</span>
          ))}
        </div>
      </div>
    );
  }

  if (q.type === 'decompose') {
    return (
      <div className="flex items-center justify-center gap-3 sm:gap-6 py-4">
        <div className="flex flex-col items-center gap-1">
          <div className="flex flex-wrap justify-center gap-1 max-w-[120px]">
            {Array.from({ length: q.countA }).map((_, i) => (
              <span key={`a${i}`} className="text-lg sm:text-xl">{q.emoji}</span>
            ))}
          </div>
          <span className="text-xs font-bold text-sky-500">{q.countA}</span>
        </div>
        <span className="text-2xl font-black text-amber-500">+</span>
        <div className="flex flex-col items-center gap-1">
          <div className="w-16 h-16 sm:w-20 sm:h-20 border-3 border-dashed border-sky-300 rounded-2xl flex items-center justify-center bg-sky-50">
            <span className="text-lg font-black text-sky-400">?</span>
          </div>
        </div>
        <span className="text-2xl font-black text-emerald-500">=</span>
        <div className="flex flex-col items-center gap-1">
          <div className="flex flex-wrap justify-center gap-1 max-w-[120px]">
            {Array.from({ length: q.targetNumber! }).map((_, i) => (
              <span key={`t${i}`} className="text-lg sm:text-xl opacity-40">{q.emoji}</span>
            ))}
          </div>
          <span className="text-xs font-bold text-emerald-500">{q.targetNumber}</span>
        </div>
      </div>
    );
  }

  return null;
}

export default function NumberMode() {
  const [tab, setTab] = useState<MathQuizType>('count');
  const [question, setQuestion] = useState<MathQuestion>(() => generateQuestion('count'));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [quizKey, setQuizKey] = useState(0);
  const answeredRef = useRef(false);

  // Speak question hint on new question
  useEffect(() => {
    answeredRef.current = false;
    const { text, lang } = t(question.hint, question.hint);
    speak(text, lang);
  }, [quizKey]);

  // 5-second AI hint timer
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!answeredRef.current) {
        getAIHint(
          tab === 'count' ? '数数' : tab === 'compare' ? '比大小' : '数的分解',
          question,
        ).then(hint => {
          if (hint && !answeredRef.current) {
            speak(hint, 'zh');
          }
        });
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [quizKey, tab, question.hint]);

  const nextQuestion = useCallback(() => {
    answeredRef.current = true;
    setQuestion(generateQuestion(tab));
    setFeedback(null);
    setQuizKey(k => k + 1);
  }, [tab]);

  const handleAnswer = (answer: number | string) => {
    if (feedback) return;
    answeredRef.current = true;
    const isCorrect = answer === question.correctAnswer;

    if (isCorrect) {
      setFeedback('correct');
      setScore(s => s + (10 + streak * 2));
      setStreak(s => s + 1);
      playSound.success();
      triggerElsa('success');
      const { text, lang } = t('答对啦！真棒！', 'Correct! Great job!');
      speak(text, lang, () => setTimeout(nextQuestion, 500));
    } else {
      setFeedback('wrong');
      setStreak(0);
      playSound.error();
      triggerElsa('wrong');
      speak('不对哦', 'zh', () => setFeedback(null));
    }
  };

  return (
    <div className="flex flex-col h-full gap-3 sm:gap-4">
      {/* Header: score + streak */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <span className="text-lg font-black text-amber-600">{score}</span>
          {streak >= 3 && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-1 text-rose-500">
              <Heart className="w-4 h-4 fill-rose-400" />
              <span className="text-xs font-black">x{streak}</span>
            </motion.div>
          )}
        </div>
        <button onClick={() => { setScore(0); setStreak(0); nextQuestion(); }} className="p-2 rounded-xl hover:bg-sky-50 text-slate-400 transition">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2">
        {tabs.map(tabItem => (
          <button
            key={tabItem.key}
            onClick={() => { setTab(tabItem.key); setQuestion(generateQuestion(tabItem.key)); setFeedback(null); setQuizKey(k => k + 1); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs sm:text-sm font-black border-2 transition cursor-pointer ${
              tab === tabItem.key
                ? 'bg-orange-500 text-white border-orange-600 shadow-lg'
                : 'bg-white border-orange-200 text-orange-600 hover:bg-orange-50'
            }`}
          >
            <tabItem.icon className="w-4 h-4" />
            {tabItem.label}
          </button>
        ))}
      </div>

      {/* Question card */}
      <div key={quizKey} className="flex-1 bg-white rounded-2xl border-4 border-orange-100 p-4 flex flex-col items-center justify-center relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={quizKey}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full flex flex-col items-center"
          >
            {/* Hint text */}
            <p className="text-base sm:text-lg font-black text-slate-600 mb-2 text-center">{question.hint}</p>

            {/* Visual question */}
            <QuestionDisplay q={question} />

            {/* Answer buttons */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mt-4">
              {question.choices.map(choice => (
                <motion.button
                  key={`${quizKey}-${choice}`}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleAnswer(choice)}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl text-xl sm:text-2xl font-black border-3 shadow-md transition cursor-pointer ${
                    feedback === 'correct' && choice === question.correctAnswer
                      ? 'bg-emerald-100 border-emerald-400 text-emerald-600 scale-110'
                      : feedback === 'wrong' && choice === question.correctAnswer
                        ? 'bg-emerald-100 border-emerald-400 text-emerald-600'
                        : feedback === 'wrong'
                          ? 'bg-rose-50 border-rose-200 text-rose-400 animate-shake'
                          : 'bg-white border-orange-200 text-orange-600 hover:bg-orange-50 hover:border-orange-300'
                  }`}
                >
                  {choice}
                </motion.button>
              ))}
            </div>

            {/* Correct feedback decoration */}
            {feedback === 'correct' && (
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 flex gap-1"
              >
                {['⭐', '🌟', '✨'].map((s, i) => (
                  <motion.span key={i} animate={{ y: [-10, 0] }} transition={{ delay: i * 0.1 }} className="text-2xl">{s}</motion.span>
                ))}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer note */}
      <div className="text-center">
        <span className="text-[10px] font-bold text-slate-400">
          {tab === 'count' ? '数一数有多少个图案' : tab === 'compare' ? '选择数量更多的那一边' : '选一个数字把总数补全'}
        </span>
      </div>
    </div>
  );
}

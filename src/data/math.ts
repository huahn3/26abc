export type MathQuizType = 'count' | 'compare' | 'decompose';

export interface MathQuestion {
  type: MathQuizType;
  emoji: string;
  countA: number;
  countB?: number;
  targetNumber?: number;
  correctAnswer: number | string;
  choices: (number | string)[];
  hint: string;
}

const emojis = ['🍎', '🍊', '⭐', '🌈', '🐱', '🐶', '🐰', '🐼', '🌸', '🌻', '🍓', '🍋', '🐟', '🦋', '🚗', '🎈'];

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr: (number | string)[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateCountQuestion(): MathQuestion {
  const count = randInt(1, 10);
  const emoji = emojis[randInt(0, emojis.length - 1)];
  const choices = shuffle([
    count,
    ...new Set([randInt(1, 10), randInt(1, 10), randInt(1, 10)].filter(n => n !== count))
  ].slice(0, 4) as number[]);
  return {
    type: 'count',
    emoji,
    countA: count,
    correctAnswer: count,
    choices,
    hint: `数一数，有几个${emoji}？`,
  };
}

export function generateCompareQuestion(): MathQuestion {
  const a = randInt(1, 9);
  const b = randInt(1, 9);
  const emoji = emojis[randInt(0, emojis.length - 1)];
  const bigger = Math.max(a, b);
  const choices = shuffle([a, b]);
  return {
    type: 'compare',
    emoji,
    countA: a,
    countB: b,
    correctAnswer: bigger,
    choices,
    hint: `哪边更多？`,
  };
}

export function generateDecomposeQuestion(): MathQuestion {
  const total = randInt(3, 10);
  const partA = randInt(1, total - 1);
  const partB = total - partA;
  const emoji = emojis[randInt(0, emojis.length - 1)];
  const choices = shuffle([
    partB,
    ...new Set([randInt(1, total - 1), randInt(1, total - 1), randInt(1, total - 1)].filter(n => n !== partB && n > 0))
  ].slice(0, 4) as number[]);
  return {
    type: 'decompose',
    emoji,
    countA: partA,
    targetNumber: total,
    correctAnswer: partB,
    choices,
    hint: `${total}可以分成${partA}和几？`,
  };
}

export function generateQuestion(type: MathQuizType): MathQuestion {
  switch (type) {
    case 'count': return generateCountQuestion();
    case 'compare': return generateCompareQuestion();
    case 'decompose': return generateDecomposeQuestion();
  }
}

export interface AlphabetItem {
  letter: string; // Uppercase A-Z
  word: string;   // Associated word, e.g. "Apple"
  translation: string; // Simplified Chinese translation, e.g. "苹果"
  emoji: string;  // Representation graphic, e.g. "🍎"
  themeColor: {
    bg: string;
    border: string;
    lightBg: string;
    text: string;
    hoverBg: string;
    shadow: string;
    accent: string;
  };
}

export type GameMode = 'board' | 'balloons' | 'draw' | 'match' | 'number';

export interface BalloonState {
  id: number;
  letter: string;
  x: number; // Percent of width, 5-95
  y: number; // Percent from top
  speed: number;
  colorClass: string;
  size: number;
}

export interface DragWordItem {
  id: string;
  letter: string;
  word: string;
  emoji: string;
  translation: string;
}

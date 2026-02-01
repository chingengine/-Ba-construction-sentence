export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard'
}

export interface VisualData {
  objectEmoji: string;
  targetEmoji: string;
  objectImage?: string;
  targetImage?: string;
  targetPosition: 'door' | 'window' | 'wall' | 'cabinet' | 'table' | 'floor';
}

export interface SentenceData {
  parts: string[]; // The correct order: [Subject, Ba, Object, Verb, Result]
  translation: string;
  scrambledParts: { id: string; text: string; color: string }[];
  visualData: VisualData;
}

export interface GameState {
  currentQuestionIndex: number;
  totalQuestions: number;
  score: number;
  difficulty: Difficulty;
  history: {
    question: number;
    correct: boolean;
  }[];
  isFinished: boolean;
}

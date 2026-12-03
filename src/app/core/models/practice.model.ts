export type Level = 'A1' | 'A2' | 'B1' | 'B2';
export type QuestionKind = 'grammar' | 'vocabulary';

export interface AnswerOption { id: string; text: string; }

export interface MultipleChoiceQuestion {
  id: string;
  dedupeKey?: string;
  level: Level;
  category: string;
  prompt: string;
  options: AnswerOption[];
  correctOptionId: string;
  explanation: string;
  translation?: string;
}

export interface QuestionBank {
  schemaVersion: 1;
  contentVersion: string;
  items: MultipleChoiceQuestion[];
}

export interface ListeningQuestion extends MultipleChoiceQuestion {}

export interface ListeningSet {
  id: string;
  enabled?: boolean;
  level: Level;
  title: string;
  category: string;
  audio: string;
  transcript: string;
  questions: ListeningQuestion[];
}

export interface ListeningBank {
  schemaVersion: 1;
  contentVersion: string;
  sets: ListeningSet[];
}

export interface ReadingExercise {
  id: string;
  level: Level;
  sentence: string;
  translation: string;
  audio: string;
  recordingTime: number;
}

export interface ReadingBank {
  schemaVersion: 1;
  contentVersion: string;
  items: ReadingExercise[];
}

export interface RepeatExercise {
  id: string;
  level: Level;
  sentence: string;
  audio: string;
  recordingTime: number;
}

export interface RepeatBank {
  schemaVersion: 1;
  contentVersion: string;
  items: RepeatExercise[];
}

export interface FreeSpeechPrompt {
  id: string;
  level: Level;
  title: string;
  prompt: string;
  translation: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  talkingPoints: string[];
  modelAnswer: string;
  prepTime: number;
  speakingTime: number;
}

export interface FreeSpeechBank {
  schemaVersion: 1;
  contentVersion: string;
  items: FreeSpeechPrompt[];
}

export interface ChatOption {
  id: string;
  text: string;
  score: 0 | 1 | 2 | 3;
  coaching: string;
  customerReply: string;
}

export interface ChatStep {
  id: string;
  options: ChatOption[];
}

export interface ChatScenario {
  id: string;
  level: Level;
  title: string;
  customer: string;
  description: string;
  guidelineTitle: string;
  guidelines: string[];
  openingMessage: string;
  steps: ChatStep[];
  summary: string;
}

export interface ChatScenarioBank {
  schemaVersion: 1;
  contentVersion: string;
  items: ChatScenario[];
}

export interface PracticeResult {
  id: string;
  module: QuestionKind | 'listening' | 'typing' | 'chat' | 'reading' | 'free-speech';
  level: Level;
  correct: number;
  total: number;
  percentage: number;
  completedAt: string;
}

export type Theme = 'light' | 'dark';

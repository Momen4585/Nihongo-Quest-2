export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1' | 'Custom';
export type JlptFilter = 'all' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1' | 'Custom';

export type TabId = 'today' | 'drill' | 'pitch' | 'kana' | 'path' | 'trophies' | 'setup';

export type DrillMode =
  | 'kana'
  | 'vocab'
  | 'kanji'
  | 'listen'
  | 'conj'
  | 'gram'
  | 'sent'
  | 'rev'
  | 'due'
  | 'weak'
  | 'pack'
  | 'daily'
  | 'sprint';

export type KanaSetKey = 'h' | 'k' | 'd' | 'e' | 'y' | 'z';

export interface WordEntry {
  kanji: string;
  reading: string;
  meaning: string;
  level: JlptLevel;
  pitch?: number;
  exampleJp?: string;
  exampleEn?: string;
  mnemonic?: string;
}

export interface KanjiEntry {
  char: string;
  meaning: string;
  onyomi: string;
  kunyomi: string;
  strokes: number;
  radical: string;
  category: string;
  mnemonic: string;
  examples: [string, string, string][];
  level: Exclude<JlptLevel, 'Custom'>;
}

export interface GrammarQuestion {
  sentence: string;
  answer: string;
  distractors: string[];
  english: string;
  hint: string;
  level: Exclude<JlptLevel, 'Custom'>;
}

export interface ConjugationQuestion {
  base: string;
  reading: string;
  form: string;
  answer: string;
  distractors: string[];
  hint: string;
  level: Exclude<JlptLevel, 'Custom'>;
}

export interface StoryLine {
  html: string;
  kana: string;
  english: string;
}

export interface StoryEntry {
  id: string;
  level: Exclude<JlptLevel, 'Custom'>;
  title: string;
  en: string;
  lines: StoryLine[];
  question: string;
  options: string[];
  answer: string;
}

export interface PitchMinimalPair {
  id: string;
  reading: string;
  level: Exclude<JlptLevel, 'Custom'>;
  items: {
    kanji: string;
    reading: string;
    pitch: number;
    meaning: string;
    sampleSentence: string;
    sampleReading: string;
  }[];
  note: string;
}

export interface PitchSample {
  timeMs: number;
  hz: number | null;
  clarity?: number;
}

export interface MoraPitchFeedback {
  mora: string;
  index: number;
  expected: 'H' | 'L';
  detected: 'H' | 'L' | null;
  avgSemitone: number | null;
  match: boolean;
}

export interface PitchAnalysisResult {
  overallScore: number;
  pitchScore: number;
  pronunciationScore: number;
  expectedPattern: number;
  detectedPattern: number | null;
  expectedPatternLabel: string;
  detectedPatternLabel: string;
  transcript: string;
  transcriptMatched: boolean;
  moras: MoraPitchFeedback[];
  normalizedCurve: { x: number; semitone: number | null; hz: number | null }[];
  expectedCurve: { x: number; level: 'H' | 'L' }[];
  feedbackLines: string[];
  medianHz: number | null;
}

export interface DayLog {
  q: number[];
  x: number;
  m: Record<string, number>;
  dr?: number;
  lg?: [string, number, number][];
}

export interface SrsEntry {
  b: number;
  d: string;
}

export interface AppState {
  days: Record<string, DayLog>;
  boss: Record<string, number>;
  tests: Record<number, number>;
  kana: Record<KanaSetKey, Record<number, number>>;
  km: Record<string, number>;
  sr: Record<string, SrsEntry>;
  dc: Record<string, number>;
  miss: Record<string, number>;
  mast: Record<string, number>;
  bd: Record<number, number>;
  stDone: Record<string, number>;
  custom: [string, string, string][];
  kanjiMast: Record<string, number>;
  pitchMastered: Record<string, number>;
  mockBest: number;
  mockPass: boolean;
  remOn: boolean;
  remTime: string;
  theme: '' | 'light' | 'dark';
  claimed: number;
  lv: number;
  goal: number;
  rewards: string[];
  snd?: boolean;
  aa?: boolean;
  hr?: boolean;
  sc?: 'b' | 'h' | 'k' | 'a';
  pi?: number;
  bk?: string;
  gd?: string;
  tm?: { sk: string; t0: number } | null;
  qn?: string[][];
  vc?: number;
  gc?: number;
  lc?: number;
  cc?: number;
  wc?: number;
  fc?: number;
  pc?: number;
  ta?: number;
  ca?: number;
  sprint?: number;
  v?: number;
}

export interface DrillQuestion {
  c: string;
  r?: string;
  a: string;
  k: string;
  o: string[];
  prompt: string;
  lvl?: JlptLevel;
  g?: KanaSetKey;
  i?: number;
  ls?: boolean;
  cj?: boolean;
  baseR?: string;
  form?: string;
  gm?: boolean;
  e?: string;
  h?: string;
  sn?: boolean;
  st?: boolean;
}

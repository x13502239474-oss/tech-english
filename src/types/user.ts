export type WordStatus = 'new' | 'learning' | 'unfamiliar' | 'mastered';
export type ReviewQuality = 1 | 3 | 4 | 5;

export interface WordProgress {
  wordId: string;
  status: WordStatus;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt: number;
  firstLearnedAt: number;
  reviewCount: number;
  correctCount: number;
  wrongCount: number;
  lastQuality: ReviewQuality;
}

export interface FavoriteRecord {
  wordId: string;
  addedAt: number;
}

export interface NotebookRecord {
  wordId: string;
  note: string;
  addedAt: number;
  updatedAt: number;
}

export interface CustomList {
  id: string;
  name: string;
  description: string;
  wordIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  wordId: string;
  timestamp: number;
  type: 'view' | 'study';
}

export interface DailyLog {
  date: string;
  newWordIds: string[];
  reviewedWordIds: string[];
  quizAnswered: number;
  quizCorrect: number;
}

export interface UserSettings {
  dailyNewGoal: number;
  autoPlayAudio: boolean;
  speechAccent: 'en-US' | 'en-GB' | 'default';
  speechRate: number;
  preferredLearnScope: string;
}

export interface UserDataSnapshot {
  progress: Record<string, WordProgress>;
  favorites: Record<string, FavoriteRecord>;
  notebook: Record<string, NotebookRecord>;
  customLists: CustomList[];
  history: HistoryEntry[];
  dailyLogs: Record<string, DailyLog>;
  settings: UserSettings;
}

export interface BackupPayload {
  app: 'tech-english';
  schemaVersion: 1;
  exportedAt: string;
  data: UserDataSnapshot;
}

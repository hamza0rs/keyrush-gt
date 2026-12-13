export type Page = 'dashboard' | 'race' | 'practice' | 'career' | 'garage' | 'statistics' | 'achievements' | 'settings';
export type GameMode = 'quick' | 'time' | 'endless' | 'ghost' | 'accuracy' | 'daily' | 'boss' | 'practice';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'professional' | 'elite';
export type ExerciseLanguage = 'en' | 'fr' | 'ar';

export interface RaceResult {
  id: string;
  date: string;
  mode: GameMode;
  wpm: number;
  accuracy: number;
  score: number;
  correctChars: number;
  words: number;
  durationMs: number;
  won: boolean;
  maxCombo: number;
  mistakesByKey: Record<string, number>;
  xpEarned?: number;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  interfaceLanguage: 'en' | 'fr' | 'ar';
  exerciseLanguage: ExerciseLanguage;
  keyboardLayout: 'qwerty' | 'azerty';
  soundEnabled: boolean;
  reducedMotion: boolean;
  carColor: string;
  selectedCar: string;
}

export interface UserProfile {
  username: string;
  xp: number;
  level: number;
  streak: number;
  lastPracticeDate: string | null;
  races: RaceResult[];
  completedDailyChallenges: string[];
  unlockedAchievements: string[];
  settings: AppSettings;
}

export interface RaceConfig {
  mode: GameMode;
  difficulty: Difficulty;
  durationSeconds?: number;
  customText?: string;
  language?: ExerciseLanguage;
}

export interface TypingMetrics {
  wpm: number;
  accuracy: number;
  progress: number;
  score: number;
  words: number;
}

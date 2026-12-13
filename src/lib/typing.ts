import type { Difficulty, TypingMetrics } from '../types';

const difficultyMultiplier: Record<Difficulty, number> = {
  beginner: 0.85,
  intermediate: 1,
  advanced: 1.15,
  professional: 1.3,
  elite: 1.5,
};

export function calculateWpm(correctCharacters: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.round((correctCharacters / 5) / (elapsedMs / 60_000));
}

export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  return Math.round((correctKeystrokes / totalKeystrokes) * 1000) / 10;
}

export function calculateProgress(correctCharacters: number, targetCharacters: number): number {
  if (targetCharacters <= 0) return 0;
  return Math.min(100, Math.round((correctCharacters / targetCharacters) * 1000) / 10);
}

export function calculateScore(
  correctCharacters: number,
  completedWords: number,
  accuracy: number,
  maxCombo: number,
  difficulty: Difficulty,
  wpm = 0,
): number {
  const precisionFactor = Math.max(0.35, Math.min(1, accuracy / 100));
  const speedFactor = 1 + Math.min(0.45, Math.max(0, wpm) / 200 * 0.45);
  const base = correctCharacters * 9 + completedWords * 18 + Math.floor(maxCombo / 8) * 22;
  return Math.round(base * precisionFactor * difficultyMultiplier[difficulty] * speedFactor);
}

export function calculateMetrics(
  correctCharacters: number,
  correctKeystrokes: number,
  totalKeystrokes: number,
  elapsedMs: number,
  targetCharacters: number,
  completedWords: number,
  maxCombo: number,
  difficulty: Difficulty,
): TypingMetrics {
  const accuracy = calculateAccuracy(correctKeystrokes, totalKeystrokes);
  const wpm = calculateWpm(correctCharacters, elapsedMs);
  return {
    wpm,
    accuracy,
    progress: calculateProgress(correctCharacters, targetCharacters),
    score: calculateScore(correctCharacters, completedWords, accuracy, maxCombo, difficulty, wpm),
    words: completedWords,
  };
}

export function getRank(xp: number): string {
  if (xp >= 12_000) return 'Grand Champion';
  if (xp >= 7_000) return 'Keyboard Legend';
  if (xp >= 4_000) return 'Elite Racer';
  if (xp >= 2_200) return 'Pro Driver';
  if (xp >= 1_000) return 'Speed Hunter';
  if (xp >= 350) return 'Street Racer';
  return 'Rookie Driver';
}

export function getLevelProgress(xp: number): { level: number; current: number; next: number; percent: number } {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
  const currentThreshold = (level - 1) ** 2 * 100;
  const nextThreshold = level ** 2 * 100;
  const current = Math.max(0, xp - currentThreshold);
  const next = Math.max(1, nextThreshold - currentThreshold);
  return { level, current, next, percent: Math.min(100, Math.round((current / next) * 100)) };
}

export function getDailyChallengeId(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

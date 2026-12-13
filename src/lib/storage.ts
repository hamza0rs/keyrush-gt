import type { AppSettings, RaceResult, UserProfile } from '../types';
import { getLevelProgress } from './typing';

const STORAGE_KEY = 'keyrush-gt-profile-v1';

function localDateId(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const defaultSettings: AppSettings = {
  theme: 'dark',
  interfaceLanguage: 'en',
  exerciseLanguage: 'en',
  keyboardLayout: 'qwerty',
  soundEnabled: false,
  reducedMotion: false,
  carColor: '#31d8ff',
  selectedCar: 'Apex GT',
};

export function createDefaultProfile(): UserProfile {
  return {
    username: 'Racer',
    xp: 0,
    level: 1,
    streak: 0,
    lastPracticeDate: null,
    races: [],
    completedDailyChallenges: [],
    unlockedAchievements: [],
    settings: { ...defaultSettings },
  };
}

export function loadProfile(): UserProfile {
  if (typeof window === 'undefined') return createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    const profile: UserProfile = {
      ...createDefaultProfile(),
      ...parsed,
      settings: { ...defaultSettings, ...(parsed.settings ?? {}) },
      races: Array.isArray(parsed.races) ? parsed.races : [],
      completedDailyChallenges: Array.isArray(parsed.completedDailyChallenges) ? parsed.completedDailyChallenges : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
    };
    profile.level = getLevelProgress(profile.xp).level;
    return profile;
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.warn('KEYRUSH GT could not save local progress.', error);
  }
}

export function calculateXpEarned(result: RaceResult, profile?: UserProfile): number {
  if (result.xpEarned !== undefined) return result.xpEarned;
  const raceXp = Math.max(20, Math.round(result.score * 0.08 + (result.won ? 35 : 10)));
  const dayId = localDateId(new Date(result.date));
  const firstDailyWin = result.mode === 'daily' && result.won && !profile?.completedDailyChallenges.includes(dayId);
  return raceXp + (firstDailyWin ? 75 : 0);
}

export function addRaceResult(profile: UserProfile, result: RaceResult): UserProfile {
  const xpEarned = calculateXpEarned(result, profile);
  const resultDate = new Date(result.date);
  const today = localDateId(resultDate);
  const yesterday = new Date(resultDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayId = localDateId(yesterday);
  const streak = profile.lastPracticeDate === today
    ? profile.streak
    : profile.lastPracticeDate === yesterdayId ? profile.streak + 1 : 1;
  const completedDailyChallenges = result.mode === 'daily' && result.won && !profile.completedDailyChallenges.includes(today)
    ? [...profile.completedDailyChallenges, today]
    : profile.completedDailyChallenges;
  const updated: UserProfile = {
    ...profile,
    xp: profile.xp + xpEarned,
    level: getLevelProgress(profile.xp + xpEarned).level,
    streak,
    lastPracticeDate: today,
    races: [result, ...profile.races].slice(0, 250),
    completedDailyChallenges,
  };
  return { ...updated, unlockedAchievements: deriveAchievements(updated) };
}

export function deriveAchievements(profile: UserProfile): string[] {
  const races = profile.races;
  const ids = new Set(profile.unlockedAchievements);
  if (races.length >= 1) ids.add('first-race');
  if (Math.max(0, ...races.map((race) => race.wpm)) >= 40) ids.add('forty-wpm');
  if (Math.max(0, ...races.map((race) => race.wpm)) >= 70) ids.add('seventy-wpm');
  if (Math.max(0, ...races.map((race) => race.accuracy)) >= 98) ids.add('precision-driver');
  if (Math.max(0, ...races.map((race) => race.maxCombo)) >= 50) ids.add('combo-master');
  if (races.length >= 10) ids.add('ten-races');
  if (profile.streak >= 3) ids.add('three-day-streak');
  if (profile.xp >= 1_000) ids.add('speed-hunter');
  return [...ids];
}

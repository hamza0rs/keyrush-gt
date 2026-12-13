import { describe, expect, it } from 'vitest';
import { addRaceResult, calculateXpEarned, createDefaultProfile } from './storage';
import type { RaceResult } from '../types';

const dailyResult: RaceResult = {
  id: 'daily-first',
  date: '2026-12-12T12:00:00.000Z',
  mode: 'daily',
  wpm: 52,
  accuracy: 98,
  score: 1600,
  correctChars: 260,
  words: 52,
  durationMs: 60_000,
  won: true,
  maxCombo: 64,
  mistakesByKey: {},
};

describe('local progression', () => {
  it('awards the daily bonus only on the first successful challenge of the local day', () => {
    const profile = createDefaultProfile();
    const baseXp = Math.max(20, Math.round(dailyResult.score * 0.08 + 35));
    expect(calculateXpEarned(dailyResult, profile)).toBe(baseXp + 75);

    const afterFirstWin = addRaceResult(profile, dailyResult);
    expect(afterFirstWin.completedDailyChallenges).toContain('2026-12-12');
    expect(afterFirstWin.xp).toBe(baseXp + 75);

    const secondAttempt = { ...dailyResult, id: 'daily-second' };
    expect(calculateXpEarned(secondAttempt, afterFirstWin)).toBe(baseXp);
  });

  it('does not mark a failed daily challenge as completed', () => {
    const profile = createDefaultProfile();
    const failed = { ...dailyResult, won: false };
    const updated = addRaceResult(profile, failed);
    expect(updated.completedDailyChallenges).toHaveLength(0);
  });
});

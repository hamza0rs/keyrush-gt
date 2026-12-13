import { describe, expect, it } from 'vitest';
import { calculateAccuracy, calculateProgress, calculateScore, calculateWpm, getLevelProgress, getRank } from './typing';

describe('typing calculations', () => {
  it('calculates standard five-character WPM', () => {
    expect(calculateWpm(250, 60_000)).toBe(50);
    expect(calculateWpm(0, 0)).toBe(0);
  });

  it('calculates accuracy and handles no keystrokes', () => {
    expect(calculateAccuracy(95, 100)).toBe(95);
    expect(calculateAccuracy(0, 0)).toBe(100);
  });

  it('caps race progress at 100 percent', () => {
    expect(calculateProgress(120, 100)).toBe(100);
    expect(calculateProgress(0, 100)).toBe(0);
  });

  it('rewards clean, consistent typing more than inaccurate typing', () => {
    const clean = calculateScore(100, 20, 99, 40, 'intermediate');
    const messy = calculateScore(100, 20, 65, 40, 'intermediate');
    expect(clean).toBeGreaterThan(messy);
  });

  it('rewards faster typing without overpowering accuracy', () => {
    const steady = calculateScore(250, 45, 98, 40, 'intermediate', 45);
    const faster = calculateScore(250, 45, 98, 40, 'intermediate', 90);
    expect(faster).toBeGreaterThan(steady);
  });

  it('assigns ranks and level progress from earned XP', () => {
    expect(getRank(0)).toBe('Rookie Driver');
    expect(getRank(1_000)).toBe('Speed Hunter');
    expect(getLevelProgress(400).level).toBe(3);
  });
});

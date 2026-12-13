import { describe, expect, it } from 'vitest';
import { getPassage, LESSONS } from './passages';

describe('typing passage library', () => {
  it('provides a substantial quick-race passage', () => {
    const passage = getPassage('quick', 'en', 0);
    expect(passage.trim().split(/\s+/u).length).toBeGreaterThan(60);
  });

  it('provides long continuous text for timed and endless sessions', () => {
    const timed = getPassage('time', 'en', 2);
    const endless = getPassage('endless', 'en', 5);
    expect(timed.trim().split(/\s+/u).length).toBeGreaterThan(700);
    expect(endless.length).toBeGreaterThan(timed.length - 100);
  });

  it('includes a varied practice library and keyboard line-break exercises', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(12);
    expect(LESSONS.some((lesson) => lesson.text.includes('\n'))).toBe(true);
  });

  it('provides substantial passages in English, French, and Arabic', () => {
    for (const language of ['en', 'fr', 'ar'] as const) {
      expect(getPassage('quick', language).trim().split(/\s+/u).length).toBeGreaterThan(60);
      expect(getPassage('time', language).trim().split(/\s+/u).length).toBeGreaterThan(700);
    }
  });
});

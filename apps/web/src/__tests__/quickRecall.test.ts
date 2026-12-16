import { describe, it, expect } from 'vitest';
import { isRecallable, addToRecall, freshRecall, RECALL_MAX, RECALL_MAX_AGE_MS } from '../utils/quickRecall';
import { VerseItem } from '../data/sampleData';

const makeVerse = (overrides: Partial<VerseItem> = {}): VerseItem => ({
  id: 'v-1',
  book: 'John',
  chapter: 3,
  verse: 16,
  translation: 'KJV',
  text: 'For God so loved the world...',
  confidence: 100,
  ...overrides
});

describe('quickRecall', () => {
  it('accepts only real scripture passages', () => {
    expect(isRecallable(makeVerse())).toBe(true);
    expect(isRecallable(makeVerse({ isSong: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isChoirIntro: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isPrayerPoint: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isTimer: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isGiving: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isAnnouncement: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isRhapsody: true }))).toBe(false);
    expect(isRecallable(makeVerse({ isPledgeTracker: true }))).toBe(false);
  });

  it('deduplicates same passage across translations and moves newest to top', () => {
    const now = 1_000_000;
    const list1 = addToRecall([], makeVerse({ translation: 'KJV' }), now);
    const list2 = addToRecall(list1, makeVerse({ book: 'Romans', chapter: 8, verse: 28 }), now + 1000);
    const list3 = addToRecall(list2, makeVerse({ translation: 'NKJV' }), now + 2000);

    expect(list3).toHaveLength(2);
    expect(list3[0].book).toBe('John');
    expect(list3[0].translation).toBe('NKJV');
  });

  it('enforces RECALL_MAX cap', () => {
    let list: VerseItem[] = [];
    for (let i = 1; i <= RECALL_MAX + 5; i++) {
      list = addToRecall(list, makeVerse({ id: `v-${i}`, verse: i }), i * 1000);
    }
    expect(list).toHaveLength(RECALL_MAX);
  });

  it('drops entries older than 12 hours in freshRecall', () => {
    const now = 100_000_000;
    const fresh = makeVerse({ id: 'fresh', shownAt: now - 1000 });
    const expired = makeVerse({ id: 'old', verse: 17, shownAt: now - RECALL_MAX_AGE_MS - 1 });
    const noTimestamp = makeVerse({ id: 'legacy', verse: 18 });

    expect(freshRecall([fresh, expired, noTimestamp], now).map((v) => v.id)).toEqual(['fresh']);
  });
});

// Checks that text from an outside Bible source really is a verse before it can reach a screen or a cache.
// In Oct 2026 bolls.life began returning a publisher-dispute notice in place of every NIV verse, and the
// app projected it. These checks take ~0.001 ms per verse, so they cost the pastor nothing.

// Things that never appear in scripture but do appear in notices, error pages and HTML
const NOT_SCRIPTURE = /https?:\/\/|www\.|<\/?[a-z][^>]*>|bolls\.life|biblica,? inc|copyright|all rights reserved/i;
// The longest English verse (Esther 8:9) is ~530 characters; translations in other languages run longer
const MAX_VERSE_CHARS = 1500;

export function isPlausibleVerse(text: string | null | undefined): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_VERSE_CHARS && !NOT_SCRIPTURE.test(trimmed);
}

/**
 * A whole chapter from an outside source is real scripture only if every verse passes and the chapter
 * isn't one text repeated over and over (a notice served "as" every verse). A few identical verses are
 * genuine — Psalm 107 repeats one verse four times — so only a repeat across most of the chapter fails.
 */
export function isPlausibleChapter(verses: string[]): boolean {
  const filled = verses.filter((v) => v && v.trim());
  if (filled.length === 0) return false;
  if (!filled.every(isPlausibleVerse)) return false;
  if (filled.length < 4) return true;
  const counts = new Map<string, number>();
  for (const v of filled) counts.set(v, (counts.get(v) ?? 0) + 1);
  const mostRepeated = Math.max(...counts.values());
  return mostRepeated < Math.max(4, filled.length / 2);
}

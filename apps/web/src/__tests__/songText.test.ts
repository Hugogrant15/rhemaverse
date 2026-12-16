import { describe, it, expect } from 'vitest';
import { isSectionLabel, parseSongSections, lyricsToSlides } from '../utils/songText';

describe('songText', () => {
  describe('isSectionLabel', () => {
    it('recognizes standard worship headings and repeat marks', () => {
      expect(isSectionLabel('Verse 1')).toBe(true);
      expect(isSectionLabel('[Chorus]')).toBe(true);
      expect(isSectionLabel('Pre-chorus:')).toBe(true);
      expect(isSectionLabel('Bridge Solo:')).toBe(true);
      expect(isSectionLabel('(x2)')).toBe(true);
    });

    it('does not treat actual lyric lines as headings', () => {
      expect(isSectionLabel('You are the living Word')).toBe(false);
      expect(isSectionLabel('And we lift our hands in worship')).toBe(false);
      expect(isSectionLabel('')).toBe(false);
    });
  });

  describe('parseSongSections', () => {
    it('merges consecutive headings and strips ChordPro chords', () => {
      const raw = [
        'Bridge',
        'Solo:',
        '[G]You are [D/F#]worthy of my praise',
        '[Em]Forever [C]and ever'
      ].join('\n');

      const sections = parseSongSections(raw);
      expect(sections).toHaveLength(1);
      expect(sections[0].label).toBe('BRIDGE · SOLO');
      expect(sections[0].groups).toEqual([
        ['You are worthy of my praise', 'Forever and ever']
      ]);
    });
  });

  describe('lyricsToSlides', () => {
    it('shares 4 lines evenly as 2 + 2 so no line is orphaned', () => {
      const raw = ['Verse 1', 'Line one', 'Line two', 'Line three', 'Line four'].join('\n');
      const slides = lyricsToSlides(raw);
      expect(slides).toHaveLength(2);
      expect(slides[0].lines).toEqual(['Line one', 'Line two']);
      expect(slides[1].lines).toEqual(['Line three', 'Line four']);
      expect(slides[0].section).toBe('VERSE 1');
    });

    it('shares 5 lines as 3 + 2', () => {
      const raw = ['Chorus', 'A', 'B', 'C', 'D', 'E'].join('\n');
      const slides = lyricsToSlides(raw);
      expect(slides.map((s) => s.lines.length)).toEqual([3, 2]);
    });

    it('counts very long lines (55+ chars) as 2 rows so slides never overflow', () => {
      const longLine = 'This is a deliberately very long worship lyric line that exceeds fifty-five characters easily';
      const raw = [longLine, 'Short line two', 'Short line three'].join('\n');
      const slides = lyricsToSlides(raw);
      expect(slides).toHaveLength(2);
      expect(slides[0].lines).toEqual([longLine]);
      expect(slides[1].lines).toEqual(['Short line two', 'Short line three']);
    });
  });
});

import { describe, it, expect } from 'vitest';
import { matchBook, findScriptureRefs, parseRhapsodyText, splitIntoReadings, displayDateFor } from '../utils/rhapsodyImport';

describe('rhapsodyImport', () => {
  describe('matchBook', () => {
    it('matches exact and OCR-misread book names', () => {
      expect(matchBook('Psalm')).toBe('Psalms');
      expect(matchBook('1 Connthians')).toBe('1 Corinthians');
      expect(matchBook('Galatans')).toBe('Galatians');
    });

    it('never confuses numbered books', () => {
      expect(matchBook('1 Peter')).toBe('1 Peter');
      expect(matchBook('2 Peter')).toBe('2 Peter');
      expect(matchBook('ab')).toBeNull();
    });
  });

  describe('findScriptureRefs', () => {
    it('extracts unique scripture references in order', () => {
      const refs = findScriptureRefs('Read Romans 8:28 and John 3:16-17, then Romans 8:28 again.');
      expect(refs.map((r) => r.label)).toEqual(['Romans 8:28', 'John 3:16-17']);
    });
  });

  describe('parseRhapsodyText', () => {
    it('parses a standard Rhapsody page and repairs common OCR typos', () => {
      const sample = [
        'MONDAY 2',
        'WALKING IN THE LIGHT',
        '"For you were once darkness, but now you are light in the Lord." (Ephesians 5:8)',
        '',
        'Chnst 1s our light and our Spint is alive in Him.',
        '',
        'PRAYER',
        'Dear Father, thank you for your Word today.',
        '',
        'FURTHER STUDY',
        'John 8:12; 1 John 1:7',
        '',
        '1-YEAR BIBLE READING PLAN',
        'Matthew 5:1-20'
      ].join('\n');

      const [devotional] = parseRhapsodyText(sample, new Date('2026-11-02T12:00:00Z'));
      expect(devotional.topic).toBe('WALKING IN THE LIGHT');
      expect(devotional.themeVerse.reference).toBe('Ephesians 5:8');
      expect(devotional.paragraphs[0]).toContain('Christ is our light');
      expect(devotional.isPrayer).toBe(true);
      expect(devotional.confession).toContain('Dear Father');
      expect(devotional.furtherStudy).toEqual(['John 8:12', '1 John 1:7']);
      expect(devotional.oneYearPlan).toBe('Matthew 5:1-20');
      expect(devotional.missing).toEqual([]);
    });
  });

  describe('splitIntoReadings', () => {
    it('keeps short paragraphs intact and splits long paragraphs at sentence boundaries', () => {
      expect(splitIntoReadings('Short devotional thought.')).toEqual(['Short devotional thought.']);

      const longParagraph =
        'First sentence about walking in faith and victory every single day of your life. ' +
        'Second sentence explaining how the Word of God builds your spirit up with divine wisdom. ' +
        'Third sentence reminding the congregation to declare the Word boldly in every situation.';
      const readings = splitIntoReadings(longParagraph, 120);
      expect(readings.length).toBeGreaterThanOrEqual(2);
      expect(readings.every((r) => r.endsWith('.'))).toBe(true);
    });
  });

  describe('displayDateFor', () => {
    it('formats ISO dates as bold MONTH DAY+SUFFIX YEAR (e.g. NOVEMBER 30TH 2026)', () => {
      expect(displayDateFor('2026-11-30')).toBe('NOVEMBER 30TH 2026');
      expect(displayDateFor('2026-12-01')).toBe('DECEMBER 1ST 2026');
      expect(displayDateFor('2026-12-02')).toBe('DECEMBER 2ND 2026');
      expect(displayDateFor('2026-12-03')).toBe('DECEMBER 3RD 2026');
      expect(displayDateFor('2026-10-11')).toBe('OCTOBER 11TH 2026');
      expect(displayDateFor('2026-01-21')).toBe('JANUARY 21ST 2026');
    });
  });
});

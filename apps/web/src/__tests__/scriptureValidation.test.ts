import { describe, it, expect } from 'vitest';
import { isPlausibleVerse, isPlausibleChapter } from '../utils/scriptureValidation';

describe('scriptureValidation', () => {
  describe('isPlausibleVerse', () => {
    it('accepts normal scripture verses', () => {
      expect(isPlausibleVerse('For God so loved the world, that he gave his only begotten Son.')).toBe(true);
      expect(isPlausibleVerse('Jesus wept.')).toBe(true);
    });

    it('rejects empty, null, or whitespace-only values', () => {
      expect(isPlausibleVerse('')).toBe(false);
      expect(isPlausibleVerse('   ')).toBe(false);
      expect(isPlausibleVerse(null)).toBe(false);
      expect(isPlausibleVerse(undefined)).toBe(false);
    });

    it('rejects publisher notices, URLs, HTML tags, and bolls.life errors', () => {
      expect(isPlausibleVerse('This translation is copyright Biblica, Inc. All rights reserved.')).toBe(false);
      expect(isPlausibleVerse('Visit https://bolls.life for details')).toBe(false);
      expect(isPlausibleVerse('<p>Not a verse</p>')).toBe(false);
      expect(isPlausibleVerse('Read more at www.example.com')).toBe(false);
    });

    it('rejects absurdly long strings', () => {
      expect(isPlausibleVerse('a'.repeat(1501))).toBe(false);
      expect(isPlausibleVerse('a'.repeat(1500))).toBe(true);
    });
  });

  describe('isPlausibleChapter', () => {
    it('accepts a normal chapter with distinct verses', () => {
      const verses = [
        'In the beginning God created the heaven and the earth.',
        'And the earth was without form, and void.',
        'And God said, Let there be light: and there was light.',
        'And God saw the light, that it was good.'
      ];
      expect(isPlausibleChapter(verses)).toBe(true);
    });

    it('accepts genuine biblical refrains (e.g. Psalm 107)', () => {
      const refrain = 'Oh that men would praise the LORD for his goodness!';
      const verses = [
        'O give thanks unto the LORD, for he is good.',
        'Let the redeemed of the LORD say so.',
        'And gathered them out of the lands.',
        'They wandered in the wilderness.',
        'Hungry and thirsty, their soul fainted in them.',
        'Then they cried unto the LORD in their trouble.',
        'And he led them forth by the right way.',
        refrain,
        'For he satisfieth the longing soul.',
        'Such as sit in darkness.',
        refrain,
        'Fools because of their transgression are afflicted.',
        refrain
      ];
      expect(isPlausibleChapter(verses)).toBe(true);
    });

    it('rejects a chapter where one notice is repeated across most verses', () => {
      const notice = 'This version is temporarily unavailable.';
      expect(isPlausibleChapter([notice, notice, notice, notice, notice])).toBe(false);
    });

    it('rejects a chapter if any single verse fails validation', () => {
      expect(
        isPlausibleChapter([
          'In the beginning was the Word.',
          'All rights reserved by publisher.'
        ])
      ).toBe(false);
    });
  });
});

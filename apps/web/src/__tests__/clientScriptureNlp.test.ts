import { describe, it, expect } from 'vitest';
import {
  parseScriptureFromText,
  parseScriptureWithContext,
  detectTranslationSwitchIntent,
  detectRecallDirective
} from '../utils/clientScriptureNlp';

describe('clientScriptureNlp', () => {
  describe('parseScriptureFromText', () => {
    it('parses standard book chapter:verse references', () => {
      expect(parseScriptureFromText('Open your Bible to John 3:16')).toMatchObject({
        book: 'John',
        chapter: 3,
        startVerse: 16
      });
    });

    it('parses numbered books and spoken chapter/verse phrasing', () => {
      expect(parseScriptureFromText('Second Corinthians chapter 5 verse 17')).toMatchObject({
        book: '2 Corinthians',
        chapter: 5,
        startVerse: 17
      });
    });

    it('parses verse ranges', () => {
      expect(parseScriptureFromText('Romans 8:28-30')).toMatchObject({
        book: 'Romans',
        chapter: 8,
        startVerse: 28,
        endVerse: 30
      });
    });

    it('parses shorthand book prefixes like "2 cori 5 11" and "ephe 2 8"', () => {
      expect(parseScriptureFromText('2 cori 5 11')).toMatchObject({
        book: '2 Corinthians',
        chapter: 5,
        startVerse: 11
      });
      expect(parseScriptureFromText('2cori 5:11')).toMatchObject({
        book: '2 Corinthians',
        chapter: 5,
        startVerse: 11
      });
      expect(parseScriptureFromText('ephe 2 8')).toMatchObject({
        book: 'Ephesians',
        chapter: 2,
        startVerse: 8
      });
      expect(parseScriptureFromText('1 thes 5 17')).toMatchObject({
        book: '1 Thessalonians',
        chapter: 5,
        startVerse: 17
      });
    });

    it('matches spoken translation names longest-first without false positives', () => {
      expect(parseScriptureFromText('John 3:16 in New King James')).toMatchObject({
        book: 'John',
        chapter: 3,
        startVerse: 16,
        translation: 'NKJV'
      });

      // "example" contains "amp" — must NOT trigger AMP
      const result = parseScriptureFromText('For example, John 3:16');
      expect(result?.translation).toBeUndefined();
    });
  });

  describe('parseScriptureWithContext', () => {
    it('arms context when a book is spoken alone and resolves follow-up numbers', () => {
      const step1 = parseScriptureWithContext('Turn to the book of Romans', null, false);
      expect(step1.scripture).toBeNull();
      expect(step1.nextContext?.book).toBe('Romans');

      const step2 = parseScriptureWithContext('chapter 8 verse 28', step1.nextContext, false);
      expect(step2.scripture).toMatchObject({
        book: 'Romans',
        chapter: 8,
        startVerse: 28
      });
      expect(step2.nextContext).toBeNull();
    });

    it('drops expired armed context after TTL', () => {
      const stale = { book: 'Romans', timestamp: Date.now() - 20_000 };
      const res = parseScriptureWithContext('chapter 8 verse 1', stale, false);
      expect(res.scripture).toBeNull();
      expect(res.nextContext).toBeNull();
    });
  });

  describe('detectTranslationSwitchIntent', () => {
    it('detects explicit translation switch commands', () => {
      expect(detectTranslationSwitchIntent('give me that in amplified')).toBe('AMP');
      expect(detectTranslationSwitchIntent('read it in the message')).toBe('MSG');
      expect(detectTranslationSwitchIntent('switch to new king james')).toBe('NKJV');
      expect(detectTranslationSwitchIntent('put it in yoruba')).toBe('YOR');
      expect(detectTranslationSwitchIntent('give it to me in NIV')).toBe('NIV');
    });

    it('ignores ordinary speech without a switching phrase or translation', () => {
      expect(detectTranslationSwitchIntent('the message of the cross is power')).toBeNull();
      expect(detectTranslationSwitchIntent('for example we saw him')).toBeNull();
    });
  });

  describe('detectRecallDirective', () => {
    it('recognizes pastor recall directives', () => {
      expect(detectRecallDirective('bring that scripture back')).toBe(true);
      expect(detectRecallDirective('put it back on screen')).toBe(true);
      expect(detectRecallDirective('show that verse again')).toBe(true);
    });

    it('ignores unrelated sentences', () => {
      expect(detectRecallDirective('God is good all the time')).toBe(false);
    });
  });
});

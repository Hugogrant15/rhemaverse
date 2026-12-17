import { describe, it, expect } from 'vitest';
import { BIBLE_KEYTERMS, buildDeepgramListenUrl } from '../services/deepgramClient';
import { collectLocalStorageForBackup, parseChurchBackup } from '../utils/churchBackup';
import {
  DEEPGRAM_NOVA3_USD_PER_MIN,
  computeDeepgramUsageSummary,
  formatDurationShort,
  recordDeepgramSeconds,
  syncDeepgramBalance
} from '../utils/deepgramUsage';

function createMemoryStorage(initial: Array<[string, string]> = []): Storage {
  const map = new Map<string, string>(initial);
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    clear() {
      map.clear();
    }
  } as unknown as Storage;
}

describe('Deepgram Nova-3 client & Full Church Backup', () => {
  it('builds a Nova-3 streaming WebSocket URL with Bible keyterm boosting', () => {
    const url = buildDeepgramListenUrl('en-NG', 48000);
    const parsed = new URL(url);
    expect(parsed.protocol).toBe('wss:');
    expect(parsed.hostname).toBe('api.deepgram.com');
    expect(parsed.searchParams.get('model')).toBe('nova-3');
    expect(parsed.searchParams.get('language')).toBe('en');
    expect(parsed.searchParams.get('encoding')).toBe('linear16');
    expect(parsed.searchParams.get('sample_rate')).toBe('48000');

    const keyterms = parsed.searchParams.getAll('keyterm');
    expect(keyterms).toEqual(expect.arrayContaining(['Corinthians', 'Thessalonians', 'Habakkuk', 'Revelation']));
    expect(keyterms.length).toBe(BIBLE_KEYTERMS.length);
  });

  it('collects only non-secret RhemaVerse settings for backup', () => {
    const mockStorage = createMemoryStorage([
      ['rhemaverse_state', '{"serviceName":"Sunday"}'],
      ['rhemaverse_announcements', '[{"id":"a1"}]'],
      ['rv_speech_lang', 'en-NG'],
      ['rv_deepgram_api_key', 'dg_secret_123'],
      ['rv_bible_web_NLT_John_3', '["cached"]'],
      ['unrelated_key', 'ignored']
    ]);

    const collected = collectLocalStorageForBackup(mockStorage);
    expect(Object.keys(collected).sort()).toEqual(['rhemaverse_announcements', 'rhemaverse_state', 'rv_speech_lang']);
    expect(collected.rv_deepgram_api_key).toBeUndefined();
  });

  it('validates church backup files and strips any secret or unrelated keys on import', () => {
    const raw = JSON.stringify({
      app: 'RhemaVerse',
      kind: 'church-backup',
      version: 1,
      savedAt: '2026-12-16T12:00:00Z',
      songs: [
        {
          id: 's1',
          title: 'What a Privilege',
          artist: 'LoveWorld Singers',
          slides: [{ id: 'sl1', section: 'Chorus', lines: ['What a privilege'] }]
        }
      ],
      storage: {
        rhemaverse_announcements: '[]',
        rv_deepgram_api_key: 'should_never_import',
        other_random: 'drop'
      }
    });

    const parsed = parseChurchBackup(raw);
    expect(parsed.songs).toHaveLength(1);
    expect(parsed.songs[0].title).toBe('What a Privilege');
    expect(parsed.storage).toEqual({ rhemaverse_announcements: '[]' });

    expect(() => parseChurchBackup('{"wrong":true}')).toThrow(/Full Church Backup/i);
    expect(() => parseChurchBackup('not-json')).toThrow(/not valid JSON/i);
  });

  it('tracks Deepgram streaming seconds, rolls over daily counter, and syncs balances', () => {
    const store = createMemoryStorage();
    const day1 = new Date(2026, 11, 17, 10, 0, 0);
    const day2 = new Date(2026, 11, 18, 10, 0, 0);

    // Record 10 minutes (split into two 300s chunks, since single tick cap is 300s)
    recordDeepgramSeconds(300, store, day1);
    const after10m = recordDeepgramSeconds(300, store, day1);
    const summary1 = computeDeepgramUsageSummary(after10m);

    expect(summary1.spentSinceBaseUsd).toBeCloseTo(10 * DEEPGRAM_NOVA3_USD_PER_MIN, 6);
    expect(summary1.todaySpentUsd).toBeCloseTo(10 * DEEPGRAM_NOVA3_USD_PER_MIN, 6);
    expect(summary1.estimatedRemainingUsd).toBeCloseTo(200 - 10 * DEEPGRAM_NOVA3_USD_PER_MIN, 6);
    expect(summary1.isLowCredit).toBe(false);

    // Day 2 resets todaySeconds while preserving cumulative balance usage
    const afterDay2 = recordDeepgramSeconds(60, store, day2);
    expect(afterDay2.todaySeconds).toBe(60);
    expect(afterDay2.secondsSinceBase).toBe(660);
    expect(afterDay2.totalSecondsAllTime).toBe(660);

    // Syncing below $20 flags low credit
    const syncedLow = syncDeepgramBalance(18.5, store, day2);
    const lowSummary = computeDeepgramUsageSummary(syncedLow);
    expect(lowSummary.estimatedRemainingUsd).toBeCloseTo(18.5, 4);
    expect(lowSummary.isLowCredit).toBe(true);
    expect(lowSummary.totalHoursAllTime).toBeCloseTo(660 / 3600, 4);

    expect(formatDurationShort(42)).toBe('42s');
    expect(formatDurationShort(125)).toBe('2m');
    expect(formatDurationShort(5100)).toBe('1h 25m');
  });
});

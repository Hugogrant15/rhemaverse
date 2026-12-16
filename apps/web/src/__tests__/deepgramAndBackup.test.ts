import { describe, it, expect } from 'vitest';
import { BIBLE_KEYTERMS, buildDeepgramListenUrl } from '../services/deepgramClient';
import { collectLocalStorageForBackup, parseChurchBackup } from '../utils/churchBackup';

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
    const map = new Map<string, string>([
      ['rhemaverse_state', '{"serviceName":"Sunday"}'],
      ['rhemaverse_announcements', '[{"id":"a1"}]'],
      ['rv_speech_lang', 'en-NG'],
      ['rv_deepgram_api_key', 'dg_secret_123'],
      ['rv_bible_web_NLT_John_3', '["cached"]'],
      ['unrelated_key', 'ignored']
    ]);
    const mockStorage = {
      get length() {
        return map.size;
      },
      key(index: number) {
        return Array.from(map.keys())[index] ?? null;
      },
      getItem(key: string) {
        return map.get(key) ?? null;
      },
      setItem() {},
      removeItem() {},
      clear() {}
    } as unknown as Storage;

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
});

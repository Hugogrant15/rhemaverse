import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);
const updaterPath = path.resolve(process.cwd(), '../desktop/src/updater.cjs');
const { parseLatestYml, compareSemver, isNewerVersion } = require(updaterPath) as {
  parseLatestYml: (yml: string) => {
    version: string;
    path: string;
    sha512: string;
    size?: number;
    releaseDate: string | null;
  } | null;
  compareSemver: (a: string, b: string) => number;
  isNewerVersion: (remote: string, current: string) => boolean;
};

describe('Desktop GitHub Auto-Updater helpers', () => {
  it('parses electron-builder latest.yml metadata accurately', () => {
    const sampleYml = [
      'version: 1.0.2',
      'files:',
      '  - url: RhemaVerse-Setup-1.0.2.exe',
      '    sha512: abc123==',
      '    size: 145280000',
      'path: RhemaVerse-Setup-1.0.2.exe',
      'sha512: abc123==',
      "releaseDate: '2026-12-17T12:00:00.000Z'"
    ].join('\r\n');

    const parsed = parseLatestYml(sampleYml);
    expect(parsed).toEqual({
      version: '1.0.2',
      path: 'RhemaVerse-Setup-1.0.2.exe',
      sha512: 'abc123==',
      size: 145280000,
      releaseDate: '2026-12-17T12:00:00.000Z'
    });
    expect(parseLatestYml('')).toBeNull();
  });

  it('compares semantic versions properly', () => {
    expect(compareSemver('1.0.2', '1.0.1')).toBe(1);
    expect(compareSemver('v1.1.0', '1.0.9')).toBe(1);
    expect(compareSemver('1.0.1', '1.0.1')).toBe(0);
    expect(compareSemver('1.0.0', '1.0.1')).toBe(-1);

    expect(isNewerVersion('1.0.2', '1.0.1')).toBe(true);
    expect(isNewerVersion('1.0.1', '1.0.1')).toBe(false);
    expect(isNewerVersion('1.0.0', '1.0.1')).toBe(false);
  });
});

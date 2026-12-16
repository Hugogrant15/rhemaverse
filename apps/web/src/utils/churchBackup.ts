import { SongItem } from '../data/songsData';
import { normalizeSong } from './songText';
import { loadSongLibrary, putSongs } from '../services/songLibrary';

export interface ChurchBackupFile {
  app: 'RhemaVerse';
  kind: 'church-backup';
  version: 1;
  savedAt: string;
  songs: SongItem[];
  storage: Record<string, string>;
}

const EXCLUDED_KEYS = new Set(['rv_deepgram_api_key']);

function isExcludedKey(key: string): boolean {
  return EXCLUDED_KEYS.has(key) || key.startsWith('rv_bible_web_');
}

function isIncludedKey(key: string): boolean {
  return (key.startsWith('rhemaverse_') || key.startsWith('rv_')) && !isExcludedKey(key);
}

/** Collects all RhemaVerse localStorage settings, songs/rhapsody/announcements/offering/framing (excluding secrets & web Bible cache). */
export function collectLocalStorageForBackup(storage: Storage | undefined = typeof localStorage !== 'undefined' ? localStorage : undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!storage) return out;
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key || !isIncludedKey(key)) continue;
    const val = storage.getItem(key);
    if (val !== null) out[key] = val;
  }
  return out;
}

/** Builds the complete backup payload (all Songs from IndexedDB + all RhemaVerse settings/decks). */
export async function buildFullChurchBackup(): Promise<ChurchBackupFile> {
  const songs = await loadSongLibrary();
  const storage = collectLocalStorageForBackup();
  return {
    app: 'RhemaVerse',
    kind: 'church-backup',
    version: 1,
    savedAt: new Date().toISOString(),
    songs,
    storage
  };
}

/** Downloads a single `.json` backup file carrying all songs, announcements, prayers, giving accounts, Rhapsody & settings. */
export async function exportFullChurchBackup(): Promise<{ songCount: number; keyCount: number }> {
  const backup = await buildFullChurchBackup();
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `rhemaverse-church-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { songCount: backup.songs.length, keyCount: Object.keys(backup.storage).length };
}

function isSongRecord(x: unknown): x is SongItem {
  const s = x as SongItem;
  return Boolean(s && typeof s.id === 'string' && typeof s.title === 'string' && Array.isArray(s.slides));
}

/** Validates and sanitizes a full church backup JSON string (never imports excluded secret keys). */
export function parseChurchBackup(rawText: string): ChurchBackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('This file is not valid JSON — please pick a RhemaVerse church backup (.json) file.');
  }

  const obj = parsed as Partial<ChurchBackupFile>;
  if (!obj || obj.app !== 'RhemaVerse' || obj.kind !== 'church-backup' || !Array.isArray(obj.songs) || !obj.storage || typeof obj.storage !== 'object') {
    throw new Error('This file is not a RhemaVerse Full Church Backup.');
  }

  const songs = obj.songs.filter(isSongRecord).map((s) => normalizeSong({ ...s, artist: s.artist ?? '' }));
  const safeStorage: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj.storage)) {
    if (typeof k === 'string' && typeof v === 'string' && isIncludedKey(k)) {
      safeStorage[k] = v;
    }
  }

  return {
    app: 'RhemaVerse',
    kind: 'church-backup',
    version: 1,
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
    songs,
    storage: safeStorage
  };
}

/** Restores songs into IndexedDB and church settings/decks into localStorage. */
export async function restoreFullChurchBackup(backup: ChurchBackupFile): Promise<{ songCount: number; keyCount: number }> {
  if (backup.songs.length > 0) {
    await putSongs(backup.songs);
  }
  const entries = Object.entries(backup.storage);
  if (typeof localStorage !== 'undefined') {
    for (const [key, val] of entries) {
      if (isIncludedKey(key)) {
        localStorage.setItem(key, val);
      }
    }
  }
  return { songCount: backup.songs.length, keyCount: entries.length };
}

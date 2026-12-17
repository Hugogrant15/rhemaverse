import { SongItem } from '../data/songsData';
import { normalizeSong } from './songText';
import { loadSongLibrary, putSongs } from '../services/songLibrary';
import { MEDIA_SERVER_ORIGIN, isMediaServerOnline, notifyLibraryChanged } from '../services/mediaServer';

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

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads a single `.zip` backup carrying ALL songs, decks, settings AND uploaded videos/fliers/audio
 * (falls back to `.json` if the local media server is offline).
 */
export async function exportFullChurchBackup(): Promise<{
  songCount: number;
  keyCount: number;
  includesMedia: boolean;
  format: 'zip' | 'json';
}> {
  const backup = await buildFullChurchBackup();
  const dateStr = new Date().toISOString().slice(0, 10);

  if (await isMediaServerOnline()) {
    const res = await fetch(`${MEDIA_SERVER_ORIGIN}/api/backup/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ churchBackup: backup })
    });
    if (!res.ok) {
      throw new Error(`Could not create backup archive (${res.status})`);
    }
    const zipBlob = await res.blob();
    triggerBrowserDownload(zipBlob, `rhemaverse-full-backup-${dateStr}.zip`);
    return {
      songCount: backup.songs.length,
      keyCount: Object.keys(backup.storage).length,
      includesMedia: true,
      format: 'zip'
    };
  }

  triggerBrowserDownload(
    new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
    `rhemaverse-church-backup-${dateStr}.json`
  );
  return {
    songCount: backup.songs.length,
    keyCount: Object.keys(backup.storage).length,
    includesMedia: false,
    format: 'json'
  };
}

/** Downloads a `.zip` containing only the server media library (videos, fliers & audio). */
export async function exportMediaOnlyBackup(): Promise<void> {
  if (!(await isMediaServerOnline())) {
    throw new Error('Media server is offline — start RhemaVerse Desktop or the media server first.');
  }
  const res = await fetch(`${MEDIA_SERVER_ORIGIN}/api/media/backup`);
  if (!res.ok) {
    throw new Error(`Could not create media backup (${res.status})`);
  }
  const blob = await res.blob();
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerBrowserDownload(blob, `rhemaverse-media-backup-${dateStr}.zip`);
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
    throw new Error('This file is not valid JSON — please pick a RhemaVerse church backup (.zip or .json) file.');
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

/** Restores either a unified `.zip` archive (church data + media or media-only) or a legacy `.json` church backup. */
export async function restoreBackupArchive(file: File): Promise<{
  songCount: number;
  keyCount: number;
  mediaCount: number;
  hadChurchData: boolean;
}> {
  const isZip = file.name.toLowerCase().endsWith('.zip') || file.type.includes('zip');
  if (!isZip) {
    const parsed = parseChurchBackup(await file.text());
    const { songCount, keyCount } = await restoreFullChurchBackup(parsed);
    return { songCount, keyCount, mediaCount: 0, hadChurchData: true };
  }

  const res = await fetch(`${MEDIA_SERVER_ORIGIN}/api/backup/restore`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/zip' },
    body: file
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || `Restore failed (${res.status})`);
  }

  const payload = (await res.json()) as {
    restoredMediaCount?: number;
    churchBackup?: unknown;
  };
  const mediaCount = typeof payload.restoredMediaCount === 'number' ? payload.restoredMediaCount : 0;

  let songCount = 0;
  let keyCount = 0;
  let hadChurchData = false;
  if (payload.churchBackup && typeof payload.churchBackup === 'object') {
    const validated = parseChurchBackup(JSON.stringify(payload.churchBackup));
    const counts = await restoreFullChurchBackup(validated);
    songCount = counts.songCount;
    keyCount = counts.keyCount;
    hadChurchData = true;
  }

  if (mediaCount > 0) {
    notifyLibraryChanged('video');
    notifyLibraryChanged('image');
    notifyLibraryChanged('audio');
  }

  return { songCount, keyCount, mediaCount, hadChurchData };
}

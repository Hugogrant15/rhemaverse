// The worship song library, kept in IndexedDB — localStorage (about 5 MB, shared with everything else)
// fills up after a few thousand songs and then quietly stops saving. Songs saved in localStorage by
// earlier versions are moved across once, on first open. A backup file carries the whole library
// to another computer or back after a browser reset.

import { SAMPLE_SONGS, SongItem } from '../data/songsData';
import { normalizeSong, songFromDocumentText } from '../utils/songText';
import { readTextFromFile, ReadProgress } from './documentText';

/** A song file (PDF, photo, text, ChordPro) → title, artist, lyrics. PDFs and photos are read offline. */
export async function readSongFile(file: File, onProgress?: ReadProgress): Promise<{ title: string; artist: string; lyrics: string }> {
  const isDocument = file.type === 'application/pdf' || file.type.startsWith('image/') || /\.(pdf|png|jpe?g|webp)$/i.test(file.name);
  const text = isDocument ? await readTextFromFile(file, onProgress) : await file.text();
  return songFromDocumentText(text, file.name);
}

const DB_NAME = 'rhemaverse_songs_db';
const STORE = 'songs';
const MOVED_FLAG = 'rhemaverse_songs_in_db';
const OLD_KEYS = ['rhemaverse_worship_songs_library', 'rhemaverse_custom_songs'];

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('This browser cannot store a song library'));
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('The song library is busy in another RhemaVerse window. Close it and retry.'));
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return getDB().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const request = op(t.objectStore(STORE));
        t.oncomplete = () => resolve(request ? request.result : undefined);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('Saving the song library was interrupted'));
      })
  );
}

function readOldSongs(): SongItem[] {
  for (const key of OLD_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) {
        // The old "custom songs" key only held additions to the built-in samples
        return key === 'rhemaverse_custom_songs' ? [...SAMPLE_SONGS, ...(parsed as SongItem[])] : (parsed as SongItem[]);
      }
    } catch {
      // unreadable: try the next key
    }
  }
  return SAMPLE_SONGS;
}

/** Every song in the library (moved across from the old storage the first time). */
export async function loadSongLibrary(): Promise<SongItem[]> {
  const rows = ((await tx<SongItem[]>('readonly', (s) => s.getAll())) ?? []) as SongItem[];
  let moved = false;
  try {
    moved = localStorage.getItem(MOVED_FLAG) === '1';
  } catch {
    // treat as not moved
  }
  if (rows.length || moved) return rows.map(normalizeSong);

  const initial = readOldSongs().filter(isSong).map(normalizeSong);
  await putSongs(initial);
  try {
    localStorage.setItem(MOVED_FLAG, '1');
    // Free the small store for everything else — the songs are safely in the database now
    OLD_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // the flag failing only means the move is checked again next time
  }
  return initial;
}

export async function putSongs(songs: SongItem[]): Promise<void> {
  if (!songs.length) return;
  await tx('readwrite', (s) => {
    for (const song of songs) s.put(song);
  });
}

export async function deleteSongFromLibrary(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
}

// ---------- backup ----------

interface LibraryBackup {
  app: 'RhemaVerse';
  kind: 'songs';
  savedAt: string;
  songs: SongItem[];
}

function isSong(x: unknown): x is SongItem {
  const s = x as SongItem;
  return Boolean(s && typeof s.id === 'string' && typeof s.title === 'string' && Array.isArray(s.slides));
}

/** Downloads the whole library as one file. */
export function downloadLibraryBackup(songs: SongItem[]): void {
  const backup: LibraryBackup = { app: 'RhemaVerse', kind: 'songs', savedAt: new Date().toISOString(), songs };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `rhemaverse-songs-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The songs in a backup file; throws a plain-language error for anything else. */
export function readLibraryBackup(text: string): SongItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This file is not a RhemaVerse song backup.');
  }
  const list = Array.isArray(parsed) ? parsed : (parsed as Partial<LibraryBackup>)?.songs;
  const songs = Array.isArray(list) ? list.filter(isSong) : [];
  if (!songs.length) throw new Error('No songs were found in this file.');
  return songs.map((s) => normalizeSong({ ...s, artist: s.artist ?? '' }));
}

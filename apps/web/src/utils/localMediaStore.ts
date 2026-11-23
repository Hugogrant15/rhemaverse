// Browser-only media store (IndexedDB) — the fallback when the media server isn't running.
// Videos and cover fliers share ONE database. Earlier code opened it at two different fixed
// versions, which left browsers stuck at v2 (every read/save failed with VersionError) or at v1
// without the videos store (NotFoundError). This module never pins a version: it opens whatever
// exists and adds any missing store, which also repairs browsers already in either broken state.

export type MediaKind = 'video' | 'image';

const DB_NAME = 'rhemaverse_media_db';
const STORES: Record<MediaKind, string> = {
  video: 'uploaded_videos',
  image: 'uploaded_covers'
};

// Local uploads keep their historic id prefixes so existing libraries still resolve
const LOCAL_ID_PREFIX: Record<MediaKind, string> = {
  video: 'vid-upload-',
  image: 'cover-upload-'
};

export function isLocalMediaId(kind: MediaKind, id: string | null | undefined): boolean {
  return Boolean(id && id.startsWith(LOCAL_ID_PREFIX[kind]));
}

export function newLocalMediaId(kind: MediaKind): string {
  return `${LOCAL_ID_PREFIX[kind]}${Date.now()}`;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openAt(version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = version === undefined ? indexedDB.open(DB_NAME) : indexedDB.open(DB_NAME, version);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of Object.values(STORES)) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Media storage is busy in another RhemaVerse window. Close other windows and retry.'));
  });
}

async function openDB(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') throw new Error('This browser does not support local media storage');

  let db = await openAt();
  const missing = Object.values(STORES).some((store) => !db.objectStoreNames.contains(store));
  if (missing) {
    const nextVersion = db.version + 1;
    db.close();
    db = await openAt(nextVersion);
  }
  // Let another window upgrade the schema instead of blocking it forever
  db.onversionchange = () => {
    db.close();
    dbPromise = null;
  };
  return db;
}

function getDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDB().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function run<T>(kind: MediaKind, mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return getDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORES[kind], mode);
        const request = op(tx.objectStore(STORES[kind]));
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Media storage transaction was aborted'));
      })
  );
}

/** Saves the file. Rejects on failure (e.g. QuotaExceededError) — callers must surface it. */
export async function saveLocalMedia(kind: MediaKind, id: string, file: Blob): Promise<void> {
  await run(kind, 'readwrite', (store) => store.put({ id, blob: file }));
}

export async function getLocalMedia(kind: MediaKind, id: string): Promise<Blob | null> {
  const row = await run<{ id: string; blob: Blob } | undefined>(kind, 'readonly', (store) => store.get(id));
  return row?.blob ?? null;
}

export async function deleteLocalMedia(kind: MediaKind, id: string): Promise<void> {
  await run(kind, 'readwrite', (store) => store.delete(id));
}

/** Asks the browser not to evict our media under storage pressure. Safe to call repeatedly. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

/** Free space the browser will let us use, or null when the browser can't tell. */
export async function availableStorageBytes(): Promise<number | null> {
  try {
    if (!navigator.storage?.estimate) return null;
    const { quota, usage } = await navigator.storage.estimate();
    if (quota === undefined || usage === undefined) return null;
    return Math.max(0, quota - usage);
  } catch {
    return null;
  }
}

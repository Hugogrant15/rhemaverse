import { promises as fs } from 'fs';
import path from 'path';

export type MediaKind = 'video' | 'image' | 'audio';

export interface MediaRecord {
  id: string;
  kind: MediaKind;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

// Media lives on the media PC's own disk so playback never depends on the internet.
// Layout: <MEDIA_DIR>/files/<id>.<ext> + <MEDIA_DIR>/library.json (the catalogue).
const MEDIA_DIR = path.resolve(process.env.MEDIA_DIR || path.join(process.cwd(), 'media'));
export const FILES_DIR = path.join(MEDIA_DIR, 'files');
const LIBRARY_FILE = path.join(MEDIA_DIR, 'library.json');

let records: MediaRecord[] | null = null;
let lastLoadedMtimeMs: number | null = null;
// Serialises catalogue writes so two quick uploads can't interleave and drop an entry
let writeQueue: Promise<void> = Promise.resolve();

export async function ensureMediaDirs(): Promise<void> {
  await fs.mkdir(FILES_DIR, { recursive: true });
}

async function load(): Promise<MediaRecord[]> {
  try {
    const stat = await fs.stat(LIBRARY_FILE);
    if (records !== null && stat.mtimeMs === lastLoadedMtimeMs) {
      return records;
    }
    const raw = await fs.readFile(LIBRARY_FILE, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    records = Array.isArray(parsed) ? (parsed as MediaRecord[]) : [];
    lastLoadedMtimeMs = stat.mtimeMs;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[media] library.json unreadable, starting empty:', err);
    }
    records = [];
    lastLoadedMtimeMs = null;
  }
  return records;
}

function persist(next: MediaRecord[]): Promise<void> {
  records = next;
  writeQueue = writeQueue.then(async () => {
    await ensureMediaDirs();
    // Write-then-rename so a crash mid-write never leaves a truncated catalogue
    const tmp = `${LIBRARY_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(next, null, 2), 'utf8');
    await fs.rename(tmp, LIBRARY_FILE);
    try {
      const stat = await fs.stat(LIBRARY_FILE);
      lastLoadedMtimeMs = stat.mtimeMs;
    } catch {
      lastLoadedMtimeMs = null;
    }
  });
  return writeQueue;
}

export async function listMedia(kind?: MediaKind): Promise<MediaRecord[]> {
  const all = await load();
  return kind ? all.filter((r) => r.kind === kind) : all;
}

export async function addMedia(record: MediaRecord): Promise<void> {
  const all = await load();
  await persist([record, ...all]);
}

export async function removeMedia(id: string): Promise<MediaRecord | null> {
  const all = await load();
  const target = all.find((r) => r.id === id);
  if (!target) return null;
  await persist(all.filter((r) => r.id !== id));
  await fs.rm(path.join(FILES_DIR, target.fileName), { force: true });
  return target;
}

export async function mergeMediaRecords(incoming: MediaRecord[]): Promise<number> {
  if (incoming.length === 0) return 0;
  const existing = await load();
  const byId = new Map<string, MediaRecord>();
  for (const r of existing) {
    byId.set(r.id, r);
  }
  let addedOrUpdated = 0;
  for (const r of incoming) {
    byId.set(r.id, r);
    addedOrUpdated += 1;
  }
  const merged = Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  await persist(merged);
  return addedOrUpdated;
}

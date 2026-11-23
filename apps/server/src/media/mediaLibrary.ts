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
// Serialises catalogue writes so two quick uploads can't interleave and drop an entry
let writeQueue: Promise<void> = Promise.resolve();

export async function ensureMediaDirs(): Promise<void> {
  await fs.mkdir(FILES_DIR, { recursive: true });
}

async function load(): Promise<MediaRecord[]> {
  if (records) return records;
  try {
    const raw = await fs.readFile(LIBRARY_FILE, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    records = Array.isArray(parsed) ? (parsed as MediaRecord[]) : [];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[media] library.json unreadable, starting empty:', err);
    }
    records = [];
  }
  return records;
}

function persist(next: MediaRecord[]): Promise<void> {
  records = next;
  writeQueue = writeQueue.then(async () => {
    // Write-then-rename so a crash mid-write never leaves a truncated catalogue
    const tmp = `${LIBRARY_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(next, null, 2), 'utf8');
    await fs.rename(tmp, LIBRARY_FILE);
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

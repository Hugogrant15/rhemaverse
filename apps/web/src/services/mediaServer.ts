import type { MediaKind } from '../utils/localMediaStore';

/** Kinds the media server stores. Audio clips live only on the server (this browser's storage has no audio table). */
export type ServerMediaKind = MediaKind | 'audio';

// The media server is apps/server on the media PC. Every screen loads the web app from that PC,
// so the page's own hostname reaches it from the projector, a second laptop or a TV alike.
const SERVER_ORIGIN =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname || 'localhost'}:8080`
    : 'http://localhost:8080';
export const MEDIA_SERVER_ORIGIN = SERVER_ORIGIN;

export interface ServerMediaRecord {
  id: string;
  kind: ServerMediaKind;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

/** Library items store the server path (`/media/<file>`); the origin is applied at play time. */
export function serverMediaPath(record: ServerMediaRecord): string {
  return `/media/${record.fileName}`;
}

export function isServerMediaPath(url: string | null | undefined): boolean {
  return Boolean(url && url.startsWith('/media/'));
}

export function serverMediaUrl(path: string): string {
  return `${SERVER_ORIGIN}${path}`;
}

async function readError(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') return body.error;
  } catch {}
  return `Media server error (${res.status})`;
}

export async function isMediaServerOnline(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(`${SERVER_ORIGIN}/health`, { signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function listServerMedia(kind: ServerMediaKind): Promise<ServerMediaRecord[]> {
  const res = await fetch(`${SERVER_ORIGIN}/api/media?kind=${kind}`);
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

/** Streams the file to the media PC's disk. XHR (not fetch) so the operator sees upload progress. */
export function uploadToMediaServer(
  file: File,
  meta: { title: string; category: string },
  onProgress: (fraction: number) => void
): Promise<ServerMediaRecord> {
  return new Promise((resolve, reject) => {
    const query = new URLSearchParams({ title: meta.title, category: meta.category });
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SERVER_ORIGIN}/api/media?${query}`);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status === 201 && body) {
        resolve(body as ServerMediaRecord);
        return;
      }
      const error = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Upload failed (${xhr.status})`;
      reject(new Error(error));
    };
    xhr.onerror = () => reject(new Error('Lost connection to the media server during upload'));
    xhr.send(file);
  });
}

// Tells other RhemaVerse windows on this computer that the library changed, so they refresh at once.
// Consoles on other devices pick the change up on their next status poll.
const LIBRARY_CHANNEL = 'rhemaverse_media_library';

export function notifyLibraryChanged(kind: ServerMediaKind): void {
  try {
    const channel = new BroadcastChannel(LIBRARY_CHANNEL);
    channel.postMessage({ kind });
    channel.close();
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent('rhemaverse-media-changed', { detail: kind }));
  } catch {}
}

export function subscribeToLibraryChanges(onChange: (kind: ServerMediaKind) => void): () => void {
  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(LIBRARY_CHANNEL);
    channel.onmessage = (e: MessageEvent<{ kind: ServerMediaKind }>) => onChange(e.data.kind);
  } catch {
    channel = null;
  }
  const onLocal = (e: Event) => {
    const kind = (e as CustomEvent<ServerMediaKind>).detail;
    if (kind) onChange(kind);
  };
  try {
    window.addEventListener('rhemaverse-media-changed', onLocal);
  } catch {}
  return () => {
    try {
      channel?.close();
    } catch {}
    try {
      window.removeEventListener('rhemaverse-media-changed', onLocal);
    } catch {}
  };
}

export async function deleteServerMedia(id: string): Promise<void> {
  const res = await fetch(`${SERVER_ORIGIN}/api/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
  // 404 = already gone, which is the outcome the operator wanted
  if (!res.ok && res.status !== 404) throw new Error(await readError(res));
}

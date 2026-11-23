import {
  MediaKind,
  availableStorageBytes,
  deleteLocalMedia,
  isLocalMediaId,
  newLocalMediaId,
  requestPersistentStorage,
  saveLocalMedia
} from '../utils/localMediaStore';
import { ServerMediaKind, ServerMediaRecord, deleteServerMedia, isMediaServerOnline, notifyLibraryChanged, uploadToMediaServer } from './mediaServer';

export type UploadOutcome = (
  | { where: 'server'; record: ServerMediaRecord }
  | { where: 'local'; id: string }
) & { warning?: string };

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
}

const PROBE_TIMEOUT_MS = 10000;
// Fliers narrower than this look soft when stretched across a projector
const MIN_SHARP_FLIER_WIDTH = 1280;

/**
 * Asks this browser to decode the first frame before anything is stored. Catches files the picker
 * accepts but Chrome can't play (e.g. ProRes .mov, some iPhone HEVC) — which used to show as black.
 */
function probeVideo(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    const done = (error?: Error) => {
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      if (error) reject(error);
      else resolve();
    };
    const unplayable = new Error(
      "This video's format can't be played in the browser. Export it as MP4 (H.264 video, AAC audio) and upload it again."
    );
    const timer = setTimeout(() => done(unplayable), PROBE_TIMEOUT_MS);
    video.onloadeddata = () => done(video.videoWidth > 0 ? undefined : unplayable);
    video.onerror = () => done(unplayable);
    video.src = url;
  });
}

/** Same idea for audio clips: Chrome must be able to decode it, and it must have a length. */
function probeAudio(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    const done = (error?: Error) => {
      clearTimeout(timer);
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
      if (error) reject(error);
      else resolve();
    };
    const unplayable = new Error("This audio file can't be played in the browser. Save it as MP3 and upload it again.");
    const timer = setTimeout(() => done(unplayable), PROBE_TIMEOUT_MS);
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) && audio.duration > 0 ? undefined : unplayable);
    audio.onerror = () => done(unplayable);
    audio.src = url;
  });
}

function probeImageWidth(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img.naturalWidth);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Saves an uploaded file: to the media server when it is running (every screen can then play it),
 * otherwise to this browser's storage. Throws with an operator-readable message when nothing was saved.
 */
export async function uploadMedia(
  kind: ServerMediaKind,
  file: File,
  meta: { title: string; category: string },
  onProgress: (fraction: number) => void
): Promise<UploadOutcome> {
  let warning: string | undefined;
  if (kind === 'audio') {
    await probeAudio(file);
    // Audio is kept on the media server only (so every console and the sound desk feed can reach it)
    if (!(await isMediaServerOnline())) throw new Error('Start the RhemaVerse media server to add audio clips.');
    const record = await uploadToMediaServer(file, meta, onProgress);
    notifyLibraryChanged('audio');
    return { where: 'server', record };
  }
  if (kind === 'video') {
    await probeVideo(file);
  } else {
    const width = await probeImageWidth(file);
    if (width === null) throw new Error('This image could not be opened. Try saving it as JPG or PNG.');
    if (width < MIN_SHARP_FLIER_WIDTH) {
      warning = `This flier is only ${width}px wide and will look soft on the projector. A 1920px-wide version is recommended.`;
    }
  }

  if (await isMediaServerOnline()) {
    const record = await uploadToMediaServer(file, meta, onProgress);
    notifyLibraryChanged(kind);
    return { where: 'server', record, warning };
  }

  const available = await availableStorageBytes();
  if (available !== null && file.size > available) {
    throw new Error(
      `This file is ${formatMb(file.size)} but the browser only has ${formatMb(available)} free. Start the media server to store large files on disk.`
    );
  }
  await requestPersistentStorage();

  const id = newLocalMediaId(kind);
  try {
    await saveLocalMedia(kind, id, file);
  } catch (err) {
    const name = err instanceof DOMException ? err.name : '';
    throw new Error(
      name === 'QuotaExceededError'
        ? 'The browser ran out of storage space. Start the media server to store large files on disk.'
        : `The browser could not store the file (${err instanceof Error ? err.message : String(err)}).`
    );
  }
  onProgress(1);
  return { where: 'local', id, warning };
}

/**
 * Deletes several items at once. Each is attempted independently, so one failure (e.g. the media
 * server dropping mid-way) never blocks the rest; the caller gets both lists back.
 */
export async function deleteMediaFiles(
  kind: ServerMediaKind,
  ids: string[]
): Promise<{ deleted: string[]; failed: { id: string; reason: string }[] }> {
  const results = await Promise.allSettled(ids.map((id) => deleteMediaFile(kind, id)));
  const deleted: string[] = [];
  const failed: { id: string; reason: string }[] = [];
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') deleted.push(ids[i]);
    else failed.push({ id: ids[i], reason: result.reason instanceof Error ? result.reason.message : String(result.reason) });
  });
  return { deleted, failed };
}

/** Removes the stored file wherever it lives. Sample and pasted-link items have no stored file. */
export async function deleteMediaFile(kind: ServerMediaKind, id: string): Promise<void> {
  if (id.startsWith('srv-')) {
    await deleteServerMedia(id);
    notifyLibraryChanged(kind);
  } else if (kind !== 'audio' && isLocalMediaId(kind, id)) {
    await deleteLocalMedia(kind, id);
  }
}

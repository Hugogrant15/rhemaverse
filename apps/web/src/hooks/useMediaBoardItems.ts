import { useCallback, useMemo, useState } from 'react';
import { MediaItem } from '../data/media';
import { SAMPLE_CHURCH_VIDEOS, VideoItem } from '../data/sampleVideos';
import { SAMPLE_CHURCH_COVERS, CoverItem } from '../data/sampleCovers';
import { ServerMediaRecord, serverMediaPath } from '../services/mediaServer';
import { useServerMediaLibrary } from './useMediaLibrary';

// Same storage as the old Video and Picture sections, so nothing already added disappears
const STORAGE_KEY_VIDEOS = 'rhemaverse_church_videos';
const STORAGE_KEY_COVERS = 'rhemaverse_church_covers';

export const LIVE_FEED_ITEM: MediaItem = { kind: 'feed', id: 'live-feed', url: null, title: 'Zonal broadcast (live feed)' };

function readList<T>(key: string, fallback: T[]): T[] {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as T[];
    }
  } catch {}
  return fallback;
}

function writeList<T>(key: string, list: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

export interface BoardItem extends MediaItem {
  /** vMix-style input number */
  number: number;
  /** Where it's stored: the media PC (every screen can play it), this browser, or a built-in sample */
  origin: 'server' | 'browser' | 'sample' | 'live';
  sizeBytes?: number;
}

/**
 * Everything the Media board shows, numbered like vMix inputs: files on the media server in the order
 * they were added, then this browser's own uploads and the built-in samples, then the live feed.
 */
export function useMediaBoardItems() {
  const videos = useServerMediaLibrary('video');
  const images = useServerMediaLibrary('image');
  const audio = useServerMediaLibrary('audio');
  const [localVideos, setLocalVideos] = useState<VideoItem[]>(() => readList(STORAGE_KEY_VIDEOS, SAMPLE_CHURCH_VIDEOS));
  const [localCovers, setLocalCovers] = useState<CoverItem[]>(() => readList(STORAGE_KEY_COVERS, SAMPLE_CHURCH_COVERS));

  const items: BoardItem[] = useMemo(() => {
    const server: ServerMediaRecord[] = [...videos.records, ...images.records, ...audio.records].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const sampleIds = new Set([...SAMPLE_CHURCH_VIDEOS.map((v) => v.id), ...SAMPLE_CHURCH_COVERS.map((c) => c.id)]);
    const list: Omit<BoardItem, 'number'>[] = [
      ...server.map((r) => ({ kind: r.kind, id: r.id, url: serverMediaPath(r), title: r.title, category: r.category, origin: 'server' as const, sizeBytes: r.sizeBytes })),
      ...localVideos.map((v) => ({ kind: 'video' as const, id: v.id, url: v.url, title: v.title, category: v.category, origin: sampleIds.has(v.id) ? ('sample' as const) : ('browser' as const) })),
      ...localCovers.map((c) => ({ kind: 'image' as const, id: c.id, url: c.url, title: c.title, category: c.category, origin: sampleIds.has(c.id) ? ('sample' as const) : ('browser' as const) })),
      { ...LIVE_FEED_ITEM, origin: 'live' as const }
    ];
    return list.map((item, i) => ({ ...item, number: i + 1 }));
  }, [videos.records, images.records, audio.records, localVideos, localCovers]);

  /** Adds a just-uploaded file without waiting for the next library poll */
  const addServerRecord = useCallback(
    (record: ServerMediaRecord) => {
      if (record.kind === 'video') videos.addRecord(record);
      else if (record.kind === 'image') images.addRecord(record);
      else audio.addRecord(record);
    },
    [videos, images, audio]
  );

  /** A file kept in this browser (media server not running when it was added) */
  const addLocal = useCallback((kind: 'video' | 'image', id: string, title: string) => {
    if (kind === 'video') {
      setLocalVideos((list) => {
        const next = [...list, { id, title, category: 'promo' as const, url: '' }];
        writeList(STORAGE_KEY_VIDEOS, next);
        return next;
      });
    } else {
      setLocalCovers((list) => {
        const next = [...list, { id, title, category: 'custom' as const, url: '', isCustom: true }];
        writeList(STORAGE_KEY_COVERS, next);
        return next;
      });
    }
  }, []);

  /** Removes items from the board's lists (the stored files are deleted separately) */
  const forget = useCallback(
    (ids: string[]) => {
      const gone = new Set(ids);
      ids.forEach((id) => {
        videos.removeRecord(id);
        images.removeRecord(id);
        audio.removeRecord(id);
      });
      setLocalVideos((list) => {
        const next = list.filter((v) => !gone.has(v.id));
        writeList(STORAGE_KEY_VIDEOS, next);
        return next;
      });
      setLocalCovers((list) => {
        const next = list.filter((c) => !gone.has(c.id));
        writeList(STORAGE_KEY_COVERS, next);
        return next;
      });
    },
    [videos, images, audio]
  );

  return { items, serverOnline: videos.online, addServerRecord, addLocal, forget };
}

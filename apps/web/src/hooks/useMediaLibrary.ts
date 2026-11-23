import { useCallback, useEffect, useRef, useState } from 'react';
import { MediaKind, getLocalMedia, isLocalMediaId } from '../utils/localMediaStore';
import { ServerMediaKind, ServerMediaRecord, isMediaServerOnline, listServerMedia, subscribeToLibraryChanges } from '../services/mediaServer';

const STATUS_POLL_MS = 10000;

/**
 * The media server's library for one kind, plus whether the server is reachable.
 * Re-reads every 10 s (so uploads/deletes made on another console show up, and the panel notices the
 * server being started or stopped), and immediately when another window on this computer changes it.
 */
export function useServerMediaLibrary(kind: ServerMediaKind) {
  const [online, setOnline] = useState<boolean | null>(null);
  const [records, setRecords] = useState<ServerMediaRecord[]>([]);
  const lastListJson = useRef('');

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      const isOnline = await isMediaServerOnline();
      if (cancelled) return;
      setOnline(isOnline);
      if (!isOnline) return;
      try {
        const list = await listServerMedia(kind);
        const json = JSON.stringify(list);
        // Skip identical polls so the panel doesn't re-render every 10 s for nothing
        if (!cancelled && json !== lastListJson.current) {
          lastListJson.current = json;
          setRecords(list);
        }
      } catch (err) {
        console.warn(`Could not load ${kind} library from media server:`, err);
      }
    };

    refresh();
    const interval = setInterval(refresh, STATUS_POLL_MS);
    const unsubscribe = subscribeToLibraryChanges((changedKind) => {
      if (changedKind === kind) refresh();
    });
    return () => {
      cancelled = true;
      clearInterval(interval);
      unsubscribe();
    };
  }, [kind]);

  const addRecord = useCallback((record: ServerMediaRecord) => {
    setRecords((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
  }, []);

  const removeRecord = useCallback((id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return { online, records, addRecord, removeRecord };
}

/** Ids of browser-stored uploads whose file is gone (lost to the old storage bug or evicted). */
export function useMissingLocalMedia(kind: MediaKind, ids: string[]): Set<string> {
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const key = ids.filter((id) => isLocalMediaId(kind, id)).join('|');

  useEffect(() => {
    let cancelled = false;
    const localIds = key ? key.split('|') : [];
    Promise.all(
      localIds.map((id) =>
        getLocalMedia(kind, id)
          .then((blob) => (blob ? null : id))
          .catch(() => id)
      )
    ).then((results) => {
      if (!cancelled) setMissing(new Set(results.filter((id): id is string => id !== null)));
    });
    return () => {
      cancelled = true;
    };
  }, [kind, key]);

  return missing;
}

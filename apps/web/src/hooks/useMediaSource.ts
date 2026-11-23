import { useEffect, useState } from 'react';
import { MediaKind, getLocalMedia, isLocalMediaId } from '../utils/localMediaStore';
import { isServerMediaPath, serverMediaUrl } from '../services/mediaServer';

export type MediaSourceStatus = 'idle' | 'loading' | 'ready' | 'missing';

/**
 * Turns a library item (id + stored url) into something a <video>/<img> can play:
 * - media-server item (`/media/<file>`) → absolute URL on the media PC (works on every screen)
 * - browser-stored upload → object URL for the stored file, released when no longer used
 * - sample / pasted link → the link itself
 */
export function useMediaSource(kind: MediaKind, id: string | null | undefined, url: string | null | undefined) {
  const [result, setResult] = useState<{ src: string | null; status: MediaSourceStatus }>({ src: null, status: 'idle' });

  useEffect(() => {
    if (!id && !url) {
      setResult({ src: null, status: 'idle' });
      return;
    }

    if (isLocalMediaId(kind, id)) {
      let objectUrl: string | null = null;
      let cancelled = false;
      setResult({ src: null, status: 'loading' });
      getLocalMedia(kind, id!)
        .then((blob) => {
          if (cancelled) return;
          if (!blob) {
            setResult({ src: null, status: 'missing' });
            return;
          }
          objectUrl = URL.createObjectURL(blob);
          setResult({ src: objectUrl, status: 'ready' });
        })
        .catch((err) => {
          console.warn(`Could not load stored ${kind} ${id}:`, err);
          if (!cancelled) setResult({ src: null, status: 'missing' });
        });
      return () => {
        cancelled = true;
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
    }

    if (url && isServerMediaPath(url)) {
      setResult({ src: serverMediaUrl(url), status: 'ready' });
      return;
    }

    // A blob: link saved by older versions points at memory that no longer exists
    if (!url || url.startsWith('blob:')) {
      setResult({ src: null, status: 'missing' });
      return;
    }

    setResult({ src: url, status: 'ready' });
  }, [kind, id, url]);

  return result;
}

import { useEffect, useState } from 'react';
import { OutputAudioStatus, subscribeToStatus } from '../services/videoSync';

// Outputs report every 2 s; one that hasn't reported for this long has been closed
const STALE_AFTER_MS = 6000;

/** Live sound status of the console and every open projector screen, keyed by output. */
export function useOutputAudioStatus(): OutputAudioStatus[] {
  const [byId, setById] = useState<Record<string, OutputAudioStatus>>({});

  useEffect(() => {
    const unsubscribe = subscribeToStatus((status) => {
      setById((prev) => ({ ...prev, [status.outputId]: status }));
    });
    const prune = setInterval(() => {
      const cutoff = Date.now() - STALE_AFTER_MS;
      setById((prev) => {
        const fresh = Object.fromEntries(Object.entries(prev).filter(([, s]) => s.sentAt >= cutoff));
        return Object.keys(fresh).length === Object.keys(prev).length ? prev : fresh;
      });
    }, 2000);
    return () => {
      unsubscribe();
      clearInterval(prune);
    };
  }, []);

  return Object.values(byId);
}

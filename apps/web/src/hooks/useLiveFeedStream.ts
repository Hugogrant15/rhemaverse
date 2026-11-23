import { useEffect, useState } from 'react';
import { findLiveFeed, subscribeLiveFeed } from '../services/liveFeed';

/**
 * The live feed stream for this window while the feed is on air. Output windows find it on the console
 * that opened them; `capturedAt` changes on every new capture, so a re-capture is picked up at once.
 */
export function useLiveFeedStream(active: boolean, capturedAt: number | null | undefined): MediaStream | null {
  const [stream, setStream] = useState<MediaStream | null>(null);
  useEffect(() => {
    if (!active) {
      setStream(null);
      return;
    }
    const read = () => {
      const found = findLiveFeed();
      setStream(found && found.active ? found : null);
    };
    read();
    // The console may capture after this screen opened, or the operator may re-pick the tab
    const timer = setInterval(read, 1000);
    const unsubscribe = subscribeLiveFeed(read);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [active, capturedAt]);
  return stream;
}

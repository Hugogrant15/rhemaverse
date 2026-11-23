import { MutableRefObject, useCallback, useEffect, useRef } from 'react';
import { StudioState } from '../stores/studioStore';
import { nextInPlaylist, settingsFor, takeMedia, takePreview } from '../services/mediaTake';

type UpdateState = (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;

/**
 * What happens on its own (on the console that's running the service):
 * - a video ends → the running playlist's next item, or the clip's own "when it ends" choice
 *   (take the Preview item / next playlist item / stay on the last frame);
 * - a flier in a running playlist moves on after the playlist's "seconds per flier".
 */
export function useMediaAutomation(state: StudioState, stateRef: MutableRefObject<StudioState>, updateState: UpdateState) {
  // The dashboard's updateState is a new function every render (and the countdown re-renders 4× a second):
  // hold it in a ref so the flier timer below isn't restarted on every render and never fires
  const update = useRef(updateState);
  update.current = updateState;

  const onVideoEnded = useCallback(
    (videoId: string) => {
      const current = stateRef.current;
      const inRunningPlaylist = Boolean(current.playlist?.running && current.playlist.items.some((i) => i.id === videoId));
      if (inRunningPlaylist) {
        const next = nextInPlaylist(current, videoId);
        update.current((prev) =>
          next ? takeMedia(prev, next) : { ...prev, playlist: prev.playlist ? { ...prev.playlist, running: false } : prev.playlist }
        );
        return;
      }
      const onEnd = settingsFor(current, videoId).onEnd ?? 'stay';
      if (onEnd === 'fade-next' && current.mediaPreview) {
        update.current((prev) => takePreview(prev));
      } else if (onEnd === 'next') {
        const next = nextInPlaylist(current, videoId);
        if (next) update.current((prev) => takeMedia(prev, next));
      }
    },
    [stateRef]
  );

  // Fliers in a running playlist stay up for imageSeconds, then the list moves on
  const coverId = state.activeCover?.isOnAir ? state.activeCover.id : null;
  const running = Boolean(state.playlist?.running);
  const seconds = state.playlist?.imageSeconds ?? 8;
  useEffect(() => {
    if (!running || !coverId) return;
    if (!stateRef.current.playlist?.items.some((i) => i.id === coverId)) return;
    const timer = setTimeout(() => {
      const current = stateRef.current;
      if (!current.playlist?.running || current.activeCover?.id !== coverId || !current.activeCover.isOnAir) return;
      const next = nextInPlaylist(current, coverId);
      update.current((prev) => (next ? takeMedia(prev, next) : { ...prev, playlist: prev.playlist ? { ...prev.playlist, running: false } : prev.playlist }));
    }, seconds * 1000);
    return () => clearTimeout(timer);
  }, [running, coverId, seconds, stateRef]);

  return { onVideoEnded };
}

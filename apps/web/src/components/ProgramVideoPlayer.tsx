import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { StudioState } from '../stores/studioStore';
import { createClockPublisher, createStatusPublisher } from '../services/videoSync';
import { audioEngineState, subscribeMixer } from '../services/consoleAudio';
import { DEFAULT_TRANSITION } from '../data/transitions';
import { VideoDeck } from './VideoDeck';

const CLOCK_INTERVAL_MS = 500;
const STATUS_INTERVAL_MS = 2000;

interface ProgramVideoPlayerProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  /** A non-looping clip reached its end (after it is recorded as stopped) — the media automation decides what's next */
  onVideoEnded?: (videoId: string) => void;
}

/**
 * The console's on-air video player. Invisible; mounted once at the dashboard root so it keeps playing
 * while the operator switches panels. It is the master clock every screen follows, and it plays the
 * video's sound through the mixer when the console's sound switch is on. Like every screen it holds
 * two players: the on-air clip and the one waiting in Preview, so a take cross-fades with no gap.
 */
export const ProgramVideoPlayer: React.FC<ProgramVideoPlayerProps> = ({ state, updateState, onVideoEnded }) => {
  const programEl = useRef<HTMLVideoElement | null>(null);
  const setProgramEl = useCallback((el: HTMLVideoElement | null) => {
    programEl.current = el;
  }, []);
  const playback = state.activeVideo;
  const isOnAir = Boolean(playback?.isOnAir);
  const soundOn = state.consoleVideoSound !== false;
  const [playBlocked, setBlocked] = useState(false);
  // Sound goes through the console mixer; Chrome can hold the mixer paused until a click in this window
  const engine = useSyncExternalStore(subscribeMixer, audioEngineState);
  const blocked = playBlocked || (engine === 'suspended' && soundOn && isOnAir);
  const preview = state.mediaPreview?.kind === 'video' ? { videoId: state.mediaPreview.id, videoUrl: state.mediaPreview.url } : null;

  // Any click in the console is a user gesture that lets Chrome play sound again
  useEffect(() => {
    if (!playBlocked) return;
    const unblock = () => {
      const el = programEl.current;
      if (el && soundOn && !playback?.isMuted) {
        el.muted = false;
        el.play().catch(() => {});
      }
      setBlocked(false);
    };
    window.addEventListener('pointerdown', unblock, { once: true });
    return () => window.removeEventListener('pointerdown', unblock);
  }, [playBlocked, soundOn, playback?.isMuted]);

  // Master clock: whichever player is on air. It also records the clip's length once known (a take from
  // the Media board doesn't know it), so every console can show the time remaining.
  const knownDuration = useRef(playback?.duration ?? 0);
  knownDuration.current = playback?.duration ?? 0;
  useEffect(() => {
    if (!isOnAir || !playback?.videoId) return;
    const clock = createClockPublisher();
    const videoId = playback.videoId;
    const timer = setInterval(() => {
      const el = programEl.current;
      if (!el || el.readyState < 1) return;
      clock.publish({ videoId, time: el.currentTime, playing: !el.paused, sentAt: Date.now() });
      if (Number.isFinite(el.duration) && el.duration > 0 && Math.abs(el.duration - knownDuration.current) > 0.5) {
        const duration = el.duration;
        knownDuration.current = duration;
        updateState((prev) => (prev.activeVideo?.videoId === videoId ? { ...prev, activeVideo: { ...prev.activeVideo, duration } } : prev));
      }
    }, CLOCK_INTERVAL_MS);
    return () => {
      clearInterval(timer);
      clock.close();
    };
  }, [isOnAir, playback?.videoId]);

  // Report the console's own sound status alongside the screens'
  useEffect(() => {
    const status = createStatusPublisher();
    const send = () => {
      const el = programEl.current;
      status.publish({ outputId: 'console', label: 'This console', soundOn, blocked, playing: Boolean(el && !el.paused && isOnAir), sentAt: Date.now() });
    };
    send();
    const timer = setInterval(send, STATUS_INTERVAL_MS);
    return () => {
      clearInterval(timer);
      status.close();
    };
  }, [soundOn, blocked, isOnAir]);

  // The clip finished (and isn't looping): record it as stopped on its last frame, so pressing Play again
  // is a real change that restarts it everywhere — then let the automation (playlist / "when it ends") act
  const handleEnded = () => {
    const el = programEl.current;
    const videoId = playback?.videoId;
    if (!el || playback?.isLoop || !videoId) return;
    updateState((prev) => ({ ...prev, activeVideo: { ...prev.activeVideo, isPlaying: false, currentTime: el.duration || prev.activeVideo.currentTime } }));
    onVideoEnded?.(videoId);
  };

  // Hidden: the console shows video on its Program monitor; this element only carries the sound and clock
  return (
    <div className="hidden" aria-hidden>
      <VideoDeck
        program={playback}
        standby={preview}
        transition={state.transition ?? DEFAULT_TRANSITION}
        audible={soundOn}
        followClock={false}
        mixer
        onProgramElement={setProgramEl}
        onProgramEnded={handleEnded}
        onAudioBlocked={() => setBlocked(true)}
      />
    </div>
  );
};

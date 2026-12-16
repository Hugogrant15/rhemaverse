import React, { useEffect, useRef } from 'react';
import { StudioState } from '../stores/studioStore';
import { useMediaSource } from '../hooks/useMediaSource';
import { attachMediaElement } from '../services/consoleAudio';
import { stopAudio, takeMedia } from '../services/mediaTake';

export interface AudioClockSnapshot {
  id: string | null;
  currentTime: number;
  duration: number;
  isFadingOut: boolean;
}

const clockListeners = new Set<(snap: AudioClockSnapshot) => void>();
let lastAudioSnap: AudioClockSnapshot = { id: null, currentTime: 0, duration: 0, isFadingOut: false };

function emitAudioClock(snap: AudioClockSnapshot) {
  lastAudioSnap = snap;
  clockListeners.forEach((fn) => fn(snap));
}

export function subscribeAudioClock(fn: (snap: AudioClockSnapshot) => void): () => void {
  clockListeners.add(fn);
  fn(lastAudioSnap);
  return () => {
    clockListeners.delete(fn);
  };
}

interface AudioClipPlayerProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const FADE_OUT_MS = 1500;

/**
 * Plays the Media board's audio clip (MP3 proclamation, music) on the console through the mixer's
 * "Audio clips" channel to the sound desk. Supports smooth fade-in, 1.5s fade-out, pause/resume,
 * seeking, and auto-fading into a follow-up image cover or audio clip when it finishes.
 */
export const AudioClipPlayer: React.FC<AudioClipPlayerProps> = ({ state, updateState }) => {
  const ref = useRef<HTMLAudioElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastStartedAtRef = useRef<number | null>(null);
  const fadingOutRef = useRef(false);
  const clip = state.activeAudio;
  const { src } = useMediaSource('video', clip?.id, clip?.url);

  const cancelFade = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    fadingOutRef.current = false;
  };

  const rampVolume = (el: HTMLAudioElement, from: number, to: number, durationMs: number, onDone?: () => void) => {
    cancelFade();
    const clampedFrom = Math.max(0, Math.min(1, from));
    const clampedTo = Math.max(0, Math.min(1, to));
    if (durationMs <= 0) {
      el.volume = clampedTo;
      onDone?.();
      return;
    }
    const start = performance.now();
    const isFadeIn = clampedTo > clampedFrom;
    el.volume = clampedFrom;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Smooth exponential/quadratic curve: human hearing is logarithmic, so linear swells feel abrupt
      const eased = isFadeIn ? t * t : 1 - (1 - t) * (1 - t);
      el.volume = clampedFrom + (clampedTo - clampedFrom) * eased;
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        onDone?.();
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (ref.current && src) attachMediaElement(ref.current, 'audio');
  }, [src]);

  useEffect(() => () => cancelFade(), []);

  // Start / restart vs pause / resume
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !clip) return;
    const targetVol = Math.max(0, Math.min(1, clip.volume));
    const isFreshStart = lastStartedAtRef.current !== clip.startedAt;

    if (clip.isPlaying) {
      if (isFreshStart) {
        lastStartedAtRef.current = clip.startedAt;
        el.currentTime = 0;
        el.play().catch(() => {});
        rampVolume(el, 0, targetVol, clip.fadeInMs ?? 350);
      } else {
        el.play().catch(() => {});
        rampVolume(el, el.volume, targetVol, 200);
      }
    } else {
      cancelFade();
      el.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, clip?.startedAt, clip?.isPlaying]);

  // Live volume & loop updates (when not actively fading out)
  useEffect(() => {
    const el = ref.current;
    if (!el || !clip) return;
    el.loop = clip.isLoop;
    if (!fadingOutRef.current && rafRef.current === null) {
      el.volume = Math.max(0, Math.min(1, clip.volume));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip?.isLoop, clip?.volume, src]);

  // Smooth 1.5s Fade-Out button
  useEffect(() => {
    const el = ref.current;
    if (!el || !clip || !clip.fadeOutTrigger || !clip.isPlaying) return;
    fadingOutRef.current = true;
    emitAudioClock({ id: clip.id, currentTime: el.currentTime || 0, duration: el.duration || 0, isFadingOut: true });
    rampVolume(el, el.volume, 0, FADE_OUT_MS, () => {
      fadingOutRef.current = false;
      el.pause();
      updateState(stopAudio);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip?.fadeOutTrigger]);

  // Click-to-seek
  useEffect(() => {
    const el = ref.current;
    if (!el || !clip || clip.seekTrigger == null || clip.seekTo == null) return;
    const clamped = Number.isFinite(el.duration) && el.duration > 0 ? Math.min(el.duration, Math.max(0, clip.seekTo)) : Math.max(0, clip.seekTo);
    el.currentTime = clamped;
    emitAudioClock({ id: clip.id, currentTime: clamped, duration: el.duration || 0, isFadingOut: fadingOutRef.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip?.seekTrigger]);

  // Reset clock when audio clip is cleared
  useEffect(() => {
    if (!clip) emitAudioClock({ id: null, currentTime: 0, duration: 0, isFadingOut: false });
  }, [clip]);

  const handleEnded = () => {
    if (!clip || clip.isLoop) return;
    cancelFade();
    const followUp = state.mediaSettings?.[clip.id]?.onEndTarget;
    if (followUp) {
      updateState((prev) => takeMedia(stopAudio(prev), followUp, 'fade'));
    } else {
      updateState(stopAudio);
    }
  };

  const publishTime = () => {
    const el = ref.current;
    if (!el || !clip) return;
    emitAudioClock({
      id: clip.id,
      currentTime: Number.isFinite(el.currentTime) ? el.currentTime : 0,
      duration: Number.isFinite(el.duration) ? el.duration : 0,
      isFadingOut: fadingOutRef.current
    });
  };

  if (!clip || !src) return null;
  return (
    <audio
      ref={ref}
      src={src}
      crossOrigin="anonymous"
      preload="auto"
      onTimeUpdate={publishTime}
      onLoadedMetadata={publishTime}
      onEnded={handleEnded}
      className="hidden"
    />
  );
};

import React, { useEffect, useRef } from 'react';
import { StudioState } from '../stores/studioStore';
import { useMediaSource } from '../hooks/useMediaSource';
import { attachMediaElement } from '../services/consoleAudio';
import { stopAudio } from '../services/mediaTake';

interface AudioClipPlayerProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

/**
 * Plays the Media board's audio clip (MP3 proclamation, music) on the console only, through the mixer's
 * "Audio clips" channel to the sound desk. The screens don't change. Mounted once on the dashboard.
 */
export const AudioClipPlayer: React.FC<AudioClipPlayerProps> = ({ state, updateState }) => {
  const ref = useRef<HTMLAudioElement>(null);
  const clip = state.activeAudio;
  const { src } = useMediaSource('video', clip?.id, clip?.url);

  useEffect(() => {
    if (ref.current && src) attachMediaElement(ref.current, 'audio');
  }, [src]);

  // A take restarts it from the beginning; Stop pauses it
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !clip) return;
    if (clip.isPlaying) {
      el.currentTime = 0;
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [src, clip?.startedAt, clip?.isPlaying]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !clip) return;
    el.loop = clip.isLoop;
    el.volume = Math.max(0, Math.min(1, clip.volume));
  }, [clip?.isLoop, clip?.volume, src]);

  if (!clip || !src) return null;
  return <audio ref={ref} src={src} crossOrigin="anonymous" preload="auto" onEnded={() => !clip.isLoop && updateState(stopAudio)} className="hidden" />;
};

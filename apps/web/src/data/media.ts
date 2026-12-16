// The Media board: every video, flier, audio clip and the live feed is an "item" (a numbered tile).
// One item can wait in the board's Preview; firing it (Cut, Quick Play, Fade…) puts it on the screens,
// replacing whatever media was on air (vMix-style: one thing on air at a time).
import type { CoverFitMode, CoverTransform } from './sampleCovers';

export type MediaItemKind = 'video' | 'image' | 'audio' | 'feed';

export interface MediaItem {
  kind: MediaItemKind;
  id: string;
  /** Stored path or link; each screen resolves it to something it can play */
  url: string | null;
  title: string;
  category?: string;
}

/** What happens when a video (or the running playlist item) reaches its end */
export type MediaOnEnd = 'stay' | 'fade-next' | 'next';

/** Per-item choices, shared by every console (kept in the studio state) */
export interface MediaItemSettings {
  /** 0–1.5 (fed to the element; the mixer's Video fader comes after it) */
  volume?: number;
  loop?: boolean;
  onEnd?: MediaOnEnd;
  /** Audio follow-up: fade in this image cover or audio clip automatically when the audio finishes */
  onEndTarget?: MediaItem | null;
  fitMode?: CoverFitMode;
  /** Custom 16:9 framing for image covers (zoom, pan X/Y, stretch, backdrop) */
  transform?: CoverTransform;
}

/** An audio clip (MP3 …) playing through the console to the sound desk; the screens don't change */
export interface ActiveAudioState {
  id: string;
  url: string;
  title: string;
  isPlaying: boolean;
  isLoop: boolean;
  volume: number;
  /** Changes to restart from the beginning */
  startedAt: number;
  /** Smooth fade-in duration (ms) on start */
  fadeInMs?: number;
  /** Changes to trigger a smooth 1.5s fade-out and stop */
  fadeOutTrigger?: number;
  /** Click-to-seek target in seconds */
  seekTo?: number;
  seekTrigger?: number;
}

export interface PlaylistState {
  /** Items in play order (whole items, so the playlist runs even while the Media board is closed) */
  items: MediaItem[];
  running: boolean;
  loop: boolean;
  /** Seconds a flier stays up before the playlist moves on */
  imageSeconds: number;
}

export const DEFAULT_PLAYLIST: PlaylistState = { items: [], running: false, loop: false, imageSeconds: 8 };

export const ON_END_LABELS: Record<MediaOnEnd, string> = {
  stay: 'Stay on the last frame',
  'fade-next': 'Take the Preview item',
  next: 'Play the next playlist item'
};

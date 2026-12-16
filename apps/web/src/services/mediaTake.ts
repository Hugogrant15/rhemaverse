// What "taking" a Media-board item does to the studio state. Pure functions, so the board's buttons, the
// playlist and "when it ends" all follow exactly the same rules:
// - one thing on air at a time: a video replaces a flier / the live feed and vice versa (B, the emergency
//   cover, stays separate and sits over everything);
// - each item's own volume, loop and flier fit (mediaSettings) are applied;
// - audio clips only play through the console — the screens don't change.
import type { StudioState } from '../stores/studioStore';
import type { MediaItem, MediaItemSettings } from '../data/media';
import type { TransitionStyle } from '../data/transitions';
import { DEFAULT_TRANSITION } from '../data/transitions';
import { DEFAULT_ACTIVE_COVER } from '../data/sampleCovers';

export function settingsFor(state: StudioState, id: string): MediaItemSettings {
  return state.mediaSettings?.[id] ?? {};
}

/** The board's transition buttons set the style for this take (and it stays chosen, like the picker) */
function withStyle(state: StudioState, style?: TransitionStyle): StudioState {
  if (!style) return state;
  return { ...state, transition: { ...(state.transition ?? DEFAULT_TRANSITION), style } };
}

/** Everything the board put on air goes off (the screens return to the camera / strip, and audio stops) */
function mediaOff(state: StudioState): StudioState {
  return {
    ...state,
    activeVideo: { ...state.activeVideo, isOnAir: false, isPlaying: false },
    activeCover: { ...(state.activeCover ?? DEFAULT_ACTIVE_COVER), isOnAir: false },
    liveFeed: state.liveFeed ? { ...state.liveFeed, isOnAir: false } : state.liveFeed,
    ftb: false
  };
}

export function isOnAir(state: StudioState, item: MediaItem): boolean {
  switch (item.kind) {
    case 'video':
      return Boolean(state.activeVideo?.isOnAir && state.activeVideo.videoId === item.id);
    case 'image':
      return Boolean(state.activeCover?.isOnAir && state.activeCover.id === item.id);
    case 'feed':
      return Boolean(state.liveFeed?.isOnAir);
    case 'audio':
      return Boolean(state.activeAudio?.isPlaying && state.activeAudio.id === item.id);
  }
}

/** Puts an item on the screens (or, for audio, plays it to the sound desk) */
export function takeMedia(prev: StudioState, item: MediaItem, style?: TransitionStyle): StudioState {
  const s = settingsFor(prev, item.id);
  let next = withStyle(prev, style);

  if (item.kind === 'audio') {
    if (!item.url) return next;
    const isFade = (style ?? next.transition?.style) === 'fade';
    return {
      ...next,
      // Stop any playing video so audio and video never clash simultaneously
      activeVideo: next.activeVideo?.isOnAir
        ? { ...next.activeVideo, isOnAir: false, isPlaying: false }
        : next.activeVideo,
      activeAudio: {
        id: item.id,
        url: item.url,
        title: item.title,
        isPlaying: true,
        isLoop: Boolean(s.loop),
        volume: s.volume ?? 1,
        startedAt: Date.now(),
        fadeInMs: isFade ? 2200 : 400,
        fadeOutTrigger: undefined
      }
    };
  }

  next = mediaOff(next);
  // Taken from Preview: Preview is now empty (vMix-style)
  if (next.mediaPreview?.id === item.id) next = { ...next, mediaPreview: null };

  switch (item.kind) {
    case 'video':
      // Taking a regular video (with sound) stops any playing audio clip; silent motion_bg loops can coexist with audio
      if (item.category !== 'motion_bg') next = stopAudio(next);
      return {
        ...next,
        activeVideo: {
          videoId: item.id,
          videoUrl: item.url,
          title: item.title,
          category: item.category,
          isOnAir: true,
          isPlaying: true,
          currentTime: 0,
          duration: prev.activeVideo?.videoId === item.id ? prev.activeVideo.duration : 0,
          volume: s.volume ?? 1,
          isMuted: false,
          isLoop: s.loop ?? item.category === 'motion_bg',
          fitMode: s.fitMode,
          transform: s.transform,
          seekTrigger: Date.now()
        }
      };
    case 'image':
      return {
        ...next,
        activeCover: {
          id: item.id,
          title: item.title,
          url: item.url ?? '',
          category: item.category,
          fitMode: s.fitMode ?? 'auto',
          transform: s.transform,
          isOnAir: true
        }
      };
    case 'feed':
      return { ...next, liveFeed: { capturedAt: prev.liveFeed?.capturedAt ?? null, label: prev.liveFeed?.label ?? '', isOnAir: true } };
  }
}

/** Takes the Preview item (the transition bar's buttons) */
export function takePreview(prev: StudioState, style?: TransitionStyle): StudioState {
  return prev.mediaPreview ? takeMedia(prev, prev.mediaPreview, style) : withStyle(prev, style);
}

/** Off air: back to the camera / strip, and stops any playing audio clip */
export function takeOffAir(prev: StudioState): StudioState {
  return stopAudio(mediaOff(prev));
}

export function stopAudio(prev: StudioState): StudioState {
  return prev.activeAudio ? { ...prev, activeAudio: { ...prev.activeAudio, isPlaying: false, fadeOutTrigger: undefined } } : prev;
}

export function toggleAudioPlay(prev: StudioState): StudioState {
  if (!prev.activeAudio) return prev;
  return { ...prev, activeAudio: { ...prev.activeAudio, isPlaying: !prev.activeAudio.isPlaying, fadeOutTrigger: undefined } };
}

export function restartAudio(prev: StudioState): StudioState {
  if (!prev.activeAudio) return prev;
  return { ...prev, activeAudio: { ...prev.activeAudio, isPlaying: true, startedAt: Date.now(), fadeInMs: 300, fadeOutTrigger: undefined } };
}

export function fadeOutAudio(prev: StudioState): StudioState {
  if (!prev.activeAudio || !prev.activeAudio.isPlaying) return prev;
  return { ...prev, activeAudio: { ...prev.activeAudio, fadeOutTrigger: Date.now() } };
}

export function seekAudio(prev: StudioState, seconds: number): StudioState {
  if (!prev.activeAudio) return prev;
  return { ...prev, activeAudio: { ...prev.activeAudio, seekTo: Math.max(0, seconds), seekTrigger: Date.now() } };
}

/** The next playlist item after `currentId` (null at the end, unless the list loops) */
export function nextInPlaylist(state: StudioState, currentId: string | null): MediaItem | null {
  const list = state.playlist;
  if (!list || list.items.length === 0) return null;
  const at = currentId ? list.items.findIndex((i) => i.id === currentId) : -1;
  if (at < list.items.length - 1) return list.items[at + 1];
  return list.loop ? list.items[0] : null;
}

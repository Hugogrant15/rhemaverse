// How the screens change from one item to the next (verse → verse, strip in / out, flier up / down).
// One setting in the studio state, so every output (projector, switcher key feed, OBS lower third) runs the
// same transition at the same moment.

export type TransitionStyle = 'cut' | 'fade' | 'merge' | 'wipe' | 'stinger';

export interface TransitionSettings {
  style: TransitionStyle;
  durationMs: number;
  /** Stinger only: a clip from the media library played over the change; none = the built-in sweep */
  stingerVideoId?: string | null;
  stingerVideoUrl?: string | null;
  stingerTitle?: string | null;
}

export const TRANSITION_STYLES: Array<{ id: TransitionStyle; label: string; hint: string }> = [
  { id: 'cut', label: 'Cut', hint: 'Instant' },
  { id: 'fade', label: 'Fade', hint: 'Cross-fade old to new' },
  { id: 'merge', label: 'Merge', hint: 'Blend with a gentle zoom' },
  { id: 'wipe', label: 'Wipe', hint: 'New item sweeps across' },
  { id: 'stinger', label: 'Stinger', hint: 'A sweep or clip covers the change' }
];

export const TRANSITION_DURATIONS = [300, 500, 800, 1200];

export const DEFAULT_TRANSITION: TransitionSettings = { style: 'fade', durationMs: 500 };

export function sanitizeTransition(raw: unknown): TransitionSettings {
  const t = (raw ?? {}) as Partial<TransitionSettings>;
  const style = TRANSITION_STYLES.some((s) => s.id === t.style) ? (t.style as TransitionStyle) : DEFAULT_TRANSITION.style;
  const durationMs = typeof t.durationMs === 'number' && t.durationMs >= 100 && t.durationMs <= 3000 ? t.durationMs : DEFAULT_TRANSITION.durationMs;
  return {
    style,
    durationMs,
    stingerVideoId: t.stingerVideoId ?? null,
    stingerVideoUrl: t.stingerVideoUrl ?? null,
    stingerTitle: t.stingerTitle ?? null
  };
}

import React, { useCallback, useRef, useState } from 'react';
import { ChevronDown, Shuffle } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { DEFAULT_TRANSITION, TRANSITION_DURATIONS, TRANSITION_STYLES, TransitionSettings } from '../data/transitions';
import { useServerMediaLibrary } from '../hooks/useMediaLibrary';
import { serverMediaPath } from '../services/mediaServer';
import { useDismiss } from '../hooks/useDismiss';

interface TransitionPickerProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

/** How every screen changes between items. One setting, applied on all outputs at the same moment. */
export const TransitionPicker: React.FC<TransitionPickerProps> = ({ state, updateState }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  // Stinger clips come from the media server, so every screen (and other computers) can play them
  const { records: videos } = useServerMediaLibrary('video');

  const current = state.transition ?? DEFAULT_TRANSITION;
  const set = (patch: Partial<TransitionSettings>) => updateState((prev) => ({ ...prev, transition: { ...(prev.transition ?? DEFAULT_TRANSITION), ...patch } }));
  const label = TRANSITION_STYLES.find((s) => s.id === current.style)?.label ?? 'Cut';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-200 transition cursor-pointer"
        title={`Transition: ${label}${current.style !== 'cut' ? `, ${current.durationMs / 1000}s` : ''}`}
      >
        <Shuffle className="w-3.5 h-3.5 shrink-0 text-slate-500" />
        <span>{label}</span>
        <ChevronDown className="w-3 h-3 shrink-0 opacity-60" />
      </button>

      {open && (
        <div className="absolute left-0 bottom-full mb-2 w-72 p-3 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 text-xs">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Transition</p>
            <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-label="Transition style">
              {TRANSITION_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={current.style === s.id}
                  onClick={() => set({ style: s.id })}
                  title={s.hint}
                  className={`py-1.5 rounded-md font-semibold transition cursor-pointer ${
                    current.style === s.id ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {current.style !== 'cut' && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Duration</p>
              <div className="grid grid-cols-4 gap-1">
                {TRANSITION_DURATIONS.map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => set({ durationMs: ms })}
                    className={`py-1.5 rounded-md font-semibold transition cursor-pointer ${
                      current.durationMs === ms ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {ms / 1000}s
                  </button>
                ))}
              </div>
            </div>
          )}

          {current.style === 'stinger' && (
            <label className="block">
              <span className="block mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Stinger clip</span>
              <select
                value={current.stingerVideoId ?? ''}
                onChange={(e) => {
                  const record = videos.find((v) => v.id === e.target.value);
                  set(record ? { stingerVideoId: record.id, stingerVideoUrl: serverMediaPath(record), stingerTitle: record.title } : { stingerVideoId: null, stingerVideoUrl: null, stingerTitle: null });
                }}
                className="w-full px-2 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 outline-none cursor-pointer"
              >
                <option value="">Built-in gold sweep</option>
                {videos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title}
                  </option>
                ))}
              </select>
              <span className="block mt-1 text-[11px] text-slate-500 leading-snug">
                A short clip (about the transition's length) from the Video library. The switch happens halfway through.
              </span>
            </label>
          )}
          <p className="text-[11px] text-slate-500 leading-snug">Blackout (Esc) is always instant.</p>
        </div>
      )}
    </div>
  );
};

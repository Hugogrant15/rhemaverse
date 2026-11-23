import React, { useCallback, useRef, useState } from 'react';
import { Check, ChevronDown, Palette, Search } from 'lucide-react';
import { SAMPLE_TEMPLATES, SlideTemplate } from '../data/sampleData';
import { StudioState } from '../stores/studioStore';
import { useDismiss } from '../hooks/useDismiss';

interface LookPickerProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

/** The slide look (background + font). Picked once per service, so it lives in a pop-over, not on screen. */
export const LookPicker: React.FC<LookPickerProps> = ({ state, updateState }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  // A look is the background and font only: Ribbon / Full and 30% / 35% stay as the operator set them
  // (it used to switch the layout too, so picking a look while on the strip jumped to full screen)
  const selectTemplate = (template: SlideTemplate) => {
    updateState({
      activeTemplate: template,
      isTextCleared: false,
      isBlackout: false
    });
    setOpen(false);
  };

  const q = query.trim().toLowerCase();
  const templates = SAMPLE_TEMPLATES.filter((t) => !q || t.name.toLowerCase().includes(q) || t.badge?.toLowerCase().includes(q));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-200 transition cursor-pointer max-w-[130px]"
        title="Slide look (background and font)"
      >
        <Palette className="w-3.5 h-3.5 shrink-0 text-slate-500" />
        <span className="truncate">{state.activeTemplate.name}</span>
        <ChevronDown className="w-3 h-3 shrink-0 opacity-60" />
      </button>

      {open && (
        <div className="absolute right-0 bottom-full mb-2 w-[340px] max-h-[420px] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50">
          <div className="p-2 border-b border-slate-200 dark:border-slate-800 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search looks…"
              className="w-full bg-slate-100 dark:bg-slate-800 rounded-md pl-7 pr-2 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none"
            />
          </div>
          <div className="p-2 grid grid-cols-2 gap-2 overflow-y-auto">
            {templates.map((t) => {
              const selected = state.activeTemplate.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTemplate(t)}
                  className={`relative h-20 rounded-lg overflow-hidden text-left border transition cursor-pointer ${
                    selected ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-slate-300 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  {t.backgroundImage ? (
                    <img src={t.backgroundImage} alt="" className="absolute inset-0 w-full h-full object-cover" />
                  ) : (
                    <div className="absolute inset-0" style={{ background: t.backgroundStyle }} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-black/10" />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 flex items-end justify-between gap-1">
                    <span className="text-[11px] font-semibold text-white truncate">{t.name}</span>
                    {t.isLowerThird && <span className="text-[10px] text-sky-200 shrink-0">Made for the strip</span>}
                  </div>
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                    </span>
                  )}
                </button>
              );
            })}
            {templates.length === 0 && <p className="col-span-2 text-xs text-slate-500 p-2">No look matches "{query}".</p>}
          </div>
        </div>
      )}
    </div>
  );
};

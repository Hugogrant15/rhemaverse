import React, { useState } from 'react';
import { Flame, X, Trash2 } from 'lucide-react';
import { PrayerPointItem } from '../../data/samplePrayerPoints';
import { VerseItem } from '../../data/sampleData';
import { StudioState } from '../../stores/studioStore';
import { LoveWorldRibbon } from '../LoveWorldRibbon';

interface PrayerPointModalProps {
  editingPrayer: PrayerPointItem | null;
  state: StudioState;
  onSave: (draft: { label?: string; text: string; reference?: string }) => Promise<void> | void;
  onDelete?: (id: string, e: React.MouseEvent) => void;
  onClose: () => void;
}

export const PrayerPointModal: React.FC<PrayerPointModalProps> = ({
  editingPrayer,
  state,
  onSave,
  onDelete,
  onClose
}) => {
  const [label, setLabel] = useState(() => (editingPrayer ? (editingPrayer.label ?? '') : 'OPENING PRAYER'));
  const [text, setText] = useState(() => editingPrayer?.text || '');
  const [reference, setReference] = useState(() => editingPrayer?.reference || '');

  const draftPrayer: PrayerPointItem = {
    id: editingPrayer?.id ?? 'draft',
    label: label.trim() || undefined,
    text: text.trim() || 'PRAYER FOR OUR MAN OF GOD, PASTOR CHRIS',
    reference: reference.trim() || undefined
  };

  const previewVerse: VerseItem = {
    id: `preview-prayer-${draftPrayer.id}`,
    book: draftPrayer.label || 'OPENING PRAYER',
    chapter: 1,
    verse: 1,
    translation: 'PRAYER',
    confidence: 100,
    text: draftPrayer.text,
    isPrayerPoint: true,
    prayerPoint: draftPrayer
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await onSave({
      label: label.trim() || undefined,
      text: text.trim(),
      reference: reference.trim() || undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 text-fuchsia-400 font-bold text-sm">
            <Flame className="w-4 h-4" />
            <span>{editingPrayer ? 'Edit Prayer Point' : 'New Opening Prayer Point'}</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label htmlFor="prayer-label" className="text-slate-300 font-bold block mb-1">Top Label (Optional)</label>
            <input
              id="prayer-label"
              type="text"
              placeholder="e.g. OPENING PRAYER (leave empty for headline only)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-amber-300 font-bold uppercase focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <div>
            <label htmlFor="prayer-text" className="text-slate-300 font-bold block mb-1">Prayer Point</label>
            <textarea
              id="prayer-text"
              rows={2}
              required
              placeholder="e.g. PRAYER FOR OUR MAN OF GOD, PASTOR CHRIS"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-black uppercase focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <div>
            <label htmlFor="prayer-ref" className="text-slate-300 font-bold block mb-1">Supporting Scripture / Focus (Optional)</label>
            <input
              id="prayer-ref"
              type="text"
              placeholder="e.g. Ephesians 6:19-20 · Boldness and utterance in the Gospel"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Strip preview (Rhapsody color)</span>
            <div
              className="rounded-lg overflow-hidden border border-slate-800 bg-[#090a10] flex flex-col justify-end"
              style={{ aspectRatio: state.ribbonHeight === '35%' ? 16 / (9 * 0.35) : 16 / (9 * 0.3) }}
            >
              <LoveWorldRibbon verse={previewVerse} isCompact={true} template={state.activeTemplate} ribbonHeight={state.ribbonHeight} />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
            {editingPrayer && onDelete ? (
              <button
                type="button"
                onClick={(e) => {
                  onClose();
                  onDelete(editingPrayer.id, e);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 font-semibold text-xs transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : <div />}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-white font-bold transition shadow-lg"
              >
                {editingPrayer ? 'Save Changes' : 'Add Prayer Point'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

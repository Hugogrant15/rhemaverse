import React, { useMemo, useState } from 'react';
import { ClipboardPaste, X, Plus } from 'lucide-react';
import { parseBulkLines, ParsedBulkLine } from '../../utils/announcementText';

interface BulkPasteModalProps {
  mode: 'announcements' | 'prayers';
  onImport: (items: ParsedBulkLine[]) => void;
  onClose: () => void;
}

export const BulkPasteModal: React.FC<BulkPasteModalProps> = ({ mode, onImport, onClose }) => {
  const [raw, setRaw] = useState('');
  const parsed = useMemo(() => parseBulkLines(raw), [raw]);
  const isPrayer = mode === 'prayers';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.length) return;
    onImport(parsed);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 shrink-0">
          <div className={`flex items-center gap-2 font-bold text-sm ${isPrayer ? 'text-fuchsia-400' : 'text-amber-400'}`}>
            <ClipboardPaste className="w-4 h-4" />
            <span>{isPrayer ? 'Bulk Paste Opening Prayer Points' : 'Bulk Paste Church Announcements'}</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs flex-1 flex flex-col min-h-0">
          <div>
            <label htmlFor="bulk-paste-input" className="text-slate-200 font-bold block mb-1">
              Paste one {isPrayer ? 'prayer point' : 'announcement'} per line (from WhatsApp, Notes, or bulletin)
            </label>
            <textarea
              id="bulk-paste-input"
              rows={6}
              autoFocus
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={
                isPrayer
                  ? '1. PRAYER FOR OUR MAN OF GOD, PASTOR CHRIS\n2. PRAYER FOR TODAY’S SERVICE: Acts 19:20\n3. PRAYER FOR FIRST TIMERS AND NEW CONVERTS'
                  : '1. MIDWEEK SERVICE: holds this Wednesday at 6:00 PM in the Main Auditorium.\n2. FOUNDATION SCHOOL GRADUATION comes up this Sunday in all Group churches.\n3. CELL MINISTRY DAY: All cell leaders meet after service.'
              }
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-slate-100 font-medium focus:outline-none focus:border-amber-500"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Numbering and bullets (1., 2., •, -) are stripped automatically. Use a colon (:) to split Headline and details if desired.
            </p>
          </div>

          {parsed.length > 0 && (
            <div className="flex-1 min-h-0 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-1.5 max-h-48">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Preview ({parsed.length} {isPrayer ? (parsed.length === 1 ? 'prayer point' : 'prayer points') : parsed.length === 1 ? 'announcement' : 'announcements'} ready)
              </div>
              {parsed.map((item, i) => (
                <div key={i} className="text-[11px] bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5">
                  <span className="font-mono text-slate-500 mr-1.5">#{i + 1}</span>
                  {item.title && <span className="font-black uppercase text-amber-300 mr-1.5">{item.title}</span>}
                  <span className="text-slate-100 font-semibold">{item.body}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-800 flex justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={parsed.length === 0}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-bold transition shadow-lg disabled:opacity-40 ${
                isPrayer
                  ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add {parsed.length || ''} to Deck</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react';
import { Flame, Play, Edit3, Trash2 } from 'lucide-react';
import { PrayerPointItem } from '../../data/samplePrayerPoints';

interface PrayerPointsListProps {
  prayers: PrayerPointItem[];
  selectedPrayerId: string;
  isPrayerLive: (p: PrayerPointItem) => boolean;
  onSelect: (id: string) => void;
  onPushLive: (p: PrayerPointItem) => void;
  onEdit: (p: PrayerPointItem) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export const PrayerPointsList: React.FC<PrayerPointsListProps> = ({
  prayers,
  selectedPrayerId,
  isPrayerLive,
  onSelect,
  onPushLive,
  onEdit,
  onDelete
}) => {
  return (
    <>
      {prayers.map((p, idx) => {
        const isSelected = p.id === selectedPrayerId;
        const live = isPrayerLive(p);

        return (
          <div
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={`p-2.5 rounded-lg border transition-all cursor-pointer relative group ${
              live
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500/60 ring-1 ring-emerald-500/30'
                : isSelected
                ? 'bg-fuchsia-50 dark:bg-slate-800/90 border-fuchsia-500/60'
                : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 truncate">
                #{idx + 1} · {p.label || 'OPENING PRAYER'}
              </span>

              {live ? (
                <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider animate-pulse shrink-0">
                  ● ON AIR
                </span>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onPushLive(p);
                  }}
                  className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2 py-0.5 rounded bg-fuchsia-500 hover:bg-fuchsia-400 text-white font-bold text-[10px] transition shrink-0 cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Push Live</span>
                </button>
              )}
            </div>

            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase mt-1 line-clamp-2">
              {p.text}
            </h3>

            {p.reference && (
              <p className="text-[10px] text-slate-600 dark:text-slate-300 font-medium mt-0.5 line-clamp-2">{p.reference}</p>
            )}

            <div className="mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-end text-[10px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(p);
                  }}
                  className="hover:text-amber-400 p-0.5"
                  title="Edit"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => onDelete(p.id, e)}
                  className="hover:text-rose-400 p-0.5"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {prayers.length === 0 && (
        <div className="text-center py-10 text-slate-500 text-xs">
          <Flame className="w-7 h-7 mx-auto mb-2 opacity-30" />
          <p>No prayer points found</p>
        </div>
      )}
    </>
  );
};

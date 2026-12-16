import React from 'react';
import { Megaphone, Play, Edit3, Trash2 } from 'lucide-react';
import { AnnouncementItem } from '../../data/sampleAnnouncements';
import { countExtras, realTitle, stripSentence } from '../../utils/announcementText';

interface AnnouncementsListProps {
  announcements: AnnouncementItem[];
  selectedAnnId: string;
  isAnnLive: (ann: AnnouncementItem) => boolean;
  onSelect: (id: string) => void;
  onPushLive: (ann: AnnouncementItem) => void;
  onEdit: (ann: AnnouncementItem) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export const AnnouncementsList: React.FC<AnnouncementsListProps> = ({
  announcements,
  selectedAnnId,
  isAnnLive,
  onSelect,
  onPushLive,
  onEdit,
  onDelete
}) => {
  return (
    <>
      {announcements.map((ann, idx) => {
        const isSelected = ann.id === selectedAnnId;
        const live = isAnnLive(ann);

        return (
          <div
            key={ann.id}
            onClick={() => onSelect(ann.id)}
            className={`p-2.5 rounded-lg border transition-all cursor-pointer relative group ${
              live
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500/60 ring-1 ring-emerald-500/30'
                : isSelected
                ? 'bg-amber-50 dark:bg-slate-800/90 border-amber-500/60 dark:border-amber-500/50'
                : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-mono text-slate-500">#{idx + 1}</span>

              {live ? (
                <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider animate-pulse">
                  ● ON AIR
                </span>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onPushLive(ann);
                  }}
                  className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Push Live</span>
                </button>
              )}
            </div>

            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1 line-clamp-1">
              {realTitle(ann) ?? 'Untitled announcement'}
            </h3>

            {stripSentence(ann) && (
              <p className="text-[10px] text-slate-600 dark:text-slate-300 font-medium mt-0.5 line-clamp-2">{stripSentence(ann)}</p>
            )}

            <div className="mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
              <span>{countExtras(ann) > 0 ? 'Strip + full-screen extras' : 'Strip only'}</span>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(ann);
                  }}
                  className="hover:text-amber-400 p-0.5"
                  title="Edit"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => onDelete(ann.id, e)}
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

      {announcements.length === 0 && (
        <div className="text-center py-10 text-slate-500 text-xs">
          <Megaphone className="w-7 h-7 mx-auto mb-2 opacity-30" />
          <p>No announcements found</p>
        </div>
      )}
    </>
  );
};

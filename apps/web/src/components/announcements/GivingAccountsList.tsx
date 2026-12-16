import React, { useState } from 'react';
import { CreditCard, Play, Edit3, Trash2, Copy, Check } from 'lucide-react';
import { GivingAccount } from '../../data/sampleData';
import { givingLines, givingTitle } from '../../utils/givingText';

interface GivingAccountsListProps {
  accounts: GivingAccount[];
  selectedGivingId: string;
  isGivingLive: (acc: GivingAccount) => boolean;
  onSelect: (id: string) => void;
  onPushLive: (acc: GivingAccount) => void;
  onEdit: (acc: GivingAccount) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export const GivingAccountsList: React.FC<GivingAccountsListProps> = ({
  accounts,
  selectedGivingId,
  isGivingLive,
  onSelect,
  onPushLive,
  onEdit,
  onDelete
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyAccount = (text: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <>
      {accounts.map((acc) => {
        const isSelected = acc.id === selectedGivingId;
        const live = isGivingLive(acc);

        return (
          <div
            key={acc.id}
            onClick={() => onSelect(acc.id)}
            className={`p-2.5 rounded-lg border transition-all cursor-pointer relative group ${
              live
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/70 dark:border-emerald-400/70 ring-1 ring-emerald-500/40 dark:ring-emerald-400/50'
                : isSelected
                ? 'bg-emerald-50/70 dark:bg-slate-800/90 border-emerald-500/60 dark:border-emerald-500/50'
                : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 mb-1">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide truncate">
                {givingTitle(acc)}
              </span>

              {live ? (
                <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider animate-pulse">
                  ● ON AIR
                </span>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onPushLive(acc);
                  }}
                  className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px] transition cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Push Live</span>
                </button>
              )}
            </div>

            {givingLines(acc).map((l, i) => (
              <div key={i} className={`space-y-0.5 ${i > 0 ? 'pt-2 mt-1.5 border-t border-slate-200 dark:border-slate-800/50' : 'pt-0.5'}`}>
                {i > 0 && l.name !== givingTitle(acc) && (
                  <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300/80 uppercase truncate">{l.name}</p>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-mono font-black text-slate-900 dark:text-white tracking-wider">{l.number}</span>
                  <button
                    onClick={(e) => handleCopyAccount(l.number, `${acc.id}-${i + 1}`, e)}
                    title="Copy account number"
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 transition cursor-pointer"
                  >
                    {copiedId === `${acc.id}-${i + 1}` ? (
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase">{l.bank}</p>
              </div>
            ))}

            <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-end text-[10px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(acc);
                  }}
                  className="hover:text-emerald-400 p-0.5"
                  title="Edit"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => onDelete(acc.id, e)}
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

      {accounts.length === 0 && (
        <div className="text-center py-10 text-slate-500 text-xs">
          <CreditCard className="w-7 h-7 mx-auto mb-2 opacity-30" />
          <p>No giving accounts found</p>
        </div>
      )}
    </>
  );
};

import React, { useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';

interface BulkSelectBarProps {
  /** Ids currently shown in the list (Select all applies to these) */
  visibleIds: string[];
  checkedIds: Set<string>;
  onChange: (next: Set<string>) => void;
  onDeleteChecked: () => void;
  busy?: boolean;
}

/** Select-all + "Delete selected" bar for a media list; pairs with a checkbox on each item. */
export const BulkSelectBar: React.FC<BulkSelectBarProps> = ({ visibleIds, checkedIds, onChange, onDeleteChecked, busy = false }) => {
  const checkedVisible = visibleIds.filter((id) => checkedIds.has(id)).length;
  const allChecked = visibleIds.length > 0 && checkedVisible === visibleIds.length;
  const someChecked = checkedVisible > 0 && !allChecked;
  const selectAllRef = useRef<HTMLInputElement>(null);

  // A partly-selected list shows the dash state, like a file manager
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someChecked;
  }, [someChecked]);

  const toggleAll = () => {
    const next = new Set(checkedIds);
    if (allChecked) visibleIds.forEach((id) => next.delete(id));
    else visibleIds.forEach((id) => next.add(id));
    onChange(next);
  };

  if (visibleIds.length === 0) return null;

  return (
    <div className="px-3 py-1.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950">
      <label className="flex items-center gap-2 text-[11px] font-bold text-slate-300 cursor-pointer select-none">
        <input
          ref={selectAllRef}
          type="checkbox"
          checked={allChecked}
          onChange={toggleAll}
          className="w-3.5 h-3.5 accent-rose-500 cursor-pointer"
          aria-label="Select all"
        />
        {checkedIds.size > 0 ? `${checkedIds.size} selected` : 'Select all'}
      </label>
      <button
        onClick={onDeleteChecked}
        disabled={checkedIds.size === 0 || busy}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition bg-rose-600 hover:bg-rose-500 text-white disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
        title="Delete every checked item"
      >
        <Trash2 className="w-3 h-3" />
        <span>Delete selected{checkedIds.size > 0 ? ` (${checkedIds.size})` : ''}</span>
      </button>
    </div>
  );
};


import React, { useState } from 'react';
import { ArrowDown, Trash2 } from 'lucide-react';
import { INITIAL_TRANSCRIPT } from '../data/sampleData';
import { confirmDestructiveAction } from '../utils/alerts';

interface TranscriptionPaneProps {
  liveSegments?: Array<{ id: string; timestamp: string; text: string }>;
}

export const TranscriptionPane: React.FC<TranscriptionPaneProps> = ({ liveSegments = [] }) => {
  const [staticSegments, setStaticSegments] = useState(INITIAL_TRANSCRIPT);
  const [isFollowingLive, setIsFollowingLive] = useState(true);

  const allSegments = [...liveSegments, ...staticSegments];

  const clearSegments = async () => {
    const confirmed = await confirmDestructiveAction({
      title: 'Clear Speech Transcripts?',
      text: 'This will clear all captured speech transcript segments from this session view.',
      confirmButtonText: 'Yes, Clear Log'
    });
    if (confirmed) {
      setStaticSegments([]);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#0f1117] border-r border-slate-300 dark:border-slate-800/80 overflow-hidden">
      {/* Pane Header: Primary Speech Capture Core */}
      <div className="h-10 px-3.5 border-b border-slate-300 dark:border-slate-800 flex items-center justify-between text-xs select-none bg-slate-50/80 dark:bg-transparent">
        <div className="flex items-center gap-2">
          <span className="font-serif italic text-slate-400 dark:text-slate-500 font-bold">01</span>
          <span className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide text-[11px] flex items-center gap-1.5">
            Voice Capture
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono text-[9px] font-bold border border-amber-500/20">
            PRIMARY CORE
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-[10px] font-mono">
            <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">AUTO</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-400 font-bold">SPEECH</span>
          </div>
          <span className="text-[11px] text-slate-500">{allSegments.length} items</span>
          <button
            onClick={clearSegments}
            className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 transition ml-1"
            title="Clear transcription log"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Rolling Speech Transcript List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs text-slate-800 dark:text-slate-300 font-normal leading-relaxed">
        {allSegments.map((seg) => (
          <div key={seg.id} className="flex items-start gap-3 hover:bg-slate-100 dark:hover:bg-slate-800/30 p-2 rounded-lg transition border border-transparent hover:border-slate-200 dark:hover:border-slate-800/40">
            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 pt-0.5 shrink-0">{seg.timestamp}</span>
            <p className="flex-1 text-slate-800 dark:text-slate-200 font-medium">{seg.text}</p>
          </div>
        ))}
      </div>

      {/* Bottom Following Live Anchor */}
      <div className="p-2 border-t border-slate-300 dark:border-slate-800/80 flex items-center justify-center bg-slate-50 dark:bg-[#0d0f14]/80">
        <button
          onClick={() => setIsFollowingLive(!isFollowingLive)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200 dark:bg-slate-800/80 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-300 dark:border-slate-700/60 transition shadow-sm"
        >
          <ArrowDown className="w-3 h-3 text-amber-500" />
          <span>Following live speech</span>
        </button>
      </div>
    </div>
  );
};

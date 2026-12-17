import React from 'react';
import { Home, BookOpen, Music, Megaphone, ListOrdered, Globe, Grid, Settings, Flame, Film } from 'lucide-react';

interface LeftDockProps {
  activeModule: 'sermon' | 'lyrics' | 'rhapsody' | 'media' | 'announcements' | 'bible' | 'service';
  onSelectModule: (mod: 'sermon' | 'lyrics' | 'rhapsody' | 'media' | 'announcements' | 'bible' | 'service') => void;
  onOpenNetworkCast: () => void;
  onOpenMultiView: () => void;
  onOpenSettings: () => void;
}

export const LeftDock: React.FC<LeftDockProps> = ({
  activeModule,
  onSelectModule,
  onOpenNetworkCast,
  onOpenMultiView,
  onOpenSettings
}) => {
  return (
    <aside className="w-14 bg-[#fbfaf7] dark:bg-[#0a0c10] border-r border-stone-200/90 dark:border-slate-800/80 flex flex-col items-center justify-between py-3 select-none z-20 shrink-0 transition-colors">
      <div className="flex flex-col items-center gap-3">
        {/* Home / Sermon AI Cockpit */}
        <button
          onClick={() => onSelectModule('sermon')}
          title="Live Sermon & Voice Scripture Cockpit"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'sermon'
              ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white dark:text-slate-950 shadow-md shadow-amber-500/25 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-100 hover:bg-amber-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <Home className="w-4 h-4" />
        </button>

        {/* Bible Explorer */}
        <button
          onClick={() => onSelectModule('bible')}
          title="Manual Scripture Library"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'bible'
              ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white dark:text-slate-950 shadow-md shadow-amber-500/25 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-100 hover:bg-amber-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <BookOpen className="w-4 h-4" />
        </button>

        {/* Worship Lyrics Module */}
        <button
          onClick={() => onSelectModule('lyrics')}
          title="Choir & Worship Lyrics Module"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'lyrics'
              ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white dark:text-slate-950 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/30 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <Music className="w-4 h-4" />
        </button>

        {/* Rhapsody of Realities Daily Devotional Module */}
        <button
          onClick={() => onSelectModule('rhapsody')}
          title="Rhapsody of Realities Daily Devotional Module (Pastor Chris)"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'rhapsody'
              ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white dark:text-slate-950 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/30 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <Flame className="w-4 h-4" />
        </button>

        {/* Media board: videos, fliers, audio clips and the live feed (replaces the separate Video and Picture sections) */}
        <button
          onClick={() => onSelectModule('media')}
          title="Media: videos, fliers, audio and the live feed"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'media'
              ? 'bg-rose-600 text-white shadow-md ring-2 ring-rose-400/30 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <Film className="w-4 h-4" />
        </button>

        {/* Church Announcements Module (End-of-Service / Pre-Service) */}
        <button
          onClick={() => onSelectModule('announcements')}
          title="Church Announcements Module (Post-Sermon / Pre-Service)"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'announcements'
              ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white dark:text-slate-950 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/30 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <Megaphone className="w-4 h-4" />
        </button>

        {/* Service Order Playlist */}
        <button
          onClick={() => onSelectModule('service')}
          title="Service Run-of-Show Order"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
            activeModule === 'service'
              ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white dark:text-slate-950 shadow-md shadow-amber-500/25 font-bold'
              : 'text-stone-500 dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-100 hover:bg-amber-500/10 dark:hover:bg-slate-800/60'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
        </button>

        {/* Network & Displays Cast Hub */}
        <button
          onClick={onOpenNetworkCast}
          title="Network Cast Hub & OBS Display Links"
          className="w-9 h-9 rounded-lg text-stone-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10 dark:hover:bg-slate-800/60 flex items-center justify-center transition"
        >
          <Globe className="w-4 h-4" />
        </button>

        {/* Live Multi-View Matrix */}
        <button
          onClick={onOpenMultiView}
          title="Live 3-Screen Multi-View Matrix Monitor"
          className="w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-slate-200 dark:hover:bg-slate-800/60 flex items-center justify-center transition"
        >
          <Grid className="w-4 h-4" />
        </button>
      </div>

      {/* Studio Hardware & Settings */}
      <button
        onClick={onOpenSettings}
        title="Studio & Hardware Settings"
        className="w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800/60 flex items-center justify-center transition"
      >
        <Settings className="w-4 h-4" />
      </button>
    </aside>
  );
};
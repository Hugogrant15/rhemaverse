import React from 'react';
import { 
  Sparkles, Maximize2, User, Eye, EyeOff, XCircle, ChevronLeft, ChevronRight, Tv, Layers 
} from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';
import { fetchScripturePassage } from '../services/bibleService';

interface LiveOutputPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

export const LiveOutputPane: React.FC<LiveOutputPaneProps> = ({ state, updateState }) => {
  const { activeVerse, activeTemplate, isOnAir, isTextCleared, isBlackout, displayMode, latencyMs } = state;
  const isLowerThird = displayMode === 'lower-third';

  const toggleClearText = () => {
    updateState((prev) => ({ ...prev, isTextCleared: !prev.isTextCleared }));
  };

  const toggleBlackout = () => {
    updateState((prev) => ({ ...prev, isBlackout: !prev.isBlackout }));
  };

  const toggleMode = () => {
    updateState((prev) => ({
      ...prev,
      displayMode: prev.displayMode === 'lower-third' ? 'full' : 'lower-third'
    }));
  };

  const stepVerse = async (delta: number) => {
    if (!activeVerse || activeVerse.isSong || activeVerse.isAnnouncement) return;
    const targetVerse = Math.max(1, activeVerse.verse + delta);
    try {
      const res = await fetchScripturePassage(
        activeVerse.book,
        activeVerse.chapter,
        targetVerse,
        activeVerse.translation
      );
      if (res.source === 'not_found') {
        return;
      }
      updateState((prev) => ({
        ...prev,
        activeVerse: {
          ...prev.activeVerse,
          id: `${prev.activeVerse.book}-${prev.activeVerse.chapter}-${targetVerse}-${prev.activeVerse.translation}`.toLowerCase(),
          verse: targetVerse,
          text: res.text
        }
      }));
    } catch (err) {
      console.error('Failed to step verse:', err);
    }
  };

  const prevVerse = () => stepVerse(-1);
  const nextVerse = () => stepVerse(1);

  const openProjectorWindow = () => {
    window.open('/projector', 'RhemaVerseProjector', 'width=1280,height=720,menubar=no,toolbar=no,location=no');
  };

  // Determine if active scripture text is long (e.g. AMP with bracketed notes or long passage)
  const isLongText = (activeVerse?.text?.length || 0) > 130;

  return (
    <div className="flex-1 flex flex-col bg-slate-100 dark:bg-[#0b0d13] select-none h-full overflow-hidden transition-colors">
      {/* 1. Top Title & State Bar */}
      <div className="h-10 px-3.5 border-b border-slate-300 dark:border-slate-800/80 flex items-center justify-between bg-slate-50 dark:bg-[#0e111a] shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-amber-500 font-mono text-xs font-bold italic">03</span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-200 tracking-wider">LIVE OUTPUT</span>
        </div>

        <div className="flex items-center gap-1.5">
          {isOnAir && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
              <span>ON AIR</span>
              <span className="text-slate-500 font-mono font-normal">{latencyMs}ms</span>
            </div>
          )}

          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold text-[10px]">
            PGM
          </span>

          {/* 1-Tap Return to 100% Camera / Hide Scripture Button (Hotkey: C) */}
          <button
            onClick={toggleClearText}
            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
              isTextCleared
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25'
            }`}
            title="Press C to Hide Scripture and return screen to 100% Camera Feed"
          >
            {isTextCleared ? (
              <>
                <Eye className="w-3 h-3" />
                <span>Show Scripture (C)</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3 h-3" />
                <span>Clear / 100% Camera (C)</span>
              </>
            )}
          </button>

          {/* Auto-Dismiss Timer Dropdown */}
          <select
            value={state.autoDismissSeconds || 0}
            onChange={(e) => updateState({ autoDismissSeconds: Number(e.target.value) })}
            className="text-[10px] font-mono bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-1 text-slate-700 dark:text-slate-300 cursor-pointer"
            title="Auto-Dismiss: Automatically return to 100% camera feed after set duration"
          >
            <option value={0}>Auto-Clear: Off</option>
            <option value={15}>Auto-Clear: 15s</option>
            <option value={25}>Auto-Clear: 25s</option>
            <option value={40}>Auto-Clear: 40s</option>
            <option value={60}>Auto-Clear: 60s</option>
          </select>
        </div>
      </div>

      {/* 2. Streamlined Consolidated Bar: Quick Swap Translations + Layout Switcher */}
      <div className="px-3 py-1.5 bg-slate-200/80 dark:bg-[#090b10] border-b border-slate-300 dark:border-slate-800/80 flex items-center justify-between shrink-0 gap-2">
        {/* Left: Instant Translation Switcher (When Scripture is Active) */}
        {activeVerse && !activeVerse.isSong && !activeVerse.isAnnouncement ? (
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400 mr-0.5">Quick:</span>
            {[
              { code: 'KJV', key: '1' },
              { code: 'NIV', key: '2' },
              { code: 'AMP', key: '3' },
              { code: 'NLT', key: '4' },
              { code: 'MSG', key: '5' }
            ].map(({ code, key }) => {
              const isActive = activeVerse.translation === code;
              return (
                <button
                  key={code}
                  onClick={async () => {
                    const res = await fetchScripturePassage(activeVerse.book, activeVerse.chapter, activeVerse.verse, code);
                    updateState({
                      selectedTranslation: code,
                      activeVerse: {
                        ...activeVerse,
                        id: `${activeVerse.book}-${activeVerse.chapter}-${activeVerse.verse}-${code}`.toLowerCase(),
                        translation: code,
                        text: res.text
                      }
                    });
                  }}
                  title={`Switch live to ${code} (Hotkey: ${key})`}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-0.5 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                      : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-transparent'
                  }`}
                >
                  <span>{code}</span>
                  <span className={`text-[8px] font-mono ${isActive ? 'text-slate-900 font-extrabold' : 'text-slate-400 dark:text-slate-500'}`}>[{key}]</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300">
            <span className="text-slate-500 font-medium">Layout:</span>
            <span className={`font-bold ${isLowerThird ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'}`}>
              {isLowerThird ? '▬ LoveWorld Ribbon' : '⛶ Full Slide'}
            </span>
          </div>
        )}

        {/* Right: Layout Toggle & Projector Window Launch */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={toggleMode}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-amber-400 font-semibold text-[10px] transition border border-slate-300 dark:border-transparent"
            title="Toggle between Full Slide and LoveWorld Ribbon (Hotkey: L)"
          >
            {isLowerThird ? <Tv className="w-3 h-3 text-amber-500" /> : <Layers className="w-3 h-3 text-amber-500" />}
            <span>{isLowerThird ? 'Full' : 'Ribbon'}</span>
          </button>

          <button
            onClick={openProjectorWindow}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow"
            title="Launch Projector Window"
          >
            <Maximize2 className="w-2.5 h-2.5" />
            <span className="hidden sm:inline">Projector</span>
          </button>
        </div>
      </div>

      {/* 3. Live Projection Screen Mirror Canvas (Auto-Scales Text to 100% Fit) */}
      <div className="flex-1 p-2 flex flex-col items-center justify-center bg-black/10 dark:bg-black/40 relative overflow-hidden">
        <div
          className={`w-full max-w-xl rounded-xl shadow-2xl border border-slate-300 dark:border-slate-800 relative flex flex-col transition-all duration-300 overflow-hidden aspect-video ${
            isLowerThird
              ? 'justify-between bg-slate-950/80'
              : 'justify-center text-center'
          } ${isLongText ? 'p-3 md:p-4' : 'p-4 md:p-5'}`}
          style={{
            fontFamily: activeTemplate.fontFamily
          }}
        >
          {/* Backdrop Layer */}
          {isBlackout ? (
            <div className="absolute inset-0 bg-black pointer-events-none" />
          ) : isLowerThird ? (
            <div className="absolute inset-0 bg-gradient-to-b from-[#1e1b4b] via-[#0f172a] to-[#020617] pointer-events-none" />
          ) : activeTemplate.backgroundImage ? (
            <>
              <img
                src={activeTemplate.backgroundImage}
                alt={activeTemplate.name}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-black/40 backdrop-blur-[0.5px] pointer-events-none" />
            </>
          ) : (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: activeTemplate.backgroundStyle }}
            />
          )}
          {/* If Lower Third: Show Camera / Stage Area with Pastor Icon */}
          {isLowerThird && !isBlackout && (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400/80 border border-dashed border-purple-500/30 rounded-lg m-2 bg-purple-950/20 pointer-events-none">
              <User className="w-7 h-7 mb-0.5 text-amber-400 opacity-80" />
              <span className="text-[9px] uppercase font-bold tracking-wider text-amber-300/90">
                Live Camera Feed (Pastor 100% Visible)
              </span>
              <span className="text-[8px] text-slate-400">Auditorium / Broadcast Stage View</span>
            </div>
          )}

          {/* LOWER THIRD: THE SIGNATURE LOVEWORLD RIBBON PREVIEW */}
          {isLowerThird && !isBlackout && !isTextCleared && activeVerse && (
            <LoveWorldRibbon verse={activeVerse} isCompact={true} template={activeTemplate} />
          )}

          {/* FULL SCREEN MODE: FULL SCRIPTURE PASSAGE (Zero Cut-Off) */}
          {!isLowerThird && !isBlackout && !isTextCleared && activeVerse && (
            <div className="relative z-10 w-full text-center space-y-1 overflow-y-auto scrollbar-none flex flex-col justify-center">
              {activeVerse.isAnnouncement && activeVerse.announcement ? (
                <div className="space-y-1 p-2.5 rounded-xl bg-slate-950/80 border border-amber-500/40 text-left">
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[9px] font-black uppercase tracking-wider">
                    ANNOUNCEMENTS
                  </span>
                  <h3 className="text-xs md:text-sm font-black text-amber-200 uppercase line-clamp-1">
                    {activeVerse.announcement.title}
                  </h3>
                  <p className="text-[10px] text-slate-300 font-medium line-clamp-1">
                    {activeVerse.announcement.dateTime} · {activeVerse.announcement.venue}
                  </p>
                </div>
              ) : (
                <>
                  {!activeVerse.isSong && (
                    <h2
                      className={`font-bold tracking-wide drop-shadow-md ${
                        isLongText ? 'text-sm md:text-base mb-0.5' : 'text-base md:text-lg mb-1'
                      }`}
                      style={{ color: activeTemplate.accentColor }}
                    >
                      {activeVerse.book} {activeVerse.chapter}:{activeVerse.verse}{' '}
                      <span className="text-xs font-sans font-normal opacity-80 text-slate-300">
                        — {activeVerse.translation}
                      </span>
                    </h2>
                  )}

                  {activeVerse.isSong ? (
                    <div className="space-y-1">
                      {(activeVerse.songLines || [activeVerse.text]).map((line, i) => (
                        <p key={i} className="text-xs md:text-sm font-extrabold text-white leading-snug drop-shadow">
                          {line.trim()}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p
                      className={`text-slate-100 font-medium drop-shadow-lg ${
                        isLongText
                          ? 'text-[11px] md:text-xs leading-normal'
                          : 'text-xs md:text-sm leading-relaxed'
                      }`}
                    >
                      <sup className="text-[10px] text-amber-400 font-bold mr-1">{activeVerse.verse}</sup>
                      {activeVerse.text}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Cleared or Blackout watermark */}
          {(isBlackout || isTextCleared) && (
            <div className="font-mono text-xs flex flex-col items-center justify-center gap-1.5 z-10 h-full py-4 text-center">
              {isBlackout ? (
                <div className="flex items-center gap-2 text-rose-500 font-bold">
                  <XCircle className="w-5 h-5 text-rose-500 animate-pulse" />
                  <span>BLACKOUT ACTIVE</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-bold text-xs shadow-md">
                    <Tv className="w-3.5 h-3.5 text-emerald-500" />
                    <span>🎥 100% CLEAN CAMERA FEED ACTIVE</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-sans">
                    Lower-third hidden · Pastor in full view · Press <b>C</b> or <b>Space</b> to show verse
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom Stepper Toolbar */}
      <div className="p-2 border-t border-slate-800/80 bg-[#0d0f14]/90 space-y-1 select-none shrink-0">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 font-mono">Ch. {activeVerse?.chapter || 1}</span>
            <div className="flex items-center gap-1">
              <button onClick={prevVerse} className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition">
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button onClick={nextVerse} className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition">
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase truncate max-w-[150px]">
              {activeVerse?.book} {activeVerse?.chapter}:{activeVerse?.verse}
            </span>
            <span className="text-[9px] font-mono px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {activeVerse?.translation}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
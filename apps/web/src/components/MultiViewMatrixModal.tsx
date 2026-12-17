import React, { useState, useEffect } from 'react';
import { Grid, X, Clock, Tv, Monitor, Layers, EyeOff, XCircle } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';

interface MultiViewMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

export const MultiViewMatrixModal: React.FC<MultiViewMatrixModalProps> = ({
  isOpen,
  onClose,
  state,
  updateState
}) => {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen) return null;

  const { activeVerse, activeTemplate, isTextCleared, isBlackout, timerSeconds, timerRunning, stageMessage } = state;
  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  const timerStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 dark:bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-[#fffdf9] dark:bg-[#090b10] border border-stone-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="h-14 px-6 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between bg-[#fbfaf7] dark:bg-[#0e111a] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <Grid className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#141926] dark:text-slate-100">Live Multi-View Output Matrix</h2>
                <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-mono text-[9px] font-black uppercase tracking-wider animate-pulse">
                  ● PGM LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Simultaneous real-time monitor for Projector, Stage & Broadcast</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-amber-600 dark:text-amber-400 font-bold">
              <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{timeStr}</span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3-Screen Live Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-5 overflow-y-auto">
          {/* SCREEN 1: AUDITORIUM PROJECTOR */}
          <div className="flex flex-col space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-400">
                <Tv className="w-3.5 h-3.5" />
                <span>1. AUDITORIUM PROJECTOR</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">1080p PGM</span>
            </div>

            <div className="aspect-video bg-black rounded-xl border border-slate-800 overflow-hidden relative flex flex-col justify-end p-2.5 shadow-xl">
              {/* Background */}
              {activeTemplate.backgroundImage ? (
                <img
                  src={activeTemplate.backgroundImage}
                  alt={activeTemplate.name}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                />
              ) : (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: activeTemplate.backgroundStyle }}
                />
              )}
              <div className="absolute inset-0 bg-black/40 pointer-events-none" />

              {/* Text */}
              {!isTextCleared && !isBlackout && activeVerse && (
                <div className="relative z-10 p-2 rounded-lg bg-black/60 backdrop-blur-sm border border-white/10 space-y-0.5">
                  <span className="text-[10px] font-black text-amber-300 block truncate">
                    {activeVerse.book} {activeVerse.chapter}:{activeVerse.verse} ({activeVerse.translation})
                  </span>
                  <p className="text-[9px] text-white/95 line-clamp-3 leading-snug">
                    "{activeVerse.text}"
                  </p>
                </div>
              )}

              {/* Watermark overlay */}
              {(isBlackout || isTextCleared) && (
                <div className="absolute inset-0 bg-black/90 flex items-center justify-center text-[10px] font-mono font-bold text-slate-400 gap-1 z-20">
                  {isBlackout ? <XCircle className="w-3.5 h-3.5 text-rose-500" /> : <EyeOff className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{isBlackout ? 'BLACKOUT' : 'TEXT CLEARED'}</span>
                </div>
              )}
            </div>
          </div>

          {/* SCREEN 2: STAGE CONFIDENCE MONITOR */}
          <div className="flex flex-col space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-sky-400">
                <Monitor className="w-3.5 h-3.5" />
                <span>2. STAGE CONFIDENCE MONITOR</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">PASTOR DISPLAY</span>
            </div>

            <div className="aspect-video bg-black rounded-xl border border-slate-800 overflow-hidden relative flex flex-col justify-between p-3 text-amber-300 shadow-xl">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-1 text-[9px] font-bold">
                <span className="text-white">STAGE PROMPTER</span>
                {(timerRunning || Boolean(activeVerse?.isTimer)) && (
                  <span className="font-mono text-red-500 font-bold">{timerStr} {timerRunning ? '▶' : '⏸'}</span>
                )}
              </div>

              {stageMessage ? (
                <div className="p-1 rounded bg-amber-500 text-slate-950 font-black text-[9px] truncate">
                  ⚠ {stageMessage}
                </div>
              ) : null}

              <div className="my-auto space-y-0.5">
                <span className="text-[10px] font-bold text-white block">
                  {activeVerse?.book} {activeVerse?.chapter}:{activeVerse?.verse}
                </span>
                <p className="text-[9px] text-amber-200 line-clamp-3 leading-tight font-medium">
                  "{activeVerse?.text}"
                </p>
              </div>

              <div className="text-[8px] text-slate-500 border-t border-slate-800/80 pt-1 flex justify-between">
                <span>NEXT: {activeVerse?.book} {activeVerse?.chapter}:{(activeVerse?.verse || 0) + 1}</span>
                <span>Active</span>
              </div>
            </div>
          </div>

          {/* SCREEN 3: OBS BROADCAST LOWER-THIRD */}
          <div className="flex flex-col space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-purple-400">
                <Layers className="w-3.5 h-3.5" />
                <span>3. OBS / LIVE STREAM OVERLAY</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">TRANSPARENT FEED</span>
            </div>

            <div className="aspect-video bg-slate-950 rounded-xl border border-slate-800 overflow-hidden relative flex flex-col justify-end p-2 shadow-xl bg-[radial-gradient(#1e1e2d_1px,transparent_1px)] [background-size:12px_12px]">
              <div className="absolute top-2 left-2 text-[8px] font-mono text-purple-400 bg-purple-950/80 px-1.5 py-0.5 rounded border border-purple-500/30">
                CAMERA FEED SIMULATION
              </div>

              {!isTextCleared && !isBlackout && activeVerse && (
                <div className="relative z-10 w-full scale-[0.65] origin-bottom -mb-1">
                  <LoveWorldRibbon
                    verse={activeVerse}
                    template={activeTemplate}
                    isCompact={true}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Output Triggers Footer */}
        <div className="h-14 px-6 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between bg-[#fbfaf7] dark:bg-[#0e111a] shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateState({ isTextCleared: !isTextCleared })}
              className={`px-3 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                isTextCleared ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-[#efece4] dark:bg-slate-800 text-[#262c3a] dark:text-slate-300 hover:bg-[#e5dfd2] dark:hover:bg-slate-700'
              }`}
            >
              Clear Text
            </button>

            <button
              onClick={() => updateState({ isBlackout: !isBlackout })}
              className={`px-3 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                isBlackout ? 'bg-rose-600 text-white font-bold' : 'bg-[#efece4] dark:bg-slate-800 text-[#262c3a] dark:text-slate-300 hover:bg-[#e5dfd2] dark:hover:bg-slate-700'
              }`}
            >
              Emergency Blackout
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

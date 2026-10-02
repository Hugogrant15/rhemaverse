
import React from 'react';
import { useStudioState } from '../stores/studioStore';

export const StageDisplay: React.FC = () => {
  const { state } = useStudioState();
  const { activeVerse, timerSeconds, timerRunning, stageMessage } = state;

  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  const isUrgent = timerSeconds < 60 && timerSeconds > 0;
  const isExpired = timerSeconds === 0;

  return (
    <div className="h-screen w-screen bg-black text-amber-300 p-8 flex flex-col justify-between font-sans select-none overflow-hidden">
      {/* Top Header: Title & Dynamic Countdown Timer */}
      <div className="flex justify-between items-center border-b border-amber-500/40 pb-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl font-black text-white tracking-wide">STAGE CONFIDENCE</span>
          <span className="px-3 py-1 rounded bg-amber-500/20 text-amber-400 font-mono text-xs font-bold border border-amber-500/40">
            {state.serviceName || 'SUNDAY SERVICE'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {timerRunning && (
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
          )}
          <span
            className={`text-3xl font-mono font-black tracking-wider px-4 py-1 rounded-lg ${
              isExpired
                ? 'bg-rose-600 text-white animate-pulse'
                : isUrgent
                ? 'bg-amber-600 text-white animate-bounce'
                : 'bg-slate-900 border border-amber-500/40 text-amber-300'
            }`}
          >
            {timeFormatted} {isExpired ? 'TIME UP' : 'REMAINING'}
          </span>
        </div>
      </div>

      {/* Prominent Stage Message Alert Banner (If Broadcasted from Media Booth) */}
      {stageMessage && (
        <div className="my-3 px-6 py-4 rounded-2xl bg-amber-500 text-slate-950 border-4 border-amber-300 shadow-2xl flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-4">
            <span className="text-3xl font-black">⚠ MESSAGE FOR PASTOR:</span>
            <span className="text-3xl font-black tracking-wide uppercase underline">{stageMessage}</span>
          </div>
          <span className="px-3 py-1 rounded bg-black text-amber-400 font-mono text-sm font-bold">
            PROMPTER ACTIVE
          </span>
        </div>
      )}

      {/* Main Scripture or Lyric Slide */}
      <div className="my-auto space-y-4 max-w-6xl">
        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight">
          {activeVerse.book} {activeVerse.chapter}:{activeVerse.verse}
          {activeVerse.translation && (
            <span className="ml-3 text-3xl font-mono text-amber-400/90 font-bold">
              ({activeVerse.translation})
            </span>
          )}
        </h1>
        <p className="text-3xl md:text-4xl text-amber-300 leading-snug font-bold">
          "{activeVerse.text}"
        </p>
      </div>

      {/* Footer Info */}
      <div className="text-slate-400 text-lg font-medium border-t border-slate-800 pt-4 flex justify-between items-center">
        <span>NEXT: {activeVerse.book} {activeVerse.chapter}:{(activeVerse.verse || 0) + 1}</span>
        <span className="text-sm font-mono text-slate-500">RhemaVerse Live Sync Stage System</span>
      </div>
    </div>
  );
};

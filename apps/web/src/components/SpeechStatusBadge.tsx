import React from 'react';
import { SpeechHealth, SpeechStatus } from '../hooks/useRealAudioRecognition';

// Only problem states get a badge; healthy states stay quiet. Complete class literals per state.
const BADGES: Record<SpeechHealth, { label: string; className: string } | null> = {
  idle: null,
  live: null,
  offline: null,
  slow: { label: 'SLOW NETWORK', className: 'bg-amber-500/20 text-amber-300 border-amber-500/50' },
  'no-words': { label: 'NO WORDS', className: 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse' },
  reconnecting: { label: 'RECONNECTING', className: 'bg-amber-500/20 text-amber-300 border-amber-500/50 animate-pulse' },
  fallback: { label: 'WEAK NETWORK · OFFLINE AI', className: 'bg-purple-500/20 text-purple-300 border-purple-500/50' }
};

/** Small warning badge for the live transcript pill; hover shows the full explanation. */
export const SpeechStatusBadge: React.FC<{ status?: SpeechStatus }> = ({ status }) => {
  const badge = status ? BADGES[status.health] : null;
  if (!status || !badge) return null;
  return (
    <span
      className={`shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-black tracking-wider ${badge.className}`}
      title={status.detail}
      role="status"
    >
      {badge.label}
    </span>
  );
};

/** Dot colour for the status line in the speech menu. */
export function speechHealthDotClass(health: SpeechHealth): string {
  switch (health) {
    case 'live':
      return 'bg-emerald-400';
    case 'offline':
    case 'fallback':
      return 'bg-purple-400';
    case 'no-words':
      return 'bg-rose-400 animate-pulse';
    case 'slow':
    case 'reconnecting':
      return 'bg-amber-400 animate-pulse';
    default:
      return 'bg-slate-500';
  }
}

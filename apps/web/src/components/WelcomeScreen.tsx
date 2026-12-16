import React, { useEffect } from 'react';
import { ArrowRight, Film, Mic, MonitorUp, Music } from 'lucide-react';

export const WELCOME_SEEN_KEY = 'rv_welcomed_v1';
export const WELCOME_SESSION_KEY = 'rv_session_welcomed';

export type WelcomeMode = 'first-time' | 'returning';

interface WelcomeScreenProps {
  mode: WelcomeMode;
  onEnter: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Mic,
    title: 'Voice Scripture AI',
    desc: 'Catches spoken references live via Deepgram Nova-3, Chrome Speech, or Offline AI.'
  },
  {
    icon: Music,
    title: 'Worship & Choir',
    desc: 'Song lyrics, choir intro banners, and full-screen or lower-third ribbons.'
  },
  {
    icon: Film,
    title: 'Media, Rhapsody & Giving',
    desc: 'Videos, audio, daily devotionals, announcements, prayer & offering plates.'
  },
  {
    icon: MonitorUp,
    title: 'Multi-Screen Broadcast',
    desc: 'Projector, Feelworld/vMix green key feed, and pastor Stage Confidence monitor.'
  }
] as const;

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ mode, onEnter }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnter]);

  useEffect(() => {
    if (mode !== 'returning') return;
    const timer = setTimeout(() => {
      onEnter();
    }, 2200);
    return () => clearTimeout(timer);
  }, [mode, onEnter]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to RhemaVerse"
      onClick={mode === 'returning' ? onEnter : undefined}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#070a12] text-slate-100 p-6 select-none overflow-y-auto"
    >
      {/* Subtle radial gold & indigo glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full bg-amber-500/10 blur-[130px]" />
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[520px] h-[360px] rounded-full bg-indigo-600/10 blur-[120px]" />
      </div>

      {mode === 'returning' ? (
        <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full animate-[fadeIn_0.25s_ease-out]">
          <img
            src="/brand/rhemaverse-logo.png"
            alt="RhemaVerse"
            className="w-full max-w-[300px] sm:max-w-[340px] h-auto object-contain mb-5 drop-shadow-[0_12px_36px_rgba(234,179,8,0.18)]"
          />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1.5">
            Welcome to RhemaVerse
          </h1>
          <p className="text-sm text-slate-400 mb-6">
            Real-Time Voice Scripture &amp; Church Broadcast Studio
          </p>

          <div className="w-56 h-1 rounded-full bg-slate-800/90 overflow-hidden mb-6">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 rounded-full"
              style={{ animation: 'rvSplashLoad 2.2s linear forwards' }}
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEnter();
            }}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer"
          >
            Enter Studio
            <ArrowRight className="w-4 h-4" />
          </button>

          <style>{`@keyframes rvSplashLoad { from { width: 0%; } to { width: 100%; } }`}</style>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center text-center max-w-2xl w-full bg-[#0d121f]/90 border border-amber-500/20 rounded-3xl px-6 py-8 sm:px-10 sm:py-10 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <img
            src="/brand/rhemaverse-logo.png"
            alt="RhemaVerse"
            className="w-full max-w-[260px] sm:max-w-[320px] h-auto object-contain mb-5 drop-shadow-[0_12px_32px_rgba(234,179,8,0.18)]"
          />

          <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold tracking-widest uppercase mb-3">
            Church Projection &amp; Voice Scripture Studio
          </span>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-2.5">
            Welcome to RhemaVerse
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed mb-6">
            Everything your media desk needs for live voice scripture detection, worship lyrics, Rhapsody, announcements, media playback, and multi-screen broadcast — online or offline.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left mb-7">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800/90"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white mb-0.5">{item.title}</div>
                    <div className="text-[11px] text-slate-400 leading-snug">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onEnter}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-sm sm:text-base shadow-lg shadow-amber-500/25 transition cursor-pointer"
          >
            Enter Studio
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-slate-500 mt-3.5">
            You can reopen this overview anytime from File &rarr; Welcome screen
          </p>
        </div>
      )}
    </div>
  );
};

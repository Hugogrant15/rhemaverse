import React, { useEffect, useState } from 'react';
import { ArrowRight, Film, Mic, MonitorUp, Moon, Music, Sun } from 'lucide-react';

export const WELCOME_SEEN_KEY = 'rv_welcomed_v1';
export const WELCOME_SESSION_KEY = 'rv_session_welcomed';

export type WelcomeMode = 'first-time' | 'returning';

interface WelcomeScreenProps {
  mode: WelcomeMode;
  onSelectTheme?: (next: 'dark' | 'light') => void;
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

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  mode,
  onSelectTheme,
  onEnter
}) => {
  const [splashTheme, setSplashTheme] = useState<'light' | 'dark'>('light');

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

  const isLight = splashTheme === 'light';

  const handleToggleSplashTheme = () => {
    const next = isLight ? 'dark' : 'light';
    setSplashTheme(next);
    onSelectTheme?.(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to RhemaVerse"
      onClick={mode === 'returning' ? onEnter : undefined}
      className={`fixed inset-0 z-[100] h-screen w-screen overflow-hidden flex items-center justify-center p-4 sm:p-6 select-none transition-colors ${
        isLight ? 'bg-[#f6f2e8] text-[#141926]' : 'bg-[#070a12] text-slate-100'
      }`}
    >
      {/* Subtle radial gold & indigo ambient glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[580px] h-[580px] rounded-full blur-[130px] ${
            isLight ? 'bg-amber-400/20' : 'bg-amber-500/10'
          }`}
        />
        <div
          className={`absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[340px] rounded-full blur-[120px] ${
            isLight ? 'bg-indigo-300/20' : 'bg-indigo-600/10'
          }`}
        />
      </div>

      {mode === 'returning' ? (
        <div
          className={`relative z-10 flex flex-col items-center text-center max-w-md w-full px-6 py-7 rounded-3xl transition-colors backdrop-blur-xl ${
            isLight
              ? 'bg-[#fffdf9]/95 border border-amber-700/15 shadow-[0_24px_70px_rgba(20,25,38,0.12)]'
              : 'bg-[#0d121f]/80 border border-amber-500/15 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
          }`}
        >
          <img
            src="/brand/rhemaverse-logo.png"
            alt="RhemaVerse"
            className={`w-full max-w-[205px] h-auto object-contain mb-4 ${
              isLight
                ? 'drop-shadow-[0_6px_18px_rgba(180,130,20,0.2)]'
                : 'drop-shadow-[0_12px_32px_rgba(234,179,8,0.18)]'
            }`}
          />
          <h1
            className={`text-2xl font-extrabold tracking-tight mb-1 ${
              isLight ? 'text-[#141926]' : 'text-white'
            }`}
          >
            Welcome to RhemaVerse
          </h1>
          <p className={`text-xs sm:text-sm mb-5 ${isLight ? 'text-[#525866]' : 'text-slate-400'}`}>
            Real-Time Voice Scripture &amp; Church Broadcast Studio
          </p>

          <div
            className={`w-52 h-1 rounded-full overflow-hidden mb-5 ${
              isLight ? 'bg-stone-200' : 'bg-slate-800/90'
            }`}
          >
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 rounded-full"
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
        <div
          className={`relative z-10 w-full max-w-4xl rounded-3xl px-6 py-6 sm:px-8 sm:py-7 backdrop-blur-xl transition-colors ${
            isLight
              ? 'bg-[#fffdf9]/95 border border-amber-700/15 shadow-[0_24px_70px_rgba(20,25,38,0.12)]'
              : 'bg-[#0d121f]/90 border border-amber-500/20 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
          }`}
        >
          <button
            type="button"
            onClick={handleToggleSplashTheme}
            title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            className={`absolute top-4 right-4 sm:top-5 sm:right-5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
              isLight
                ? 'bg-[#f3efe5] hover:bg-[#ebe4d4] text-[#262c3a] border border-stone-300/80'
                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {isLight ? <Moon className="w-3.5 h-3.5 text-amber-700" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
            <span>{isLight ? 'Dark mode' : 'Light mode'}</span>
          </button>

          <div className="grid grid-cols-1 md:grid-cols-[0.95fr_1.05fr] gap-6 sm:gap-8 items-center">
            {/* Left column: Official Logo + Welcome Message + CTA */}
            <div className="flex flex-col items-center md:items-start text-center md:text-left">
              <img
                src="/brand/rhemaverse-logo.png"
                alt="RhemaVerse"
                className={`w-full max-w-[165px] sm:max-w-[190px] h-auto object-contain mb-3 ${
                  isLight
                    ? 'drop-shadow-[0_6px_18px_rgba(180,130,20,0.22)]'
                    : 'drop-shadow-[0_12px_32px_rgba(234,179,8,0.2)]'
                }`}
              />

              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase mb-2.5 ${
                  isLight
                    ? 'bg-amber-500/15 border border-amber-600/25 text-amber-800'
                    : 'bg-amber-500/10 border border-amber-500/30 text-amber-300'
                }`}
              >
                Church Projection &amp; Voice Scripture Studio
              </span>

              <h1
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight mb-2 ${
                  isLight ? 'text-[#141926]' : 'text-white'
                }`}
              >
                Welcome to RhemaVerse
              </h1>

              <p
                className={`text-xs sm:text-sm leading-relaxed mb-5 max-w-md ${
                  isLight ? 'text-[#525866]' : 'text-slate-300'
                }`}
              >
                All-in-one voice scripture detection, worship lyrics, Rhapsody, media playback, and multi-screen broadcast — online or offline.
              </p>

              <button
                type="button"
                onClick={onEnter}
                className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/25 transition cursor-pointer"
              >
                Enter Studio
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className={`text-[11px] mt-3 ${isLight ? 'text-stone-500' : 'text-slate-500'}`}>
                Reopen anytime from File &rarr; Welcome screen
              </p>
            </div>

            {/* Right column: 4 Compact Studio Highlights */}
            <div className="space-y-2.5 text-left">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={`flex items-start gap-3 p-3 rounded-2xl transition-colors ${
                      isLight
                        ? 'bg-[#f7f4ec] border border-stone-200/90'
                        : 'bg-slate-900/75 border border-slate-800/90'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0 ${
                        isLight
                          ? 'border border-amber-600/25 text-amber-700'
                          : 'border border-amber-500/30 text-amber-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className={`text-xs font-bold mb-0.5 ${isLight ? 'text-[#141926]' : 'text-white'}`}>
                        {item.title}
                      </div>
                      <div className={`text-[11px] leading-snug ${isLight ? 'text-[#525866]' : 'text-slate-400'}`}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

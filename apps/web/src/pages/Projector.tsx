import React, { useState, useEffect } from 'react';
import { useStudioState } from '../stores/studioStore';
import { Maximize, Minimize, Layers, Tv, Calendar, MapPin, Sparkles, CreditCard } from 'lucide-react';
import { LoveWorldRibbon } from '../components/LoveWorldRibbon';

export const Projector: React.FC = () => {
  const { state, updateState } = useStudioState();
  const { activeVerse, activeTemplate, isBlackout, isTextCleared, displayMode } = state;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [isTransparentForOBS, setIsTransparentForOBS] = useState(false);

  // Monitor browser fullscreen state
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Auto-hide control buttons when mouse is idle
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowControls(false), 2500);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen request error:', err);
    }
  };

  const toggleDisplayMode = () => {
    updateState({ displayMode: displayMode === 'lower-third' ? 'full' : 'lower-third' });
  };

  if (isBlackout) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center">
        <span className="text-slate-800 text-xs font-mono">BLACKOUT</span>
      </div>
    );
  }

  const isLowerThird = displayMode === 'lower-third';
  const isAnnouncement = Boolean(activeVerse?.isAnnouncement);
  const ann = activeVerse?.announcement;

  return (
    <div
      className={`h-screen w-screen relative select-none overflow-hidden transition-all duration-500 ${
        isLowerThird
          ? 'bg-transparent flex flex-col justify-end'
          : 'flex flex-col items-center justify-center p-8 md:p-16'
      }`}
      style={{
        fontFamily: activeTemplate.fontFamily
      }}
    >
      {/* Background Backdrop Layer (Displays active template unless in Transparent OBS broadcast mode) */}
      {!isTransparentForOBS && activeTemplate.id !== 'song-ndi' && (
        activeTemplate.backgroundImage ? (
          <>
            <img
              src={activeTemplate.backgroundImage}
              alt={activeTemplate.name}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            <div
              className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
                isLowerThird ? 'bg-black/50 backdrop-blur-[0.5px]' : 'bg-black/40 backdrop-blur-[0.5px]'
              }`}
            />
          </>
        ) : (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: activeTemplate.backgroundStyle }}
          />
        )
      )}
      {/* Floating Operator Controls (Fades out when mouse is still) */}
      <div
        className={`fixed top-4 right-4 z-50 flex items-center gap-2 transition-opacity duration-300 ${
          showControls || !isFullscreen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Toggle between Auditorium Backdrop vs 100% Transparent OBS Live Feed */}
        {isLowerThird && (
          <button
            onClick={() => setIsTransparentForOBS(!isTransparentForOBS)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-2xl backdrop-blur-md transition ${
              isTransparentForOBS
                ? 'bg-emerald-950/90 text-emerald-400 border-emerald-500/60'
                : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:text-white'
            }`}
            title="Toggle between Auditorium Stage Backdrop and 100% Transparent Camera Overlay for OBS"
          >
            <span>{isTransparentForOBS ? '🎥 Transparent (OBS Feed)' : '🌌 Stage Backdrop (Auditorium)'}</span>
          </button>
        )}

        {/* Toggle Mode: Lower Third vs Full Screen */}
        <button
          onClick={toggleDisplayMode}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-xs font-semibold text-amber-400 border border-slate-700/80 shadow-2xl backdrop-blur-md transition"
        >
          {isLowerThird ? <Tv className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
          <span>{isLowerThird ? 'Switch to Full Screen' : 'Switch to LoveWorld Ribbon'}</span>
        </button>

        {/* 1-Click Go Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-2xl transition"
        >
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? 'Exit Fullscreen' : '⛶ Go Fullscreen'}</span>
        </button>
      </div>

      {/* MODE 1: THE SIGNATURE LOVEWORLD ROYAL BROADCAST RIBBON (Bottom of screen) */}
      {isLowerThird && !isTextCleared && activeVerse && (
        <div className="relative z-10 w-full">
          <LoveWorldRibbon verse={activeVerse} template={activeTemplate} />
        </div>
      )}

      {/* MODE 2: FULL-SCREEN CINEMATIC SLIDE */}
      {!isLowerThird && !isTextCleared && activeVerse && (
        <div className="relative z-10 max-w-5xl w-full text-center space-y-6 animate-fade-in">
          {/* A. ANNOUNCEMENT FULL-SCREEN CARD */}
          {isAnnouncement && ann ? (
            <div className="p-8 md:p-12 rounded-3xl bg-slate-950/80 border border-amber-500/40 backdrop-blur-xl shadow-2xl space-y-6 text-left relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

              {/* High-Visibility Header: ONLY ANNOUNCEMENTS */}
              <div className="flex items-center gap-3">
                <span className="px-5 py-1.5 rounded-full bg-amber-400/25 text-amber-300 border-2 border-amber-400/60 text-sm md:text-base font-black tracking-widest uppercase shadow-lg shadow-amber-500/20">
                  ANNOUNCEMENTS
                </span>
              </div>

              {/* Title */}
              <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 drop-shadow-2xl tracking-wide uppercase leading-tight">
                {ann.title}
              </h1>

              {/* Date & Venue Pill */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-sm md:text-base font-bold text-amber-200">
                  <Calendar className="w-4 h-4 text-amber-400" />
                  <span>{ann.dateTime}</span>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-sm md:text-base font-bold text-slate-100">
                  <MapPin className="w-4 h-4 text-amber-400" />
                  <span>{ann.venue}</span>
                </div>
              </div>

              {/* Details Points */}
              <div className="space-y-3.5 pt-2">
                {ann.details.map((point, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0 mt-0.5 text-amber-300 text-sm font-bold">
                      ✦
                    </div>
                    <p className="text-lg md:text-2xl text-slate-100 font-medium leading-relaxed drop-shadow-md">
                      {point}
                    </p>
                  </div>
                ))}
              </div>

              {/* Giving Bank Details (if present) */}
              {ann.givingDetails && ann.givingDetails.length > 0 && (
                <div className="pt-4 p-5 rounded-2xl bg-slate-900/90 border border-emerald-500/50 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold uppercase tracking-wider">
                    <CreditCard className="w-5 h-5" />
                    <span>Church Bank Details & Giving Channels</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {ann.givingDetails.map((bank, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
                        <p className="text-sm font-bold text-emerald-300">{bank.bankName}</p>
                        <p className="text-2xl md:text-3xl font-mono font-black text-white tracking-widest my-1">{bank.accountNumber}</p>
                        <p className="text-xs md:text-sm text-slate-300 font-semibold">{bank.accountName}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer CTA */}
              {ann.ctaOrContact && (
                <div className="pt-4 border-t border-white/15 flex items-center justify-between">
                  <span className="text-base md:text-lg text-amber-300 font-bold">
                    {ann.ctaOrContact}
                  </span>
                  <span className="text-xs text-slate-400">
                    RhemaVerse Live Projection
                  </span>
                </div>
              )}
            </div>
          ) : activeVerse.isSong ? (
            /* B. WORSHIP SONG SLIDE */
            <div className="space-y-4">
              {(activeVerse.songLines || [activeVerse.text]).map((line, i) => (
                <p key={i} className="text-3xl md:text-5xl font-extrabold text-white drop-shadow-2xl tracking-wide leading-tight">
                  {line.trim()}
                </p>
              ))}
            </div>
          ) : (
            /* C. SCRIPTURE PASSAGE SLIDE */
            <div className="space-y-6">
              <h1
                className="text-4xl md:text-6xl font-bold tracking-wide drop-shadow-2xl"
                style={{ color: activeTemplate.accentColor }}
              >
                {activeVerse.book} {activeVerse.chapter}:{activeVerse.verse}{' '}
                <span className="text-2xl font-sans font-normal opacity-80 text-slate-300">
                  — {activeVerse.translation}
                </span>
              </h1>

              <p className="text-2xl md:text-4xl text-slate-100 font-medium leading-relaxed drop-shadow-2xl">
                <sup className="text-xl text-amber-400 font-bold mr-2">{activeVerse.verse}</sup>
                {activeVerse.text}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
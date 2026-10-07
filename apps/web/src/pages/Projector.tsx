import React, { useState, useEffect } from 'react';
import { useStudioState } from '../stores/studioStore';
import { Maximize, Minimize, Layers, Tv, Calendar, MapPin, Sparkles, CreditCard, Video, VideoOff, Target } from 'lucide-react';
import { LoveWorldRibbon } from '../components/LoveWorldRibbon';
import { useCameraVideo } from '../hooks/useCameraVideo';
import { CameraLiveLayer } from '../components/CameraLiveLayer';
import { formatMoney, getCampaignStats } from '../utils/pledgeUtils';

export const Projector: React.FC = () => {
  const { state, updateState } = useStudioState();
  const { activeVerse, activeTemplate, isBlackout, isTextCleared, displayMode } = state;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [isTransparentForOBS, setIsTransparentForOBS] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rv_projector_transparent');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true; // Default 100% transparent across the board
  });

  // Direct Live Camera Feed (vMix Video / HDMI Capture Card / Webcam)
  const { devices: cameraDevices, stream: cameraStream } = useCameraVideo(
    Boolean(state.cameraEnabled),
    state.selectedCameraId
  );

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
          : 'flex flex-col items-center justify-center p-3 md:p-6 lg:p-8 max-h-screen'
      }`}
      style={{
        fontFamily: activeTemplate.fontFamily
      }}
    >
      {/* 1. Direct Live Camera Feed Layer (vMix Video / HDMI Capture Card / Webcam) */}
      {state.cameraEnabled && (
        <>
          <CameraLiveLayer stream={cameraStream} />
          {/* Subtle contrast gradient for lower-third legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
        </>
      )}

      {/* 2. Static Background Backdrop Layer (Displays active template when camera is off) */}
      {!state.cameraEnabled && !isTransparentForOBS && activeTemplate.id !== 'song-ndi' && (
        activeTemplate.backgroundImage ? (
          <>
            <img
              src={activeTemplate.backgroundImage}
              alt={activeTemplate.name}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            {!activeVerse?.isSong && (
              <div
                className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
                  isLowerThird ? 'bg-black/50 backdrop-blur-[0.5px]' : 'bg-black/40 backdrop-blur-[0.5px]'
                }`}
              />
            )}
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
        {/* Toggle Live Camera (vMix / HDMI / Webcam) */}
        <button
          onClick={() => updateState((prev) => ({ ...prev, cameraEnabled: !prev.cameraEnabled }))}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-2xl backdrop-blur-md transition ${
            state.cameraEnabled
              ? 'bg-rose-950/90 text-rose-300 border-rose-500/60 ring-1 ring-rose-500/40'
              : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:text-white'
          }`}
          title="Toggle Direct Live Camera Video Feed (vMix Video / HDMI Capture Card / Webcam)"
        >
          {state.cameraEnabled ? <Video className="w-3.5 h-3.5 text-rose-400 animate-pulse" /> : <VideoOff className="w-3.5 h-3.5 text-slate-400" />}
          <span>{state.cameraEnabled ? '🎥 Live Camera ON' : '📷 Camera Feed'}</span>
        </button>

        {/* Camera Device Switcher (when multiple cameras available) */}
        {state.cameraEnabled && cameraDevices.length > 0 && (
          <select
            value={state.selectedCameraId || cameraDevices[0]?.deviceId}
            onChange={(e) => updateState({ selectedCameraId: e.target.value })}
            className="bg-slate-900/95 text-slate-200 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-400 shadow-2xl backdrop-blur-md"
            title="Select Camera / Video Source (e.g. vMix Video, OBS Virtual Camera, HDMI Capture)"
          >
            {cameraDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
        )}

        {/* Toggle between Auditorium Backdrop vs 100% Transparent OBS Live Feed */}
        {isLowerThird && !state.cameraEnabled && (
          <button
            onClick={() => {
              setIsTransparentForOBS((prev) => {
                const next = !prev;
                try {
                  localStorage.setItem('rv_projector_transparent', String(next));
                } catch {}
                return next;
              });
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-2xl backdrop-blur-md transition cursor-pointer ${
              isTransparentForOBS
                ? 'bg-emerald-950/90 text-emerald-400 border-emerald-500/60'
                : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:text-white'
            }`}
            title="Toggle between 100% Transparent Camera Overlay for OBS and Auditorium Stage Backdrop"
          >
            <span>{isTransparentForOBS ? '🎥 Transparent (OBS / Live Feed)' : '🌌 Stage Backdrop (Auditorium)'}</span>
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
        <div className={`relative z-10 w-full ${state.ribbonHeight === '35%' ? 'h-[35vh] max-h-[35vh]' : 'h-[30vh] max-h-[30vh]'} overflow-hidden flex flex-col justify-end transition-all duration-300`}>
          <LoveWorldRibbon verse={activeVerse} template={activeTemplate} ribbonHeight={state.ribbonHeight} />
        </div>
      )}

      {/* MODE 2: FULL-SCREEN CINEMATIC SLIDE */}
      {!isLowerThird && !isTextCleared && activeVerse && (
        <div className="relative z-10 max-w-6xl w-full h-full max-h-full flex flex-col items-center justify-center text-center animate-fade-in py-1">
          {/* A. FULL-SCREEN CINEMATIC TARGET GIVING & PLEDGE TRACKER */}
          {activeVerse.isPledgeTracker && (activeVerse.pledgeCampaign || state.pledgeCampaign) ? (() => {
            const camp = activeVerse.pledgeCampaign || state.pledgeCampaign;
            const campStats = getCampaignStats(camp);
            const latestPledge = camp.pledges.length > 0 ? camp.pledges[camp.pledges.length - 1] : null;

            return (
              <div className="w-full max-w-5xl mx-auto h-full max-h-full flex flex-col items-center justify-between py-1 md:py-3 gap-2 md:gap-3 animate-fade-in">
                {/* Header Tag & Campaign Title */}
                <div className="space-y-1.5 md:space-y-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs md:text-sm font-black uppercase tracking-widest backdrop-blur-md">
                    <Target className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-400 animate-pulse" />
                    <span>Church Target Giving</span>
                  </span>
                  <h1 className="text-2xl md:text-4xl lg:text-5xl font-black uppercase tracking-wider text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] line-clamp-2 px-2">
                    {camp.title}
                  </h1>
                  {/* Prominent Bold Vibrant Green Target Goal Banner */}
                  <div className="pt-0.5">
                    <span className="inline-block px-4 py-1 rounded-xl bg-emerald-950/90 text-emerald-400 border-2 border-emerald-500/70 text-lg md:text-2xl lg:text-3xl font-mono font-black tracking-wider uppercase shadow-[0_0_24px_rgba(52,211,153,0.4)]">
                      TARGET GOAL: {formatMoney(camp.targetAmount, camp.currency)}
                    </span>
                  </div>
                </div>

                {/* Main Large Numbers: Red when counting down deficit, Green when surpassed */}
                {camp.mode === 'countdown' ? (
                  <div className="py-2 flex-1 flex flex-col items-center justify-center space-y-1.5 md:space-y-2 min-h-0">
                    <span
                      className={`text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-mono font-black tracking-tight sm:tracking-normal md:tracking-wider leading-none whitespace-nowrap block drop-shadow-[0_8px_32px_rgba(0,0,0,0.95)] ${
                        campStats.isTargetMet ? 'text-emerald-400 animate-pulse' : 'text-rose-500'
                      }`}
                      style={{
                        textShadow: campStats.isTargetMet
                          ? '0 0 60px rgba(52, 211, 153, 0.65), 0 8px 32px rgba(0,0,0,0.95)'
                          : '0 0 60px rgba(244, 63, 94, 0.6), 0 8px 32px rgba(0,0,0,0.95)'
                      }}
                    >
                      {campStats.isTargetMet ? `+${formatMoney(campStats.surplus, camp.currency)}` : formatMoney(campStats.remaining, camp.currency)}
                    </span>
                    <p className={`text-base md:text-xl lg:text-2xl font-black uppercase tracking-wider ${campStats.isTargetMet ? 'text-emerald-300' : 'text-rose-400'}`}>
                      {campStats.isTargetMet ? '🎯 TARGET MET & SURPASSED! GLORY TO GOD!' : 'REMAINING DEFICIT TO MEET TARGET'}
                    </p>
                  </div>
                ) : (
                  <div className="max-w-3xl w-full mx-auto py-2 flex-1 flex flex-col justify-center space-y-3 min-h-0">
                    <div className="flex items-center justify-between font-mono font-black">
                      <span className="text-3xl md:text-5xl text-white">
                        {formatMoney(campStats.totalRaised, camp.currency)}
                      </span>
                      <span className="text-2xl md:text-4xl text-amber-400">
                        {campStats.progressPercent}%
                      </span>
                    </div>

                    {/* Grand Progress Bar */}
                    <div className="w-full h-6 md:h-8 rounded-full bg-slate-950/80 border-2 border-amber-500/50 p-1 overflow-hidden shadow-2xl backdrop-blur-md">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 transition-all duration-700 shadow-[0_0_24px_rgba(251,191,36,0.9)]"
                        style={{ width: `${Math.min(100, Math.max(3, campStats.progressPercent))}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Footer Stats Strip (Zero pledge counts on screen) */}
                <div className="grid grid-cols-2 gap-4 max-w-xl w-full mx-auto pt-2 shrink-0 border-t border-white/10">
                  <div className="p-2.5 md:p-3 rounded-xl bg-slate-950/70 border border-emerald-500/40 text-center">
                    <span className="text-[10px] md:text-xs uppercase font-bold text-slate-400 block mb-0.5">Target Goal</span>
                    <span className="text-lg md:text-2xl font-mono font-black text-emerald-400">{formatMoney(camp.targetAmount, camp.currency)}</span>
                  </div>
                  <div className="p-2.5 md:p-3 rounded-xl bg-slate-950/70 border border-white/10 text-center">
                    <span className="text-[10px] md:text-xs uppercase font-bold text-slate-400 block mb-0.5">Total Raised So Far</span>
                    <span className="text-lg md:text-2xl font-mono font-black text-white">{formatMoney(campStats.totalRaised, camp.currency)}</span>
                  </div>
                </div>
              </div>
            );
          })() : activeVerse.isTimer ? (
            <div className="flex flex-col items-center justify-center text-center max-w-6xl mx-auto py-12 animate-fade-in select-none">
              {/* Day's Date Header (Date.now() - clean, unboxed text) */}
              <div className="flex items-center gap-3 text-red-400 font-bold uppercase tracking-widest text-lg md:text-2xl mb-4 select-none">
                <Calendar className="w-6 h-6 text-red-400" />
                <span>
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  }).toUpperCase()}
                </span>
              </div>

              {/* Red Digital Studio Countdown Numbers */}
              <span
                className={`text-9xl md:text-[14rem] lg:text-[18rem] font-mono font-black tracking-widest leading-none drop-shadow-[0_8px_32px_rgba(0,0,0,0.95)] ${
                  state.timerSeconds === 0
                    ? 'text-red-600 animate-pulse'
                    : state.timerSeconds < 60
                    ? 'text-red-400 animate-pulse'
                    : 'text-red-500'
                }`}
                style={{
                  textShadow: '0 0 60px rgba(239, 68, 68, 0.55), 0 8px 32px rgba(0, 0, 0, 0.95)'
                }}
              >
                {state.timerSeconds === 0
                  ? '00:00'
                  : `${Math.floor(state.timerSeconds / 60).toString().padStart(2, '0')}:${(state.timerSeconds % 60).toString().padStart(2, '0')}`}
              </span>
            </div>
          ) : activeVerse.isGiving && activeVerse.givingAccount ? (
            <div className="space-y-6 text-center max-w-4xl mx-auto">
              {activeVerse.givingAccount.purpose && (
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black uppercase tracking-wider text-amber-300 drop-shadow-lg">
                  {activeVerse.givingAccount.purpose}
                </h1>
              )}

              {activeVerse.givingAccount.bankName2 && activeVerse.givingAccount.accountNumber2 ? (
                /* 2 Account Numbers */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                  <div className="space-y-3">
                    <p className="text-2xl md:text-4xl font-black uppercase tracking-wider text-slate-100 drop-shadow-md">
                      {activeVerse.givingAccount.bankName}
                    </p>
                    <p className="text-5xl md:text-7xl font-mono font-black text-white tracking-widest drop-shadow-2xl">
                      {activeVerse.givingAccount.accountNumber}
                    </p>
                    <p className="text-xl md:text-3xl font-black uppercase tracking-wider text-slate-200 drop-shadow-md">
                      {activeVerse.givingAccount.accountName}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-2xl md:text-4xl font-black uppercase tracking-wider text-slate-100 drop-shadow-md">
                      {activeVerse.givingAccount.bankName2}
                    </p>
                    <p className="text-5xl md:text-7xl font-mono font-black text-white tracking-widest drop-shadow-2xl">
                      {activeVerse.givingAccount.accountNumber2}
                    </p>
                    <p className="text-xl md:text-3xl font-black uppercase tracking-wider text-slate-200 drop-shadow-md">
                      {activeVerse.givingAccount.accountName2}
                    </p>
                  </div>
                </div>
              ) : (
                /* 1 Account Number Line After Line */
                <div className="space-y-4 pt-2">
                  <p className="text-3xl md:text-5xl font-black uppercase tracking-wider text-slate-100 drop-shadow-lg">
                    {activeVerse.givingAccount.bankName}
                  </p>
                  <p className="text-7xl md:text-8xl lg:text-9xl font-mono font-black text-white tracking-widest drop-shadow-2xl">
                    {activeVerse.givingAccount.accountNumber}
                  </p>
                  <p className="text-3xl md:text-5xl font-black uppercase tracking-wider text-slate-200 drop-shadow-lg">
                    {activeVerse.givingAccount.accountName}
                  </p>
                </div>
              )}
            </div>
          ) : isAnnouncement && ann ? (
            /* B. ANNOUNCEMENT FULL-SCREEN (ALL CAPS, BOLD & HIGH VISIBILITY) */
            <div className="space-y-6 text-center max-w-4xl mx-auto">
              {ann.title && (
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-wide uppercase leading-tight drop-shadow-2xl">
                  {ann.title}
                </h1>
              )}

              {ann.dateTime && (
                <p className="text-2xl md:text-4xl font-black uppercase tracking-wider text-amber-300 drop-shadow-md">
                  {ann.dateTime}
                </p>
              )}

              {ann.venue && (
                <p className="text-xl md:text-3xl font-black uppercase tracking-wider text-slate-100">
                  {ann.venue}
                </p>
              )}

              {ann.details && ann.details.length > 0 && (
                <div className="space-y-3 pt-2">
                  {ann.details.map((point, i) => (
                    <p key={i} className="text-2xl md:text-3xl text-slate-100 font-black uppercase tracking-wide leading-relaxed drop-shadow-md">
                      {point}
                    </p>
                  ))}
                </div>
              )}

              {ann.ctaOrContact && (
                <p className="text-2xl md:text-3xl text-amber-400 font-black uppercase tracking-wider pt-2">
                  {ann.ctaOrContact}
                </p>
              )}
            </div>
          ) : activeVerse.isSong ? (
            /* B. WORSHIP SONG SLIDE (Pure lyrics only, zero section headers) */
            <div className="space-y-4">
              {(activeVerse.songLines || (activeVerse.text ? activeVerse.text.split('\n') : []))
                .filter((line) => {
                  const trimmed = line.trim();
                  return trimmed && !/^(?:\[|\()?(\bverse\s*\d*|\bchorus\s*\d*|\bpre-?chorus\s*\d*|\bbridge\s*\d*|\bintro\s*\d*|\boutro\s*\d*|\btag\s*\d*|\bhook\s*\d*|\bstanza\s*\d*|\bslide\s*\d*|\brefrain\s*\d*|\binterlude\s*\d*)(?:\:\s*|\s*|\)?|\]?)$/i.test(trimmed);
                })
                .map((line, i) => (
                  <p key={i} className="text-3xl md:text-5xl font-extrabold text-white tracking-wide leading-tight">
                    {line.trim()}
                  </p>
                ))}
            </div>
          ) : (
            /* C. SCRIPTURE PASSAGE SLIDE */
            <div className="space-y-4 md:space-y-6 max-w-5xl mx-auto px-4">
              <h1
                className="text-3xl md:text-5xl lg:text-6xl font-bold tracking-wide drop-shadow-2xl"
                style={{ color: activeTemplate.accentColor }}
              >
                {activeVerse.book} {activeVerse.chapter}:{activeVerse.verse}{' '}
                <span className="text-xl md:text-2xl font-sans font-normal opacity-80 text-slate-300">
                  — {activeVerse.translation}
                </span>
              </h1>

              <p className="text-xl md:text-3xl lg:text-4xl text-slate-100 font-medium leading-relaxed drop-shadow-2xl">
                <sup className="text-lg md:text-xl text-amber-400 font-bold mr-2">{activeVerse.verse}</sup>
                {activeVerse.text}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
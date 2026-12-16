import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useStudioState } from '../stores/studioStore';
import { Maximize, Minimize, Layers, Tv, MapPin, Sparkles, CreditCard, Video, VideoOff, Target, Flame, BookOpen, Film, Volume2, VolumeX, EyeOff, Image as ImageIcon } from 'lucide-react';
import { LoveWorldRibbon } from '../components/LoveWorldRibbon';
import { FullScreenScripture } from '../components/FullScreenScripture';
import { TargetGivingFullScreen } from '../components/TargetGivingFullScreen';
import { useCameraVideo } from '../hooks/useCameraVideo';
import { CameraLiveLayer } from '../components/CameraLiveLayer';
import { formatMoney, getCampaignStats } from '../utils/pledgeUtils';
import { useMediaSource } from '../hooks/useMediaSource';
import { createStatusPublisher } from '../services/videoSync';
import { CoverLayer } from '../components/CoverLayer';
import { TimerDisplay } from '../components/TimerDisplay';
import { resolveTimerTitle } from '../utils/timerTitles';
import { ScreenTransition } from '../components/ScreenTransition';
import { VideoDeck } from '../components/VideoDeck';
import { useLiveFeedStream } from '../hooks/useLiveFeedStream';
import { DEFAULT_TRANSITION } from '../data/transitions';
import { countExtras } from '../utils/announcementText';
import { GivingFullScreen } from '../components/GivingFullScreen';
import { SongFullScreen } from '../components/SongFullScreen';
import { ChoirIntroFullScreen } from '../components/ChoirIntroFullScreen';
import { fullScreenBackdrop } from '../utils/stripStyles';

const SCREEN_SOUND_KEY = 'rv_screen_sound';

// v2: the default changed from transparent to the slide look (2026-10-29), so old saved values are ignored
const TRANSPARENT_KEY = 'rv_projector_transparent_v2';

/** Solid key colour behind the strip on the /key output; the switcher removes it (?color=00b140 to change) */
function readKeyColor(): string {
  const param = new URLSearchParams(window.location.search).get('color') ?? '';
  return /^[0-9a-f]{6}$/i.test(param) ? `#${param}` : '#00ff00';
}

interface ProjectorProps {
  /**
   * 'projector' — the auditorium screen, with its own operator buttons.
   * 'key' — the feed for a hardware switcher's chroma key (Feelworld L4): the strip on solid green so the
   *   switcher lays it over its camera; videos, fliers and full-screen slides fill the picture; no buttons.
   */
  output?: 'projector' | 'key';
}

export const Projector: React.FC<ProjectorProps> = ({ output = 'projector' }) => {
  const isKey = output === 'key';
  const keyColor = useRef(readKeyColor()).current;
  const { state, updateState } = useStudioState();
  const { activeVerse, activeTemplate, isBlackout, isTextCleared, displayMode } = state;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [isControlsHiddenByHotkey, setIsControlsHiddenByHotkey] = useState(false);
  // The on-air player (the deck below swaps players on a take; this always points at the on-air one)
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const setVideoPlayer = useCallback((el: HTMLVideoElement | null) => {
    videoPlayerRef.current = el;
  }, []);
  const { src: resolvedCoverUrl } = useMediaSource('image', state.activeCover?.id, state.activeCover?.url);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [isTransparentForOBS, setIsTransparentForOBS] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(TRANSPARENT_KEY);
      if (saved !== null) return saved === 'true';
    } catch {}
    return false; // The auditorium sees the slide look; transparency is for OBS (which has /lower-third)
  });

  // Direct Live Camera Feed (vMix Video / HDMI Capture Card / Webcam)
  const cameraOn = Boolean(state.cameraEnabled) && !isKey;
  const { devices: cameraDevices, stream: cameraStream } = useCameraVideo(
    cameraOn,
    state.selectedCameraId
  );

  // The zonal broadcast captured on the console (reached through the window that opened this one)
  const feedStream = useLiveFeedStream(Boolean(state.liveFeed?.isOnAir), state.liveFeed?.capturedAt);

  // Per-screen sound switch. Off by default: the console normally carries the sound to the PA.
  // `/projector?audio=1` turns it on for a screen that needs its own sound (e.g. an overflow-room TV).
  const [screenSound, setScreenSound] = useState<boolean>(() => {
    if (new URLSearchParams(window.location.search).get('audio') === '1') return true;
    try {
      return localStorage.getItem(SCREEN_SOUND_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const toggleScreenSound = () => {
    const next = !screenSound;
    setScreenSound(next);
    setAudioBlocked(false);
    try {
      localStorage.setItem(SCREEN_SOUND_KEY, String(next));
    } catch {}
    // This click is a user gesture, so Chrome allows the sound to start right away
    const el = videoPlayerRef.current;
    if (el && next && !state.activeVideo?.isMuted) {
      el.muted = false;
      if (state.activeVideo?.isPlaying) el.play().catch(() => {});
    }
  };



  // Tell the console whether this screen is playing sound (and whether Chrome blocked it)
  const screenId = useRef(`screen-${Math.random().toString(36).slice(2, 8)}`).current;
  useEffect(() => {
    const status = createStatusPublisher();
    const send = () => {
      const el = videoPlayerRef.current;
      status.publish({
        outputId: screenId,
        label: isKey ? 'Switcher key output' : 'Projector screen',
        soundOn: screenSound,
        blocked: audioBlocked,
        playing: Boolean(el && !el.paused && state.activeVideo?.isOnAir),
        sentAt: Date.now()
      });
    };
    send();
    const timer = setInterval(send, 2000);
    return () => {
      clearInterval(timer);
      status.close();
    };
  }, [screenId, screenSound, audioBlocked, state.activeVideo?.isOnAir]);

  // Monitor browser fullscreen state
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Auto-hide control buttons when mouse is idle (2 seconds timeout)
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowControls(false), 2000);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, []);

  // Keyboard shortcut: Press 'H' to completely hide or reveal controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setIsControlsHiddenByHotkey((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
  const transition = state.transition ?? DEFAULT_TRANSITION;
  const showText = !isTextCleared && Boolean(activeVerse);
  const textKey = showText && activeVerse ? `${activeVerse.id}|${activeVerse.translation}` : 'none';
  const coverKey = state.activeCover?.isOnAir && resolvedCoverUrl ? `${state.activeCover.id}|${resolvedCoverUrl}` : 'none';
  const isAnnouncement = Boolean(activeVerse?.isAnnouncement);
  const ann = activeVerse?.announcement;
  // Mirrors the full-screen slide router below: scripture is the fallthrough branch
  const isScriptureSlide = Boolean(
    activeVerse &&
      !activeVerse.isPledgeTracker &&
      !activeVerse.isTimer &&
      !(activeVerse.isGiving && activeVerse.givingAccount) &&
      !(activeVerse.isChoirIntro && activeVerse.choirIntro) &&
      !(activeVerse.isPrayerPoint && activeVerse.prayerPoint) &&
      !(isAnnouncement && ann) &&
      !(activeVerse.isRhapsody && activeVerse.rhapsodySlide) &&
      !activeVerse.isSong
  );
  const fullBackdrop = fullScreenBackdrop(activeTemplate, showText ? activeVerse : null);

  return (
    <div
      // Key output has no buttons: double-click anywhere goes full screen (F11 works too), hiding Chrome's address bar
      onDoubleClick={isKey ? () => void toggleFullscreen() : undefined}
      onClick={() => {
        if (audioBlocked && videoPlayerRef.current) {
          videoPlayerRef.current.muted = false;
          videoPlayerRef.current.volume = state.activeVideo?.volume ?? 1;
          videoPlayerRef.current.play().catch(() => {});
          setAudioBlocked(false);
        }
      }}
      className={`h-screen w-screen relative select-none overflow-hidden transition-all duration-500 ${
        showControls && !isControlsHiddenByHotkey && !isKey ? 'cursor-default' : 'cursor-none'
      } ${
        isLowerThird
          ? 'bg-transparent flex flex-col justify-end'
          : 'flex flex-col items-center justify-center p-3 md:p-6 lg:p-8 max-h-screen'
      }`}
      style={{
        fontFamily: activeTemplate.fontFamily,
        // Key output: everything not covered by the strip / video / flier / slide is the key colour
        ...(isKey ? { backgroundColor: keyColor } : {})
      }}
    >
      {/* 1. Direct Live Camera Feed Layer (vMix Video / HDMI Capture Card / Webcam) */}
      {cameraOn && (
        <>
          <CameraLiveLayer stream={cameraStream} />
          {/* Subtle contrast gradient for lower-third legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
        </>
      )}

      {/* 1a. Live feed (the zonal broadcast): full picture, with the strip laid over it */}
      {feedStream && <CameraLiveLayer stream={feedStream} className="absolute inset-0 z-0 w-full h-full object-contain bg-black pointer-events-none" />}

      {/* 1b. Live Church Promo / Video Broadcast Player Layer */}
      {/* Two players: the on-air clip and the Preview one already loaded, so takes cross-fade with no gap */}
      <VideoDeck
        program={state.activeVideo}
        standby={state.mediaPreview?.kind === 'video' ? { videoId: state.mediaPreview.id, videoUrl: state.mediaPreview.url } : null}
        transition={transition}
        audible={screenSound}
        followClock
        onProgramElement={setVideoPlayer}
        onAudioBlocked={() => setAudioBlocked(true)}
      />

      {/* Fade to black (FTB): over everything on this screen, fading with the transition's duration */}
      <div
        className="absolute inset-0 z-[45] bg-black pointer-events-none"
        style={{ opacity: state.ftb ? 1 : 0, transition: `opacity ${transition.durationMs}ms ease-in-out` }}
        aria-hidden
      />

      {/* 1c. Full-Screen Church Cover / Standby Flier — the top layer: blocks video, camera, scripture
          and ribbon completely. Only this screen's own operator controls (z-50) sit above it. */}
      <ScreenTransition contentKey={coverKey} settings={transition} position="absolute" className="inset-0 z-40 pointer-events-none">
        {coverKey !== 'none' && resolvedCoverUrl && (
          <CoverLayer
            src={resolvedCoverUrl}
            title={state.activeCover?.title || 'Church Standby Cover'}
            fitMode={state.activeCover?.fitMode}
            transform={state.activeCover?.transform}
          />
        )}
      </ScreenTransition>

      {/* 2. Static Background Backdrop Layer (Displays active template — or content-synced Full-Screen look — when camera, video, and cover are off) */}
      {/* (key output: no backdrop behind the strip — the key colour must show there) */}
      {!cameraOn && !feedStream && !state.activeVideo?.isOnAir && !state.activeCover?.isOnAir && !(isKey ? isLowerThird : isTransparentForOBS) && activeTemplate.id !== 'song-ndi' && (
        (isLowerThird ? Boolean(activeTemplate.backgroundImage) : fullBackdrop.useTemplateImage) && activeTemplate.backgroundImage ? (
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
            style={{ background: isLowerThird ? activeTemplate.backgroundStyle : fullBackdrop.background }}
          />
        )
      )}
      {/* Floating Operator Controls (Auto-fades out when mouse is idle) — never on the key output */}
      {!isKey && (
      <div
        className={`fixed top-4 right-4 z-50 flex items-center gap-2 transition-opacity duration-300 ${
          showControls && !isControlsHiddenByHotkey ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Quick Hide Controls Button */}
        <button
          onClick={() => setIsControlsHiddenByHotkey(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white text-xs border border-slate-700/80 shadow-2xl backdrop-blur-md transition cursor-pointer"
          title="Hide controls completely (Press 'H' key to unhide anytime)"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span className="text-[10px] font-mono">Hide (H)</span>
        </button>

        {/* This screen's own sound switch (the console has a separate one) */}
        <button
          onClick={toggleScreenSound}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-2xl backdrop-blur-md transition cursor-pointer ${
            screenSound
              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/60'
              : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:text-white'
          }`}
          title="Play video sound from this screen. Leave off when the operator console feeds the PA."
        >
          {screenSound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{screenSound ? 'Sound ON (this screen)' : 'Sound off (this screen)'}</span>
        </button>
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
                  localStorage.setItem(TRANSPARENT_KEY, String(next));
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

        {/* Active Video Status in Floating Controls */}
        {state.activeVideo?.isOnAir && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/90 text-rose-300 border border-rose-500/60 shadow-2xl backdrop-blur-md">
            <Film className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider truncate max-w-[140px]">
              {state.activeVideo.title || 'Live Video'}
            </span>
          </div>
        )}

        {/* Active Cover Flier Status in Floating Controls */}
        {state.activeCover?.isOnAir && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/90 text-emerald-300 border border-emerald-500/60 shadow-2xl backdrop-blur-md">
            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-black uppercase tracking-wider truncate max-w-[140px]">
              {state.activeCover.title || 'Church Flier'}
            </span>
          </div>
        )}

        {/* Browser Autoplay Audio Unblocker */}
        {audioBlocked && state.activeVideo?.isOnAir && (
          <button
            onClick={() => {
              if (videoPlayerRef.current) {
                videoPlayerRef.current.muted = false;
                videoPlayerRef.current.play().catch(() => {});
                setAudioBlocked(false);
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-2xl animate-bounce cursor-pointer"
            title="Click to Enable Video Sound"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Enable Audio</span>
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
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-2xl transition cursor-pointer"
        >
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? 'Exit Fullscreen' : '⛶ Go Fullscreen'}</span>
        </button>
      </div>
      )}

      {/* MODE 1: THE SIGNATURE LOVEWORLD ROYAL BROADCAST RIBBON (Bottom of screen) */}
      {isLowerThird && (
        <ScreenTransition
          contentKey={textKey}
          settings={transition}
          className={`z-10 w-full shrink-0 ${
            (activeVerse?.isGiving && activeVerse.givingAccount && activeVerse.givingAccount.style !== 'band') ||
            (activeVerse?.isAnnouncement && activeVerse.announcement && activeVerse.announcement.style !== 'band') ||
            activeVerse?.isChoirIntro
              ? 'overflow-visible'
              : 'overflow-hidden'
          } ${state.ribbonHeight === '35%' ? 'h-[35vh] max-h-[35vh]' : 'h-[30vh] max-h-[30vh]'}`}
          layerClassName="flex flex-col justify-end"
        >
          {showText && activeVerse && <LoveWorldRibbon verse={activeVerse} template={activeTemplate} ribbonHeight={state.ribbonHeight} />}
        </ScreenTransition>
      )}

      {/* MODE 2: FULL-SCREEN CINEMATIC SLIDE */}
      {!isLowerThird && (
        <ScreenTransition contentKey={textKey} settings={transition} className="z-10 w-full h-full max-h-full" layerClassName="flex flex-col items-center justify-center">
        {showText && activeVerse && (
        <div className={`relative ${isScriptureSlide || activeVerse.isTimer || activeVerse.isSong || activeVerse.isChoirIntro || activeVerse.isPledgeTracker ? 'max-w-[94vw]' : 'max-w-6xl'} w-full h-full max-h-full flex flex-col items-center justify-center text-center py-1`}>
          {/* A. FULL-SCREEN CINEMATIC TARGET GIVING & PLEDGE TRACKER */}
          {activeVerse.isPledgeTracker && (activeVerse.pledgeCampaign || state.pledgeCampaign) ? (
            <TargetGivingFullScreen campaign={activeVerse.pledgeCampaign || state.pledgeCampaign} />
          ) : activeVerse.isTimer ? (
            <TimerDisplay timerSeconds={state.timerSeconds} title={resolveTimerTitle(state.timerTitle)} />
          ) : activeVerse.isGiving && activeVerse.givingAccount ? (
            <GivingFullScreen giving={activeVerse.givingAccount} />
          ) : activeVerse.isChoirIntro && activeVerse.choirIntro ? (
            <ChoirIntroFullScreen intro={activeVerse.choirIntro} />
          ) : isAnnouncement && ann ? (
            /* B. ANNOUNCEMENT FULL-SCREEN (ALL CAPS, BOLD & HIGH VISIBILITY) */
            <div className="space-y-6 text-center max-w-4xl mx-auto">
              {ann.title && (
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-wide uppercase leading-tight drop-shadow-2xl">
                  {ann.title}
                </h1>
              )}

              {/* Only the two main boxes filled: the sentence is the slide */}
              {ann.body && countExtras(ann) === 0 && (
                <p className="text-3xl md:text-5xl font-bold text-slate-100 leading-snug drop-shadow-md">{ann.body}</p>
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
          ) : activeVerse.isPrayerPoint && activeVerse.prayerPoint ? (
            <div className="space-y-6 text-center max-w-5xl mx-auto px-6 py-4 animate-fade-in">
              {activeVerse.prayerPoint.label && (
                <p className="text-2xl md:text-4xl font-black uppercase tracking-[0.18em] text-amber-300 drop-shadow-md">
                  {activeVerse.prayerPoint.label}
                </p>
              )}
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-wide text-white leading-tight drop-shadow-2xl">
                {activeVerse.prayerPoint.text}
              </h1>
              {activeVerse.prayerPoint.reference && (
                <p className="text-2xl md:text-3xl font-bold text-amber-100 leading-snug drop-shadow-md">
                  {activeVerse.prayerPoint.reference}
                </p>
              )}
            </div>
          ) : activeVerse.isRhapsody && activeVerse.rhapsodySlide ? (
            /* RHAPSODY OF REALITIES FULL-SCREEN SLIDE */
            (() => {
              const slide = activeVerse.rhapsodySlide;
              const isTitle = slide.type === 'title';
              const isConfession = slide.type === 'confession';
              const isAnchor = slide.type === 'anchor';

              if (isTitle) {
                return (
                  <div className="space-y-6 text-center max-w-5xl mx-auto px-6 py-4 animate-fade-in">
                    {slide.subtitle && (
                      <p className="text-2xl md:text-4xl font-black uppercase tracking-[0.18em] text-amber-300 drop-shadow-md">
                        {slide.subtitle}
                      </p>
                    )}
                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-wide text-white leading-tight drop-shadow-2xl">
                      {slide.title}
                    </h1>
                  </div>
                );
              }

              return (
                <div className="space-y-6 text-center max-w-5xl mx-auto px-6 py-4 animate-fade-in">
                  {slide.reference ? (
                    <h2 className="text-2xl md:text-4xl font-black uppercase tracking-wider text-amber-300 drop-shadow-md">
                      {slide.reference}
                    </h2>
                  ) : slide.title && slide.type !== 'body' ? (
                    <h2 className="text-2xl md:text-4xl font-black uppercase tracking-wider text-amber-300 drop-shadow-md">
                      {slide.title}
                    </h2>
                  ) : null}

                  <p
                    className={`font-black tracking-wide leading-relaxed drop-shadow-2xl transition-all ${
                      isConfession
                        ? 'text-3xl md:text-5xl lg:text-6xl text-amber-100'
                        : isAnchor
                        ? 'text-3xl md:text-4xl lg:text-5xl text-white'
                        : 'text-2xl md:text-4xl lg:text-4xl text-slate-100'
                    }`}
                    style={{
                      textShadow: isConfession
                        ? '0 0 30px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(0,0,0,0.95)'
                        : '0 4px 16px rgba(0,0,0,0.9)'
                    }}
                  >
                    {isAnchor ? `“${slide.content}”` : slide.content}
                  </p>
                </div>
              );
            })()
          ) : activeVerse.isSong ? (
            /* B. WORSHIP SONG SLIDE (Pure lyrics only, zero section headers) */
            <SongFullScreen verse={activeVerse} />
          ) : (
            /* C. SCRIPTURE PASSAGE SLIDE */
            <FullScreenScripture verse={activeVerse} accentColor={activeTemplate.accentColor} />
          )}
        </div>
        )}
        </ScreenTransition>
      )}
    </div>
  );
};
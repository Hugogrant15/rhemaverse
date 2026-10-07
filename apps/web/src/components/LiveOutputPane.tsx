import React from 'react';
import { 
  Sparkles, Maximize2, User, Eye, EyeOff, XCircle, ChevronLeft, ChevronRight, Tv, Layers, Video, VideoOff 
} from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';
import { fetchScripturePassage } from '../services/bibleService';
import { useCameraVideo } from '../hooks/useCameraVideo';
import { CameraLiveLayer } from './CameraLiveLayer';
import { formatMoney, getCampaignStats } from '../utils/pledgeUtils';

interface LiveOutputPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

export const LiveOutputPane: React.FC<LiveOutputPaneProps> = ({ state, updateState }) => {
  const { activeVerse, activeTemplate, isOnAir, isTextCleared, isBlackout, displayMode, latencyMs } = state;
  const isLowerThird = displayMode === 'lower-third';

  // Live Camera / vMix Video Capture
  const { stream: cameraStream } = useCameraVideo(
    Boolean(state.cameraEnabled),
    state.selectedCameraId
  );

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
      if (res.source === 'not_found' || !res.text) {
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
      <div className="h-10 px-2.5 border-b border-slate-300 dark:border-slate-800/80 flex items-center justify-between bg-slate-50 dark:bg-[#0e111a] shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-amber-500 font-mono text-xs font-bold italic">03</span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-200 tracking-wider">LIVE</span>
          {isOnAir && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-500 font-bold text-[9px]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
              <span>ON AIR</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold text-[9px]">
            PGM
          </span>

          <button
            onClick={openProjectorWindow}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow"
            title="Launch Projector Window"
          >
            <Maximize2 className="w-2.5 h-2.5" />
            <span className="hidden sm:inline">Projector</span>
          </button>

          {/* Toggle Live Camera Feed (vMix / HDMI / Webcam) */}
          <button
            onClick={() => updateState((prev) => ({ ...prev, cameraEnabled: !prev.cameraEnabled }))}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              state.cameraEnabled
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
            title="Toggle Live Camera Feed (vMix Video / HDMI Capture Card / Webcam) behind projection"
          >
            {state.cameraEnabled ? <Video className="w-3 h-3 text-white animate-pulse" /> : <VideoOff className="w-3 h-3 text-slate-400" />}
            <span>{state.cameraEnabled ? 'Cam ON' : 'Cam'}</span>
          </button>

          {/* 1-Tap Return to 100% Camera / Hide Scripture Button (Hotkey: C) */}
          <button
            onClick={toggleClearText}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              isTextCleared
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25'
            }`}
            title="Press C to Hide Scripture and return screen to 100% Camera Feed"
          >
            {isTextCleared ? (
              <>
                <Eye className="w-3 h-3 shrink-0" />
                <span>Show</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3 h-3 shrink-0" />
                <span>Clear</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Streamlined Consolidated Bar: Quick Swap Translations + Layout Switcher */}
      <div className="px-2.5 py-1 bg-slate-200/80 dark:bg-[#090b10] border-b border-slate-300 dark:border-slate-800/80 flex items-center justify-between shrink-0 gap-1.5">
        {/* Left: Instant Translation Switcher (When Scripture is Active) */}
        {activeVerse && !activeVerse.isSong && !activeVerse.isAnnouncement ? (
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none shrink-0">
            {['KJV', 'NIV', 'AMP', 'NLT', 'MSG'].map((code) => {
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
                  title={`Switch live to ${code}`}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition flex items-center ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-sm ring-1 ring-amber-300'
                      : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-transparent'
                  }`}
                >
                  <span>{code}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-1 text-[10px] text-slate-700 dark:text-slate-300 shrink-0">
            <span className="text-slate-500 font-medium">Layout:</span>
            <span className={`font-bold ${isLowerThird ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'}`}>
              {isLowerThird ? '▬ Ribbon' : '⛶ Full'}
            </span>
          </div>
        )}

        {/* Right: Layout Toggle + Height Mode + Auto-Clear */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={toggleMode}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-amber-400 font-semibold text-[10px] transition border border-slate-300 dark:border-transparent whitespace-nowrap"
            title="Toggle between Full Slide and LoveWorld Ribbon (Hotkey: L)"
          >
            {isLowerThird ? <Tv className="w-2.5 h-2.5 text-amber-500" /> : <Layers className="w-2.5 h-2.5 text-amber-500" />}
            <span>{isLowerThird ? 'Full' : 'Ribbon'}</span>
          </button>

          {/* Ribbon Height Switcher (30% Standard vs 35% Large Auditorium) */}
          {isLowerThird && (
            <button
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  ribbonHeight: prev.ribbonHeight === '35%' ? '30%' : '35%'
                }))
              }
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono transition border whitespace-nowrap ${
                state.ribbonHeight === '35%'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:text-amber-400'
              }`}
              title="Toggle Ribbon Height: 30% Standard TV or 35% Large Auditorium Readability"
            >
              <span>{state.ribbonHeight === '35%' ? '35% H' : '30% H'}</span>
            </button>
          )}

          {/* Auto-Dismiss Timer Dropdown */}
          <select
            value={state.autoDismissSeconds || 0}
            onChange={(e) => updateState({ autoDismissSeconds: Number(e.target.value) })}
            className="text-[10px] font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded px-1 py-0.5 text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap"
            title="Auto-Dismiss: Automatically return to 100% camera feed after set duration"
          >
            <option value={0}>Auto: Off</option>
            <option value={15}>15s</option>
            <option value={25}>25s</option>
            <option value={40}>40s</option>
            <option value={60}>60s</option>
          </select>
        </div>
      </div>

      {/* 3. Live Projection Screen Mirror Canvas (Auto-Scales Text to 100% Fit) */}
      <div className="flex-1 p-2 flex flex-col items-center justify-center bg-black/10 dark:bg-black/40 relative overflow-hidden">
        <div
          className={`w-full max-w-xl rounded-xl shadow-2xl border border-slate-300 dark:border-slate-800 relative flex flex-col transition-all duration-300 overflow-hidden aspect-video ${
            isLowerThird
              ? 'justify-end bg-slate-950/80 p-0'
              : `justify-center text-center ${isLongText ? 'p-3 md:p-4' : 'p-4 md:p-5'}`
          }`}
          style={{
            fontFamily: activeTemplate.fontFamily
          }}
        >
          {/* Backdrop Layer */}
          {state.cameraEnabled ? (
            <>
              <CameraLiveLayer stream={cameraStream} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
            </>
          ) : isBlackout ? (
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
              {!activeVerse?.isSong && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[0.5px] pointer-events-none" />
              )}
            </>
          ) : (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: activeTemplate.backgroundStyle }}
            />
          )}
          {/* If Lower Third: Show Camera / Stage Area with Pastor Icon */}
          {isLowerThird && !isBlackout && !state.cameraEnabled && (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400/80 border border-dashed border-purple-500/30 rounded-lg m-2 bg-purple-950/20 pointer-events-none">
              <User className="w-7 h-7 mb-0.5 text-amber-400 opacity-80" />
              <span className="text-[9px] uppercase font-bold tracking-wider text-amber-300/90">
                Live Camera Feed (Pastor 100% Visible)
              </span>
              <span className="text-[8px] text-slate-400">Auditorium / Broadcast Stage View</span>
            </div>
          )}

          {/* LOWER THIRD: THE SIGNATURE LOVEWORLD RIBBON PREVIEW (100% Full Width at Bottom, Zero Text Cut-Off) */}
          {isLowerThird && !isBlackout && !isTextCleared && activeVerse && (
            <div className={`w-full z-10 shrink-0 transition-all duration-300 ${state.ribbonHeight === '35%' ? 'h-[35%] max-h-[35%]' : 'h-[30%] max-h-[30%]'} overflow-hidden flex flex-col justify-end`}>
              <LoveWorldRibbon verse={activeVerse} isCompact={true} template={activeTemplate} ribbonHeight={state.ribbonHeight} />
            </div>
          )}

          {/* FULL SCREEN MODE: FULL SCRIPTURE PASSAGE (Zero Cut-Off) */}
          {!isLowerThird && !isBlackout && !isTextCleared && activeVerse && (
            <div className="relative z-10 w-full text-center space-y-1 overflow-y-auto scrollbar-none flex flex-col justify-center">
              {activeVerse.isPledgeTracker && (activeVerse.pledgeCampaign || state.pledgeCampaign) ? (() => {
                const camp = activeVerse.pledgeCampaign || state.pledgeCampaign;
                const campStats = getCampaignStats(camp);
                return (
                  <div className="space-y-2 p-3 rounded-xl bg-slate-950/85 border border-amber-500/40 text-center">
                    <p className="text-[10px] md:text-xs font-black text-amber-300 uppercase tracking-widest">
                      {camp.title}
                    </p>
                    <div className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-950/90 text-emerald-400 border border-emerald-500/60 font-mono font-black text-xs uppercase tracking-wide">
                      TARGET: {formatMoney(camp.targetAmount, camp.currency)}
                    </div>
                    {camp.mode === 'countdown' ? (
                      <div>
                        <p className={`text-3xl md:text-4xl font-mono font-black tracking-widest ${
                          campStats.isTargetMet ? 'text-emerald-400 animate-pulse' : 'text-rose-500'
                        }`}>
                          {campStats.isTargetMet ? `+${formatMoney(campStats.surplus, camp.currency)}` : formatMoney(campStats.remaining, camp.currency)}
                        </p>
                        <p className={`text-[9px] font-bold uppercase tracking-wider ${campStats.isTargetMet ? 'text-emerald-300' : 'text-rose-400'}`}>
                          {campStats.isTargetMet ? 'TARGET SURPASSED!' : 'REMAINING DEFICIT'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono font-bold px-1 text-white">
                          <span>{formatMoney(campStats.totalRaised, camp.currency)}</span>
                          <span className="text-amber-400">{campStats.progressPercent}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(3, campStats.progressPercent))}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <p className="text-[9px] text-slate-300 font-bold uppercase">
                      TOTAL RAISED: {formatMoney(campStats.totalRaised, camp.currency)}
                    </p>
                  </div>
                );
              })() : activeVerse.isTimer ? (
                <div className="p-4 rounded-xl bg-slate-950/85 border border-red-500/40 text-center flex flex-col items-center justify-center">
                  <span className="text-[10px] md:text-xs font-bold text-red-300 uppercase tracking-widest mb-1.5">
                    {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}
                  </span>
                  <p className={`text-5xl md:text-6xl font-mono font-black tracking-widest ${
                    state.timerSeconds === 0 ? 'text-red-600 animate-pulse' : 'text-red-500'
                  }`}>
                    {state.timerSeconds === 0
                      ? '00:00'
                      : `${Math.floor(state.timerSeconds / 60).toString().padStart(2, '0')}:${(state.timerSeconds % 60).toString().padStart(2, '0')}`}
                  </p>
                </div>
              ) : activeVerse.isAnnouncement && activeVerse.announcement ? (
                <div className="space-y-1.5 p-3 rounded-xl bg-slate-950/85 border border-amber-500/40 text-center">
                  <h3 className="text-sm md:text-base font-black text-white uppercase tracking-wide">
                    {activeVerse.announcement.title}
                  </h3>
                  <p className="text-[10px] md:text-xs text-amber-300 font-bold uppercase tracking-wider">
                    {activeVerse.announcement.dateTime} {activeVerse.announcement.venue ? `· ${activeVerse.announcement.venue}` : ''}
                  </p>
                  {activeVerse.announcement.details && activeVerse.announcement.details.length > 0 && (
                    <p className="text-[9px] md:text-[10px] text-slate-200 font-medium leading-snug">
                      {activeVerse.announcement.details.join(' · ')}
                    </p>
                  )}
                  {activeVerse.announcement.ctaOrContact && (
                    <p className="text-[8.5px] md:text-[9.5px] text-amber-400 font-bold uppercase tracking-wide">
                      {activeVerse.announcement.ctaOrContact}
                    </p>
                  )}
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
                      {(activeVerse.songLines || (activeVerse.text ? activeVerse.text.split('\n') : []))
                        .filter((line) => {
                          const trimmed = line.trim();
                          return trimmed && !/^(?:\[|\()?(\bverse\s*\d*|\bchorus\s*\d*|\bpre-?chorus\s*\d*|\bbridge\s*\d*|\bintro\s*\d*|\boutro\s*\d*|\btag\s*\d*|\bhook\s*\d*|\bstanza\s*\d*|\bslide\s*\d*|\brefrain\s*\d*|\binterlude\s*\d*)(?:\:\s*|\s*|\)?|\]?)$/i.test(trimmed);
                        })
                        .map((line, i) => (
                          <p key={i} className="text-xs md:text-sm font-extrabold text-white leading-snug">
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

          {/* Blackout indicator (if emergency blackout active) */}
          {isBlackout && (
            <div className="font-mono text-xs flex flex-col items-center justify-center gap-1.5 z-10 h-full py-4 text-center">
              <div className="flex items-center gap-2 text-rose-500 font-bold">
                <XCircle className="w-5 h-5 text-rose-500 animate-pulse" />
                <span>BLACKOUT ACTIVE</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom Stepper Toolbar */}
      <div className="p-2 border-t border-slate-800/80 bg-[#0d0f14]/90 space-y-1 select-none shrink-0">
        {activeVerse?.isSong ? (
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider truncate max-w-[200px]">
              🎵 {activeVerse.book}
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
              {activeVerse.translation || 'WORSHIP'}
            </span>
          </div>
        ) : activeVerse?.isAnnouncement ? (
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider truncate max-w-[200px]">
              📢 {activeVerse.announcement?.title || 'ANNOUNCEMENT'}
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
              EVENT
            </span>
          </div>
        ) : activeVerse?.isGiving ? (
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider truncate max-w-[200px]">
              💳 {activeVerse.givingAccount?.purpose || 'GIVING'}
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
              ACCOUNTS
            </span>
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
};
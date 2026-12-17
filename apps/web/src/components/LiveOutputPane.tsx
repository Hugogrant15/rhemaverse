import React from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Image as ImageIcon, Mic, Play, X } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { fetchScripturePassage, translationToContinue, verseFromResult } from '../services/bibleService';
import { QUICK_TRANSLATIONS, TRANSLATION_GROUPS, getTranslation, supportedTranslationOr } from '../data/translations';
import { useCameraVideo } from '../hooks/useCameraVideo';
import { useMediaSource } from '../hooks/useMediaSource';
import { CoverLayer } from './CoverLayer';
import { DEFAULT_ACTIVE_COVER } from '../data/sampleCovers';
import { ScreenMonitor } from './ScreenMonitor';
import { LookPicker } from './LookPicker';
import { beginLiveChange, samePassage } from '../services/liveChange';
import { TransitionPicker } from './TransitionPicker';
import { VideoDeck } from './VideoDeck';
import { DEFAULT_TRANSITION } from '../data/transitions';
import { CameraLiveLayer } from './CameraLiveLayer';
import { givingTitle } from '../utils/givingText';
import { useLiveFeedStream } from '../hooks/useLiveFeedStream';
import { usePendingTranslation } from '../hooks/usePendingTranslation';

interface LiveOutputPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  /** Mic on: show the words as they are spoken, above the Preview picture */
  isListening?: boolean;
  /** Last finished sentence, shown between phrases */
  lastHeard?: string;
  /** Switch the live verse's translation (the console's one switch, shared with the 1–9 keys and voice) */
  onSwitchTranslation: (code: string) => void;
}

// "More…" lists only what has no quick button; a language left with none is not shown
const MORE_GROUPS = TRANSLATION_GROUPS.map((g) => ({ ...g, translations: g.translations.filter((t) => !QUICK_TRANSLATIONS.includes(t.code)) })).filter(
  (g) => g.translations.length > 0
);
const CAPTION_CHARS = 160; // keep the newest words; older ones are in the Sermon view's History

const isScripture = (v: StudioState['activeVerse']) =>
  Boolean(v && !v.isSong && !v.isAnnouncement && !v.isTimer && !v.isGiving && !v.isPledgeTracker);

const KEY_HINT = 'ml-1.5 px-1 rounded bg-black/15 dark:bg-black/30 text-[10px] font-mono font-semibold';

/**
 * Broadcast-style output column: PREVIEW (what goes next) above PROGRAM (what is on the screens now),
 * with the live controls directly under the Program picture.
 */
export const LiveOutputPane: React.FC<LiveOutputPaneProps> = ({ state, updateState, isListening = false, lastHeard = '', onSwitchTranslation }) => {
  const pendingTranslation = usePendingTranslation();
  const { activeVerse, stagedVerse, isOnAir, isTextCleared, isBlackout, isAutoLive } = state;
  const isLowerThird = state.displayMode === 'lower-third';
  const coverOn = Boolean(state.activeCover?.isOnAir);

  const { stream: cameraStream } = useCameraVideo(Boolean(state.cameraEnabled), state.selectedCameraId);
  const { src: resolvedCoverUrl } = useMediaSource('image', state.activeCover?.id, state.activeCover?.url);
  const feedOn = Boolean(state.liveFeed?.isOnAir);
  const feedStream = useLiveFeedStream(feedOn, state.liveFeed?.capturedAt);
  // Silent picture, kept in step with the console's master clock

  // Same as Space
  const goLive = () => {
    if (!stagedVerse) return;
    updateState({
      activeVerse: stagedVerse,
      stagedVerse: null,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false,
      ...(stagedVerse.goLiveAs ? { displayMode: stagedVerse.goLiveAs } : {})
    });
  };

  const stepVerse = async (delta: number) => {
    if (!activeVerse || !isScripture(activeVerse)) return;
    const targetVerse = Math.max(1, activeVerse.verse + delta);
    const isLatest = beginLiveChange();
    const origin = activeVerse;
    try {
      // Keep the translation on screen (or the one asked for, if this verse was a KJV stand-in)
      const res = await fetchScripturePassage(origin.book, origin.chapter, targetVerse, translationToContinue(origin));
      if (!isLatest() || res.source === 'not_found' || !res.text) return;
      updateState((prev) => (samePassage(prev.activeVerse, origin) ? { ...prev, activeVerse: { ...prev.activeVerse, ...verseFromResult(res) } } : prev));
    } catch (err) {
      console.error('Failed to step verse:', err);
    }
  };

  const heard = (state.hearingText || lastHeard).trim();
  const caption = heard.length > CAPTION_CHARS ? `…${heard.slice(-CAPTION_CHARS)}` : heard;

  const programStatus = isBlackout
    ? { text: 'Blackout', tone: 'text-rose-500' }
    : state.ftb
    ? { text: 'Faded to black', tone: 'text-rose-500' }
    : coverOn
    ? { text: 'Cover on', tone: 'text-rose-500' }
    : isTextCleared
    ? { text: feedOn ? 'Live feed, text hidden' : 'Text hidden', tone: 'text-amber-500' }
    : feedOn && !feedStream
    ? { text: 'Live feed lost — capture again', tone: 'text-rose-500' }
    : isOnAir && activeVerse
    ? { text: 'On screen', tone: 'text-rose-500' }
    : { text: 'Nothing on screen', tone: 'text-slate-500' };

  const label = (v: NonNullable<StudioState['activeVerse']>) =>
    v.isSong ? v.book : v.isAnnouncement ? v.announcement?.title ?? 'Announcement' : v.isTimer ? 'Countdown timer' : v.isGiving ? (v.givingAccount ? givingTitle(v.givingAccount) : '') || 'Giving' : v.isPledgeTracker ? 'Target giving' : `${v.book} ${v.chapter}:${v.verse} ${v.translation}`;

  return (
    <div className="flex-1 flex flex-col bg-[#f5f3ee] dark:bg-[#0b0d13] select-none h-full overflow-y-auto overflow-x-hidden transition-colors">
      {/* ---------- PREVIEW ---------- */}
      <section className="p-3 border-b border-stone-200/90 dark:border-slate-800/80 shrink-0" aria-label="Preview">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#525866] dark:text-slate-400">Preview</h2>
          <span className="text-[11px] text-stone-500 dark:text-slate-500">{isAutoLive ? 'Auto-live' : 'Supervised'}</span>
        </div>

        {isListening && (
          <div className="mb-2 flex items-start gap-2 min-h-[2.5rem] [@media(max-height:820px)]:min-h-0" aria-live="polite" aria-label="Words being heard">
            <Mic className="w-3.5 h-3.5 mt-0.5 text-rose-500 shrink-0" />
            <p className={`text-xs leading-snug line-clamp-2 [@media(max-height:820px)]:line-clamp-1 ${caption ? 'text-slate-700 dark:text-slate-200' : 'text-slate-500'}`}>
              {caption || 'Listening…'}
            </p>
          </div>
        )}

        {isAutoLive && !stagedVerse ? (
          <p className="text-xs text-slate-500 leading-snug">Auto-live is on: detected verses go straight to the screen.</p>
        ) : (
          <>
            <div className="w-[82%] [@media(min-height:741px)_and_(max-height:820px)]:w-[56%] [@media(max-height:740px)]:w-[46%] mx-auto">
              {stagedVerse ? (
                <ScreenMonitor state={stagedVerse.goLiveAs ? { ...state, displayMode: stagedVerse.goLiveAs } : state} verse={stagedVerse} />
              ) : (
                <div className="w-full aspect-video rounded-lg border border-dashed border-stone-300 dark:border-slate-700 bg-[#fffdf9]/70 dark:bg-transparent flex items-center justify-center p-4 text-center text-xs text-stone-500 dark:text-slate-500">
                  Nothing waiting. Choose a verse and it appears here before it goes on screen.
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={goLive}
                disabled={!stagedVerse}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition cursor-pointer disabled:bg-[#e8e3d7] disabled:text-stone-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 disabled:cursor-not-allowed"
                title="Put the preview on the screens (Space)"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Go Live</span>
                <kbd className={KEY_HINT}>Space</kbd>
              </button>
              {stagedVerse && (
                <button
                  type="button"
                  onClick={() => updateState({ stagedVerse: null })}
                  className="px-3 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition cursor-pointer"
                  title="Remove from preview without showing it"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {/* ---------- PROGRAM ---------- */}
      <section className="p-3 flex-1 flex flex-col gap-2" aria-label="Program">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#525866] dark:text-slate-400">Program</h2>
          <span className={`flex items-center gap-1.5 text-[11px] font-semibold ${programStatus.tone}`}>
            {programStatus.text === 'On screen' && <span className="w-2 h-2 rounded-full bg-rose-500" />}
            {programStatus.text}
          </span>
        </div>

        <ScreenMonitor state={state} verse={activeVerse} cameraStream={cameraStream} isBlackout={isBlackout} isTextCleared={isTextCleared}>
          {feedStream && <CameraLiveLayer stream={feedStream} className="absolute inset-0 z-0 w-full h-full object-contain bg-black pointer-events-none" />}
          <VideoDeck
            program={state.activeVideo}
            standby={state.mediaPreview?.kind === 'video' ? { videoId: state.mediaPreview.id, videoUrl: state.mediaPreview.url } : null}
            transition={state.transition ?? DEFAULT_TRANSITION}
            audible={false}
            followClock
          />
          {coverOn && resolvedCoverUrl && (
            <CoverLayer
              src={resolvedCoverUrl}
              title={state.activeCover?.title || 'Church Standby Cover'}
              fitMode={state.activeCover?.fitMode}
              transform={state.activeCover?.transform}
              className="z-40 pointer-events-none"
            />
          )}
          <div
            className="absolute inset-0 z-[45] bg-black pointer-events-none"
            style={{ opacity: state.ftb ? 1 : 0, transition: `opacity ${(state.transition ?? DEFAULT_TRANSITION).durationMs}ms ease-in-out` }}
            aria-hidden
          />
        </ScreenMonitor>

        {/* What's on, and stepping through it */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void stepVerse(-1)}
            disabled={!isScripture(activeVerse)}
            className="p-1.5 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Previous verse (←)"
            aria-label="Previous verse"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="flex-1 min-w-0 text-center text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
            {activeVerse ? label(activeVerse) : '—'}
          </span>
          <button
            type="button"
            onClick={() => void stepVerse(1)}
            disabled={!isScripture(activeVerse)}
            className="p-1.5 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Next verse (→)"
            aria-label="Next verse"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {isScripture(activeVerse) && activeVerse && (
          <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Translation on screen">
            {QUICK_TRANSLATIONS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onSwitchTranslation(code)}
                aria-busy={pendingTranslation === code}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                  pendingTranslation === code
                    ? 'bg-amber-500/25 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500 animate-pulse'
                    : activeVerse.translation === code
                    ? 'bg-[#141926] text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-[#ebe6da] dark:bg-slate-800 text-[#262c3a] dark:text-slate-300 hover:bg-[#e1dacb] dark:hover:bg-slate-700'
                }`}
                title={pendingTranslation === code ? `Loading ${code}…` : `${getTranslation(code)?.name ?? code}`}
              >
                {code}
              </button>
            ))}
            <select
              value={QUICK_TRANSLATIONS.includes(activeVerse.translation) ? '' : activeVerse.translation}
              onChange={(e) => e.target.value && onSwitchTranslation(e.target.value)}
              aria-busy={Boolean(pendingTranslation && !QUICK_TRANSLATIONS.includes(pendingTranslation))}
              className={`px-1.5 py-1 rounded-md text-xs font-semibold outline-none cursor-pointer ${
                pendingTranslation && !QUICK_TRANSLATIONS.includes(pendingTranslation)
                  ? 'bg-amber-500/25 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500 animate-pulse'
                  : QUICK_TRANSLATIONS.includes(activeVerse.translation)
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  : 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900'
              }`}
              title="Other translations (hotkeys 1–9)"
              aria-label="More translations"
            >
              <option value="">More…</option>
              {MORE_GROUPS.map((g) => (
                <optgroup key={g.language} label={g.language}>
                  {g.translations
                    .map((t) => (
                      <option key={t.code} value={t.code} title={t.name}>
                        {t.code}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}

        {/* Live controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center rounded-md bg-slate-200 dark:bg-slate-800 p-0.5" role="group" aria-label="Layout (L)">
            {(['lower-third', 'full'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => updateState({ displayMode: mode })}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition cursor-pointer ${
                  state.displayMode === mode ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title={mode === 'full' ? 'Full-screen slide (L)' : 'Ribbon along the bottom, pastor visible (L)'}
              >
                {mode === 'full' ? 'Full' : 'Ribbon'}
              </button>
            ))}
          </div>

          {isLowerThird && (
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, ribbonHeight: prev.ribbonHeight === '35%' ? '30%' : '35%' }))}
              className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition cursor-pointer"
              title="Ribbon height: 30% (standard) or 35% (large auditorium)"
            >
              {state.ribbonHeight === '35%' ? '35%' : '30%'}
            </button>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <TransitionPicker state={state} updateState={updateState} />
            <LookPicker state={state} updateState={updateState} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => updateState((prev) => ({ ...prev, isTextCleared: !prev.isTextCleared }))}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              isTextCleared ? 'bg-amber-500 text-slate-950 hover:bg-amber-400' : 'bg-slate-200 dark:bg-slate-800 text-rose-600 dark:text-rose-400 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
            title={isTextCleared ? 'Show the text again (C)' : 'Hide the text, keep the background (C)'}
          >
            {isTextCleared ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{isTextCleared ? 'Show text' : 'Clear'}</span>
            <kbd className={KEY_HINT}>C</kbd>
          </button>
          <button
            type="button"
            onClick={() =>
              updateState((prev) => ({ ...prev, activeCover: { ...(prev.activeCover || DEFAULT_ACTIVE_COVER), isOnAir: !prev.activeCover?.isOnAir } }))
            }
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              coverOn ? 'bg-rose-600 text-white hover:bg-rose-500' : 'bg-slate-200 dark:bg-slate-800 text-rose-600 dark:text-rose-400 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
            title="Cover the whole projector screen with the standby flier (B)"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{coverOn ? 'Cover on' : 'Cover'}</span>
            <kbd className={KEY_HINT}>B</kbd>
          </button>
        </div>
      </section>
    </div>
  );
};

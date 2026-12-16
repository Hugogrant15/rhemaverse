import React from 'react';
import { Clock, EyeOff, Film, Radio } from 'lucide-react';
import { useStudioState } from '../stores/studioStore';
import { formatClock, formatCountdown, useNow } from '../hooks/useNow';
import { resolveTimerTitle } from '../utils/timerTitles';
import { useFitText } from '../hooks/useFitText';
import { useLiveFeedStream } from '../hooks/useLiveFeedStream';
import { CameraLiveLayer } from '../components/CameraLiveLayer';
import { VideoDeck } from '../components/VideoDeck';
import { DEFAULT_TRANSITION } from '../data/transitions';
import { VerseItem } from '../data/sampleData';
import { givingLines, givingTitle } from '../utils/givingText';

/** What the pastor should read for the item on the screens (heading + body), whatever kind it is */
function readingFor(v: VerseItem): { heading: string; body: string; isScripture: boolean } {
  if (v.isChoirIntro && v.choirIntro) {
    const label = v.choirIntro.label || 'Ministering';
    const body = [v.choirIntro.name, v.choirIntro.songTitle ? `“${v.choirIntro.songTitle}”` : ''].filter(Boolean).join('\n');
    return { heading: label, body, isScripture: false };
  }
  if (v.isSong) return { heading: v.book || 'Worship', body: (v.songLines ?? v.text.split('\n')).filter((l) => l.trim()).join('\n'), isScripture: false };
  if (v.isAnnouncement && v.announcement) {
    const a = v.announcement;
    return { heading: 'Announcement', body: [a.title, a.body, a.dateTime, a.venue, ...(a.details ?? []), a.ctaOrContact].filter(Boolean).join('\n'), isScripture: false };
  }
  if (v.givingAccount) {
    const g = v.givingAccount;
    return { heading: givingTitle(g) || 'Giving', body: givingLines(g).map((l) => `${l.number} · ${l.bank}`).join('\n'), isScripture: false };
  }
  if (v.isPledgeTracker) return { heading: 'Target giving', body: 'Pledge tracker on screen', isScripture: false };
  if (v.isPrayerPoint && v.prayerPoint) {
    return { heading: v.prayerPoint.label || 'Opening Prayer', body: [v.prayerPoint.text, v.prayerPoint.reference].filter(Boolean).join('\n'), isScripture: false };
  }
  if (v.isRhapsody && v.rhapsodySlide) {
    const r = v.rhapsodySlide;
    if (r.type === 'title') return { heading: r.subtitle || 'Rhapsody of Realities', body: r.title, isScripture: false };
    return { heading: r.reference || r.title || 'Rhapsody of Realities', body: r.content, isScripture: false };
  }
  return { heading: `${v.book} ${v.chapter}:${v.verse}`, body: v.text, isScripture: true };
}

/**
 * The pastor's confidence screen: the clock, the countdown, messages from the media desk, and the item on
 * the screens in large type — scripture, song, announcement, giving — or the video / broadcast playing.
 * Works on another computer (the pastor's laptop) through the network sync.
 */
export const StageDisplay: React.FC = () => {
  const { state } = useStudioState();
  const { activeVerse, timerSeconds, timerRunning, stageMessage } = state;
  const now = useNow();
  const timerTitle = resolveTimerTitle(state.timerTitle);

  const timeFormatted = formatCountdown(timerSeconds);
  const isUrgent = timerSeconds < 60 && timerSeconds > 0;
  const isExpired = timerSeconds === 0;

  // Videos play here too (silent: the pastor hears the PA), in step with the console
  const videoOn = Boolean(state.activeVideo?.isOnAir && state.activeVideo.category !== 'motion_bg');
  const feedStream = useLiveFeedStream(Boolean(state.liveFeed?.isOnAir), state.liveFeed?.capturedAt);

  const reading = activeVerse && !activeVerse.isTimer ? readingFor(activeVerse) : null;
  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLParagraphElement>(reading?.body ?? '', { maxRatio: 0.16, enabled: Boolean(reading) });
  const hiddenOnScreens = state.isTextCleared || state.isBlackout;

  return (
    <div className="h-screen w-screen bg-black text-amber-300 p-8 flex flex-col gap-4 font-sans select-none overflow-hidden">
      {/* Top: service, clock, countdown */}
      <div className="flex justify-between items-center border-b border-amber-500/40 pb-4 shrink-0">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded bg-amber-500/20 text-amber-400 font-mono text-sm font-bold border border-amber-500/40">
            {state.serviceName || 'SUNDAY SERVICE'}
          </span>
          {/* Current time, so the pastor knows the clock as well as the countdown */}
          <span className="flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-3xl font-black">
            <Clock className="w-6 h-6 text-amber-400" />
            {formatClock(now)}
          </span>
        </div>

        {(timerRunning || Boolean(activeVerse?.isTimer)) && (
          <div className="flex items-center gap-3">
            {timerRunning && <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />}
            {timerTitle && <span className="text-sm font-black uppercase tracking-widest text-red-300 text-right max-w-[220px] leading-tight">{timerTitle}</span>}
            <span
              className={`text-4xl font-mono font-black tracking-wider px-4 py-1 rounded-lg ${
                isExpired ? 'bg-red-700 text-white animate-pulse' : isUrgent ? 'bg-red-600 text-white' : 'bg-slate-900 border border-red-500/50 text-red-400'
              }`}
            >
              {timeFormatted} {isExpired ? 'TIME UP' : 'REMAINING'}
            </span>
          </div>
        )}
      </div>

      {/* Message from the media desk */}
      {stageMessage && (
        <div className="px-6 py-4 rounded-2xl bg-amber-500 text-slate-950 border-4 border-amber-300 shadow-2xl flex items-center gap-4 shrink-0">
          <span className="text-3xl font-black">⚠ MESSAGE:</span>
          <span className="text-3xl font-black tracking-wide uppercase">{stageMessage}</span>
        </div>
      )}

      {/* What's on the screens */}
      <div className="flex-1 min-h-0 relative">
        {videoOn ? (
          <div className="absolute inset-0 flex flex-col gap-2">
            <div className="flex-1 min-h-0 bg-black rounded-xl overflow-hidden relative">
              {/* Same two-player deck as the screens: the Preview video is pre-loaded here too */}
              <VideoDeck
                program={state.activeVideo}
                standby={state.mediaPreview?.kind === 'video' ? { videoId: state.mediaPreview.id, videoUrl: state.mediaPreview.url } : null}
                transition={state.transition ?? DEFAULT_TRANSITION}
                audible={false}
                followClock
              />
            </div>
            <p className="flex items-center gap-2 text-2xl font-bold text-white">
              <Film className="w-6 h-6 text-rose-400" /> Video: {state.activeVideo.title || 'on screen'}
            </p>
          </div>
        ) : state.liveFeed?.isOnAir ? (
          <div className="absolute inset-0 flex flex-col gap-2">
            <div className="flex-1 min-h-0 bg-black rounded-xl overflow-hidden flex items-center justify-center">
              {feedStream ? (
                <CameraLiveLayer stream={feedStream} className="w-full h-full object-contain" />
              ) : (
                <span className="text-4xl font-black text-white">Zonal broadcast on the screens</span>
              )}
            </div>
            <p className="flex items-center gap-2 text-2xl font-bold text-white">
              <Radio className="w-6 h-6 text-rose-400" /> Live broadcast
            </p>
          </div>
        ) : activeVerse?.isTimer ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-5xl font-black text-white">Countdown on the screens</span>
          </div>
        ) : reading ? (
          <div className="absolute inset-0 flex flex-col">
            <div className="flex items-center gap-4 shrink-0">
              <h1 className="text-5xl font-black text-white tracking-tight">
                {reading.heading}
                {reading.isScripture && activeVerse.translation && <span className="ml-3 text-3xl font-mono text-amber-400/90 font-bold">({activeVerse.translation})</span>}
              </h1>
              {hiddenOnScreens && (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-lg font-bold">
                  <EyeOff className="w-5 h-5" /> Hidden on the screens
                </span>
              )}
            </div>
            <div ref={boxRef} className="flex-1 min-h-0 flex items-center">
              <p ref={textRef} className="w-full text-amber-200 leading-snug font-bold whitespace-pre-line">
                {reading.body}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Next verse, for scripture */}
      <div className="text-slate-400 text-xl font-medium border-t border-slate-800 pt-4 flex justify-between items-center shrink-0">
        <span>{reading?.isScripture && !videoOn ? `NEXT: ${activeVerse.book} ${activeVerse.chapter}:${(activeVerse.verse || 0) + 1}` : ''}</span>
        <span className="text-sm font-mono text-slate-600">RhemaVerse · pastor's screen</span>
      </div>
    </div>
  );
};

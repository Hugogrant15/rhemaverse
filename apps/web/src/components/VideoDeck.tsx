import React, { useEffect, useRef, useState } from 'react';
import { LivePlaybackState } from '../data/sampleVideos';
import { TransitionSettings } from '../data/transitions';
import { useMediaSource } from '../hooks/useMediaSource';
import { useSyncedVideo } from '../hooks/useSyncedVideo';
import { attachMediaElement } from '../services/consoleAudio';
import { Stinger, enterAnimation, exitAnimation } from './ScreenTransition';

type Role = 'program' | 'standby' | 'leaving';

interface DeckSlot {
  id: string;
  url: string | null;
  category?: string;
  role: Role;
}

interface VideoDeckProps {
  /** The on-air video (studio state's activeVideo) */
  program: LivePlaybackState | undefined;
  /** The video waiting in Preview: loaded here in advance so taking it is instant */
  standby: { videoId: string; videoUrl: string | null } | null;
  transition: TransitionSettings;
  /** This output plays the video's sound */
  audible: boolean;
  /** Follow the console's master clock (every output except the console itself) */
  followClock: boolean;
  /** Console only: send each player's sound through the mixer */
  mixer?: boolean;
  /** Console only: the on-air player (master clock reads it) */
  onProgramElement?: (el: HTMLVideoElement | null) => void;
  onProgramEnded?: () => void;
  onAudioBlocked?: () => void;
  videoClassName?: string;
}

const clampVolume = (v: number | undefined) => Math.max(0, Math.min(1, v ?? 1));
const CHURCH_BACKDROP = 'linear-gradient(112deg, #0b1ec4 0%, #1426d4 46%, #5f1ec9 76%, #9c1ec6 100%)';

interface DeckVideoProps {
  slot: DeckSlot;
  playback: LivePlaybackState | undefined;
  transition: TransitionSettings;
  audible: boolean;
  followClock: boolean;
  mixer: boolean;
  onProgramElement?: (el: HTMLVideoElement | null) => void;
  onProgramEnded?: () => void;
  onAudioBlocked?: () => void;
  videoClassName: string;
}

/** One player. Keyed by video, so the same element (already loaded) goes from standby to on air. */
const DeckVideo: React.FC<DeckVideoProps> = ({
  slot,
  playback,
  transition,
  audible,
  followClock,
  mixer,
  onProgramElement,
  onProgramEnded,
  onAudioBlocked,
  videoClassName
}) => {
  const ref = useRef<HTMLVideoElement>(null);
  const { src } = useMediaSource('video', slot.id, slot.url);
  const isProgram = slot.role === 'program';

  // On air: play / pause / seek / loop / volume from the shared state, and follow the master clock
  useSyncedVideo(ref, isProgram ? src : null, isProgram ? playback : undefined, { audible, followClock, onAudioBlocked });

  // Console: every player feeds the mixer's Video channel (once per element)
  useEffect(() => {
    if (mixer && ref.current && src) attachMediaElement(ref.current, 'video');
  }, [mixer, src]);

  // Waiting in Preview: silent, paused on the first frame, fully loaded
  useEffect(() => {
    const el = ref.current;
    if (!el || slot.role !== 'standby') return;
    el.muted = true;
    el.pause();
    if (el.currentTime !== 0) el.currentTime = 0;
  }, [slot.role, src]);

  // The console's master clock reads whichever player is on air
  useEffect(() => {
    if (!isProgram) return;
    onProgramElement?.(ref.current);
    return () => onProgramElement?.(null);
  }, [isProgram, src, onProgramElement]);

  // Sound cross-fade on outputs that play sound: the incoming clip rises, the outgoing one falls
  const previousRole = useRef<Role>(slot.role);
  useEffect(() => {
    const el = ref.current;
    const from = previousRole.current;
    previousRole.current = slot.role;
    if (!el || !audible || transition.style === 'cut') return;
    let start: number;
    let target: number;
    if (slot.role === 'program' && from === 'standby') {
      start = 0;
      target = clampVolume(playback?.volume);
    } else if (slot.role === 'leaving') {
      start = el.volume;
      target = 0;
    } else {
      return;
    }
    const began = performance.now();
    let frame = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - began) / transition.durationMs);
      el.volume = start + (target - start) * k;
      if (k < 1) frame = requestAnimationFrame(step);
    };
    el.volume = start;
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [slot.role]);

  const t = isProgram ? playback?.transform : undefined;
  const fitMode = isProgram ? playback?.fitMode : undefined;
  const zoom = t?.zoom ?? 1;
  const scaleX = t?.scaleX ?? 1;
  const scaleY = t?.scaleY ?? 1;
  const offsetX = t?.offsetX ?? 0;
  const offsetY = t?.offsetY ?? 0;
  const stretch = Boolean(t?.stretch);
  const hasCustomTransform = Boolean(
    t && (zoom !== 1 || scaleX !== 1 || scaleY !== 1 || offsetX !== 0 || offsetY !== 0 || stretch)
  );
  const resolvedClassName = stretch
    ? 'w-full h-full object-fill'
    : fitMode === 'cover'
      ? 'w-full h-full object-cover'
      : fitMode === 'contain'
        ? 'w-full h-full object-contain'
        : videoClassName;

  return (
    <video
      ref={ref}
      src={src ?? undefined}
      crossOrigin="anonymous"
      className={resolvedClassName}
      style={
        hasCustomTransform
          ? { transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom * scaleX}, ${zoom * scaleY})`, transformOrigin: 'center center' }
          : undefined
      }
      playsInline
      preload="auto"
      muted={!isProgram || !audible}
      onEnded={isProgram ? onProgramEnded : undefined}
    />
  );
};

/**
 * Two (or briefly three) players per screen, vMix-style: the on-air video, the next one already loaded,
 * and the outgoing one while it fades. Taking the Preview video is instant — no reload, no black gap —
 * and the two cross-fade (picture and, on the console, sound).
 */
export const VideoDeck: React.FC<VideoDeckProps> = ({
  program,
  standby,
  transition,
  audible,
  followClock,
  mixer = false,
  onProgramElement,
  onProgramEnded,
  onAudioBlocked,
  videoClassName = 'w-full h-full object-contain'
}) => {
  const programId = program?.isOnAir && program.videoId ? program.videoId : null;

  // Which video is on air, and the one that just left. Worked out DURING the render that changes the
  // video (React's "derived state"), so the outgoing player stays mounted in the very same update and
  // keeps playing while it fades — never removed and re-created (which flashed its first frame).
  const [onAir, setOnAir] = useState<{ id: string | null; url: string | null; category?: string; leaving: DeckSlot | null; changedAt: number; stinger: boolean }>({
    id: programId,
    url: program?.videoUrl ?? null,
    category: program?.category,
    leaving: null,
    changedAt: 0,
    stinger: false
  });
  if (onAir.id !== programId) {
    const animated = transition.style !== 'cut';
    setOnAir({
      id: programId,
      url: program?.videoUrl ?? null,
      category: program?.category,
      leaving: animated && onAir.id ? { id: onAir.id, url: onAir.url, category: onAir.category, role: 'leaving' } : null,
      changedAt: Date.now(),
      stinger: transition.style === 'stinger'
    });
  }

  // The fade is over: drop the outgoing player and the stinger
  useEffect(() => {
    if (!onAir.leaving && !onAir.stinger) return;
    const changedAt = onAir.changedAt;
    const timer = setTimeout(
      () => setOnAir((current) => (current.changedAt === changedAt ? { ...current, leaving: null, stinger: false } : current)),
      transition.durationMs
    );
    return () => clearTimeout(timer);
  }, [onAir.changedAt]);

  const leaving = onAir.leaving;
  const stingerRun = onAir.stinger ? onAir.changedAt : null;

  const slots: DeckSlot[] = [];
  if (leaving && leaving.id !== programId) slots.push(leaving);
  if (standby && standby.videoId !== programId && standby.videoId !== leaving?.id) {
    slots.push({ id: standby.videoId, url: standby.videoUrl, role: 'standby' });
  }
  if (programId) slots.push({ id: programId, url: program?.videoUrl ?? null, category: program?.category, role: 'program' });

  return (
    <>
      {slots.map((slot) => {
        // Background loops sit under the text; promos and testimonies cover it
        const z = slot.category === 'motion_bg' ? 'z-0' : 'z-30';
        const style: React.CSSProperties =
          slot.role === 'standby'
            ? { opacity: 0 }
            : slot.role === 'leaving'
            ? { animation: exitAnimation(transition.style, transition.durationMs) }
            : { animation: enterAnimation(transition.style, transition.durationMs) };
        const backdropStyle =
          slot.role === 'program' && program?.transform?.backdrop === 'church' ? { background: CHURCH_BACKDROP } : {};
        return (
          <div key={slot.id} className={`absolute inset-0 ${z} bg-black flex items-center justify-center overflow-hidden pointer-events-none`} style={{ ...backdropStyle, ...style }}>
            <DeckVideo
              slot={slot}
              playback={program}
              transition={transition}
              audible={audible}
              followClock={followClock}
              mixer={mixer}
              onProgramElement={onProgramElement}
              onProgramEnded={onProgramEnded}
              onAudioBlocked={onAudioBlocked}
              videoClassName={videoClassName}
            />
          </div>
        );
      })}
      {stingerRun !== null && (
        <div className="absolute inset-0 z-30 overflow-hidden pointer-events-none">
          <Stinger key={stingerRun} settings={transition} />
        </div>
      )}
    </>
  );
};

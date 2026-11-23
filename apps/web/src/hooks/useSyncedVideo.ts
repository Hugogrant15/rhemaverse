import { RefObject, useEffect, useRef } from 'react';
import { LivePlaybackState } from '../data/sampleVideos';
import { subscribeToClock } from '../services/videoSync';

// Drift handling (measured, see docs): below SMALL we leave it alone; above it we change playback speed
// in proportion to the drift; beyond the jump threshold we seek. Paused outputs snap to the exact frame.
// Silent outputs can correct harder — a speed change or frame skip in the picture is invisible, while
// in sound it is heard — so they get a wider speed range and jump sooner.
const SMALL_DRIFT_S = 0.04;
const CORRECTION_GAIN = 0.5; // speed offset per second of drift: closes most drift in ~2 s
const MAX_RATE_CHANGE = { audible: 0.04, silent: 0.1 };
const JUMP_AT_S = { audible: 0.5, silent: 0.25 };
// A seek takes time to complete while the clock keeps moving, so outputs land behind. Each output
// learns its own seek delay from where its last jump landed, and jumps that far ahead.
const INITIAL_SEEK_LEAD_S = 0.1;
const MAX_SEEK_LEAD_S = 0.5;

interface SyncedVideoOptions {
  /** Whether this output plays sound. Muted outputs can always autoplay. */
  audible: boolean;
  /** Follow the console's master clock (false for the console's own program player). */
  followClock: boolean;
  /** Called when Chrome refuses sound until the user clicks this window. */
  onAudioBlocked?: () => void;
}

/**
 * Drives a <video> from the shared studio state (play / pause / seek / volume / loop) and, for outputs
 * that follow the clock, continuously corrects drift against the console's program player.
 */
export function useSyncedVideo(
  ref: RefObject<HTMLVideoElement | null>,
  src: string | null,
  playback: LivePlaybackState | undefined,
  { audible, followClock, onAudioBlocked }: SyncedVideoOptions
) {
  const onBlockedRef = useRef(onAudioBlocked);
  onBlockedRef.current = onAudioBlocked;

  // Sound, volume and loop
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !playback) return;
    el.muted = !audible || playback.isMuted;
    el.volume = playback.volume ?? 1;
    el.loop = Boolean(playback.isLoop);
  }, [ref, src, audible, playback?.isMuted, playback?.volume, playback?.isLoop]);

  // Play / pause
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !playback) return;
    if (playback.isPlaying && el.paused) {
      el.play().catch((err: unknown) => {
        // Chrome blocks sound in a window nobody has clicked; fall back to silent picture
        if (err instanceof DOMException && err.name === 'NotAllowedError' && !el.muted) {
          onBlockedRef.current?.();
          el.muted = true;
          el.play().catch(() => {});
        }
      });
    } else if (!playback.isPlaying && !el.paused) {
      el.pause();
    }
  }, [ref, src, playback?.isPlaying]);

  // Deliberate seeks (scrub, stop, take live). Skipped when already there: a seek to the same spot still
  // makes Chrome re-decode (a visible hitch on a pre-loaded clip taken from Preview at 0:00).
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !playback) return;
    const target = playback.currentTime || 0;
    if (Math.abs(el.currentTime - target) > 0.05) el.currentTime = target;
  }, [ref, src, playback?.seekTrigger]);

  // Continuous drift correction against the console's master clock
  const videoId = playback?.videoId;
  const seekLead = useRef(INITIAL_SEEK_LEAD_S);
  const justJumped = useRef(false);
  useEffect(() => {
    if (!followClock || !src || !videoId) return;
    const maxRateChange = audible ? MAX_RATE_CHANGE.audible : MAX_RATE_CHANGE.silent;
    const jumpAt = audible ? JUMP_AT_S.audible : JUMP_AT_S.silent;

    return subscribeToClock((clock) => {
      const el = ref.current;
      if (!el || clock.videoId !== videoId || el.readyState < 1) return;

      const expected = clock.playing ? clock.time + (Date.now() - clock.sentAt) / 1000 : clock.time;
      const drift = el.currentTime - expected;

      if (!clock.playing) {
        if (!el.paused) el.pause();
        if (Math.abs(drift) > SMALL_DRIFT_S) el.currentTime = expected;
        el.playbackRate = 1;
        return;
      }

      if (el.paused) el.play().catch(() => {});

      // Learn this output's seek delay from where the previous jump actually landed
      if (justJumped.current) {
        justJumped.current = false;
        if (Math.abs(drift) < jumpAt) {
          seekLead.current = Math.min(MAX_SEEK_LEAD_S, Math.max(0, seekLead.current - drift));
        }
      }

      if (Math.abs(drift) > jumpAt) {
        el.currentTime = expected + seekLead.current;
        el.playbackRate = 1;
        justJumped.current = true;
      } else if (Math.abs(drift) > SMALL_DRIFT_S) {
        const change = Math.min(maxRateChange, Math.max(-maxRateChange, drift * CORRECTION_GAIN));
        el.playbackRate = 1 - change;
      } else {
        el.playbackRate = 1;
      }
    });
  }, [ref, src, videoId, followClock, audible]);
}

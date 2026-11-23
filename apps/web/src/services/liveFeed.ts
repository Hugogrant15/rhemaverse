// The zonal broadcast as a RhemaVerse source ("Live feed").
// The operator logs in to the zonal church's link in a Chrome tab as usual, then captures that tab here.
// Picture: shown full screen on the outputs (with the strip over it, like vMix did). Sound: the mixer's
// "Live feed" channel; the tab's own playback is silenced so the desk doesn't hear it twice.
//
// The captured stream lives in the console window. Screens opened from the console's Screens menu reach
// it through `window.opener` (same site, same browser); a screen on another computer can't receive it.
import { attachStream } from './consoleAudio';

declare global {
  interface Window {
    /** Set on the console; output windows opened from it read the live feed through this */
    rhemaverseLiveFeed?: () => MediaStream | null;
  }
}

let stream: MediaStream | null = null;
let detachAudio: (() => void) | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

export function subscribeLiveFeed(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The console's captured stream (null when nothing is captured) */
export function getLiveFeed(): MediaStream | null {
  return stream;
}

export function stopLiveFeed() {
  detachAudio?.();
  detachAudio = null;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  notify();
}

/**
 * Asks the operator to pick the broadcast tab. Chrome shows its own picker; choose the TAB (not a window)
 * so the broadcast's sound is captured too. Resolves with a description of what was captured.
 */
export async function captureLiveFeed(): Promise<{ label: string; hasAudio: boolean }> {
  const options = {
    video: { frameRate: 30, width: { ideal: 1920 }, height: { ideal: 1080 } },
    audio: { suppressLocalAudioPlayback: true },
    // Chrome-specific hints: offer tabs first, never this console itself
    preferCurrentTab: false,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include'
  } as DisplayMediaStreamOptions;
  const captured = await navigator.mediaDevices.getDisplayMedia(options);
  stopLiveFeed();
  stream = captured;
  detachAudio = attachStream(captured, 'feed');
  // The operator pressed Chrome's "Stop sharing", or the tab closed
  captured.getVideoTracks()[0]?.addEventListener('ended', stopLiveFeed);
  window.rhemaverseLiveFeed = getLiveFeed;
  notify();
  return { label: captured.getVideoTracks()[0]?.label || 'Broadcast', hasAudio: captured.getAudioTracks().length > 0 };
}

/** For output windows: the console's live feed, if this window was opened from the console */
export function findLiveFeed(): MediaStream | null {
  if (stream) return stream;
  try {
    return window.opener?.rhemaverseLiveFeed?.() ?? null;
  } catch {
    return null; // opener on another site, or closed
  }
}

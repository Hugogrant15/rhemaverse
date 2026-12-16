import React, { useState, useSyncExternalStore } from 'react';
import { AlertTriangle, Radio, RefreshCw, Square } from 'lucide-react';
import { useStudioState } from '../stores/studioStore';
import { captureLiveFeed, getLiveFeed, stopLiveFeed, subscribeLiveFeed } from '../services/liveFeed';
import { CameraLiveLayer } from './CameraLiveLayer';

/**
 * The zonal broadcast as a source: capture the Chrome tab where the zonal link is playing, then put it on
 * the screens (the strip still shows over it). Replaces dragging a browser window onto the switcher.
 */
export const LiveFeedPanel: React.FC = () => {
  const { state, updateState } = useStudioState();
  const stream = useSyncExternalStore(subscribeLiveFeed, getLiveFeed);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onAir = Boolean(state.liveFeed?.isOnAir);
  const hasAudio = Boolean(stream && stream.getAudioTracks().length > 0);

  const capture = async () => {
    setError(null);
    setBusy(true);
    try {
      const { label } = await captureLiveFeed();
      updateState((prev) => ({ ...prev, liveFeed: { isOnAir: prev.liveFeed?.isOnAir ?? false, capturedAt: Date.now(), label } }));
    } catch (err) {
      // Closing Chrome's picker is not an error
      if (!(err instanceof DOMException && err.name === 'NotAllowedError')) {
        setError(err instanceof Error ? err.message : 'Could not capture the broadcast.');
      }
    } finally {
      setBusy(false);
    }
  };

  const setOnAir = (value: boolean) =>
    updateState((prev) => ({ ...prev, liveFeed: { capturedAt: prev.liveFeed?.capturedAt ?? null, label: prev.liveFeed?.label ?? '', isOnAir: value } }));

  return (
    <section className="w-full max-w-4xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-4 space-y-3" aria-label="Zonal broadcast">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Radio className={`w-4 h-4 ${onAir ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'}`} />
          Zonal broadcast (live feed)
        </h2>
        {onAir && <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">On screen</span>}
      </div>

      {!stream ? (
        <>
          <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-decimal list-inside leading-relaxed">
            <li>Open the zonal church's link in a Chrome tab and log in, as usual.</li>
            <li>
              Click <b className="text-slate-900 dark:text-slate-200">Capture broadcast</b> and choose that <b className="text-slate-900 dark:text-slate-200">tab</b> (keep “Also share tab audio” ticked).
            </li>
          </ol>
          <button
            type="button"
            onClick={() => void capture()}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-bold transition cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Waiting for Chrome…' : 'Capture broadcast'}
          </button>
        </>
      ) : (
        <div className="flex gap-4 items-start">
          <div className="relative w-56 aspect-video rounded-md overflow-hidden bg-black shrink-0">
            <CameraLiveLayer stream={stream} className="absolute inset-0 w-full h-full object-contain" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-xs text-slate-700 dark:text-slate-300 truncate" title={state.liveFeed?.label}>
              {state.liveFeed?.label || 'Broadcast'}
            </p>
            {!hasAudio && (
              <p className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 leading-snug">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                No sound captured. Re-pick the tab and keep “Also share tab audio” ticked.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOnAir(!onAir)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  onAir ? 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-rose-600 dark:text-rose-300' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {onAir ? 'Take off screen' : 'Put on screen'}
              </button>
              <button type="button" onClick={() => void capture()} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> Re-pick tab
              </button>
              <button
                type="button"
                onClick={() => {
                  // One update: off screen AND no capture (two separate writes could overwrite each other)
                  updateState((prev) => ({ ...prev, liveFeed: { label: prev.liveFeed?.label ?? '', isOnAir: false, capturedAt: null } }));
                  stopLiveFeed();
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs font-semibold cursor-pointer"
              >
                <Square className="w-3 h-3" /> Stop capture
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Sound: mixer's Live feed channel. Screens opened from Screens ▾ show it; a screen on another computer can't.
            </p>
          </div>
        </div>
      )}
      {error && <p className="text-[11px] text-rose-400">{error}</p>}
    </section>
  );
};

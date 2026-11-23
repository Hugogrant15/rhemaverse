import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AlertTriangle, Volume2, VolumeX } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import {
  MixerChannel,
  audioEngineState,
  channelPeak,
  getMixerSettings,
  listOutputDevices,
  outputDeviceSupported,
  resumeAudio,
  setChannel,
  setOutputDevice,
  subscribeMixer
} from '../services/consoleAudio';
import { VideoSoundRouting } from './VideoSoundRouting';

interface AudioMixerPanelProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const CHANNELS: Array<{ id: MixerChannel; label: string; hint: string }> = [
  { id: 'video', label: 'Video', hint: 'Promo / testimony clips' },
  { id: 'audio', label: 'Audio clips', hint: 'MP3s from the Media board' },
  { id: 'feed', label: 'Live feed', hint: 'The zonal broadcast' },
  { id: 'master', label: 'Master', hint: 'Everything this computer sends to the desk' }
];

const METER_FLOOR_DB = -60;
/** Peak (0–1) → meter position on a decibel scale like a mixing desk: −60 dB empty, 0 dB full */
const meterPosition = (peak: number) => (peak <= 0 ? 0 : Math.max(0, Math.min(1, (20 * Math.log10(peak) - METER_FLOOR_DB) / -METER_FLOOR_DB)));

/** Level meter, redrawn every frame while the panel is open (writes to the DOM directly, no re-renders) */
const Meter: React.FC<{ channel: MixerChannel }> = ({ channel }) => {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let shown = 0;
    const tick = () => {
      const position = meterPosition(channelPeak(channel));
      shown = Math.max(position, shown - 0.015); // fall back smoothly
      if (bar.current) {
        bar.current.style.width = `${Math.round(shown * 100)}%`;
        // red from −3 dB (clipping risk), amber from −12 dB
        bar.current.style.backgroundColor = shown > 0.95 ? '#f43f5e' : shown > 0.8 ? '#f59e0b' : '#10b981';
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [channel]);
  return (
    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden>
      <div ref={bar} className="h-full w-0 rounded-full" />
    </div>
  );
};

/** What this computer sends to the sound desk: per-source faders, mutes, meters and the output device. */
export const AudioMixerPanel: React.FC<AudioMixerPanelProps> = ({ state, updateState }) => {
  const mixer = useSyncExternalStore(subscribeMixer, getMixerSettings);
  const engine = useSyncExternalStore(subscribeMixer, audioEngineState);
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    void listOutputDevices().then(setOutputs);
    const onChange = () => void listOutputDevices().then(setOutputs);
    navigator.mediaDevices?.addEventListener?.('devicechange', onChange);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', onChange);
  }, []);

  return (
    <div className="flex-1 flex gap-6 px-4 overflow-x-auto scrollbar-none text-xs">
      <div className="flex flex-col justify-center gap-2 min-w-[420px] flex-1">
        {engine === 'suspended' && (
          <button
            type="button"
            onClick={resumeAudio}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/50 text-amber-700 dark:text-amber-300 font-semibold text-left cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Chrome is holding the sound — click here (or anywhere in this window) to let it play.
          </button>
        )}
        {CHANNELS.map((c) => {
          const s = mixer[c.id];
          return (
            <div key={c.id} className="grid grid-cols-[110px_32px_1fr_44px] items-center gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-100" title={c.hint}>
                {c.label}
              </span>
              <button
                type="button"
                onClick={() => setChannel(c.id, { muted: !s.muted })}
                className={`p-1.5 rounded-md transition cursor-pointer ${s.muted ? 'bg-rose-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'}`}
                title={s.muted ? `Unmute ${c.label}` : `Mute ${c.label}`}
                aria-label={s.muted ? `Unmute ${c.label}` : `Mute ${c.label}`}
              >
                {s.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <div className="flex flex-col gap-1">
                <input
                  type="range"
                  min={0}
                  max={150}
                  step={1}
                  value={Math.round(s.level * 100)}
                  onChange={(e) => setChannel(c.id, { level: Number(e.target.value) / 100 })}
                  className="w-full accent-slate-700 dark:accent-slate-200 cursor-pointer"
                  aria-label={`${c.label} level`}
                />
                <Meter channel={c.id} />
              </div>
              <span className="text-right font-mono text-slate-500">{Math.round(s.level * 100)}%</span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col justify-center gap-2 min-w-[300px] max-w-md">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Send to the sound desk through</span>
          <select
            value={mixer.outputDeviceId}
            onChange={(e) => void setOutputDevice(e.target.value)}
            disabled={!outputDeviceSupported()}
            className="px-2 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 outline-none cursor-pointer disabled:opacity-60"
          >
            <option value="">Computer's default output</option>
            {outputs.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Output ${i + 1}`}
              </option>
            ))}
          </select>
          {!outputDeviceSupported() && <span className="text-[11px] text-slate-500">This browser can't choose an output; set it in Windows Sound settings.</span>}
        </label>
        <VideoSoundRouting
          consoleSoundOn={state.consoleVideoSound !== false}
          onToggleConsoleSound={() => updateState((prev) => ({ ...prev, consoleVideoSound: prev.consoleVideoSound === false }))}
        />
      </div>
    </div>
  );
};

import React from 'react';
import { Volume2, VolumeX, AlertTriangle } from 'lucide-react';
import { useOutputAudioStatus } from '../hooks/useOutputAudioStatus';

interface VideoSoundRoutingProps {
  consoleSoundOn: boolean;
  onToggleConsoleSound: () => void;
}

/**
 * Where on-air video sound comes from. The console has the switch below; every projector screen has its
 * own switch in its floating controls. Screens on this computer report back here, so blocked sound and
 * doubled sound (echo) are visible to the operator instead of only being heard in the room.
 */
export const VideoSoundRouting: React.FC<VideoSoundRoutingProps> = ({ consoleSoundOn, onToggleConsoleSound }) => {
  const outputs = useOutputAudioStatus();
  const consoleStatus = outputs.find((o) => o.outputId === 'console');
  const screens = outputs.filter((o) => o.outputId !== 'console');
  const audibleScreens = screens.filter((s) => s.soundOn && !s.blocked);
  // Status arrives over BroadcastChannel, which only reaches windows on this computer — so any audible
  // screen listed here shares the console's speakers/PA feed
  const echoRisk = consoleSoundOn && !consoleStatus?.blocked && audibleScreens.length > 0;

  return (
    <div className="pt-3 border-t border-slate-800 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Sound plays from:</span>
        <button
          onClick={onToggleConsoleSound}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition cursor-pointer ${
            consoleSoundOn
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/60'
              : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
          }`}
          title="Play on-air video sound through this computer (usually what feeds the PA)"
        >
          {consoleSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          This console {consoleSoundOn ? 'ON' : 'off'}
        </button>
        {screens.map((s) => (
          <span
            key={s.outputId}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold ${
              s.blocked
                ? 'bg-amber-950/70 text-amber-300 border-amber-500/60'
                : s.soundOn
                ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/60'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
            title="Change this on the projector screen's own controls"
          >
            {s.soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {s.label} {s.blocked ? 'BLOCKED' : s.soundOn ? 'ON' : 'off'}
          </span>
        ))}
      </div>

      {consoleStatus?.blocked && (
        <p className="flex items-center gap-1.5 text-amber-300 font-semibold">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Console sound is blocked by the browser — click anywhere in this window once.
        </p>
      )}
      {screens.some((s) => s.blocked) && (
        <p className="flex items-center gap-1.5 text-amber-300 font-semibold">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          A projector screen's sound is blocked by the browser — click on that screen once.
        </p>
      )}
      {echoRisk && (
        <p className="flex items-center gap-1.5 text-rose-300 font-semibold">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Sound is on for this console AND a projector window on this computer — the PA will hear it twice. Turn one off.
        </p>
      )}
      {!consoleSoundOn && audibleScreens.length === 0 && (
        <p className="text-slate-500">No output on this computer has sound on — the video plays silently here.</p>
      )}
    </div>
  );
};

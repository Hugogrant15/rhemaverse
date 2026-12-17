import React, { useState, useEffect } from 'react';
import { Settings, X, Mic, Volume2, Globe, Sliders, RotateCcw, Check, Sparkles, Tv, DownloadCloud, RefreshCw } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { confirmDestructiveAction } from '../utils/alerts';
import { TRANSLATIONS } from '../data/translations';
import { clearBibleCache } from '../services/bibleService';
import { BibleTranslationsPanel } from './BibleTranslationsPanel';
import { DeepgramCreditCard } from './DeepgramCreditCard';
import { getDesktopBridge, type DesktopUpdateState } from '../types/desktopBridge';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  audioLevel: number;
}
const SERVICES = [
  'Sunday Morning 1st Service',
  'Sunday Morning 2nd Service',
  'Midweek Communion Service',
  'Special All-Night Prayer',
  'Youth & Teens Service'
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  state,
  updateState,
  audioLevel
}) => {
  const [activeTab, setActiveTab] = useState<'audio' | 'display' | 'network' | 'data'>('audio');
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [hasCleared, setHasCleared] = useState(false);
  const [desktopBridge] = useState(() => getDesktopBridge());
  const [appUpdate, setAppUpdate] = useState<DesktopUpdateState | null>(null);

  useEffect(() => {
    if (!desktopBridge) return;
    let active = true;
    void desktopBridge.getUpdateState().then((s) => {
      if (active) setAppUpdate(s);
    });
    const unsubscribe = desktopBridge.onUpdateState((s) => setAppUpdate(s));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [desktopBridge]);

  useEffect(() => {
    if (!isOpen) return;
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        const mics = devices.filter((d) => d.kind === 'audioinput');
        setAudioDevices(mics);
        if (mics.length > 0 && !selectedDeviceId) {
          setSelectedDeviceId(mics[0].deviceId);
        }
      }).catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClearCache = () => {
    clearBibleCache();
    setHasCleared(true);
    setTimeout(() => setHasCleared(false), 2500);
  };

  const handleResetFactory = async () => {
    const confirmed = await confirmDestructiveAction({
      title: 'Factory Reset RhemaVerse?',
      text: 'This will reset all studio settings, cache, and lineup state back to initial defaults.',
      confirmButtonText: 'Yes, Factory Reset'
    });
    if (confirmed) {
      localStorage.removeItem('rhemaverse_state');
      clearBibleCache();
      window.location.reload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-2xl bg-[#fffdf9] dark:bg-[#0f1117] border border-stone-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="h-14 px-6 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between bg-[#fbfaf7] dark:bg-[#12151e] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-500 flex items-center justify-center font-bold">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#141926] dark:text-slate-100">Studio & Hardware Settings</h2>
              <p className="text-[11px] text-[#525866] dark:text-slate-500">Configure Audio Capture, Display Scaling & Network Sync</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-[#141926] dark:hover:text-white hover:bg-[#efece4] dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-stone-200 dark:border-slate-800 bg-[#f5f2ea]/70 dark:bg-transparent shrink-0">
          <button
            onClick={() => setActiveTab('audio')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'audio'
                ? 'border-amber-600 dark:border-amber-500 text-amber-700 dark:text-amber-400'
                : 'border-transparent text-[#525866] hover:text-[#141926] dark:hover:text-slate-300'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Audio & Voice AI</span>
          </button>

          <button
            onClick={() => setActiveTab('display')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'display'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Projector & Font</span>
          </button>

          <button
            onClick={() => setActiveTab('network')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'network'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>LAN Network Sync</span>
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'data'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Storage & Reset</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-300 flex-1">
          {/* TAB 1: AUDIO */}
          {activeTab === 'audio' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Microphone Input Hardware Device
                </label>
                <select
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg p-2.5 text-xs text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:border-amber-500"
                >
                  {audioDevices.length > 0 ? (
                    audioDevices.map((dev, i) => (
                      <option key={dev.deviceId || i} value={dev.deviceId}>
                        {dev.label || `Microphone ${i + 1}`}
                      </option>
                    ))
                  ) : (
                    <option value="">Default System Microphone (Auto-Detect)</option>
                  )}
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Connect audio interface / mixer line-out to capture Pastor's vocal feed cleanly.
                </span>
              </div>

              {/* Live Audio Level Meter */}
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-slate-900 dark:text-slate-200">Live Microphone Test Meter</span>
                  </div>
                  <span className="font-mono text-[10px] text-emerald-500 font-bold">
                    {audioLevel > 5 ? 'AUDIO SIGNAL DETECTED' : 'QUIET / IDLE'}
                  </span>
                </div>

                <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full transition-all duration-75 bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500"
                    style={{ width: `${Math.min(100, (audioLevel / 25) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Deepgram Nova-3 Credit & Usage Tracker */}
              <DeepgramCreditCard />

              {/* Service Session Name */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Current Church Service Session
                </label>
                <select
                  value={state.serviceName || SERVICES[0]}
                  onChange={(e) => updateState({ serviceName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg p-2.5 text-xs text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:border-amber-500"
                >
                  {SERVICES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* TAB 2: DISPLAY */}
          {activeTab === 'display' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Default Bible Translation
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {TRANSLATIONS.map((t) => (
                    <button
                      key={t.code}
                      type="button"
                      title={t.name}
                      onClick={() => updateState({ selectedTranslation: t.code })}
                      className={`p-2 rounded-lg border text-center font-bold text-xs transition ${
                        state.selectedTranslation === t.code
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-800 hover:border-slate-400 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {t.code}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Bible translations
                </label>
                <BibleTranslationsPanel />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Projector Font Scale Factor
                  </label>
                  <span className="font-mono text-amber-500 font-bold text-xs">{state.fontScale || 100}%</span>
                </div>
                <input
                  type="range"
                  min="85"
                  max="140"
                  step="5"
                  value={state.fontScale || 100}
                  onChange={(e) => updateState({ fontScale: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>85% (Compact)</span>
                  <span>100% (Standard)</span>
                  <span>140% (Giant Sanctuary Screens)</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-[11px] leading-relaxed">
                💡 Tip: Use the <strong>LoveWorld Ribbon</strong> mode for video live streaming over cameras, and <strong>Full Slide</strong> for standard church hall projectors.
              </div>
            </div>
          )}

          {/* TAB 3: NETWORK */}
          {activeTab === 'network' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-slate-100">WebSocket Broadcast Server</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono text-[10px] font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    ONLINE (PORT 8080)
                  </span>
                </div>

                <p className="text-slate-500 text-[11px] leading-relaxed">
                  RhemaVerse broadcasts all live scriptures, lyrics, and blackouts across your local Wi-Fi router. Connect other laptops, OBS, or tablets on the same network using your computer's local IP address.
                </p>

                <div className="p-2.5 rounded bg-slate-200 dark:bg-slate-950 font-mono text-xs flex justify-between items-center text-slate-800 dark:text-slate-300">
                  <span>Host IP: {window.location.hostname}:5173</span>
                  <span className="text-[10px] text-amber-500 font-bold">READY FOR OBS</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DATA & RESET */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              {desktopBridge && (
                <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-slate-900 dark:text-slate-100">Desktop App &amp; Automatic Updates</h4>
                    {appUpdate?.currentVersion && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-bold">
                        v{appUpdate.currentVersion}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    {appUpdate?.message || 'RhemaVerse automatically checks for updates when online without interrupting live services.'}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void desktopBridge.checkForUpdates().then(setAppUpdate)}
                      disabled={appUpdate?.status === 'checking' || appUpdate?.status === 'downloading'}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-800 dark:text-slate-200 font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${appUpdate?.status === 'checking' ? 'animate-spin' : ''}`} />
                      <span>{appUpdate?.status === 'checking' ? 'Checking…' : 'Check for Updates'}</span>
                    </button>
                    {appUpdate?.status === 'downloaded' && appUpdate.availableVersion && (
                      <button
                        type="button"
                        onClick={() => void desktopBridge.installUpdate()}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <DownloadCloud className="w-3.5 h-3.5" />
                        <span>Restart &amp; Install v{appUpdate.availableVersion}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-slate-100">Clear Scripture Memory Cache</h4>
                <p className="text-slate-500 text-[11px]">
                  Flushes the cached passages stored locally in browser memory so fresh verses are re-fetched.
                </p>
                <button
                  onClick={handleClearCache}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs transition flex items-center gap-1.5"
                >
                  {hasCleared ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  <span>{hasCleared ? 'Cache Cleared!' : 'Clear Verse Cache'}</span>
                </button>
              </div>

              <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 space-y-3">
                <h4 className="font-bold text-rose-600 dark:text-rose-400">Factory Reset Studio</h4>
                <p className="text-slate-500 text-[11px]">
                  Reset all custom songs, saved template preferences, and layout options to initial church default.
                </p>
                <button
                  onClick={handleResetFactory}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition"
                >
                  Reset Everything to Factory
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="h-12 px-6 border-t border-stone-200 dark:border-slate-800 flex items-center justify-end bg-[#fbfaf7] dark:bg-[#12151e] shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

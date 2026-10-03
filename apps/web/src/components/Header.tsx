import { useNetworkMonitor } from '../services/networkMonitor';
import { Cloud, ShieldCheck } from 'lucide-react';

import React from 'react';
import { Mic, Sparkles, Monitor, Radio, Tv, Layers, Play, Square, ChevronDown, Volume2, AlertCircle, Sun, Moon, Cpu, Zap, DownloadCloud, CheckCircle2 } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { SpeechEnginePreference, ActiveSpeechEngine } from '../hooks/useRealAudioRecognition';
import { WhisperProgress } from '../services/whisperClient';

interface HeaderProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  isListening: boolean;
  audioLevel: number;
  micError: string | null;
  onToggleMic: () => void;
  enginePreference?: SpeechEnginePreference;
  activeEngine?: ActiveSpeechEngine;
  offlineProgress?: WhisperProgress | null;
  onSwitchEngine?: (engine: SpeechEnginePreference) => void;
  onPreloadOfflineModel?: () => void;
  onOpenHotkeys?: () => void;
  onOpenSettings?: () => void;
  onOpenNetworkCast?: () => void;
  onOpenMultiView?: () => void;
}

const SERVICES = [
  'Sunday Morning 1st Service',
  'Sunday Morning 2nd Service',
  'Midweek Communion Service',
  'Special All-Night Prayer',
  'Youth & Teens Service'
];

export const Header: React.FC<HeaderProps> = ({
  state,
  updateState,
  isListening,
  audioLevel,
  micError,
  onToggleMic,
  enginePreference = 'auto',
  activeEngine = 'cloud',
  offlineProgress,
  onSwitchEngine,
  onPreloadOfflineModel,
  onOpenHotkeys,
  onOpenSettings,
  onOpenNetworkCast,
  onOpenMultiView
}) => {
  const [openMenu, setOpenMenu] = React.useState<string | null>(null);
  const [showServiceMenu, setShowServiceMenu] = React.useState(false);
  const [openEngineMenu, setOpenEngineMenu] = React.useState(false);

  const openDisplayWindow = (path: string) => {
    window.open(path, '_blank', 'width=1280,height=720');
  };

  const handleExportState = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `rhemaverse-session-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setOpenMenu(null);
  };

  return (
    <header className="h-14 bg-white dark:bg-[#0d0f14] border-b border-slate-300 dark:border-slate-800/80 px-4 flex items-center justify-between relative z-30 select-none transition-colors">
      {/* Left: Window Title & App Menu */}
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500 dark:text-amber-400 font-black text-xs">
            RV
          </div>
          <span className="font-bold tracking-tight text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
            RhemaVerse
            <span className="text-[10px] font-semibold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              PRO
            </span>
          </span>
        </div>

        {/* Studio Native Menu bar with Functional Dropdowns */}
        <div className="hidden lg:flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400 relative">
          {/* File Menu */}
          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
              className={`px-2.5 py-1 rounded transition hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
                openMenu === 'file' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : ''
              }`}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className="absolute top-full left-0 mt-1 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
                <button
                  onClick={handleExportState}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between text-slate-700 dark:text-slate-300"
                >
                  <span>Export Session...</span>
                  <span className="text-[10px] text-slate-400">Ctrl+S</span>
                </button>
                <button
                  onClick={() => {
                    localStorage.removeItem('rv_bible_cache_v3_');
                    setOpenMenu(null);
                    alert('Bible passage cache cleared!');
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Clear Passage Cache
                </button>
                <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1" />
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenSettings?.();
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 font-semibold"
                >
                  Studio Settings...
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
              className={`px-2.5 py-1 rounded transition hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
                openMenu === 'edit' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : ''
              }`}
            >
              Edit
            </button>
            {openMenu === 'edit' && (
              <div className="absolute top-full left-0 mt-1 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    updateState({ isTextCleared: !state.isTextCleared });
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between text-slate-700 dark:text-slate-300"
                >
                  <span>Clear Text</span>
                  <span className="text-[10px] text-slate-400">C</span>
                </button>
                <button
                  onClick={() => {
                    updateState({ isBlackout: !state.isBlackout });
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between text-rose-600 dark:text-rose-400 font-semibold"
                >
                  <span>Emergency Blackout</span>
                  <span className="text-[10px] text-slate-400">Esc</span>
                </button>
              </div>
            )}
          </div>

          {/* View Menu */}
          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
              className={`px-2.5 py-1 rounded transition hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
                openMenu === 'view' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : ''
              }`}
            >
              View
            </button>
            {openMenu === 'view' && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    updateState({ displayMode: state.displayMode === 'full' ? 'lower-third' : 'full' });
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between text-slate-700 dark:text-slate-300"
                >
                  <span>Toggle Ribbon / Full Slide</span>
                  <span className="text-[10px] text-slate-400">L</span>
                </button>
                <button
                  onClick={() => {
                    updateState({ theme: state.theme === 'light' ? 'dark' : 'light' });
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Switch Theme ({state.theme === 'light' ? 'Dark' : 'Light'})
                </button>
              </div>
            )}
          </div>

          {/* Window Menu */}
          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'window' ? null : 'window')}
              className={`px-2.5 py-1 rounded transition hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
                openMenu === 'window' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : ''
              }`}
            >
              Window
            </button>
            {openMenu === 'window' && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    openDisplayWindow('/projector');
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Auditorium Projector
                </button>
                <button
                  onClick={() => {
                    openDisplayWindow('/stage');
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Pastor Stage Confidence
                </button>
                <button
                  onClick={() => {
                    openDisplayWindow('/lower-third');
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  OBS Transparent Lower-Third
                </button>
                <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1" />
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMultiView?.();
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 font-semibold"
                >
                  Multi-View Matrix Monitor
                </button>
              </div>
            )}
          </div>

          {/* Help Menu */}
          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
              className={`px-2.5 py-1 rounded transition hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
                openMenu === 'help' ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : ''
              }`}
            >
              Help
            </button>
            {openMenu === 'help' && (
              <div className="absolute top-full left-0 mt-1 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenHotkeys?.();
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Keyboard Shortcuts Reference
                </button>
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenNetworkCast?.();
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Church Wi-Fi Setup Links
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Service Session Selector with Active Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowServiceMenu(!showServiceMenu)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700/60 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {state.serviceName || 'Sunday Service'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showServiceMenu && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
              <span className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Select Service Session:
              </span>
              {SERVICES.map((serv) => (
                <button
                  key={serv}
                  onClick={() => {
                    updateState({ serviceName: serv });
                    setShowServiceMenu(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                    state.serviceName === serv ? 'font-bold text-amber-500' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {serv}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Center Floating Glassmorphic Hearing Pill (Primary Voice Engine) */}
      {isListening && (
        <div className={`absolute left-64 top-2.5 flex items-center gap-3 px-4 py-1.5 rounded-full bg-slate-900/95 border backdrop-blur-md shadow-2xl shadow-black/50 transition-all z-20 ${
          activeEngine === 'offline_ai' ? 'border-purple-500/60 ring-1 ring-purple-500/30' : 'border-amber-500/50'
        }`}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center relative ${
            activeEngine === 'offline_ai'
              ? 'bg-purple-500/20 border border-purple-500/60 text-purple-400'
              : 'bg-amber-500/20 border border-amber-500/60 text-amber-400'
          }`}>
            {activeEngine === 'offline_ai' ? (
              <Cpu className="w-3.5 h-3.5 animate-pulse text-purple-400" />
            ) : (
              <Mic className="w-3.5 h-3.5 animate-pulse text-amber-400" />
            )}
          </div>

          {/* Animated 5-Bar Live Audio Waveform */}
          <div className="flex items-end gap-0.5 h-4 px-1">
            {[0.4, 0.8, 1.2, 0.7, 0.5].map((multiplier, i) => {
              const height = Math.max(3, Math.min(16, (audioLevel / 5) * multiplier));
              return (
                <span
                  key={i}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    activeEngine === 'offline_ai' ? 'bg-purple-400' : 'bg-amber-400'
                  }`}
                  style={{ height: `${height}px` }}
                />
              );
            })}
          </div>

          <div className="flex flex-col">
            <span className="text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
              {activeEngine === 'offline_ai' ? (
                <span className="text-purple-400 flex items-center gap-1">
                  <span>🟣 100% Offline Whisper AI</span>
                  {offlineProgress?.status === 'progress' && (
                    <span className="text-purple-300">({offlineProgress.progress}%)</span>
                  )}
                </span>
              ) : (
                <span className="text-amber-400 flex items-center gap-1">
                  <span>🟢 Cloud Speech (Auto Failover)</span>
                </span>
              )}
              {audioLevel > 10 && <span className="text-[8px] text-emerald-400 font-bold">● AUDIO LIVE</span>}
            </span>
            <span className="text-xs text-slate-100 font-medium italic max-w-xs truncate">
              "{state.hearingText || 'Listening for scripture passage...'}"
            </span>
          </div>
        </div>
      )}

      {/* Mic Error Banner if any */}
      {micError && (
        <div className="absolute left-64 top-2.5 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/50 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 text-rose-400" />
          <span>Mic error: {micError}</span>
        </div>
      )}

      {/* Right Controls: Theme Toggle, AI Status, Output Switchers & Start Button */}
      <div className="flex items-center gap-2.5">
        {/* Speech Engine Selector & Offline AI Cache Menu */}
        <div className="relative">
          <button
            onClick={() => setOpenEngineMenu(!openEngineMenu)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition shadow-sm ${
              activeEngine === 'offline_ai'
                ? 'bg-purple-500/15 border-purple-500/40 text-purple-600 dark:text-purple-300 hover:bg-purple-500/25'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700/60'
            }`}
            title="Speech Recognition Engine & Offline AI Cache"
          >
            {activeEngine === 'offline_ai' ? (
              <>
                <Cpu className="w-3.5 h-3.5 text-purple-500" />
                <span className="hidden xl:inline text-[11px]">Offline AI</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden xl:inline text-[11px]">Auto AI</span>
              </>
            )}
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {openEngineMenu && (
            <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-2 z-50 text-xs">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Voice Recognition Engine
              </div>
              
              <button
                onClick={() => {
                  onSwitchEngine?.('auto');
                  setOpenEngineMenu(false);
                }}
                className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 ${
                  enginePreference === 'auto' ? 'text-amber-500 font-bold bg-amber-500/10' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-semibold">⚡ Auto Failover (Recommended)</div>
                  <div className="text-[10px] text-slate-400">Cloud when online, Offline Whisper when Wi-Fi drops</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onSwitchEngine?.('offline_ai');
                  setOpenEngineMenu(false);
                }}
                className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 ${
                  enginePreference === 'offline_ai' ? 'text-purple-500 font-bold bg-purple-500/10' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-semibold">🟣 100% Offline AI (Whisper)</div>
                  <div className="text-[10px] text-slate-400">Runs 100% on laptop CPU without any internet</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onSwitchEngine?.('cloud');
                  setOpenEngineMenu(false);
                }}
                className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 ${
                  enginePreference === 'cloud' ? 'text-emerald-500 font-bold bg-emerald-500/10' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-semibold">🟢 Cloud Speech Only</div>
                  <div className="text-[10px] text-slate-400">Browser Web Speech API</div>
                </div>
              </button>

              <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1.5" />

              <div className="px-3 py-1">
                <button
                  onClick={() => {
                    localStorage.setItem('rv_whisper_preloaded', 'true');
                    onPreloadOfflineModel?.();
                  }}
                  disabled={offlineProgress?.status === 'ready' || offlineProgress?.status === 'progress'}
                  className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 text-white font-semibold text-[11px] transition shadow"
                >
                  {offlineProgress?.status === 'ready' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Offline AI Model Ready</span>
                    </>
                  ) : offlineProgress?.status === 'progress' ? (
                    <>
                      <DownloadCloud className="w-3.5 h-3.5 animate-bounce" />
                      <span>Downloading: {offlineProgress.progress || 0}%</span>
                    </>
                  ) : (
                    <>
                      <DownloadCloud className="w-3.5 h-3.5" />
                      <span>Pre-Cache Offline AI Model (~39MB)</span>
                    </>
                  )}
                </button>
                <p className="text-[9px] text-slate-400 mt-1 leading-tight text-center">
                  Caches in browser storage permanently so your mic works with zero internet.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Network Status: Cloud Enhanced vs Local Offline Safe */}
        {(() => {
          const network = useNetworkMonitor();
          return network.isOnline ? (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold cursor-pointer"
              title="Church Internet Active: Deepgram Cloud Speech & Live Translation Sync Enabled"
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span className="hidden sm:inline">Cloud Enhanced</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            </div>
          ) : (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-semibold cursor-pointer"
              title="100% Offline Safe: Operating from local memory & SQLite database with zero internet"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span className="hidden sm:inline">Local Safe</span>
            </div>
          );
        })()}

        {/* Theme Toggle Button: Light / Dark Mode */}
        <button
          onClick={() => updateState({ theme: state.theme === 'light' ? 'dark' : 'light' })}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700/60 shadow-sm"
          title={state.theme === 'light' ? 'Switch to Dark Studio Mode' : 'Switch to Light Studio Mode'}
        >
          {state.theme === 'light' ? (
            <>
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden xl:inline text-[11px]">Dark</span>
            </>
          ) : (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xl:inline text-[11px]">Light</span>
            </>
          )}
        </button>

        {/* Display Mode Toggle: Bottom Strap vs Full Slide */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-md p-0.5 text-xs">
          <button
            onClick={() => updateState({ displayMode: 'lower-third' })}
            className={`px-2 py-1 rounded transition text-[11px] font-semibold flex items-center gap-1 ${
              state.displayMode === 'lower-third'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Scripture sits at bottom 25% so Pastor remains visible"
          >
            <span>▬ Bottom</span>
          </button>
          <button
            onClick={() => updateState({ displayMode: 'full' })}
            className={`px-2 py-1 rounded transition text-[11px] font-semibold flex items-center gap-1 ${
              state.displayMode === 'full'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Full-screen cinematic background slide"
          >
            <span>⛶ Slide</span>
          </button>
        </div>

        {/* Display Targets */}
        <button
          onClick={() => openDisplayWindow('/projector')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:border-slate-700/60 dark:text-slate-200 text-xs font-medium transition"
          title="Open Fullscreen Auditorium Projector"
        >
          <Tv className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden md:inline">Display</span>
        </button>

        <button
          onClick={() => openDisplayWindow('/stage')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:border-slate-700/60 dark:text-slate-200 text-xs font-medium transition"
          title="Open Stage Confidence Monitor"
        >
          <Monitor className="w-3.5 h-3.5 text-sky-500" />
          <span className="hidden md:inline">Stage</span>
        </button>

        <button
          onClick={() => openDisplayWindow('/lower-third')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:border-slate-700/60 dark:text-slate-200 text-xs font-medium transition"
          title="Open Transparent OBS Lower Third"
        >
          <Layers className="w-3.5 h-3.5 text-purple-500" />
          <span className="hidden lg:inline">OBS</span>
        </button>

        {/* Audio Mic Start/Stop with Waveform Pulse */}
        <button
          onClick={onToggleMic}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-bold transition shadow-sm ${
            isListening
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 ring-2 ring-amber-400/30'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:border-transparent'
          }`}
        >
          {isListening ? (
            <>
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
              <span>Stop Mic</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current text-amber-500" />
              <span>Start Mic</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};

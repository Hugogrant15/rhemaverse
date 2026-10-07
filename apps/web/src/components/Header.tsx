import React, { useState, useEffect } from 'react';
import { useNetworkMonitor } from '../services/networkMonitor';
import {
  Mic,
  Monitor,
  Tv,
  Layers,
  Play,
  ChevronDown,
  AlertCircle,
  Sun,
  Moon,
  Cpu,
  Zap,
  Check,
  CheckCircle2,
  DownloadCloud,
  Sliders,
  ShieldCheck,
  Sparkles,
  Video,
  VideoOff
} from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { SpeechEnginePreference, ActiveSpeechEngine } from '../hooks/useRealAudioRecognition';
import { showSuccessToast } from '../utils/alerts';
import { WhisperProgress } from '../services/whisperClient';
import { useCameraVideo } from '../hooks/useCameraVideo';

interface HeaderProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  isListening: boolean;
  audioLevel: number;
  micError: string | null;
  onToggleMic: () => void;
  audioDevices?: MediaDeviceInfo[];
  selectedDeviceId?: string;
  onSwitchAudioDevice?: (deviceId: string) => void;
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
  audioDevices = [],
  selectedDeviceId = '',
  onSwitchAudioDevice,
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
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showServiceMenu, setShowServiceMenu] = useState(false);
  const [openEngineMenu, setOpenEngineMenu] = useState(false);
  const [openDeviceMenu, setOpenDeviceMenu] = useState(false);
  const [openCameraMenu, setOpenCameraMenu] = useState(false);

  const { devices: cameraDevices } = useCameraVideo(Boolean(state.cameraEnabled), state.selectedCameraId);

  const network = useNetworkMonitor();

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

  // Close menus when clicking outside
  useEffect(() => {
    const handleWindowClick = () => {
      // Handled via menu triggers
    };
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, []);

  // Determine current audio device name
  const currentDevice = audioDevices.find((d) => d.deviceId === selectedDeviceId);
  const currentDeviceLabel = currentDevice?.label || (audioDevices.length > 0 ? audioDevices[0]?.label : 'Default Microphone');

  return (
    <header className="h-13 bg-white dark:bg-[#0c0e12] border-b border-slate-200 dark:border-slate-800/90 px-3 flex items-center justify-between relative z-30 select-none transition-colors gap-2">
      
      {/* LEFT ZONE: Brand Badge, Compact Menu & Service */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Brand Logo */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500 dark:text-amber-400 font-black text-[11px] shadow-sm">
            RV
          </div>
          <span className="font-bold tracking-tight text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1">
            RhemaVerse
            <span className="text-[9px] font-bold tracking-wider px-1 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              PRO
            </span>
          </span>
        </div>

        {/* Compact Native Menu */}
        <div className="hidden 2xl:flex items-center gap-0.5 text-[11px] text-slate-600 dark:text-slate-400 relative">
          {/* File Menu */}
          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
              className={`px-2 py-1 rounded transition hover:bg-slate-100 dark:hover:bg-slate-800 ${
                openMenu === 'file' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold' : ''
              }`}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1 z-50 text-xs">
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
                    showSuccessToast('Bible passage cache cleared!');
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
                  Settings...
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => onOpenHotkeys?.()}
            className="px-2 py-1 rounded transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Hotkeys
          </button>
          <button
            onClick={() => onOpenSettings?.()}
            className="px-2 py-1 rounded transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Settings
          </button>
        </div>

        {/* Compact Service Session Selector */}
        <div className="relative">
          <button
            onClick={() => setShowServiceMenu(!showServiceMenu)}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700/60 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
            title="Service Session"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            <span className="max-w-[110px] truncate">{state.serviceName.split(' ')[0]} Service</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showServiceMenu && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1 z-50 text-xs">
              <span className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Session:
              </span>
              {SERVICES.map((serv) => (
                <button
                  key={serv}
                  onClick={() => {
                    updateState({ serviceName: serv });
                    setShowServiceMenu(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                    state.serviceName === serv ? 'font-bold text-amber-500 bg-amber-500/10' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {serv}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CENTER ZONE: Centered Dynamic Audio & Live Voice Transcript */}
      <div className="flex-1 flex justify-center items-center min-w-0 px-2">
        {isListening ? (
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/95 border backdrop-blur-md shadow-lg transition-all max-w-sm truncate ${
            activeEngine === 'offline_ai' ? 'border-purple-500/60 ring-1 ring-purple-500/20' : 'border-amber-500/50'
          }`}>
            <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
              activeEngine === 'offline_ai'
                ? 'bg-purple-500/20 text-purple-400'
                : 'bg-amber-500/20 text-amber-400'
            }`}>
              {activeEngine === 'offline_ai' ? (
                <Cpu className="w-2.5 h-2.5 animate-pulse text-purple-400" />
              ) : (
                <Mic className="w-2.5 h-2.5 animate-pulse text-amber-400" />
              )}
            </div>

            {/* 4-Bar Mini Waveform */}
            <div className="flex items-end gap-0.5 h-3 px-0.5 shrink-0">
              {[0.5, 1.0, 0.8, 0.6].map((multiplier, i) => {
                const height = Math.max(2, Math.min(12, (audioLevel / 6) * multiplier));
                return (
                  <span
                    key={i}
                    className={`w-0.5 rounded-full transition-all duration-75 ${
                      activeEngine === 'offline_ai' ? 'bg-purple-400' : 'bg-amber-400'
                    }`}
                    style={{ height: `${height}px` }}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 min-w-0 truncate text-[11px]">
              <span className={`font-bold uppercase tracking-wider text-[9px] shrink-0 ${
                activeEngine === 'offline_ai' ? 'text-purple-400' : 'text-amber-400'
              }`}>
                {activeEngine === 'offline_ai' ? 'Whisper AI' : 'Cloud'}
              </span>
              <span className="text-slate-200 italic truncate font-medium">
                "{state.hearingText || 'Listening...'}"
              </span>
            </div>
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            <span>AI Voice Ready • Click Start Mic to Activate</span>
          </div>
        )}

        {micError && (
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-950/90 border border-rose-500/50 text-[11px] text-rose-300 ml-2">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="truncate">{micError}</span>
          </div>
        )}
      </div>

      {/* RIGHT ZONE: Pro Controls, Output Cluster, Theme & Anchor Mic */}
      <div className="flex items-center gap-1.5 shrink-0">
        
        {/* Projection Mode Switcher: Supervised (Safe Manual Approval) vs Auto-Live (Unsupervised Direct) */}
        <button
          onClick={() => updateState((prev) => ({ ...prev, isAutoLive: !prev.isAutoLive }))}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border transition shadow-sm cursor-pointer ${
            state.isAutoLive
              ? 'bg-amber-500 text-slate-950 border-amber-600 hover:bg-amber-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
          }`}
          title={
            state.isAutoLive
              ? 'Auto-Live ON: Verses project directly to screens automatically without operator approval'
              : 'Supervised ON: AI stages verses for operator approval before projecting (Nothing shows unsupervised)'
          }
        >
          {state.isAutoLive ? (
            <>
              <Zap className="w-3 h-3 fill-current" />
              <span>Auto-Live</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Supervised</span>
            </>
          )}
        </button>

        {/* Context AI Switcher: Direct Scriptures Only vs Thematic/Sermon Context */}
        <button
          onClick={() => updateState((prev) => ({ ...prev, isContextEnabled: !prev.isContextEnabled }))}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border transition shadow-sm cursor-pointer ${
            state.isContextEnabled
              ? 'bg-purple-600 text-white border-purple-500 hover:bg-purple-500 shadow-purple-500/20'
              : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
          title={
            state.isContextEnabled
              ? 'Context AI: ON (AI actively listens for sermon topics and story themes)'
              : 'Context AI: OFF (AI strictly listens ONLY for explicit Scripture citations like "John 3:16", preventing unannounced context popups)'
          }
        >
          <Sparkles className={`w-3 h-3 ${state.isContextEnabled ? 'text-amber-300 animate-pulse' : 'text-slate-400'}`} />
          <span>Context: {state.isContextEnabled ? 'ON' : 'OFF'}</span>
        </button>

        {/* Live Camera / vMix Video Capture Control */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={() => updateState((prev) => ({ ...prev, cameraEnabled: !prev.cameraEnabled }))}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-l-md text-[11px] font-bold border transition shadow-sm cursor-pointer ${
                state.cameraEnabled
                  ? 'bg-rose-500 text-white border-rose-600 hover:bg-rose-600 shadow-rose-500/20'
                  : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Toggle Live Camera Feed (vMix Video / HDMI Capture Card / Webcam) behind scriptures"
            >
              {state.cameraEnabled ? <Video className="w-3 h-3 text-white animate-pulse" /> : <VideoOff className="w-3 h-3 text-slate-400" />}
              <span>{state.cameraEnabled ? 'Live Cam ON' : 'Camera'}</span>
            </button>
            <button
              onClick={() => setOpenCameraMenu(!openCameraMenu)}
              className={`px-1.5 py-1 rounded-r-md text-[11px] font-bold border-y border-r transition cursor-pointer ${
                state.cameraEnabled
                  ? 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700'
                  : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Select Camera Input (vMix Video, OBS Virtual Camera, Capture Card)"
            >
              <ChevronDown className="w-2.5 h-2.5" />
            </button>
          </div>

          {openCameraMenu && (
            <div className="absolute right-0 mt-1 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-2 z-50 text-xs">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Camera / Video Input
              </div>
              {cameraDevices.length === 0 ? (
                <div className="px-3 py-2 text-[11px] text-slate-400 italic">
                  No camera detected. Plug in camera or click "External" in vMix.
                </div>
              ) : (
                cameraDevices.map((d) => {
                  const isSelected = state.selectedCameraId === d.deviceId || (!state.selectedCameraId && cameraDevices[0]?.deviceId === d.deviceId);
                  return (
                    <button
                      key={d.deviceId}
                      onClick={() => {
                        updateState({ selectedCameraId: d.deviceId, cameraEnabled: true });
                        setOpenCameraMenu(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        isSelected ? 'text-amber-500 font-bold bg-amber-500/10' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate pr-2">{d.label}</span>
                      {isSelected && <Check className="w-3 h-3 text-amber-500 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* 1. Unified Speech Engine & Cloud Status Pill */}
        <div className="relative">
          <button
            onClick={() => setOpenEngineMenu(!openEngineMenu)}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold border transition shadow-sm ${
              activeEngine === 'offline_ai'
                ? 'bg-purple-500/15 border-purple-500/40 text-purple-600 dark:text-purple-300 hover:bg-purple-500/25'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
            }`}
            title="Speech Engine & Network Status"
          >
            {activeEngine === 'offline_ai' ? (
              <>
                <Cpu className="w-3 h-3 text-purple-500" />
                <span>Offline AI</span>
              </>
            ) : (
              <>
                <Zap className="w-3 h-3 text-emerald-500" />
                <span>Cloud Speech</span>
              </>
            )}
            <ChevronDown className="w-2.5 h-2.5 opacity-60" />
          </button>

          {openEngineMenu && (
            <div className="absolute right-0 mt-1 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-2 z-50 text-xs">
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
                      <span>Pre-Cache Offline AI (~39MB)</span>
                    </>
                  )}
                </button>
                <p className="text-[9px] text-slate-400 mt-1 leading-tight text-center">
                  Caches in browser memory so mic works with zero internet.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 2. Display Mode Segmented Switch (Compact) */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-0.5 text-xs">
          <button
            onClick={() => updateState({ displayMode: 'lower-third' })}
            className={`px-1.5 py-0.5 rounded transition text-[11px] font-semibold ${
              state.displayMode === 'lower-third'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Bottom Lower-Third Ribbon (Hotkey: L)"
          >
            ▬ Bottom
          </button>
          <button
            onClick={() => updateState({ displayMode: 'full' })}
            className={`px-1.5 py-0.5 rounded transition text-[11px] font-semibold ${
              state.displayMode === 'full'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Full Screen Slide (Hotkey: L)"
          >
            ⛶ Slide
          </button>
        </div>

        {/* 3. Output Targets Cluster (Unified Icons) */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-md p-0.5">
          <button
            onClick={() => openDisplayWindow('/projector')}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
            title="Open Auditorium Display Screen"
          >
            <Tv className="w-3.5 h-3.5 text-amber-500" />
          </button>
          <button
            onClick={() => openDisplayWindow('/stage')}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
            title="Open Stage Confidence Monitor"
          >
            <Monitor className="w-3.5 h-3.5 text-sky-400" />
          </button>
          <button
            onClick={() => openDisplayWindow('/lower-third')}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
            title="Open OBS Transparent Lower Third"
          >
            <Layers className="w-3.5 h-3.5 text-purple-400" />
          </button>
        </div>

        {/* 4. Theme Toggle (Icon Only) */}
        <button
          onClick={() => updateState({ theme: state.theme === 'light' ? 'dark' : 'light' })}
          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title={state.theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {state.theme === 'light' ? (
            <Moon className="w-3.5 h-3.5 text-indigo-600" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          )}
        </button>

        {/* 5. THE ANCHOR: Pro Broadcast Mic Button & Audio Hardware Input Selector */}
        <div className="relative flex items-center shrink-0">
          <div className="flex items-center rounded-md overflow-hidden shadow-sm border border-slate-300 dark:border-transparent">
            {/* Primary Action Button */}
            <button
              onClick={onToggleMic}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {isListening ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>Stop Mic</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current text-slate-950" />
                  <span>Start Mic</span>
                </>
              )}
            </button>

            {/* Hardware Audio Input Device Dropdown Trigger */}
            <button
              onClick={() => setOpenDeviceMenu(!openDeviceMenu)}
              className={`px-1.5 py-1.5 border-l transition ${
                isListening
                  ? 'bg-rose-700 hover:bg-rose-600 text-white border-rose-800'
                  : 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-700/40'
              }`}
              title={`Audio Input: ${currentDeviceLabel}`}
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {/* Audio Hardware Devices Dropdown Menu */}
          {openDeviceMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-2 z-50 text-xs">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Audio Input Hardware</span>
                <span className="text-[9px] text-emerald-400 font-bold">● Auto-Detect</span>
              </div>

              <div className="max-h-48 overflow-y-auto my-1">
                {audioDevices.length === 0 ? (
                  <div className="px-3 py-2 text-slate-400 italic text-[11px]">
                    Default System Microphone Active
                  </div>
                ) : (
                  audioDevices.map((dev, idx) => {
                    const isSelected = dev.deviceId === selectedDeviceId || (!selectedDeviceId && idx === 0);
                    return (
                      <button
                        key={dev.deviceId || idx}
                        onClick={() => {
                          onSwitchAudioDevice?.(dev.deviceId);
                          setOpenDeviceMenu(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                          isSelected ? 'bg-amber-500/10 text-amber-500 font-semibold' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="truncate mr-2">
                          <div className="text-[11px] truncate">
                            {dev.label || `Audio Input ${idx + 1}`}
                          </div>
                          <div className="text-[9px] text-slate-400">
                            {dev.label.toLowerCase().includes('usb')
                              ? 'USB Mixer / Audio Interface'
                              : dev.label.toLowerCase().includes('cable') || dev.label.toLowerCase().includes('virtual')
                              ? 'OBS Virtual Audio'
                              : 'System Microphone'}
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 px-3 pt-1.5 mt-1 text-[10px] text-slate-400 flex items-center justify-between">
                <span>Plugging in a mixer will auto-update</span>
                <Sliders className="w-3 h-3 text-slate-400" />
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

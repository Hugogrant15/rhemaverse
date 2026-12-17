import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  Monitor,
  Tv,
  Layers,
  ChevronDown,
  AlertCircle,
  Sun,
  Moon,
  Check,
  CheckCircle2,
  DownloadCloud,
  Keyboard,
  SlidersHorizontal,
  MonitorUp,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw
} from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { SpeechEnginePreference, ActiveSpeechEngine, SpeechStatus, SPEECH_LANGUAGES } from '../hooks/useRealAudioRecognition';
import { confirmSaveAction, showErrorAlert, showSuccessToast } from '../utils/alerts';
import { clearBibleCache } from '../services/bibleService';
import { exportFullChurchBackup, parseChurchBackup, restoreBackupArchive, restoreFullChurchBackup } from '../utils/churchBackup';
import { SpeechStatusBadge, speechHealthDotClass } from './SpeechStatusBadge';
import { WhisperProgress } from '../services/whisperClient';
import { useCameraVideo } from '../hooks/useCameraVideo';
import { useDismiss } from '../hooks/useDismiss';
import { OtherComputersSection } from './OtherComputersSection';
import { DeepgramCreditCard } from './DeepgramCreditCard';
import { getDesktopBridge, type DesktopUpdateState } from '../types/desktopBridge';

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
  speechStatus?: SpeechStatus;
  /** true = cloud speech hears the selected input; false = it hears Windows' default mic */
  cloudUsesSelectedMic?: boolean | null;
  speechLang?: string;
  onSetSpeechLang?: (lang: string) => void;
  cleanFeed?: boolean;
  onSetCleanFeed?: (clean: boolean) => void;
  deepgramApiKey?: string;
  onSetDeepgramApiKey?: (key: string) => void;
  onOpenWelcome?: () => void;
  onOpenUpdateModal?: () => void;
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

type Menu = 'file' | 'service' | 'screens' | 'setup' | 'mic';

const MENU = 'absolute top-full mt-1.5 bg-[#fffdf9] dark:bg-slate-900 border border-stone-200/90 dark:border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 text-xs';
const MENU_ITEM = 'w-full text-left px-3 py-1.5 hover:bg-amber-500/10 dark:hover:bg-slate-800 text-[#262c3a] dark:text-slate-200 flex items-center gap-2 cursor-pointer transition-colors';
const SECTION = 'px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-slate-400';
const QUIET_BUTTON =
  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-[#262c3a] dark:text-slate-200 hover:bg-amber-500/10 dark:hover:bg-slate-800 transition cursor-pointer';

/** Two-option switch used in Setup */
const Segmented: React.FC<{ options: Array<{ label: string; active: boolean; onClick: () => void; title?: string }> }> = ({ options }) => (
  <div className="mx-3 my-1 flex rounded-md bg-[#efece4] dark:bg-slate-800 p-0.5 border border-stone-200/70 dark:border-transparent">
    {options.map((o) => (
      <button
        key={o.label}
        type="button"
        onClick={o.onClick}
        title={o.title}
        className={`flex-1 px-2 py-1 rounded text-xs font-semibold transition cursor-pointer ${
          o.active ? 'bg-white dark:bg-slate-600 text-[#141926] dark:text-white shadow-sm ring-1 ring-stone-200/80 dark:ring-0' : 'text-[#525866] dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-200'
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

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
  speechStatus,
  cloudUsesSelectedMic = null,
  speechLang = 'en-US',
  onSetSpeechLang,
  cleanFeed = false,
  onSetCleanFeed,
  deepgramApiKey = '',
  onSetDeepgramApiKey,
  onOpenWelcome,
  onOpenUpdateModal,
  onOpenHotkeys,
  onOpenSettings
}) => {
  const [openMenu, setOpenMenu] = useState<Menu | null>(null);
  const [showDgKey, setShowDgKey] = useState(false);
  const [desktopBridge] = useState(() => getDesktopBridge());
  const [appUpdate, setAppUpdate] = useState<DesktopUpdateState | null>(null);
  const backupFileRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeMenu = useCallback(() => setOpenMenu(null), []);
  useDismiss(headerRef, openMenu !== null, closeMenu);
  const toggle = (menu: Menu) => setOpenMenu((m) => (m === menu ? null : menu));

  useEffect(() => {
    if (!desktopBridge) return;
    let active = true;
    void desktopBridge.getUpdateState().then((s) => {
      if (active) setAppUpdate(s);
    });
    const unsubscribe = desktopBridge.onUpdateState((s) => {
      setAppUpdate(s);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [desktopBridge]);

  const handleCheckForUpdates = async () => {
    setOpenMenu(null);
    if (!desktopBridge) return;
    const next = await desktopBridge.checkForUpdates();
    setAppUpdate(next);
    if (next.status === 'downloading' || next.status === 'downloaded') {
      onOpenUpdateModal?.();
    } else if (next.status === 'up-to-date' || next.status === 'dev') {
      showSuccessToast(next.message);
    } else if (next.status === 'error' && next.message) {
      showErrorAlert('Update check failed', next.message);
    }
  };

  const handleInstallDownloadedUpdate = async () => {
    if (!desktopBridge || !appUpdate?.availableVersion) return;
    const ok = await confirmSaveAction({
      title: `Install RhemaVerse v${appUpdate.availableVersion}?`,
      text: 'RhemaVerse will briefly close and reopen with the update. All songs, media, announcements, and API keys stay saved.',
      confirmButtonText: 'Restart & Install'
    });
    if (!ok) return;
    await desktopBridge.installUpdate();
  };

  const { devices: cameraDevices } = useCameraVideo(Boolean(state.cameraEnabled), state.selectedCameraId);

  // Named windows: clicking again brings the same output window back instead of opening a duplicate
  const openDisplayWindow = (path: string) => {
    window.open(path, `RhemaVerse${path.replace(/\W/g, '_')}`, 'width=1280,height=720,menubar=no,toolbar=no,location=no');
    setOpenMenu(null);
  };

  const handleExportState = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `rhemaverse-session-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setOpenMenu(null);
  };

  const handleExportChurchBackup = async () => {
    setOpenMenu(null);
    try {
      const { songCount, keyCount, includesMedia, format } = await exportFullChurchBackup();
      showSuccessToast(
        includesMedia
          ? `Full backup (.${format}) saved — ${songCount} songs, ${keyCount} settings & all media`
          : `Backup saved (.${format}) — ${songCount} songs · ${keyCount} settings (media server offline)`
      );
    } catch (err) {
      showErrorAlert('Backup failed', err instanceof Error ? err.message : String(err));
    }
  };

  const handleRestoreChurchBackupFile = async (file: File) => {
    try {
      const isZip = file.name.toLowerCase().endsWith('.zip') || file.type.includes('zip');
      if (isZip) {
        const ok = await confirmSaveAction({
          title: 'Restore Full Church Backup?',
          text: `Restore everything from "${file.name}"? This imports saved songs, announcements, prayers, offering, Rhapsody, settings, and all videos/images/audio.`,
          confirmButtonText: 'Restore & Reload'
        });
        if (!ok) return;
        const result = await restoreBackupArchive(file);
        if (result.hadChurchData) {
          window.location.reload();
        } else {
          showSuccessToast(`Restored ${result.mediaCount} media file(s)!`);
        }
        return;
      }

      const text = await file.text();
      const backup = parseChurchBackup(text);
      const ok = await confirmSaveAction({
        title: 'Restore Full Church Backup?',
        text: `Import ${backup.songs.length} songs and ${Object.keys(backup.storage).length} church settings/decks (announcements, prayers, offering, Rhapsody, framing)?`,
        confirmButtonText: 'Restore & Reload'
      });
      if (!ok) return;
      await restoreFullChurchBackup(backup);
      window.location.reload();
    } catch (err) {
      showErrorAlert('Restore failed', err instanceof Error ? err.message : String(err));
    }
  };

  const currentDevice = audioDevices.find((d) => d.deviceId === selectedDeviceId);
  const currentDeviceLabel = currentDevice?.label || (audioDevices.length > 0 ? audioDevices[0]?.label : 'Default Microphone');
  const engineName = activeEngine === 'deepgram' ? 'Deepgram Nova-3' : activeEngine === 'offline_ai' ? 'Offline AI' : 'Chrome speech';

  return (
    <header
      ref={headerRef}
      className="h-12 bg-[#fbfaf7] dark:bg-[#0c0e12] border-b border-stone-200/90 dark:border-slate-800/90 px-3 flex items-center justify-between relative z-40 select-none transition-colors gap-3"
    >
      {/* LEFT: brand, File, service */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-2 mr-2">
          <img
            src="/brand/rhemaverse-icon.png"
            alt="RhemaVerse"
            className="w-7 h-7 rounded-md object-contain shrink-0"
          />
          <span className="hidden md:inline font-bold tracking-tight text-[#141926] dark:text-slate-100 text-sm">RhemaVerse</span>
        </div>

        <div className="relative">
          <button onClick={() => toggle('file')} className={QUIET_BUTTON}>
            File
          </button>
          {openMenu === 'file' && (
            <div className={`${MENU} left-0 w-56`}>
              <button onClick={handleExportState} className={`${MENU_ITEM} justify-between`}>
                <span>Export session…</span>
              </button>
              <button onClick={() => void handleExportChurchBackup()} className={`${MENU_ITEM} justify-between font-semibold text-amber-700 dark:text-amber-300`}>
                <span>Export full church backup…</span>
              </button>
              <button
                onClick={() => {
                  setOpenMenu(null);
                  backupFileRef.current?.click();
                }}
                className={MENU_ITEM}
              >
                <span>Restore church backup…</span>
              </button>
              <button
                onClick={() => {
                  const removed = clearBibleCache();
                  setOpenMenu(null);
                  showSuccessToast(`Bible cache cleared (${removed} saved chapters removed)`);
                }}
                className={MENU_ITEM}
              >
                Clear Bible cache
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
              {onOpenWelcome && (
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenWelcome();
                  }}
                  className={MENU_ITEM}
                >
                  Welcome screen…
                </button>
              )}
              {desktopBridge && (
                <button
                  onClick={() => void handleCheckForUpdates()}
                  className={`${MENU_ITEM} justify-between`}
                >
                  <span>Check for updates…</span>
                  {appUpdate?.currentVersion && (
                    <span className="font-mono text-[10px] text-slate-400">v{appUpdate.currentVersion}</span>
                  )}
                </button>
              )}
              <button
                onClick={() => {
                  setOpenMenu(null);
                  onOpenSettings?.();
                }}
                className={MENU_ITEM}
              >
                Settings…
              </button>
              {desktopBridge?.openMediaFolder && (
                <button
                  onClick={() => {
                    setOpenMenu(null);
                    void desktopBridge.openMediaFolder?.();
                  }}
                  className={MENU_ITEM}
                >
                  Open media folder
                </button>
              )}
              {desktopBridge?.quitApp && (
                <>
                  <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
                  <button
                    onClick={() => {
                      setOpenMenu(null);
                      void desktopBridge.quitApp?.();
                    }}
                    className={`${MENU_ITEM} text-rose-600 dark:text-rose-400 font-semibold`}
                  >
                    Quit RhemaVerse
                  </button>
                </>
              )}
            </div>
          )}
          <input
            ref={backupFileRef}
            type="file"
            accept=".zip,.json,application/zip,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void handleRestoreChurchBackupFile(file);
            }}
          />
        </div>

        <div className="relative">
          <button onClick={() => toggle('service')} className={QUIET_BUTTON} title="Service">
            <span className="max-w-[150px] truncate">{state.serviceName}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          {openMenu === 'service' && (
            <div className={`${MENU} left-0 w-60`}>
              {SERVICES.map((serv) => (
                <button
                  key={serv}
                  onClick={() => {
                    updateState({ serviceName: serv });
                    setOpenMenu(null);
                  }}
                  className={`${MENU_ITEM} justify-between ${state.serviceName === serv ? 'font-semibold' : ''}`}
                >
                  <span>{serv}</span>
                  {state.serviceName === serv && <Check className="w-3.5 h-3.5 text-amber-500" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CENTER: one status line */}
      <div className="flex-1 flex justify-center items-center min-w-0 gap-2">
        {isListening ? (
          <div className="flex items-center gap-2 min-w-0 text-xs text-slate-700 dark:text-slate-200">
            <div className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden>
              {[0.5, 1.0, 0.8, 0.6].map((multiplier, i) => (
                <span
                  key={i}
                  className="w-0.5 rounded-full bg-rose-500 transition-all duration-75"
                  style={{ height: `${Math.max(2, Math.min(14, (audioLevel / 6) * multiplier))}px` }}
                />
              ))}
            </div>
            <span className="font-semibold shrink-0">Listening</span>
            <span className="text-slate-400 shrink-0">·</span>
            <span className="truncate text-slate-500 dark:text-slate-400">{engineName}</span>
            <SpeechStatusBadge status={speechStatus} />
          </div>
        ) : (
          <span className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Mic off
          </span>
        )}
        {micError && (
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-300 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{micError}</span>
          </span>
        )}
      </div>

      {/* RIGHT: update pill (desktop only), hotkeys, screens, setup, mic */}
      <div className="flex items-center gap-1 shrink-0">
        {desktopBridge && appUpdate?.status === 'downloading' && (
          <button
            type="button"
            onClick={() => onOpenUpdateModal?.()}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-[11px] font-semibold text-amber-800 dark:text-amber-300 transition cursor-pointer"
            title={appUpdate.message}
          >
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Updating v{appUpdate.availableVersion} ({appUpdate.percent}%)</span>
          </button>
        )}
        {desktopBridge && appUpdate?.status === 'downloaded' && appUpdate.availableVersion && (
          <button
            type="button"
            onClick={() => (onOpenUpdateModal ? onOpenUpdateModal() : void handleInstallDownloadedUpdate())}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm transition cursor-pointer"
            title="Update downloaded — click to open update details"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            <span>Update v{appUpdate.availableVersion} · Restart</span>
          </button>
        )}
        <button onClick={() => onOpenHotkeys?.()} className={QUIET_BUTTON} title="Keyboard shortcuts: Space, Esc, C, B, L, ← →, 1–9">
          <Keyboard className="w-4 h-4" />
          <span className="hidden lg:inline">Hotkeys</span>
        </button>

        <div className="relative">
          <button onClick={() => toggle('screens')} className={QUIET_BUTTON} title="Open an output window">
            <MonitorUp className="w-4 h-4" />
            <span className="hidden lg:inline">Screens</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>
          {openMenu === 'screens' && (
            <div className={`${MENU} right-0 w-[420px]`}>
              <div className={SECTION}>Open an output window</div>
              <button onClick={() => openDisplayWindow('/key')} className={MENU_ITEM}>
                <MonitorUp className="w-4 h-4 text-slate-500" />
                <span>
                  Switcher feed — green <span className="text-slate-500">(Feelworld / vMix key)</span>
                </span>
              </button>
              <button onClick={() => openDisplayWindow('/projector')} className={MENU_ITEM}>
                <Tv className="w-4 h-4 text-slate-500" />
                <span>Projector (auditorium)</span>
              </button>
              <button onClick={() => openDisplayWindow('/stage')} className={MENU_ITEM}>
                <Monitor className="w-4 h-4 text-slate-500" />
                <span>Stage monitor (pastor)</span>
              </button>
              <button onClick={() => openDisplayWindow('/lower-third')} className={MENU_ITEM}>
                <Layers className="w-4 h-4 text-slate-500" />
                <span>Lower third (OBS / vMix)</span>
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1.5" />
              <div className={SECTION}>On another computer</div>
              <OtherComputersSection />
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => toggle('setup')} className={QUIET_BUTTON} title="Service setup: approval, camera, speech, theme">
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden lg:inline">Setup</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>
          {openMenu === 'setup' && (
            <div className={`${MENU} right-0 w-80 max-h-[80vh] overflow-y-auto`}>
              <div className={SECTION}>Detected verses</div>
              <Segmented
                options={[
                  { label: 'Supervised', active: !state.isAutoLive, onClick: () => updateState({ isAutoLive: false }), title: 'Verses wait in Preview until you press Go Live' },
                  { label: 'Auto-live', active: state.isAutoLive, onClick: () => updateState({ isAutoLive: true }), title: 'Verses go straight to the screens' }
                ]}
              />
              <p className="px-3 pb-1 text-[11px] text-slate-500 leading-snug">
                {state.isAutoLive ? 'Detected verses go straight to the screens.' : 'Detected verses wait in Preview until you press Go Live (Space).'}
              </p>

              <div className={SECTION}>Listen for</div>
              <Segmented
                options={[
                  { label: 'Verses only', active: !state.isContextEnabled, onClick: () => updateState({ isContextEnabled: false }), title: 'Only spoken references such as "John 3:16"' },
                  { label: 'Verses + topics', active: Boolean(state.isContextEnabled), onClick: () => updateState({ isContextEnabled: true }), title: 'Also suggests verses for sermon themes' }
                ]}
              />

              <div className={SECTION}>Camera behind the text</div>
              <Segmented
                options={[
                  { label: 'Off', active: !state.cameraEnabled, onClick: () => updateState({ cameraEnabled: false }) },
                  { label: 'On', active: Boolean(state.cameraEnabled), onClick: () => updateState({ cameraEnabled: true }) }
                ]}
              />
              {state.cameraEnabled &&
                (cameraDevices.length === 0 ? (
                  <p className="px-3 py-1 text-[11px] text-slate-500">No camera found. Plug one in, or start the vMix / OBS virtual camera.</p>
                ) : (
                  cameraDevices.map((d) => {
                    const isSelected = state.selectedCameraId === d.deviceId || (!state.selectedCameraId && cameraDevices[0]?.deviceId === d.deviceId);
                    return (
                      <button key={d.deviceId} onClick={() => updateState({ selectedCameraId: d.deviceId, cameraEnabled: true })} className={`${MENU_ITEM} justify-between`}>
                        <span className="truncate">{d.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      </button>
                    );
                  })
                ))}

              <label className="px-3 py-1.5 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-700 dark:text-slate-200">Hide text automatically after</span>
                <select
                  value={state.autoDismissSeconds || 0}
                  onChange={(e) => updateState({ autoDismissSeconds: Number(e.target.value) })}
                  className="bg-slate-100 dark:bg-slate-800 rounded-md px-1.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                >
                  <option value={0}>Never</option>
                  <option value={15}>15 s</option>
                  <option value={25}>25 s</option>
                  <option value={40}>40 s</option>
                  <option value={60}>60 s</option>
                </select>
              </label>

              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1.5" />
              <div className={SECTION}>Speech engine</div>
              {isListening && speechStatus && speechStatus.health !== 'idle' && (
                <div className="mx-3 mb-1.5 px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/70 flex items-start gap-2" role="status">
                  <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${speechHealthDotClass(speechStatus.health)}`} />
                  <span className="text-[11px] leading-snug text-slate-700 dark:text-slate-200">{speechStatus.detail}</span>
                </div>
              )}
              {(
                [
                  { id: 'auto', title: 'Automatic (recommended)', detail: 'Deepgram (if key set) → Chrome Speech → Offline AI' },
                  { id: 'deepgram', title: 'Deepgram Nova-3', detail: '~0.5s streaming · works in Desktop App & Chrome' },
                  { id: 'cloud', title: 'Chrome Speech only', detail: 'Free browser speech (Chrome only)' },
                  { id: 'offline_ai', title: 'Offline AI only', detail: 'Runs on this laptop, no internet needed' }
                ] as const
              ).map((opt) => (
                <button key={opt.id} onClick={() => onSwitchEngine?.(opt.id)} className={`${MENU_ITEM} justify-between`}>
                  <span>
                    <span className="block font-semibold">{opt.title}</span>
                    <span className="block text-[11px] text-slate-500">{opt.detail}</span>
                  </span>
                  {enginePreference === opt.id && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                </button>
              ))}
              {onSetDeepgramApiKey && (
                <div className="mx-3 my-1.5 p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      <KeyRound className="w-3 h-3 text-amber-500" />
                      Deepgram API key
                    </span>
                    {deepgramApiKey.trim() && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        Key saved
                      </span>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type={showDgKey ? 'text' : 'password'}
                      value={deepgramApiKey}
                      onChange={(e) => onSetDeepgramApiKey(e.target.value)}
                      placeholder="Paste Deepgram key (local only)…"
                      aria-label="Deepgram API key"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md pl-2 pr-7 py-1 text-[11px] text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDgKey((s) => !s)}
                      aria-label={showDgKey ? 'Hide key' : 'Show key'}
                      className="absolute right-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showDgKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug">
                    Stored only on this PC. Leave blank to use Chrome Speech + Offline AI.
                  </p>
                  {deepgramApiKey.trim() && <DeepgramCreditCard compact />}
                </div>
              )}
              <label className="px-3 py-1.5 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-700 dark:text-slate-200" title="Accent model used by cloud speech">
                  Speech language
                </span>
                <select
                  value={speechLang}
                  onChange={(e) => onSetSpeechLang?.(e.target.value)}
                  className="bg-slate-100 dark:bg-slate-800 rounded-md px-1.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                  aria-label="Speech language"
                >
                  {SPEECH_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="px-3 py-1.5">
                <button
                  onClick={() => {
                    localStorage.setItem('rv_whisper_preloaded', 'true');
                    onPreloadOfflineModel?.();
                  }}
                  disabled={offlineProgress?.status === 'ready' || offlineProgress?.status === 'progress'}
                  className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-70 text-slate-800 dark:text-slate-100 font-semibold text-xs transition cursor-pointer disabled:cursor-default"
                >
                  {offlineProgress?.status === 'ready' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Offline AI ready on this laptop</span>
                    </>
                  ) : offlineProgress?.status === 'progress' ? (
                    <>
                      <DownloadCloud className="w-3.5 h-3.5 animate-bounce" />
                      <span>Downloading offline AI: {offlineProgress.progress || 0}%</span>
                    </>
                  ) : (
                    <>
                      <DownloadCloud className="w-3.5 h-3.5" />
                      <span>Download offline AI (~39 MB)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1.5" />
              <button onClick={() => updateState({ theme: state.theme === 'light' ? 'dark' : 'light' })} className={MENU_ITEM}>
                {state.theme === 'light' ? <Moon className="w-4 h-4 text-slate-500" /> : <Sun className="w-4 h-4 text-slate-500" />}
                <span>{state.theme === 'light' ? 'Dark theme' : 'Light theme'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Mic: the one primary control up here */}
        <div className="relative flex items-center shrink-0 ml-1">
          <div className="flex items-center rounded-md overflow-hidden">
            <button
              onClick={onToggleMic}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                isListening ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-slate-900 hover:bg-slate-700 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900'
              }`}
            >
              {isListening ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span>Stop Mic</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>Start Mic</span>
                </>
              )}
            </button>
            <button
              onClick={() => toggle('mic')}
              className={`px-1.5 py-1.5 border-l transition cursor-pointer ${
                isListening
                  ? 'bg-rose-700 hover:bg-rose-600 text-white border-rose-800'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700 dark:bg-slate-200 dark:hover:bg-white dark:text-slate-900 dark:border-slate-300'
              }`}
              title={`Audio input: ${currentDeviceLabel}`}
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {openMenu === 'mic' && (
            <div className={`${MENU} right-0 w-72`}>
              <div className={SECTION}>Audio input</div>
              <div className="max-h-48 overflow-y-auto">
                {audioDevices.length === 0 ? (
                  <div className="px-3 py-2 text-slate-500 text-xs">Default system microphone</div>
                ) : (
                  audioDevices.map((dev, idx) => {
                    const isSelected = dev.deviceId === selectedDeviceId || (!selectedDeviceId && idx === 0);
                    const lower = dev.label.toLowerCase();
                    return (
                      <button
                        key={dev.deviceId || idx}
                        onClick={() => {
                          onSwitchAudioDevice?.(dev.deviceId);
                          setOpenMenu(null);
                        }}
                        className={`${MENU_ITEM} justify-between`}
                      >
                        <span className="min-w-0">
                          <span className={`block truncate ${isSelected ? 'font-semibold' : ''}`}>{dev.label || `Audio input ${idx + 1}`}</span>
                          <span className="block text-[11px] text-slate-500">
                            {lower.includes('usb') ? 'USB mixer / audio interface' : lower.includes('cable') || lower.includes('virtual') ? 'Virtual audio (OBS)' : 'System microphone'}
                          </span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
              <div className="border-t border-slate-200 dark:border-slate-800 px-3 pt-2 mt-1 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={cleanFeed} onChange={(e) => onSetCleanFeed?.(e.target.checked)} className="mt-0.5 w-3.5 h-3.5 accent-amber-500 cursor-pointer" />
                  <span>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Clean mixer feed</span>
                    <span className="block text-[11px] text-slate-500 leading-snug">
                      Turn on for a mixer, switcher or audio-interface feed. It turns off the laptop-mic clean-up (echo, noise, auto-gain), which damages a clean board feed.
                    </span>
                  </span>
                </label>
                {cloudUsesSelectedMic === false && (
                  <p className="flex items-start gap-1.5 text-[11px] leading-snug text-amber-600 dark:text-amber-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
                    This Chrome can't point cloud speech at a chosen input — it hears Windows' default microphone. Update Chrome, or set this input as the default in Windows Sound settings.
                  </p>
                )}
                {cloudUsesSelectedMic === true && (
                  <p className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    Cloud speech and offline AI both use this input
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

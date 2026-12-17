import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Film,
  Image as ImageIcon,
  Music,
  Radio,
  Upload,
  Download,
  FolderUp,
  Trash2,
  MoreHorizontal,
  Repeat,
  Play,
  Pause,
  RotateCcw,
  Square,
  ListPlus,
  X,
  Power,
  Crop,
  VolumeX
} from 'lucide-react';
import { useStudioState, StudioState } from '../stores/studioStore';
import { useMediaBoardItems, BoardItem } from '../hooks/useMediaBoardItems';
import { useMediaSource } from '../hooks/useMediaSource';
import { useDismiss } from '../hooks/useDismiss';
import { MediaItem, MediaItemSettings, MediaOnEnd, ON_END_LABELS, DEFAULT_PLAYLIST, PlaylistState } from '../data/media';
import { DEFAULT_TRANSITION, TRANSITION_DURATIONS, TransitionStyle } from '../data/transitions';
import { CoverFitMode, CoverTransform } from '../data/sampleCovers';
import { fadeOutAudio, isOnAir, restartAudio, seekAudio, stopAudio, takeMedia, takeOffAir, takePreview, toggleAudioPlay } from '../services/mediaTake';
import { uploadMedia, deleteMediaFiles } from '../services/mediaUpload';
import { subscribeToClock } from '../services/videoSync';
import { AudioClockSnapshot, subscribeAudioClock } from './AudioClipPlayer';
import { getLiveFeed, subscribeLiveFeed } from '../services/liveFeed';
import { confirmMediaDelete, showErrorAlert, showSuccessToast } from '../utils/alerts';
import { exportMediaOnlyBackup, restoreBackupArchive } from '../utils/churchBackup';
import { CameraLiveLayer } from './CameraLiveLayer';
import { LiveFeedPanel } from './LiveFeedPanel';
import { CoverLayer } from './CoverLayer';
import { ImageFrameModal } from './ImageFrameModal';

type UpdateState = (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;

const asItem = (b: MediaItem): MediaItem => ({ kind: b.kind, id: b.id, url: b.url, title: b.title, category: b.category });

const KIND_ICON = { video: Film, image: ImageIcon, audio: Music, feed: Radio } as const;

const formatTime = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
};

// ---------- small pieces ----------

/** First frame of a video / the flier / an icon, for tiles and the Preview monitor */
const Thumb: React.FC<{
  item: MediaItem;
  live?: boolean;
  fitMode?: CoverFitMode;
  transform?: CoverTransform;
  className?: string;
}> = ({ item, live = false, fitMode, transform, className = '' }) => {
  const { src } = useMediaSource(item.kind === 'image' ? 'image' : 'video', item.kind === 'feed' ? null : item.id, item.url);
  const feed = useSyncExternalStore(subscribeLiveFeed, getLiveFeed);
  if (item.kind === 'feed') {
    return feed ? (
      <CameraLiveLayer stream={feed} className={`w-full h-full object-contain bg-black ${className}`} />
    ) : (
      <div className={`w-full h-full flex flex-col items-center justify-center gap-1 text-slate-500 ${className}`}>
        <Radio className="w-6 h-6" />
        <span className="text-[11px]">Not captured</span>
      </div>
    );
  }
  if (item.kind === 'audio') {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center gap-1.5 text-emerald-400/90 bg-gradient-to-br from-slate-900 to-emerald-950/40 ${className}`}>
        <Music className="w-8 h-8" />
        {live && <span className="text-[11px] font-semibold text-slate-300">Audio track ready</span>}
      </div>
    );
  }
  if (!src) return <div className={`w-full h-full bg-slate-950 ${className}`} />;
  if (item.kind === 'image') {
    if (live || transform) {
      return (
        <div className={`relative w-full h-full ${className}`}>
          <CoverLayer src={src} title={item.title} fitMode={fitMode ?? 'auto'} transform={transform} />
        </div>
      );
    }
    return <img src={src} alt="" className={`w-full h-full object-cover ${className}`} />;
  }
  // A video: its frame at 1 s (the Preview monitor plays it, muted, so the operator can check it)
  const vZoom = transform?.zoom ?? 1;
  const vScaleX = transform?.scaleX ?? 1;
  const vScaleY = transform?.scaleY ?? 1;
  const vOffsetX = transform?.offsetX ?? 0;
  const vOffsetY = transform?.offsetY ?? 0;
  const vStretch = Boolean(transform?.stretch);
  const vStyle =
    transform && (vZoom !== 1 || vScaleX !== 1 || vScaleY !== 1 || vOffsetX !== 0 || vOffsetY !== 0 || vStretch)
      ? { transform: `translate(${vOffsetX}%, ${vOffsetY}%) scale(${vZoom * vScaleX}, ${vZoom * vScaleY})`, transformOrigin: 'center center' as const }
      : undefined;
  const vObjectClass = vStretch ? 'object-fill' : fitMode === 'cover' ? 'object-cover' : live ? 'object-contain' : 'object-cover';

  return live ? (
    <video src={src} muted controls playsInline preload="auto" className={`w-full h-full ${vObjectClass} bg-black ${className}`} style={vStyle} />
  ) : (
    <video src={`${src}#t=1`} muted playsInline preload="metadata" className={`w-full h-full ${vObjectClass} pointer-events-none ${className}`} style={vStyle} />
  );
};

/** Elapsed / remaining of the on-air video, from the console's master clock */
function useProgramClock(videoId: string | null): number {
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (!videoId) return;
    return subscribeToClock((c) => {
      if (c.videoId === videoId) setTime(c.time);
    });
  }, [videoId]);
  return time;
}

/** Live elapsed / duration / fade-out status of the active audio clip */
function useAudioClock(): AudioClockSnapshot {
  const [snap, setSnap] = useState<AudioClockSnapshot>({ id: null, currentTime: 0, duration: 0, isFadingOut: false });
  useEffect(() => subscribeAudioClock(setSnap), []);
  return snap;
}

/** ⋯ on a tile: volume, loop, "when it ends", flier fit/framing, playlist, delete */
const TileSettings: React.FC<{
  item: BoardItem;
  allItems: BoardItem[];
  settings: MediaItemSettings;
  onChange: (patch: MediaItemSettings) => void;
  onEditFrame?: () => void;
  onAddToPlaylist: () => void;
  onDelete: () => void;
  onClose: () => void;
}> = ({ item, allItems, settings, onChange, onEditFrame, onAddToPlaylist, onDelete, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, true, onClose);
  const followUpCandidates = item.kind === 'audio' ? allItems.filter((i) => i.id !== item.id && (i.kind === 'image' || i.kind === 'audio')) : [];
  return (
    // As wide as its tile (inset-x), so it never hangs past the board's edge on the first or last column
    <div ref={ref} className="absolute inset-x-1 top-9 z-40 p-2.5 space-y-2.5 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl text-xs text-slate-200" onClick={(e) => e.stopPropagation()}>
      {(item.kind === 'video' || item.kind === 'audio') && (
        <>
          <label className="block">
            <span className="flex justify-between text-[11px] text-slate-400">
              <span>Volume</span>
              <span>{Math.round((settings.volume ?? 1) * 100)}%</span>
            </span>
            <input type="range" min={0} max={100} value={Math.round((settings.volume ?? 1) * 100)} onChange={(e) => onChange({ volume: Number(e.target.value) / 100 })} className="w-full cursor-pointer" aria-label={`${item.title} volume`} />
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={Boolean(settings.loop ?? item.category === 'motion_bg')} onChange={(e) => onChange({ loop: e.target.checked })} />
            Loop
          </label>
        </>
      )}
      {item.kind === 'audio' && (
        <label className="block">
          <span className="block text-[11px] text-slate-400 mb-1">When audio ends → Fade in</span>
          <select
            value={settings.onEndTarget?.id ?? ''}
            onChange={(e) => {
              const target = followUpCandidates.find((c) => c.id === e.target.value);
              onChange({ onEndTarget: target ? asItem(target) : null });
            }}
            className="w-full px-2 py-1.5 rounded-md bg-slate-800 outline-none cursor-pointer"
            aria-label="When audio ends"
          >
            <option value="">Just stop</option>
            {followUpCandidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.kind === 'image' ? '🖼 Cover: ' : '🎵 Audio: '}
                {c.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {item.kind === 'video' && (
        <div className="space-y-1.5">
          <label className="block">
            <span className="block text-[11px] text-slate-400 mb-1">When it ends</span>
            <select value={settings.onEnd ?? 'stay'} onChange={(e) => onChange({ onEnd: e.target.value as MediaOnEnd })} className="w-full px-2 py-1.5 rounded-md bg-slate-800 outline-none cursor-pointer" aria-label="When it ends">
              {(Object.keys(ON_END_LABELS) as MediaOnEnd[]).map((k) => (
                <option key={k} value={k}>
                  {ON_END_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          {onEditFrame && (
            <button
              type="button"
              onClick={onEditFrame}
              className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-semibold cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5" /> Edit Video Framing…
            </button>
          )}
        </div>
      )}
      {item.kind === 'image' && (
        <div className="space-y-1.5">
          <span className="block text-[11px] text-slate-400">Fit on the screen</span>
          <div className="grid grid-cols-3 gap-1">
            {(['auto', 'cover', 'contain'] as CoverFitMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChange({ fitMode: mode })}
                className={`py-1 rounded-md font-semibold cursor-pointer ${(settings.fitMode ?? 'auto') === mode ? 'bg-slate-100 text-slate-900' : 'bg-slate-800 hover:bg-slate-700'}`}
              >
                {mode === 'auto' ? 'Auto' : mode === 'cover' ? 'Fill' : 'Whole'}
              </button>
            ))}
          </div>
          {onEditFrame && (
            <button
              type="button"
              onClick={onEditFrame}
              className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-semibold cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5" /> Edit Screen Framing…
            </button>
          )}
        </div>
      )}
      {item.kind !== 'audio' && item.kind !== 'feed' && (
        <button type="button" onClick={onAddToPlaylist} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer">
          <ListPlus className="w-3.5 h-3.5" /> Add to playlist
        </button>
      )}
      {item.kind !== 'feed' && (
        <button type="button" onClick={onDelete} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md bg-slate-800 hover:bg-rose-900/60 text-rose-300 cursor-pointer">
          <Trash2 className="w-3.5 h-3.5" /> Delete
        </button>
      )}
    </div>
  );
};

// ---------- the board ----------

/**
 * The Media board (replaces the separate Video and Picture sections, vMix-style): numbered tiles for
 * videos, fliers, audio clips and the live feed. Click a tile = Preview (pre-loaded on every screen);
 * Cut / QP on a tile, or the transition bar for the Preview item, put it on the screens.
 */
export const MediaBoardPane: React.FC = () => {
  const { state, updateState } = useStudioState();
  const { items, serverOnline, addServerRecord, addLocal, forget } = useMediaBoardItems();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [openSettings, setOpenSettings] = useState<string | null>(null);
  const [editingImage, setEditingImage] = useState<BoardItem | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const mediaRestoreRef = useRef<HTMLInputElement>(null);

  const handleMediaBackup = async () => {
    setBackingUp(true);
    try {
      await exportMediaOnlyBackup();
      showSuccessToast('Media backup (.zip) downloaded!');
    } catch (err) {
      showErrorAlert('Media backup failed', err instanceof Error ? err.message : String(err));
    } finally {
      setBackingUp(false);
    }
  };

  const handleMediaRestoreFile = async (file: File) => {
    try {
      const res = await restoreBackupArchive(file);
      if (res.hadChurchData) {
        showSuccessToast(`Restored ${res.mediaCount} media file(s) & ${res.songCount} song(s)!`);
      } else {
        showSuccessToast(`Restored ${res.mediaCount} media file(s)!`);
      }
    } catch (err) {
      showErrorAlert('Media restore failed', err instanceof Error ? err.message : String(err));
    }
  };
  const transition = state.transition ?? DEFAULT_TRANSITION;
  const preview = state.mediaPreview ?? null;
  const playlist: PlaylistState = state.playlist ?? DEFAULT_PLAYLIST;
  const update: UpdateState = updateState;

  const onAirVideoId = state.activeVideo?.isOnAir ? state.activeVideo.videoId : null;
  const clockTime = useProgramClock(onAirVideoId);
  const audioClock = useAudioClock();
  const programItem = items.find((i) => isOnAir(state, i) && i.kind !== 'audio') ?? null;

  const setPreview = (item: BoardItem) => update((prev) => ({ ...prev, mediaPreview: asItem(item) }));
  const take = (item: BoardItem, style?: TransitionStyle) => update((prev) => takeMedia(prev, asItem(item), style));
  const takeFromPreview = (style?: TransitionStyle) => update((prev) => takePreview(prev, style));

  const setItemSettings = useCallback(
    (item: BoardItem, patch: MediaItemSettings) =>
      update((prev) => {
        const merged = { ...(prev.mediaSettings?.[item.id] ?? {}), ...patch };
        let next: StudioState = { ...prev, mediaSettings: { ...prev.mediaSettings, [item.id]: merged } };
        // Changing the item that's on air applies at once
        if (item.kind === 'video' && prev.activeVideo?.videoId === item.id) {
          next = {
            ...next,
            activeVideo: {
              ...next.activeVideo,
              volume: merged.volume ?? next.activeVideo.volume,
              isLoop: merged.loop ?? next.activeVideo.isLoop,
              fitMode: merged.fitMode ?? next.activeVideo.fitMode,
              transform: merged.transform ?? next.activeVideo.transform
            }
          };
        }
        if (item.kind === 'image' && prev.activeCover?.id === item.id) {
          next = {
            ...next,
            activeCover: {
              ...next.activeCover!,
              fitMode: merged.fitMode ?? next.activeCover!.fitMode,
              transform: merged.transform ?? next.activeCover!.transform
            }
          };
        }
        if (item.kind === 'audio' && prev.activeAudio?.id === item.id) {
          next = { ...next, activeAudio: { ...next.activeAudio!, volume: merged.volume ?? next.activeAudio!.volume, isLoop: merged.loop ?? next.activeAudio!.isLoop } };
        }
        return next;
      }),
    [update]
  );

  const setPlaylist = (patch: Partial<PlaylistState>) => update((prev) => ({ ...prev, playlist: { ...(prev.playlist ?? DEFAULT_PLAYLIST), ...patch } }));
  const addToPlaylist = (list: BoardItem[]) =>
    update((prev) => {
      const current = prev.playlist ?? DEFAULT_PLAYLIST;
      const add = list.filter((i) => (i.kind === 'video' || i.kind === 'image') && !current.items.some((p) => p.id === i.id)).map(asItem);
      return { ...prev, playlist: { ...current, items: [...current.items, ...add] } };
    });

  // ----- upload: videos, fliers and audio in one go -----
  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const kind = file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('image/') ? 'image' : 'video';
      const title = file.name.replace(/\.[^.]+$/, '');
      setUploading(`${title} — 0%`);
      try {
        const outcome = await uploadMedia(kind, file, { title, category: kind === 'image' ? 'custom' : kind === 'audio' ? 'music' : 'promo' }, (f) => setUploading(`${title} — ${Math.round(f * 100)}%`));
        if (outcome.where === 'server') addServerRecord(outcome.record);
        else if (kind !== 'audio') addLocal(kind, outcome.id, title);
        showSuccessToast(outcome.warning ? `Added "${title}". ${outcome.warning}` : `Added "${title}"`);
      } catch (err) {
        showErrorAlert(`Couldn't add "${title}"`, err instanceof Error ? err.message : String(err));
      }
    }
    setUploading(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  // ----- delete (single or ticked) -----
  const remove = async (list: BoardItem[]) => {
    const deletable = list.filter((i) => i.kind !== 'feed');
    if (deletable.length === 0) return;
    if (!(await confirmMediaDelete(deletable.map((i) => i.title), { one: 'item', many: 'items' }))) return;
    // Anything on air or in Preview goes off first
    update((prev) => {
      let next = prev;
      if (deletable.some((i) => isOnAir(prev, i) && i.kind !== 'audio')) next = takeOffAir(next);
      if (deletable.some((i) => prev.activeAudio?.id === i.id)) next = stopAudio(next);
      if (deletable.some((i) => prev.mediaPreview?.id === i.id)) next = { ...next, mediaPreview: null };
      if (next.playlist) next = { ...next, playlist: { ...next.playlist, items: next.playlist.items.filter((p) => !deletable.some((d) => d.id === p.id)) } };
      return next;
    });
    const failed: string[] = [];
    for (const kind of ['video', 'image', 'audio'] as const) {
      const ids = deletable.filter((i) => i.kind === kind).map((i) => i.id);
      if (ids.length === 0) continue;
      const result = await deleteMediaFiles(kind, ids);
      forget(result.deleted);
      result.failed.forEach((f) => failed.push(`${deletable.find((i) => i.id === f.id)?.title}: ${f.reason}`));
    }
    setChecked(new Set());
    if (failed.length) showErrorAlert('Some items were not deleted', failed.join('\n'));
  };

  const toggleChecked = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // ----- on-air video transport -----
  const video = state.activeVideo;
  const videoOnAir = Boolean(video?.isOnAir);
  const finished = videoOnAir && video.duration > 0 && clockTime >= video.duration - 0.3 && !video.isPlaying;
  const playPause = () =>
    update((prev) => {
      const v = prev.activeVideo;
      if (v.isPlaying) return { ...prev, activeVideo: { ...v, isPlaying: false, currentTime: clockTime } };
      const startAt = finished ? 0 : clockTime;
      return { ...prev, activeVideo: { ...v, isPlaying: true, currentTime: startAt, seekTrigger: Date.now() } };
    });
  const restart = () => update((prev) => ({ ...prev, activeVideo: { ...prev.activeVideo, isPlaying: true, currentTime: 0, seekTrigger: Date.now() } }));

  const checkedItems = items.filter((i) => checked.has(i.id));
  const BAR: Array<{ label: string; style?: TransitionStyle; title: string }> = [
    { label: 'Quick Play', title: `Take the Preview item with the current transition (${transition.style})` },
    { label: 'Cut', style: 'cut', title: 'Take the Preview item instantly' },
    { label: 'Fade', style: 'fade', title: 'Cross-fade to the Preview item' },
    { label: 'Merge', style: 'merge', title: 'Blend to the Preview item' },
    { label: 'Wipe', style: 'wipe', title: 'Wipe across to the Preview item' },
    { label: 'Stinger', style: 'stinger', title: 'Stinger over the change' }
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#f5f3ee] dark:bg-slate-900 text-[#141926] dark:text-slate-100 min-w-0 select-none">
      {/* Header */}
      <div className="h-11 px-4 border-b border-stone-200/90 dark:border-slate-800 bg-[#fbfaf7] dark:bg-transparent flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-sm font-semibold">Media</h1>
          <span className={`text-[11px] ${serverOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {serverOnline ? '● Media server connected — every screen can play' : '● Media server off — new files stay on this computer only'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {uploading && <span className="text-[11px] text-slate-500 dark:text-slate-400">Adding {uploading}</span>}
          {checkedItems.length > 0 && (
            <>
              <button type="button" onClick={() => { addToPlaylist(checkedItems); setChecked(new Set()); }} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer">
                <ListPlus className="w-3.5 h-3.5" /> Playlist ({checkedItems.length})
              </button>
              <button type="button" onClick={() => void remove(checkedItems)} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 text-xs font-semibold cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" /> Delete ({checkedItems.length})
              </button>
            </>
          )}
          <input ref={fileRef} type="file" multiple accept="video/*,image/*,audio/*" className="hidden" onChange={(e) => void onFiles(e.target.files)} />
          <input
            ref={mediaRestoreRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void handleMediaRestoreFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => void handleMediaBackup()}
            disabled={!serverOnline || backingUp}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-stone-200/80 hover:bg-stone-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-[#141926] dark:text-slate-200 text-xs font-semibold cursor-pointer"
            title="Download all uploaded videos, fliers & audio as one .zip file"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{backingUp ? 'Zipping…' : 'Back up'}</span>
          </button>
          <button
            type="button"
            onClick={() => mediaRestoreRef.current?.click()}
            disabled={!serverOnline}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-stone-200/80 hover:bg-stone-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-[#141926] dark:text-slate-200 text-xs font-semibold cursor-pointer"
            title="Restore videos, fliers & audio from a .zip backup"
          >
            <FolderUp className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Restore</span>
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer" title="Videos, fliers and audio (MP3) — several at once">
            <Upload className="w-3.5 h-3.5" /> Upload
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Preview monitor + transition bar + what's on air */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_250px] xl:grid-cols-[minmax(0,1fr)_260px] gap-4">
          <section aria-label="Media preview" className="space-y-2 min-w-0">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">Preview (next)</h2>
              {preview && (
                <button type="button" onClick={() => update((prev) => ({ ...prev, mediaPreview: null }))} className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  Clear preview
                </button>
              )}
            </div>
            <div className="aspect-video w-full max-h-[300px] rounded-lg overflow-hidden border-2 border-amber-500/70 dark:border-amber-400/70 bg-black flex items-center justify-center">
              {preview ? (
                <Thumb
                  key={preview.id}
                  item={preview}
                  live
                  fitMode={state.mediaSettings?.[preview.id]?.fitMode}
                  transform={state.mediaSettings?.[preview.id]?.transform}
                />
              ) : (
                <p className="text-xs text-slate-400 dark:text-slate-500 px-6 text-center">Click a tile to put it here. It's loaded on every screen, ready for a seamless take.</p>
              )}
            </div>
            {preview && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-700 dark:text-slate-300 truncate">{preview.title}</p>
                {(preview.kind === 'image' || preview.kind === 'video') && (
                  <button
                    type="button"
                    onClick={() => {
                      const found = items.find((i) => i.id === preview.id);
                      if (found) setEditingImage(found);
                    }}
                    className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-400/60 dark:border-amber-500/40 text-[11px] font-semibold cursor-pointer"
                  >
                    <Crop className="w-3 h-3" /> Edit framing
                  </button>
                )}
              </div>
            )}
          </section>

          <section aria-label="Take" className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Take Preview</h2>
            <div className="grid grid-cols-2 gap-1.5">
              {BAR.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  disabled={!preview}
                  onClick={() => takeFromPreview(b.style)}
                  title={b.title}
                  className={`py-2 rounded-md text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    b.label === 'Quick Play'
                      ? 'col-span-2 bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-transparent'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Transition length">
              {TRANSITION_DURATIONS.map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => update((prev) => ({ ...prev, transition: { ...(prev.transition ?? DEFAULT_TRANSITION), durationMs: ms } }))}
                  className={`flex-1 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    transition.durationMs === ms
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-transparent'
                  }`}
                >
                  {ms / 1000}s
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => update((prev) => ({ ...prev, ftb: !prev.ftb }))}
                className={`py-2 rounded-md text-xs font-bold cursor-pointer ${
                  state.ftb
                    ? 'bg-rose-600 text-white'
                    : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-transparent'
                }`}
                title="Fade every screen to black (again to fade back)"
              >
                FTB
              </button>
              <button type="button" onClick={() => update(takeOffAir)} className="flex items-center justify-center gap-1 py-2 rounded-md bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-transparent text-xs font-bold cursor-pointer" title="Take the media off: back to the camera / strip">
                <Power className="w-3.5 h-3.5" /> Off air
              </button>
            </div>

            {/* On air now */}
            <div className="rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/20 p-2.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">On air</p>
              <p className="text-xs truncate">{programItem ? programItem.title : 'Nothing from the board'}</p>
              {videoOnAir && (
                <>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-rose-500" style={{ width: `${video.duration > 0 ? Math.min(100, (clockTime / video.duration) * 100) : 0}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{formatTime(clockTime)}</span>
                    <span>{video.duration > 0 ? `−${formatTime(video.duration - clockTime)}` : ''}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={playPause} className="flex-1 flex items-center justify-center py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer" title={video.isPlaying ? 'Pause' : 'Play'} aria-label={video.isPlaying ? 'Pause' : 'Play'}>
                      {video.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button type="button" onClick={restart} className="flex-1 flex items-center justify-center py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer" title="From the beginning" aria-label="Restart">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
              {state.activeAudio && (
                <div className="pt-1.5 border-t border-rose-500/20 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 truncate">
                      <Music className={`w-3.5 h-3.5 shrink-0 ${state.activeAudio.isPlaying ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
                      <span className="truncate font-semibold">{state.activeAudio.title}</span>
                    </span>
                    <span className="text-[10px] font-mono uppercase text-slate-400 shrink-0">
                      {audioClock.isFadingOut ? 'Fading…' : state.activeAudio.isPlaying ? 'Playing' : 'Paused'}
                    </span>
                  </div>
                  {audioClock.id === state.activeAudio.id && audioClock.duration > 0 && (
                    <>
                      <div
                        className="h-2 rounded-full bg-slate-800 overflow-hidden cursor-pointer"
                        title="Click to seek"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                          update((prev) => seekAudio(prev, pct * audioClock.duration));
                        }}
                      >
                        <div
                          className="h-full bg-emerald-500 transition-all duration-150"
                          style={{ width: `${Math.min(100, (audioClock.currentTime / audioClock.duration) * 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span>{formatTime(audioClock.currentTime)}</span>
                        <span>−{formatTime(Math.max(0, audioClock.duration - audioClock.currentTime))}</span>
                      </div>
                    </>
                  )}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => update(toggleAudioPlay)}
                      className="flex-1 flex items-center justify-center py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer"
                      title={state.activeAudio.isPlaying ? 'Pause audio' : 'Resume audio'}
                      aria-label={state.activeAudio.isPlaying ? 'Pause audio' : 'Resume audio'}
                    >
                      {state.activeAudio.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => update(restartAudio)}
                      className="flex-1 flex items-center justify-center py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 cursor-pointer"
                      title="Restart from beginning"
                      aria-label="Restart audio"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!state.activeAudio.isPlaying || audioClock.isFadingOut}
                      onClick={() => update(fadeOutAudio)}
                      className="flex-[1.4] flex items-center justify-center gap-1 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer disabled:opacity-40"
                      title="Smooth 1.5s fade out to silence"
                    >
                      <VolumeX className="w-3.5 h-3.5" /> Fade
                    </button>
                    <button
                      type="button"
                      onClick={() => update(stopAudio)}
                      className="flex-1 flex items-center justify-center py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                      title="Stop audio immediately"
                      aria-label="Stop audio clip"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Tiles */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
          {items.map((item) => {
            const Icon = KIND_ICON[item.kind];
            const onAir = isOnAir(state, item);
            const inPreview = preview?.id === item.id;
            const s = state.mediaSettings?.[item.id] ?? {};
            const loops = s.loop ?? item.category === 'motion_bg';
            return (
              <div
                key={item.id}
                onClick={() => setPreview(item)}
                className={`relative rounded-lg overflow-visible bg-white dark:bg-slate-950 border cursor-pointer transition ${
                  onAir ? 'border-rose-500 ring-2 ring-rose-500/60' : inPreview ? 'border-amber-500 dark:border-amber-400 ring-2 ring-amber-400/60' : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
                title="Click: put in Preview"
              >
                <div className="relative aspect-video rounded-t-lg overflow-hidden bg-black">
                  <Thumb item={item} fitMode={s.fitMode} transform={s.transform} />
                  <span className="absolute top-1 left-1 px-1.5 rounded bg-black/70 text-white text-[11px] font-bold">{item.number}</span>
                  {onAir && <span className="absolute top-1 right-1 px-1.5 rounded bg-rose-600 text-white text-[10px] font-bold">{item.kind === 'audio' ? 'PLAYING' : 'ON AIR'}</span>}
                  {!onAir && inPreview && <span className="absolute top-1 right-1 px-1.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold">PREVIEW</span>}
                </div>
                <div className="px-2 pt-1.5 pb-2 space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold truncate text-slate-900 dark:text-slate-100" title={item.title}>
                    <Icon className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span className="truncate">{item.title}</span>
                  </p>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {item.kind === 'audio' && onAir ? (
                      <>
                        <button
                          type="button"
                          onClick={() => update(fadeOutAudio)}
                          className="flex-1 py-1 rounded bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/25 dark:hover:bg-amber-500/40 text-amber-800 dark:text-amber-200 border border-amber-400/60 dark:border-amber-500/40 text-[11px] font-bold cursor-pointer"
                          title="Fade out over 1.5s"
                        >
                          Fade
                        </button>
                        <button
                          type="button"
                          onClick={() => update(stopAudio)}
                          className="flex-1 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                          title="Stop playing immediately"
                        >
                          Stop
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => take(item, 'cut')} className="flex-1 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold cursor-pointer" title="Straight to the screens">
                          Cut
                        </button>
                        <button type="button" onClick={() => take(item)} className="flex-1 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer" title={`Quick Play: to the screens with the current transition (${transition.style})`}>
                          QP
                        </button>
                      </>
                    )}
                    {(item.kind === 'image' || item.kind === 'video') && (
                      <button
                        type="button"
                        onClick={() => setEditingImage(item)}
                        className={`p-1 rounded cursor-pointer ${s.transform || s.fitMode === 'cover' ? 'bg-amber-100 dark:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-400/60 dark:border-amber-500/40' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                        title={`Edit ${item.kind} screen framing (zoom, position, fill, stretch)`}
                        aria-label={`Edit framing for ${item.title}`}
                      >
                        <Crop className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {(item.kind === 'video' || item.kind === 'audio') && (
                      <button
                        type="button"
                        onClick={() => setItemSettings(item, { loop: !loops })}
                        className={`p-1 rounded cursor-pointer ${loops ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400'}`}
                        title={loops ? 'Looping (click to stop looping)' : 'Loop'}
                        aria-label={`Loop ${item.title}`}
                        aria-pressed={loops}
                      >
                        <Repeat className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button type="button" onClick={() => setOpenSettings(openSettings === item.id ? null : item.id)} className="p-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer" title="Settings" aria-label={`Settings for ${item.title}`}>
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                    {item.kind !== 'feed' && (
                      <input type="checkbox" checked={checked.has(item.id)} onChange={() => toggleChecked(item.id)} className="ml-0.5 w-3.5 h-3.5 cursor-pointer" aria-label={`Select ${item.title}`} />
                    )}
                  </div>
                </div>
                {openSettings === item.id && (
                  <TileSettings
                    item={item}
                    allItems={items}
                    settings={s}
                    onChange={(patch) => setItemSettings(item, patch)}
                    onEditFrame={
                      item.kind === 'image' || item.kind === 'video'
                        ? () => {
                            setOpenSettings(null);
                            setEditingImage(item);
                          }
                        : undefined
                    }
                    onAddToPlaylist={() => {
                      addToPlaylist([item]);
                      setOpenSettings(null);
                    }}
                    onDelete={() => {
                      setOpenSettings(null);
                      void remove([item]);
                    }}
                    onClose={() => setOpenSettings(null)}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Playlist */}
        <section aria-label="Playlist" className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-transparent p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Playlist</h2>
            <div className="flex items-center gap-1.5 text-[11px]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={playlist.loop} onChange={(e) => setPlaylist({ loop: e.target.checked })} /> Loop list
              </label>
              <select value={playlist.imageSeconds} onChange={(e) => setPlaylist({ imageSeconds: Number(e.target.value) })} className="px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-transparent outline-none cursor-pointer" aria-label="Seconds per flier">
                {[5, 8, 10, 15, 30].map((n) => (
                  <option key={n} value={n}>
                    Fliers {n}s
                  </option>
                ))}
              </select>
              {playlist.running ? (
                <button type="button" onClick={() => setPlaylist({ running: false })} className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 font-bold cursor-pointer">
                  <Square className="w-3 h-3" /> Stop list
                </button>
              ) : (
                <button
                  type="button"
                  disabled={playlist.items.length === 0}
                  onClick={() => update((prev) => ({ ...takeMedia(prev, (prev.playlist ?? DEFAULT_PLAYLIST).items[0]), playlist: { ...(prev.playlist ?? DEFAULT_PLAYLIST), running: true } }))}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Play className="w-3 h-3" /> Play list
                </button>
              )}
            </div>
          </div>
          {playlist.items.length === 0 ? (
            <p className="text-[11px] text-slate-500">Tick tiles and press Playlist (or ⋯ → Add to playlist). Videos play to the end, fliers stay up for the seconds chosen, then the next one comes on.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {playlist.items.map((p, i) => {
                const n = items.find((it) => it.id === p.id)?.number;
                const current = isOnAir(state, p);
                return (
                  <span key={p.id} className={`flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-md text-[11px] ${current ? 'bg-rose-600 text-white' : 'bg-slate-800'}`}>
                    <span className="font-bold">{i + 1}.</span>
                    <span className="max-w-[160px] truncate">{n ? `#${n} ` : ''}{p.title}</span>
                    <button type="button" onClick={() => setPlaylist({ items: playlist.items.filter((x) => x.id !== p.id) })} className="p-0.5 rounded hover:bg-black/30 cursor-pointer" aria-label={`Remove ${p.title} from playlist`}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </section>

        {/* Capturing the zonal broadcast (its tile then takes it like any other item) */}
        <LiveFeedPanel />
      </div>

      {/* Interactive 16:9 Image & Video Framing Editor */}
      {editingImage && (editingImage.kind === 'image' || editingImage.kind === 'video') && (
        <ImageFrameModal
          item={{ kind: editingImage.kind, id: editingImage.id, url: editingImage.url, title: editingImage.title }}
          initialFitMode={state.mediaSettings?.[editingImage.id]?.fitMode ?? (editingImage.kind === 'video' ? 'contain' : 'auto')}
          initialTransform={state.mediaSettings?.[editingImage.id]?.transform}
          isLive={
            editingImage.kind === 'video'
              ? Boolean(state.activeVideo?.isOnAir && state.activeVideo.videoId === editingImage.id)
              : Boolean(state.activeCover?.isOnAir && state.activeCover.id === editingImage.id)
          }
          onLiveChange={(fitMode, transform) => setItemSettings(editingImage, { fitMode, transform })}
          onSave={(fitMode, transform) => setItemSettings(editingImage, { fitMode, transform })}
          onClose={() => setEditingImage(null)}
        />
      )}
    </div>
  );
};

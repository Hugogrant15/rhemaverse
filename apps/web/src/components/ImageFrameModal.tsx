import React, { useEffect, useRef, useState } from 'react';
import { Crop, X, RotateCcw, Move, ZoomIn, Maximize2, Minimize2, StretchHorizontal, Grid } from 'lucide-react';
import { CoverBackdrop, CoverFitMode, CoverTransform, DEFAULT_COVER_TRANSFORM } from '../data/sampleCovers';
import { useMediaSource } from '../hooks/useMediaSource';
import { CoverLayer } from './CoverLayer';

interface ImageFrameModalProps {
  item: { kind: 'image' | 'video'; id: string; url: string | null; title: string };
  initialFitMode: CoverFitMode;
  initialTransform?: CoverTransform;
  isLive?: boolean;
  /** Optional real-time preview callback so live screens update as you drag/slide */
  onLiveChange?: (fitMode: CoverFitMode, transform: CoverTransform) => void;
  onSave: (fitMode: CoverFitMode, transform: CoverTransform) => void;
  onClose: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const CHURCH_BACKDROP = 'linear-gradient(112deg, #0b1ec4 0%, #1426d4 46%, #5f1ec9 76%, #9c1ec6 100%)';

/**
 * Interactive 16:9 framing editor for Media board images AND videos.
 * Supports click-and-drag panning, mouse-wheel/slider zoom, stretch-to-16:9,
 * safe-area guides, and edge backdrop choice — exact WYSIWYG parity with /projector and /key.
 */
export const ImageFrameModal: React.FC<ImageFrameModalProps> = ({
  item,
  initialFitMode,
  initialTransform,
  isLive = false,
  onLiveChange,
  onSave,
  onClose
}) => {
  const isVideo = item.kind === 'video';
  const { src } = useMediaSource(isVideo ? 'video' : 'image', item.id, item.url);
  const initialSnapshot = useRef<{ fitMode: CoverFitMode; transform: CoverTransform | undefined }>({
    fitMode: initialFitMode,
    transform: initialTransform
  });
  const [fitMode, setFitMode] = useState<CoverFitMode>(initialFitMode);
  const [transform, setTransform] = useState<CoverTransform>({
    ...DEFAULT_COVER_TRANSFORM,
    ...initialTransform
  });
  const [showGuides, setShowGuides] = useState(true);
  const [dragging, setDragging] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragOrigin = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const handleCancel = () => {
    // Revert any real-time preview changes if user cancels
    onLiveChange?.(initialSnapshot.current.fitMode, initialSnapshot.current.transform ?? { ...DEFAULT_COVER_TRANSFORM });
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateBoth = (nextFit: CoverFitMode, nextTransform: CoverTransform) => {
    setFitMode(nextFit);
    setTransform(nextTransform);
    onLiveChange?.(nextFit, nextTransform);
  };

  const patch = (p: Partial<CoverTransform>) => {
    setTransform((prev) => {
      const next = { ...prev, ...p };
      onLiveChange?.(fitMode, next);
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, ox: transform.offsetX, oy: transform.offsetY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragOrigin.current;
    const box = canvasRef.current;
    if (!start || !box) return;
    const dxPct = ((e.clientX - start.x) / box.clientWidth) * 100;
    const dyPct = ((e.clientY - start.y) / box.clientHeight) * 100;
    patch({
      offsetX: Math.round(clamp(start.ox + dxPct, -50, 50) * 10) / 10,
      offsetY: Math.round(clamp(start.oy + dyPct, -50, 50) * 10) / 10
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOrigin.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      dragOrigin.current = null;
      setDragging(false);
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    patch({ zoom: Math.round(clamp(transform.zoom + delta, 0.5, 2.5) * 100) / 100, stretch: false });
  };

  const applyPreset = (preset: 'whole' | 'fill' | 'stretch' | 'center' | 'reset') => {
    if (preset === 'whole') {
      updateBoth('contain', { ...transform, zoom: 1, scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0, stretch: false });
    } else if (preset === 'fill') {
      updateBoth('cover', { ...transform, zoom: 1, scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0, stretch: false });
    } else if (preset === 'stretch') {
      updateBoth('cover', { ...transform, zoom: 1, scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0, stretch: true });
    } else if (preset === 'center') {
      patch({ offsetX: 0, offsetY: 0 });
    } else {
      updateBoth(isVideo ? 'contain' : 'auto', { ...DEFAULT_COVER_TRANSFORM });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 select-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Edit media screen framing"
    >
      <div
        className="w-full max-w-5xl max-h-[94vh] bg-[#fffdf9] dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-[#141926] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div className="shrink-0 px-4 py-2.5 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-[#fbfaf7] dark:bg-slate-950/60">
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <h2 className="text-sm font-bold truncate">Edit {isVideo ? 'Video' : 'Image'} Framing — {item.title}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuides((g) => !g)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                showGuides ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40' : 'bg-[#efece4] dark:bg-slate-800 text-[#525866] dark:text-slate-400 hover:text-[#141926] dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Safe guides
            </button>
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Close framing editor"
              className="p-1.5 rounded-lg bg-[#efece4] hover:bg-[#e5dfd2] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-300 hover:text-[#141926] dark:hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2-Column Studio Body — Full 16:9 Screen on Left, All Controls on Right (No Scrolling) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_272px] gap-4 p-4 overflow-y-auto md:overflow-hidden items-center">
          {/* Left: Full 16:9 Live Preview Canvas */}
          <div className="w-full h-full flex flex-col items-center justify-center min-w-0 min-h-0 gap-1.5">
            <div
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onWheel={onWheel}
              className={`relative aspect-video w-full max-h-[calc(94vh-148px)] rounded-xl overflow-hidden border-2 border-amber-500/60 bg-black ${
                dragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {src ? (
                isVideo ? (
                  <div
                    className="absolute inset-0 overflow-hidden bg-black flex items-center justify-center"
                    style={transform.backdrop === 'church' ? { background: CHURCH_BACKDROP } : undefined}
                  >
                    <video
                      src={src}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className={`w-full h-full pointer-events-none ${
                        transform.stretch ? 'object-fill' : fitMode === 'cover' ? 'object-cover' : 'object-contain'
                      }`}
                      style={{
                        transform: `translate(${transform.offsetX}%, ${transform.offsetY}%) scale(${transform.zoom * (transform.scaleX ?? 1)}, ${transform.zoom * (transform.scaleY ?? 1)})`,
                        transformOrigin: 'center center'
                      }}
                    />
                  </div>
                ) : (
                  <CoverLayer src={src} title={item.title} fitMode={fitMode} transform={transform} />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                  Loading {isVideo ? 'video' : 'image'}…
                </div>
              )}

              {/* Optional broadcast safe-area guides */}
              {showGuides && (
                <div className="absolute inset-0 pointer-events-none z-10">
                  <div className="absolute inset-[4%] border border-dashed border-white/35 rounded" />
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/15" />
                  <div className="absolute top-1/2 left-0 right-0 h-px bg-white/15" />
                </div>
              )}
            </div>
            <p className="text-[11px] text-[#525866] dark:text-slate-400 flex items-center gap-1.5">
              <Move className="w-3 h-3 text-amber-600 dark:text-amber-400" /> Drag directly on screen to reposition · Scroll wheel to zoom
            </p>
          </div>

          {/* Right: Compact All-In-One Control Sidebar */}
          <div className="flex flex-col gap-3 text-xs bg-[#f5f2ea] dark:bg-slate-950/60 border border-stone-200 dark:border-slate-800 rounded-xl p-3.5">
            {/* Quick Fit Presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#525866] dark:text-slate-400">Quick Fit</span>
                <button
                  type="button"
                  onClick={() => applyPreset('reset')}
                  className="flex items-center gap-1 text-[11px] text-[#525866] dark:text-slate-400 hover:text-[#141926] dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset('whole')}
                  className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    !transform.stretch && fitMode === 'contain' ? 'bg-amber-500 text-slate-950' : 'bg-white hover:bg-stone-100 border border-stone-200 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-200'
                  }`}
                >
                  <Minimize2 className="w-3.5 h-3.5" /> Fit Whole
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('fill')}
                  className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    !transform.stretch && fitMode === 'cover' ? 'bg-amber-500 text-slate-950' : 'bg-white hover:bg-stone-100 border border-stone-200 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-200'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Fill Screen
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('stretch')}
                  className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    transform.stretch ? 'bg-amber-500 text-slate-950' : 'bg-white hover:bg-stone-100 border border-stone-200 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-200'
                  }`}
                  title="Stretches media to fill 16:9 edges with zero cropping"
                >
                  <StretchHorizontal className="w-3.5 h-3.5" /> Stretch 16:9
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('center')}
                  className="px-2 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-200 font-semibold cursor-pointer"
                >
                  Center
                </button>
              </div>
            </div>

            <div className="h-px bg-stone-200 dark:bg-slate-800" />

            {/* Sliders: Zoom, Width (Left ↔ Right), Height (Top ↕ Bottom) */}
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="flex items-center justify-between text-[11px] text-[#262c3a] dark:text-slate-300 font-semibold">
                  <span className="flex items-center gap-1"><ZoomIn className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Zoom (All)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-300">{Math.round(transform.zoom * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={50}
                  max={250}
                  value={Math.round(transform.zoom * 100)}
                  onChange={(e) => patch({ zoom: Number(e.target.value) / 100, stretch: false })}
                  className="w-full cursor-pointer accent-amber-500"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex items-center justify-between text-[11px] text-[#262c3a] dark:text-slate-300 font-semibold">
                  <span>Width (Left ↔ Right)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-300">{Math.round((transform.scaleX ?? 1) * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={Math.round((transform.scaleX ?? 1) * 100)}
                  onChange={(e) => patch({ scaleX: Number(e.target.value) / 100, stretch: false })}
                  className="w-full cursor-pointer accent-amber-500"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex items-center justify-between text-[11px] text-[#262c3a] dark:text-slate-300 font-semibold">
                  <span>Height (Top ↕ Bottom)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-300">{Math.round((transform.scaleY ?? 1) * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={Math.round((transform.scaleY ?? 1) * 100)}
                  onChange={(e) => patch({ scaleY: Number(e.target.value) / 100, stretch: false })}
                  className="w-full cursor-pointer accent-amber-500"
                />
              </label>

              <div className="flex items-center justify-between text-[10px] text-[#525866] dark:text-slate-400 pt-0.5">
                <span>Position (drag screen)</span>
                <span className="font-mono">
                  X {transform.offsetX > 0 ? `+${transform.offsetX}%` : `${transform.offsetX}%`} · Y {transform.offsetY > 0 ? `+${transform.offsetY}%` : `${transform.offsetY}%`}
                </span>
              </div>
            </div>

            <div className="h-px bg-stone-200 dark:bg-slate-800" />

            {/* Edge Backdrop Picker */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#525866] dark:text-slate-400 block">Edge Fill</span>
              <div className={`grid gap-1 ${isVideo ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {(
                  isVideo
                    ? [
                        ['black', 'Solid Black'],
                        ['church', 'Church Blue']
                      ]
                    : [
                        ['blur', 'Blurred Flier'],
                        ['black', 'Solid Black'],
                        ['church', 'Church Blue-Purple']
                      ]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => patch({ backdrop: value as CoverBackdrop })}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition text-[11px] ${
                      (transform.backdrop ?? (isVideo ? 'black' : 'blur')) === value
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white border border-stone-200 dark:border-transparent dark:bg-slate-800 text-[#262c3a] dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Footer */}
        <div className="shrink-0 px-4 py-2.5 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between bg-[#fbfaf7] dark:bg-slate-950/60">
          <span className="text-[11px] text-[#525866] dark:text-slate-400">
            {isLive ? 'Currently LIVE — saving updates all screens immediately.' : 'Saved per item — remembered every time you project it.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="px-3.5 py-1.5 rounded-lg bg-[#efece4] hover:bg-[#e5dfd2] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-300 font-semibold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(fitMode, transform);
                onClose();
              }}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shadow-lg"
            >
              {isLive ? 'Save & Update Live' : 'Save Framing'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

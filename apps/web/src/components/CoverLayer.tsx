import React, { useEffect, useRef, useState } from 'react';
import { CoverFitMode, CoverTransform } from '../data/sampleCovers';

// Within this much of the screen's shape, filling edge-to-edge crops almost nothing
const NEAR_SAME_SHAPE = 0.1;
const CHURCH_BACKDROP = 'linear-gradient(112deg, #0b1ec4 0%, #1426d4 46%, #5f1ec9 76%, #9c1ec6 100%)';

/**
 * Picks how a flier is drawn:
 * - 'cover'   fills the screen edge to edge (crops whatever overhangs)
 * - 'contain' shows the whole flier, with a blurred copy of it filling the rest of the screen
 * - 'auto'    'cover' when the flier is already about the screen's shape, otherwise 'contain'
 */
export function resolveCoverFit(mode: CoverFitMode, imageRatio: number | null, screenRatio: number | null): 'cover' | 'contain' {
  if (mode !== 'auto') return mode;
  // Until both are measured, show the whole flier — never crop text by accident
  if (!imageRatio || !screenRatio) return 'contain';
  return Math.abs(imageRatio / screenRatio - 1) <= NEAR_SAME_SHAPE ? 'cover' : 'contain';
}

interface CoverLayerProps {
  src: string;
  title: string;
  fitMode?: CoverFitMode;
  transform?: CoverTransform;
  /** Positioning / stacking for the host screen, e.g. 'z-40' */
  className?: string;
  onError?: () => void;
}

/** Full-screen standby flier. Always covers 100% of its box — supports custom zoom, pan, stretch & backdrop. */
export const CoverLayer: React.FC<CoverLayerProps> = ({ src, title, fitMode = 'auto', transform, className = '', onError }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [imageRatio, setImageRatio] = useState<number | null>(null);
  const [screenRatio, setScreenRatio] = useState<number | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      if (box.clientHeight > 0) setScreenRatio(box.clientWidth / box.clientHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setImageRatio(null);
  }, [src]);

  const fit = resolveCoverFit(fitMode, imageRatio, screenRatio);
  const zoom = transform?.zoom ?? 1;
  const scaleX = transform?.scaleX ?? 1;
  const scaleY = transform?.scaleY ?? 1;
  const offsetX = transform?.offsetX ?? 0;
  const offsetY = transform?.offsetY ?? 0;
  const stretch = Boolean(transform?.stretch);
  const backdrop = transform?.backdrop ?? 'blur';
  const hasCustomTransform = Boolean(
    transform && (zoom !== 1 || scaleX !== 1 || scaleY !== 1 || offsetX !== 0 || offsetY !== 0 || stretch)
  );
  const showBackdrop = !stretch && (fit === 'contain' || zoom * scaleX < 1 || zoom * scaleY < 1 || offsetX !== 0 || offsetY !== 0);

  return (
    <div
      ref={boxRef}
      className={`absolute inset-0 overflow-hidden bg-black ${className}`}
      style={backdrop === 'church' ? { background: CHURCH_BACKDROP } : undefined}
    >
      {showBackdrop && backdrop === 'blur' && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl brightness-[0.45] pointer-events-none"
        />
      )}
      <img
        src={src}
        alt={title}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalHeight > 0) setImageRatio(img.naturalWidth / img.naturalHeight);
        }}
        onError={onError}
        className={`relative w-full h-full pointer-events-none ${
          stretch ? 'object-fill' : fit === 'cover' ? 'object-cover' : 'object-contain'
        }`}
        style={
          hasCustomTransform
            ? { transform: `translate(${offsetX}%, ${offsetY}%) scale(${zoom * scaleX}, ${zoom * scaleY})`, transformOrigin: 'center center' }
            : undefined
        }
      />
    </div>
  );
};

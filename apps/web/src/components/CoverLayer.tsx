import React, { useEffect, useRef, useState } from 'react';
import { CoverFitMode } from '../data/sampleCovers';

// Within this much of the screen's shape, filling edge-to-edge crops almost nothing
const NEAR_SAME_SHAPE = 0.1;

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
  /** Positioning / stacking for the host screen, e.g. 'z-40' */
  className?: string;
  onError?: () => void;
}

/** Full-screen standby flier. Always covers 100% of its box — no black bars, nothing showing through. */
export const CoverLayer: React.FC<CoverLayerProps> = ({ src, title, fitMode = 'auto', className = '', onError }) => {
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

  return (
    <div ref={boxRef} className={`absolute inset-0 overflow-hidden bg-black ${className}`}>
      {fit === 'contain' && (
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
        className={`relative w-full h-full pointer-events-none ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
      />
    </div>
  );
};

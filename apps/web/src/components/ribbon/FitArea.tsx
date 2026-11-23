import React from 'react';
import { useFitText } from '../../hooks/useFitText';

interface FitAreaProps {
  /** Changes whenever the content changes, so the size is worked out again */
  fitKey: string;
  /** Largest font size as a fraction of the strip's height (the "1em" line) */
  maxRatio: number;
  /** Largest font size in px (e.g. the size shared by every slide of a song) */
  maxPx?: number;
    /** Smallest font size in px (lower for the console's small monitors) */
  minPx?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Projected strips: finds the largest font size at which everything inside fits the strip, then the parts
 * size themselves in `em` (e.g. account number 1em, bank name 0.55em). So a strip is always as big and bold
 * as it can be at 30% or 35%, and never cuts text off — the way the church's own strips look.
 */
export const FitArea: React.FC<FitAreaProps> = ({ fitKey, maxRatio, maxPx, minPx, className = '', children }) => {
  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLDivElement>(fitKey, { maxRatio, maxPx, minPx });
  return (
    <div ref={boxRef} className="w-full h-full min-h-0 flex items-center justify-center overflow-hidden">
      <div ref={textRef} className={`w-full text-center ${className}`}>
        {children}
      </div>
    </div>
  );
};

export const BROADCAST_SHADOW = '0 3px 14px rgba(0, 0, 0, 0.9), 0 1px 4px rgba(0, 0, 0, 0.95)';

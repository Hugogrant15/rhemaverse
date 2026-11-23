import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TransitionSettings } from '../data/transitions';
import { useMediaSource } from '../hooks/useMediaSource';

interface ScreenTransitionProps {
  /** Identity of what is shown; a change runs the transition ('none' = nothing shown) */
  contentKey: string;
  settings: TransitionSettings;
  /** 'absolute' to lay it over the whole screen (e.g. the flier cover) */
  position?: 'relative' | 'absolute';
  /** Size of the transition area (layers fill it) */
  className?: string;
  /** Layout inside each layer, e.g. centring a full-screen slide */
  layerClassName?: string;
  children: React.ReactNode;
}

interface LeavingLayer {
  id: number;
  node: React.ReactNode;
}

const animation = (name: string, ms: number) => `${name} ${ms}ms ease-in-out both`;

export function enterAnimation(style: TransitionSettings['style'], ms: number): string | undefined {
  switch (style) {
    case 'fade':
      return animation('rv-fade-in', ms);
    case 'merge':
      return animation('rv-merge-in', ms);
    case 'wipe':
      return animation('rv-wipe-in', ms);
    case 'stinger':
      return animation('rv-appear-at-half', ms);
    default:
      return undefined;
  }
}

export function exitAnimation(style: TransitionSettings['style'], ms: number): string | undefined {
  switch (style) {
    case 'fade':
      return animation('rv-fade-out', ms);
    case 'merge':
      return animation('rv-merge-out', ms);
    case 'stinger':
      return animation('rv-vanish-at-half', ms);
    default:
      return undefined; // wipe: the old item stays put while the new one sweeps over it
  }
}

/** Covers the change: a clip from the media library, or the built-in gold-and-purple sweep */
export const Stinger: React.FC<{ settings: TransitionSettings }> = ({ settings }) => {
  const { src } = useMediaSource('video', settings.stingerVideoId ?? undefined, settings.stingerVideoUrl ?? undefined);
  if (settings.stingerVideoId && src) {
    return <video src={src} autoPlay muted playsInline className="absolute inset-0 w-full h-full object-cover z-30 pointer-events-none" />;
  }
  return (
    <div
      className="absolute inset-y-0 -inset-x-1/4 z-30 pointer-events-none"
      style={{
        animation: `rv-stinger-sweep ${settings.durationMs}ms ease-in-out both`,
        background: 'linear-gradient(100deg, transparent 0%, #3b0764 18%, #6d28d9 38%, #fbbf24 50%, #6d28d9 62%, #3b0764 82%, transparent 100%)'
      }}
    />
  );
};

/**
 * Runs the chosen transition whenever `contentKey` changes: the previous content is kept on screen as a
 * "leaving" layer while the new content comes in. Every output uses this, so they all change together.
 */
export const ScreenTransition: React.FC<ScreenTransitionProps> = ({
  contentKey,
  settings,
  position = 'relative',
  className = '',
  layerClassName = '',
  children
}) => {
  const { style, durationMs } = settings;
  const [leaving, setLeaving] = useState<LeavingLayer[]>([]);
  const [stingerRun, setStingerRun] = useState<number | null>(null);
  const shown = useRef<{ key: string; node: React.ReactNode }>({ key: contentKey, node: children });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  // Runs after every render: on a new key, keep the last picture of the old content as the leaving layer
  useLayoutEffect(() => {
    const previous = shown.current;
    if (previous.key !== contentKey) {
      if (style === 'cut') {
        setLeaving([]);
      } else {
        const id = performance.now();
        setLeaving((layers) => [...layers.slice(-1), { id, node: previous.node }]);
        timers.current.push(setTimeout(() => setLeaving((layers) => layers.filter((l) => l.id !== id)), durationMs));
        if (style === 'stinger') {
          setStingerRun(id);
          timers.current.push(setTimeout(() => setStingerRun((run) => (run === id ? null : run)), durationMs));
        }
      }
    }
    shown.current = { key: contentKey, node: children };
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <div className={`${position} ${className}`}>
      {leaving.map((layer) => (
        <div key={`out-${layer.id}`} className={`absolute inset-0 pointer-events-none ${layerClassName}`} style={{ animation: exitAnimation(style, durationMs) }}>
          {layer.node}
        </div>
      ))}
      <div key={`in-${contentKey}`} className={`absolute inset-0 ${layerClassName}`} style={{ animation: enterAnimation(style, durationMs) }}>
        {children}
      </div>
      {stingerRun !== null && <Stinger key={stingerRun} settings={settings} />}
    </div>
  );
};

import React from 'react';
import { RhapsodySlideItem } from '../../data/sampleRhapsody';
import { FitArea, BROADCAST_SHADOW } from './FitArea';

interface RhapsodyRibbonContentProps {
  slide: RhapsodySlideItem;
  isCompact?: boolean;
  is35?: boolean;
}

/**
 * A Rhapsody reading on the strip, for the congregation to read along: a small amber line (the day's
 * title + opening scripture reference, or PRAYER / FURTHER STUDY…) over the words, as large as the strip
 * allows and never cut off. Message readings have no label — just the words.
 */
export const RhapsodyRibbonContent: React.FC<RhapsodyRibbonContentProps> = ({ slide, isCompact = false }) => {
  const isConfession = slide.type === 'confession';
  const isAnchor = slide.type === 'anchor';
  const label = isAnchor ? [slide.title, slide.reference].filter(Boolean).join(' · ') : slide.type === 'body' ? '' : slide.reference || slide.title;
  const words = isAnchor && slide.content ? `“${slide.content}”` : slide.content;

  return (
    <div className="w-full h-full px-[2.5%] py-[1%]">
      <FitArea fitKey={`${label}|${words}`} maxRatio={0.24} minPx={isCompact ? 5 : 12} className="leading-tight text-balance">
        <div className="space-y-[0.2em]" style={{ textShadow: BROADCAST_SHADOW }}>
          {label && <p className="text-[0.6em] font-black uppercase tracking-wider text-amber-300">{label}</p>}
          <p className={`font-extrabold tracking-wide ${isConfession ? 'text-amber-100' : 'text-white'}`}>{words}</p>
        </div>
      </FitArea>
    </div>
  );
};

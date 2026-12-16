import React from 'react';
import { RhapsodySlideItem } from '../../data/sampleRhapsody';
import { FitArea, BROADCAST_SHADOW } from './FitArea';
import { useFitText } from '../../hooks/useFitText';

interface RhapsodyRibbonContentProps {
  slide: RhapsodySlideItem;
  isCompact?: boolean;
  is35?: boolean;
}

const LINE_HEIGHT = 1.08;

/**
 * A Rhapsody reading on the strip, for the congregation to read along:
 * - Slide 1 ('title'): Bold date ("NOVEMBER 30TH 2026") over the massive, bold Message Topic.
 * - Slide 2 ('anchor'): Bold gold scripture reference pinned centered at the top, with the opening
 *   scripture filling the full width below at back-of-hall legibility (no text-balance).
 * - Body / Prayer / Confession / Further study: Same full-width maximized sizing.
 */
export const RhapsodyRibbonContent: React.FC<RhapsodyRibbonContentProps> = ({
  slide,
  isCompact = false,
  is35 = false
}) => {
  const minPx = isCompact ? 5 : 14;
  const isTitle = slide.type === 'title';
  const isConfession = slide.type === 'confession';
  const isAnchor = slide.type === 'anchor';

  const label = isTitle
    ? ''
    : isAnchor
      ? (slide.reference || '')
      : slide.type === 'body'
        ? ''
        : (slide.reference || slide.title);
  const words = isTitle
    ? ''
    : isAnchor && slide.content
      ? `“${slide.content}”`
      : slide.content;

  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLParagraphElement>(`${slide.type}|${label}|${words}`, {
    maxRatio: is35 ? 0.48 : 0.46,
    fillRatio: 0.98,
    minPx
  });

  if (isTitle) {
    const dateText = (slide.subtitle || '').trim().toUpperCase();
    const topicText = (slide.title || slide.content || '').trim().toUpperCase();
    return (
      <div className="w-full h-full px-[1.5%] py-[0.5%]">
        <FitArea fitKey={`${dateText}|${topicText}`} maxRatio={0.44} minPx={minPx} className="leading-[1.08]">
          <div className="space-y-[0.16em]" style={{ textShadow: BROADCAST_SHADOW }}>
            {dateText && (
              <p className="text-[0.52em] font-black uppercase tracking-[0.14em] text-amber-300">
                {dateText}
              </p>
            )}
            <p className="font-black uppercase tracking-wide text-white">
              {topicText}
            </p>
          </div>
        </FitArea>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col px-[1%] py-[0.3%]" style={{ containerType: 'size' }}>
      {label && (
        <p
          className="shrink-0 text-center font-black uppercase tracking-wider leading-none text-amber-300"
          style={{ fontSize: is35 ? '15cqh' : '16cqh', textShadow: BROADCAST_SHADOW }}
        >
          {label}
        </p>
      )}
      <div ref={boxRef} className="flex-1 min-h-0 pt-[0.4%] flex items-center justify-center overflow-hidden">
        <p
          ref={textRef}
          className={`w-full text-center font-black tracking-normal ${isConfession ? 'text-amber-100' : 'text-white'}`}
          style={{ lineHeight: LINE_HEIGHT, textShadow: BROADCAST_SHADOW }}
        >
          {words}
        </p>
      </div>
    </div>
  );
};

import React from 'react';
import { AnnouncementItem } from '../../data/sampleAnnouncements';
import { realTitle, stripSentence } from '../../utils/announcementText';
import { FitArea, BROADCAST_SHADOW } from './FitArea';

interface AnnouncementRibbonContentProps {
  announcement: AnnouncementItem;
  isCompact?: boolean;
  is35?: boolean;
}

const CC1_EMBLEM_SRC = '/image/for%20offering.png';

/**
 * 100% full-width church announcement ribbon: blue-dominant Royal Blue → Purple backdrop with crisp white
 * borders, the CC1 circular emblem docked cleanly on the left (unless text-only 'band' is chosen), and
 * bold, oversized white text auto-fitted for back-of-hall readability.
 */
export const AnnouncementRibbonContent: React.FC<AnnouncementRibbonContentProps> = ({
  announcement: ann,
  isCompact = false
}) => {
  const title = realTitle(ann);
  const sentence = stripSentence(ann);
  const hasSentence = Boolean(sentence);
  const showEmblem = ann.style !== 'band';
  const minPx = isCompact ? 5 : 14;

  return (
    <div className="w-full h-full flex items-center gap-[1.8%] px-[1.5%] py-[0.5%]">
      {showEmblem && (
        <div className="h-[92%] shrink-0 flex items-center justify-center" style={{ aspectRatio: '1 / 1' }}>
          <img
            src={CC1_EMBLEM_SRC}
            alt="Christ Embassy Central Church 1"
            className="w-full h-full object-contain"
          />
        </div>
      )}

      <div className="flex-1 min-w-0 h-full">
        {hasSentence ? (
          <FitArea
            fitKey={`${title ?? ''}|${sentence}`}
            maxRatio={0.46}
            minPx={minPx}
            className="leading-[1.08] text-balance"
          >
            <p className="font-black text-white" style={{ textShadow: BROADCAST_SHADOW }}>
              {title && (
                <span className="font-black uppercase tracking-wide text-white mr-[0.35em]">
                  {title}
                </span>
              )}
              <span className="font-extrabold text-white">{sentence}</span>
            </p>
          </FitArea>
        ) : (
          <FitArea
            fitKey={`${title ?? ''}|${ann.details?.join('|') ?? ''}|${ann.ctaOrContact ?? ''}`}
            maxRatio={0.44}
            minPx={minPx}
            className="leading-[1.1] space-y-[0.16em] text-balance"
          >
            {title && (
              <p className="font-black uppercase tracking-wide text-white" style={{ textShadow: BROADCAST_SHADOW }}>
                {title}
              </p>
            )}
            {ann.details && ann.details.length > 0 && (
              <p className="text-[0.68em] font-black uppercase text-white" style={{ textShadow: BROADCAST_SHADOW }}>
                {ann.details.join(' · ')}
              </p>
            )}
            {ann.ctaOrContact && (
              <p className="text-[0.62em] font-black uppercase text-amber-300" style={{ textShadow: BROADCAST_SHADOW }}>
                {ann.ctaOrContact}
              </p>
            )}
          </FitArea>
        )}
      </div>
    </div>
  );
};

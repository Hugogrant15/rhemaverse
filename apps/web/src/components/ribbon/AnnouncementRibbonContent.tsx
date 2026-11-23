import React from 'react';
import { AnnouncementItem } from '../../data/sampleAnnouncements';
import { FitArea, BROADCAST_SHADOW } from './FitArea';
import { realTitle, stripSentence } from '../../utils/announcementText';

interface AnnouncementRibbonContentProps {
  announcement: AnnouncementItem;
  isCompact?: boolean;
  is35?: boolean;
}

/**
 * An announcement on the strip: the headline + one sentence (typed, or built from the date and place);
 * the rows layout is only for announcements with neither. Every word is shown, as large as the strip
 * allows — the console's small monitors fit the same way, so they show exactly what the screens show.
 */
export const AnnouncementRibbonContent: React.FC<AnnouncementRibbonContentProps> = ({ announcement: ann, isCompact = false }) => {
  const broadcastBody = stripSentence(ann);
  const title = realTitle(ann);
  const fitKey = [title, broadcastBody, ann.dateTime, ann.venue, ...(ann.details ?? []), ann.ctaOrContact].join('|');

  return (
    <div className="w-full h-full px-[2.5%] py-[1%]">
      <FitArea fitKey={fitKey} maxRatio={0.26} minPx={isCompact ? 5 : 12} className="leading-tight text-balance">
        {broadcastBody ? (
          <p className="font-extrabold text-white" style={{ textShadow: BROADCAST_SHADOW }}>
            {title && <span className="font-black uppercase tracking-wide">{title} </span>}
            <span className="font-bold text-slate-50">{broadcastBody}</span>
          </p>
        ) : (
          <div className="space-y-[0.15em]" style={{ textShadow: BROADCAST_SHADOW }}>
            {title && <p className="font-black uppercase tracking-wide text-white">{title}</p>}
            {ann.details && ann.details.length > 0 && (
              <p className="text-[0.55em] font-bold uppercase tracking-wide text-slate-100">{ann.details.join(' · ')}</p>
            )}
            {ann.ctaOrContact && <p className="text-[0.55em] font-black uppercase tracking-wider text-amber-400">{ann.ctaOrContact}</p>}
          </div>
        )}
      </FitArea>
    </div>
  );
};

import React from 'react';
import { AnnouncementItem } from '../../data/sampleData';

interface AnnouncementRibbonContentProps {
  announcement: AnnouncementItem;
  isCompact?: boolean;
  is35?: boolean;
}

export const AnnouncementRibbonContent: React.FC<AnnouncementRibbonContentProps> = ({
  announcement: ann,
  isCompact = false,
  is35 = false
}) => {
  return (
    <div
      className={`w-full h-full flex flex-col justify-center text-center overflow-hidden transition-all duration-300 ${
        isCompact
          ? is35
            ? 'space-y-0.5 py-0.5 px-1'
            : 'space-y-0 py-0 px-0.5'
          : is35
          ? 'space-y-1 md:space-y-1.5 py-1 md:py-1.5 px-2'
          : 'space-y-0.5 md:space-y-1 py-0.5 md:py-1 px-2'
      }`}
    >
      {/* Row 1: Title (Luminous White, Clean Contrast, Zero Black Inlay Box) */}
      {ann.title && (
        <h2
          className={`font-black text-white uppercase tracking-wider truncate w-full select-none ${
            isCompact
              ? is35
                ? 'text-[10.5px] md:text-[11.5px] leading-tight'
                : 'text-[9.5px] md:text-[10px] leading-tight'
              : is35
              ? 'text-xl md:text-3xl lg:text-4xl leading-tight'
              : 'text-lg md:text-2xl lg:text-3xl leading-tight'
          }`}
        >
          {ann.title}
        </h2>
      )}

      {/* Row 2: Date, Time & Venue (Vibrant Gold & White, Clean Inline Meta) */}
      {(ann.dateTime || ann.venue) && (
        <div
          className={`flex items-center justify-center gap-x-2 font-black uppercase tracking-wider text-amber-300 truncate w-full ${
            isCompact
              ? is35
                ? 'text-[8.5px] md:text-[9.5px] leading-tight'
                : 'text-[7.5px] md:text-[8.5px] leading-tight'
              : is35
              ? 'text-xs md:text-sm lg:text-base leading-normal'
              : 'text-[11px] md:text-xs lg:text-sm leading-normal'
          }`}
        >
          {ann.dateTime && <span className="truncate">{ann.dateTime}</span>}
          {ann.dateTime && ann.venue && <span className="opacity-80 text-amber-400 font-bold shrink-0">·</span>}
          {ann.venue && <span className="text-slate-100 truncate">{ann.venue}</span>}
        </div>
      )}

      {/* Row 3: Key Details (Constrained Line-Clamp to Prevent Vertical Blowout) */}
      {ann.details && ann.details.length > 0 && (
        <p
          className={`font-semibold uppercase tracking-wide text-slate-100 ${
            isCompact
              ? is35
                ? 'line-clamp-1 text-[8px] md:text-[8.5px] leading-tight'
                : 'line-clamp-1 text-[7.5px] md:text-[8px] leading-tight'
              : is35
              ? 'line-clamp-2 text-xs md:text-sm lg:text-base leading-snug'
              : 'line-clamp-1 md:line-clamp-2 text-[11px] md:text-xs lg:text-sm leading-snug'
          }`}
        >
          {ann.details.join(' · ')}
        </p>
      )}

      {/* Row 4: Call-to-Action / Contact (Clear Gold Footer) */}
      {ann.ctaOrContact && (
        <p
          className={`font-black uppercase tracking-wider text-amber-400 truncate w-full ${
            isCompact
              ? is35
                ? 'text-[8px] md:text-[8.5px] leading-tight'
                : 'text-[7px] md:text-[7.5px] leading-tight'
              : is35
              ? 'text-xs md:text-sm lg:text-base leading-snug'
              : 'text-[11px] md:text-xs lg:text-sm leading-snug'
          }`}
        >
          {ann.ctaOrContact}
        </p>
      )}
    </div>
  );
};

import React from 'react';
import { PrayerPointItem } from '../../data/samplePrayerPoints';
import { FitArea, BROADCAST_SHADOW } from './FitArea';

interface PrayerPointRibbonContentProps {
  prayer: PrayerPointItem;
  isCompact?: boolean;
}

const CC1_EMBLEM_SRC = '/image/for%20offering.png';

/**
 * Opening Prayer / Prayer Point on the strip (blue-dominant Royal Blue → Purple with crisp white
 * borders): CC1 circular emblem docked cleanly on the left, bold gold label ("OPENING PRAYER")
 * over massive white uppercase prayer point text, plus an optional supporting scripture/detail line.
 */
export const PrayerPointRibbonContent: React.FC<PrayerPointRibbonContentProps> = ({ prayer, isCompact = false }) => {
  const label = (prayer.label || '').trim().toUpperCase();
  const text = (prayer.text || '').trim().toUpperCase();
  const ref = (prayer.reference || '').trim();
  const minPx = isCompact ? 5 : 14;

  return (
    <div className="w-full h-full flex items-center gap-[1.8%] px-[1.5%] py-[0.5%]">
      <div className="h-[92%] shrink-0 flex items-center justify-center" style={{ aspectRatio: '1 / 1' }}>
        <img
          src={CC1_EMBLEM_SRC}
          alt="Christ Embassy Central Church 1"
          className="w-full h-full object-contain"
        />
      </div>

      <div className="flex-1 min-w-0 h-full">
        <FitArea
          fitKey={`${label}|${text}|${ref}`}
          maxRatio={ref ? 0.34 : 0.44}
          minPx={minPx}
          className="leading-[1.08] text-balance"
        >
          <div className="space-y-[0.16em]" style={{ textShadow: BROADCAST_SHADOW }}>
            {label && (
              <p className="text-[0.48em] font-black uppercase tracking-[0.16em] text-amber-300">
                {label}
              </p>
            )}
            <p className="font-black uppercase tracking-wide text-white">
              {text}
            </p>
            {ref && (
              <p className="text-[0.52em] font-bold text-amber-100/95">
                {ref}
              </p>
            )}
          </div>
        </FitArea>
      </div>
    </div>
  );
};

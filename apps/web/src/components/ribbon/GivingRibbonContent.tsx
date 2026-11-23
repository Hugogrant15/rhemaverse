import React from 'react';
import { GivingAccount } from '../../data/sampleData';
import { FitArea, BROADCAST_SHADOW } from './FitArea';
import { givingLines, sharedGivingName } from '../../utils/givingText';

interface GivingRibbonContentProps {
  giving: GivingAccount;
  isCompact?: boolean;
  is35?: boolean;
}

/**
 * An offering account on the strip, like the church's own: the account name in heavy white capitals,
 * the account number huge and yellow, the bank underneath. Everything is as large as the strip allows
 * at 30% or 35%, the number is never broken across lines, and the console's small monitors fit the
 * same way, so they show exactly what the screens show.
 */
export const GivingRibbonContent: React.FC<GivingRibbonContentProps> = ({ giving, isCompact = false }) => {
  const lines = givingLines(giving);
  const isDual = lines.length > 1;
  const shared = sharedGivingName(lines);
  const fitKey = lines.flatMap((l) => [l.name, l.number, l.bank]).join('|');

  return (
    <div className="w-full h-full px-[2.5%] py-[1%]">
      {/* No low size cap: the strip's height (or width, for long names) is the limit, so it fills the strip */}
      <FitArea fitKey={fitKey} maxRatio={isDual ? 0.42 : 0.5} minPx={isCompact ? 5 : 12} className="leading-[1.08]">
        <div style={{ textShadow: BROADCAST_SHADOW }}>
          {shared && <p className="text-[0.55em] font-black uppercase tracking-wide text-white text-balance">{shared}</p>}
          <div className={isDual ? 'grid grid-cols-2 gap-x-[0.8em]' : ''}>
            {lines.map((l, i) => (
              <div key={i} className="min-w-0">
                {!shared && l.name && (
                  <p className="text-[0.45em] font-black uppercase tracking-wide text-white text-balance">{l.name}</p>
                )}
                <p className="font-sans font-black tabular-nums text-yellow-300 tracking-[0.14em] whitespace-nowrap leading-none py-[0.04em] pl-[0.14em]">
                  {l.number}
                </p>
                {l.bank && (
                  <p className={`${isDual ? 'text-[0.45em]' : 'text-[0.55em]'} font-black uppercase tracking-wider text-white`}>{l.bank}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </FitArea>
    </div>
  );
};

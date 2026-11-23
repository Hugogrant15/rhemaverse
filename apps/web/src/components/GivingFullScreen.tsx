import React from 'react';
import { GivingAccount } from '../data/sampleData';
import { FitArea } from './ribbon/FitArea';
import { givingLines, sharedGivingName } from '../utils/givingText';

interface GivingFullScreenProps {
  giving: GivingAccount;
  /** Smallest font size in px (lower for the console's small monitors) */
  minPx?: number;
}

/**
 * The full-screen offering slide — the same three lines as the strip (account name, number, bank),
 * sized to fill the screen without spilling. Shared by the projector and the console's monitors.
 */
export const GivingFullScreen: React.FC<GivingFullScreenProps> = ({ giving, minPx }) => {
  const lines = givingLines(giving);
  const isDual = lines.length > 1;
  const shared = sharedGivingName(lines);

  return (
    <div className="w-full h-full px-[5%] py-[6%]">
      <FitArea
        fitKey={lines.flatMap((l) => [l.name, l.number, l.bank]).join('|')}
        maxRatio={isDual ? 0.13 : 0.17}
        minPx={minPx}
        className="leading-tight drop-shadow-lg"
      >
        {shared && <p className="text-[0.5em] font-black uppercase tracking-wide text-white text-balance mb-[0.3em]">{shared}</p>}
        {/* A full screen has height to spare: two accounts stack, so each number stays big */}
        <div className={isDual ? 'space-y-[0.45em]' : ''}>
          {lines.map((l, i) => (
            <div key={i} className="min-w-0 space-y-[0.1em]">
              {!shared && l.name && <p className="text-[0.42em] font-black uppercase tracking-wide text-white text-balance">{l.name}</p>}
              <p className="font-sans font-black tabular-nums text-yellow-300 tracking-[0.12em] whitespace-nowrap pl-[0.12em]">{l.number}</p>
              {l.bank && <p className="text-[0.45em] font-black uppercase tracking-wider text-slate-100">{l.bank}</p>}
            </div>
          ))}
        </div>
      </FitArea>
    </div>
  );
};

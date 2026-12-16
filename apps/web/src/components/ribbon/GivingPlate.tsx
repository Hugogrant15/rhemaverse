import React, { useEffect, useState } from 'react';
import { GivingAccount } from '../../data/sampleData';
import { FitArea } from './FitArea';
import { givingLines, givingPlateLabels, givingPlateTitle } from '../../utils/givingText';

interface GivingPlateProps {
  giving: GivingAccount;
  isCompact?: boolean;
  is35?: boolean;
}

/** With two accounts, each has the plate to itself for this long before the other takes its turn */
export const PLATE_TURN_MS = 10000;
/** The change-over: the details fade out for this long before the turn ends, then the next fade in */
const FADE_OUT_MS = 500;
/** Clean gap between digits so every digit is easy to read from the back of the hall without shrinking the font */
const DIGIT_GAP = '0.14em';
const LABEL = '#ffe14d';
const TEXT_SHADOW = '0 0.06em 0.14em rgba(0, 0, 35, 0.92)';
const NUMBER_SHADOW = '0 0.06em 0.16em rgba(0, 0, 30, 0.95), 0 0 0.04em rgba(0, 0, 0, 0.9)';
const CC1_EMBLEM_SRC = '/image/for%20offering.png';

// Every screen works out whose turn it is from the clock, so the projector, the /key output and the
// console's monitors change together without sending anything over the network. `leaving` is true for the
// last half second of a turn, while the details fade out.
function useTurn(count: number): { turn: number; leaving: boolean } {
  const [turn, setTurn] = useState(() => Math.floor(Date.now() / PLATE_TURN_MS) % Math.max(1, count));
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (count < 2) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const intoTurn = Date.now() % PLATE_TURN_MS;
      const isLeaving = intoTurn >= PLATE_TURN_MS - FADE_OUT_MS;
      setTurn(Math.floor(Date.now() / PLATE_TURN_MS) % count);
      setLeaving(isLeaving);
      timer = setTimeout(tick, (isLeaving ? PLATE_TURN_MS : PLATE_TURN_MS - FADE_OUT_MS) - intoTurn + 15);
    };
    tick();
    return () => clearTimeout(timer);
  }, [count]);
  return count < 2 ? { turn: 0, leaving: false } : { turn: turn % count, leaving };
}

/**
 * The offering account as a broadcast plate over the camera: the CC1 / LoveWorld emblem docked on the left,
 * a wide royal-blue & gold plate (92% width, full 30%/35% strip height), white title tab on top, an oversized
 * high-contrast account number for back-of-hall legibility, and bold ACCOUNT NAME / BANK underneath.
 * With two accounts they take turns every 10s with a fade + gold flash on the number.
 */
export const GivingPlate: React.FC<GivingPlateProps> = ({ giving, isCompact = false }) => {
  const lines = givingLines(giving);
  const { turn, leaving } = useTurn(lines.length);
  const takesTurns = lines.length > 1;
  const line = lines[turn] ?? lines[0];
  const title = givingPlateTitle(giving);
  const labels = givingPlateLabels(giving);
  const minPx = isCompact ? 3 : 12;

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 font-sans overflow-visible"
      style={{ bottom: 0, width: '92%', height: '100%' }}
      data-giving-plate
    >
      {/* Plate artwork: docked cleanly behind the circular CC1 emblem on the left, leaning right edge */}
      <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="plate-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.35" stopColor="#f5c542" />
            <stop offset="1" stopColor="#a9760a" />
          </linearGradient>
          <radialGradient id="plate-blue" cx="0.55" cy="0.35" r="0.85">
            <stop offset="0" stopColor="#2b3fe0" />
            <stop offset="0.6" stopColor="#1422a8" />
            <stop offset="1" stopColor="#081063" />
          </radialGradient>
          <filter id="plate-shadow" x="-5%" y="-20%" width="110%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000" floodOpacity="0.55" />
          </filter>
        </defs>
        {/* gold outer band */}
        <path d="M 105 42 H 980 Q 996 42 992 58 L 962 228 Q 959 240 944 240 H 105 Z" fill="url(#plate-gold)" filter="url(#plate-shadow)" />
        {/* blue body */}
        <path d="M 114 50 H 970 Q 982 50 980 61 L 952 222 Q 950 232 940 232 H 114 Z" fill="url(#plate-blue)" />
        {/* subtle top highlight inside the blue bar */}
        <path d="M 122 54 H 966" fill="none" stroke="#7fb7ff" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        {/* title tab */}
        <rect x="210" y="16" width="738" height="48" rx="5" fill="url(#plate-gold)" filter="url(#plate-shadow)" />
        <rect x="214" y="19" width="730" height="41" rx="3" fill="#ffffff" />
      </svg>

      {/* CC1 / LoveWorld Circular Emblem with flags, sized ~22% larger rising cleanly above the bar */}
      <div
        className="absolute z-20 pointer-events-none flex items-end"
        style={{ left: '-1.5%', bottom: '-2%', height: isCompact ? '114%' : '122%', aspectRatio: '1 / 1' }}
      >
        <img
          src={CC1_EMBLEM_SRC}
          alt="Christ Embassy Central Church 1"
          className="w-full h-full object-contain"
        />
      </div>

      {/* Title */}
      <div className="absolute z-10" style={{ left: '22%', right: '5.8%', top: '8.2%', height: '16.5%' }}>
        <FitArea fitKey={title} maxRatio={0.86} minPx={minPx} className="leading-none">
          <p className="font-black uppercase whitespace-nowrap tracking-wide" style={{ color: '#0b145e' }} data-plate-title>
            {title}
          </p>
        </FitArea>
      </div>

      {/* The account whose turn it is */}
      <div
        key={turn}
        className="absolute z-10"
        style={{
          left: '21%',
          right: '5.5%',
          top: '28%',
          bottom: '4.5%',
          animation: !takesTurns ? undefined : leaving ? `rv-plate-out ${FADE_OUT_MS}ms ease-in both` : 'rv-plate-in 750ms ease-out both'
        }}
        data-plate-turn={turn}
        data-plate-leaving={leaving || undefined}
      >
        {/* Oversized Account Number / Espees Code row (52% of body height for back-of-hall visibility) */}
        <div className="absolute inset-x-0 top-0" style={{ height: '52%' }}>
          <FitArea fitKey={`${labels.number}|${line.number}`} maxRatio={0.98} minPx={minPx} className="leading-none">
            <p className="font-black text-white whitespace-nowrap flex items-baseline justify-center gap-[0.22em]" style={{ textShadow: NUMBER_SHADOW }}>
              <span className="text-[0.62em] font-black tracking-wide uppercase" style={{ color: LABEL }}>
                {labels.number}
              </span>
              <span
                className="tabular-nums inline-block font-black"
                style={{
                  letterSpacing: DIGIT_GAP,
                  marginRight: `-${DIGIT_GAP}`,
                  animation: takesTurns && !leaving ? 'rv-plate-flash 1600ms ease-out 350ms both' : undefined
                }}
                data-plate-number
              >
                {line.number}
              </span>
            </p>
          </FitArea>
        </div>

        {/* Account Name & Bank row */}
        <div className="absolute inset-x-0 bottom-0" style={{ top: '53%' }}>
          <FitArea fitKey={`${line.name}|${line.bank}`} maxRatio={0.44} minPx={minPx} className="leading-[1.06] !text-left">
            <div className="grid font-black uppercase" style={{ gridTemplateColumns: '1.65fr 1fr', columnGap: '1.3em', textShadow: TEXT_SHADOW }}>
              <div className="min-w-0">
                <p style={{ color: LABEL }}>ACCOUNT NAME:</p>
                <p className="text-white text-balance" data-plate-name>
                  {line.name}
                </p>
              </div>
              <div className="min-w-0">
                <p style={{ color: LABEL }}>{labels.bank}</p>
                <p className="text-white text-balance" data-plate-bank>
                  {line.bank}
                </p>
              </div>
            </div>
          </FitArea>
        </div>
      </div>
    </div>
  );
};

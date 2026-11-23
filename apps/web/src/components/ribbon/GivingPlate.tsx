import React, { useEffect, useState } from 'react';
import { GivingAccount } from '../../data/sampleData';
import { FitArea } from './FitArea';
import { FlagFan } from './FlagFan';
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
/** Gap between the digits of the account number, so it is easy to copy down */
const DIGIT_GAP = '0.24em';
const LABEL = '#ffe14d';
const TEXT_SHADOW = '0 0.06em 0.12em rgba(0, 0, 40, 0.85)';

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
      // next: the start of the fade-out, or (during it) the start of the next turn
      timer = setTimeout(tick, (isLeaving ? PLATE_TURN_MS : PLATE_TURN_MS - FADE_OUT_MS) - intoTurn + 15);
    };
    tick();
    return () => clearTimeout(timer);
  }, [count]);
  return count < 2 ? { turn: 0, leaving: false } : { turn: turn % count, leaving };
}

/**
 * The offering account as a broadcast plate over the camera, like the church's own: a white title tab,
 * a blue body in a gold band whose left end bends up under a fan of flags (the right end leans), the account
 * number large in white, and ACCOUNT NO / ACCOUNT NAME / BANK labelled in yellow with their values in white.
 * It has its own size, 70% of the screen wide and 30% high (it is not a full-width strip), and with two accounts they take turns:
 * the details fade out, the next account fades in, and its number flashes gold so the change is noticed.
 */
export const GivingPlate: React.FC<GivingPlateProps> = ({ giving, isCompact = false, is35 = false }) => {
  const lines = givingLines(giving);
  const { turn, leaving } = useTurn(lines.length);
  const takesTurns = lines.length > 1;
  const line = lines[turn] ?? lines[0];
  const title = givingPlateTitle(giving);
  const labels = givingPlateLabels(giving);
  const minPx = isCompact ? 3 : 10;

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 font-sans"
      // 30% of the screen's height whichever strip size is chosen (the strip's box is 30% or 35% of it)
      style={{ bottom: 0, width: '70%', height: is35 ? '85.7%' : '100%', containerType: 'size' }}
      data-giving-plate
    >
      {/* Flags first: they rise from behind the plate's bend (the clip hides whatever falls below the bend) */}
      <div className="absolute left-0 bottom-0 h-full" style={{ width: '34%', clipPath: 'url(#plate-above-bend)' }}>
        <FlagFan />
      </div>

      {/* Plate artwork. The left end is one long bend: from the bottom-left tip it sweeps up and round under
          the flags into the top edge, and the gold band is thickest along it. The right end leans. */}
      <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="plate-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.35" stopColor="#f5c542" />
            <stop offset="1" stopColor="#a9760a" />
          </linearGradient>
          <radialGradient id="plate-blue" cx="0.55" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#2b3fe0" />
            <stop offset="0.6" stopColor="#1422a8" />
            <stop offset="1" stopColor="#0a1270" />
          </radialGradient>
          <filter id="plate-shadow" x="-5%" y="-20%" width="110%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000" floodOpacity="0.55" />
          </filter>
          {/* Everything above the bend, in the flag box's own 0–1 coordinates (the box is 340 × 240 of this drawing) */}
          <clipPath id="plate-above-bend" clipPathUnits="objectBoundingBox">
            <path d="M -0.4 -0.2 L 1.1 -0.2 L 1.1 0.14 L 0.78 0.14 C 0.42 0.2 0.12 0.6 0.005 1 L -0.4 1 Z" />
          </clipPath>
        </defs>
        {/* gold band: tip at the bottom-left, up the bend, along the top, round the leaning right end */}
        <path d="M 0 240 C 42 138 142 46 264 30 H 946 Q 964 30 960 48 L 920 228 Q 917 240 902 240 Z" fill="url(#plate-gold)" filter="url(#plate-shadow)" />
        {/* blue body */}
        <path d="M 36 232 C 74 152 160 64 270 40 H 936 Q 948 40 946 51 L 908 222 Q 906 232 896 232 Z" fill="url(#plate-blue)" />
        {/* a light edge inside the bend, as on the church's plate */}
        <path d="M 42 228 C 80 152 164 68 272 44" fill="none" stroke="#7fb7ff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        {/* title tab */}
        <rect x="300" y="6" width="604" height="54" rx="5" fill="url(#plate-gold)" filter="url(#plate-shadow)" />
        <rect x="304" y="9" width="596" height="46" rx="3" fill="#ffffff" />
      </svg>

      {/* Title */}
      <div className="absolute" style={{ left: '31.4%', right: '10.6%', top: '4.2%', height: '18.4%' }}>
        <FitArea fitKey={title} maxRatio={0.78} minPx={minPx} className="leading-none">
          <p className="font-black uppercase whitespace-nowrap tracking-wide" style={{ color: '#0b145e' }} data-plate-title>
            {title}
          </p>
        </FitArea>
      </div>

      {/* The account whose turn it is */}
      <div
        key={turn}
        className="absolute"
        style={{
          left: '21%', right: '10.5%', top: '27%', bottom: '5.5%',
          animation: !takesTurns ? undefined : leaving ? `rv-plate-out ${FADE_OUT_MS}ms ease-in both` : 'rv-plate-in 750ms ease-out both'
        }}
        data-plate-turn={turn}
        data-plate-leaving={leaving || undefined}
      >
        <div className="absolute inset-x-0 top-0" style={{ height: '36%' }}>
          <FitArea fitKey={line.number} maxRatio={0.92} minPx={minPx} className="leading-none">
            <p className="font-black text-white whitespace-nowrap" style={{ textShadow: TEXT_SHADOW }}>
              <span className="text-[0.82em] tracking-wide" style={{ color: LABEL }}>{labels.number} </span>
              {/* The gap after the last digit is taken back, so the row stays centred */}
              <span
                className="tabular-nums inline-block"
                style={{ letterSpacing: DIGIT_GAP, marginRight: `-${DIGIT_GAP}`, animation: takesTurns && !leaving ? 'rv-plate-flash 1600ms ease-out 350ms both' : undefined }}
                data-plate-number
              >
                {line.number}
              </span>
            </p>
          </FitArea>
        </div>
        <div className="absolute inset-x-0 bottom-0" style={{ top: '37%', left: '6%' }}>
          <FitArea fitKey={`${line.name}|${line.bank}`} maxRatio={0.34} minPx={minPx} className="leading-[1.04] !text-left">
            <div className="grid font-black uppercase" style={{ gridTemplateColumns: '1.6fr 1fr', columnGap: '1.4em', textShadow: TEXT_SHADOW }}>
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

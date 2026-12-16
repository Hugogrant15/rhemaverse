import React from 'react';
import { ChoirIntro } from '../../data/sampleData';
import { FitArea } from './FitArea';

interface ChoirIntroPlateProps {
  intro: ChoirIntro;
  isCompact?: boolean;
}

const GOLD_TEXT = '#ffe14d';
const TEXT_SHADOW = '0 0.06em 0.16em rgba(0, 0, 35, 0.94)';
const CHOIR_EMBLEM_SRC = '/image/for%20loveworld%20singers.png';
const FANCY_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const REGAL_SERIF = "'Cinzel', Georgia, serif";

/**
 * Broadcast intro plate shown right before the choir sings: the CC1 heart-and-gold-roses emblem docked on
 * the left, a royal-blue & gold plate across the bottom (88% width, full 30%/35% strip height), a white
 * "MINISTERING" tab on top, stylish italic serif "LoveWorld Singers" in the body, and an optional song
 * title underneath. When no song title is set, the ministering name expands to fill the entire body cleanly.
 */
export const ChoirIntroPlate: React.FC<ChoirIntroPlateProps> = ({ intro, isCompact = false }) => {
  const label = (intro.label || 'MINISTERING').trim().toUpperCase();
  const name = (intro.name || 'LoveWorld Singers').trim();
  const songTitle = (intro.songTitle || '').trim();
  const minPx = isCompact ? 3 : 12;

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 font-sans overflow-visible"
      style={{ bottom: 0, width: '88%', height: '100%' }}
      data-choir-intro-plate
    >
      {/* Royal blue & gold plate docked behind the CC1 heart emblem on the left */}
      <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="choir-plate-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.35" stopColor="#f5c542" />
            <stop offset="1" stopColor="#a9760a" />
          </linearGradient>
          <radialGradient id="choir-plate-blue" cx="0.52" cy="0.35" r="0.85">
            <stop offset="0" stopColor="#2b3fe0" />
            <stop offset="0.55" stopColor="#1422a8" />
            <stop offset="1" stopColor="#081063" />
          </radialGradient>
          <filter id="choir-plate-shadow" x="-5%" y="-20%" width="110%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000" floodOpacity="0.55" />
          </filter>
        </defs>
        {/* gold outer band */}
        <path d="M 110 42 H 976 Q 992 42 988 58 L 958 228 Q 955 240 940 240 H 110 Z" fill="url(#choir-plate-gold)" filter="url(#choir-plate-shadow)" />
        {/* blue body */}
        <path d="M 119 50 H 966 Q 978 50 976 61 L 948 222 Q 946 232 936 232 H 119 Z" fill="url(#choir-plate-blue)" />
        {/* subtle top highlight */}
        <path d="M 127 54 H 962" fill="none" stroke="#7fb7ff" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        {/* white-and-gold "MINISTERING" tab */}
        <rect x="225" y="16" width="380" height="48" rx="5" fill="url(#choir-plate-gold)" filter="url(#choir-plate-shadow)" />
        <rect x="229" y="19" width="372" height="41" rx="3" fill="#ffffff" />
      </svg>

      {/* CC1 / LoveWorld Singers Heart Emblem — oversized so the tip kisses the bottom edge and top rises boldly above the bar */}
      <div
        className="absolute z-20 pointer-events-none flex items-end"
        style={{ left: '-2%', bottom: '-5%', height: isCompact ? '122%' : '136%', aspectRatio: '1 / 1' }}
      >
        <img
          src={CHOIR_EMBLEM_SRC}
          alt="LoveWorld Singers — Christ Embassy Central Church 1"
          className="w-full h-full object-contain"
        />
      </div>

      {/* Top Tab Label: MINISTERING */}
      <div className="absolute z-10" style={{ left: '23.4%', width: '36.2%', top: '8.2%', height: '16.5%' }}>
        <FitArea fitKey={label} maxRatio={0.82} minPx={minPx} className="leading-none">
          <p
            className="font-black uppercase whitespace-nowrap tracking-[0.16em]"
            style={{ color: '#0b145e', fontFamily: REGAL_SERIF }}
            data-choir-label
          >
            {label}
          </p>
        </FitArea>
      </div>

      {/* Main Body: Stylish Italic Serif Ministering Name (+ optional song title) */}
      <div
        className="absolute z-10"
        style={{ left: '22%', right: '6%', top: '27%', bottom: '5%' }}
      >
        {songTitle ? (
          <>
            <div className="absolute inset-x-0 top-0" style={{ height: '58%' }}>
              <FitArea fitKey={name} maxRatio={0.9} minPx={minPx} className="leading-none">
                <p
                  className="font-black italic text-white whitespace-nowrap tracking-[0.02em] px-[0.18em]"
                  style={{ fontFamily: FANCY_SERIF, textShadow: TEXT_SHADOW }}
                  data-choir-name
                >
                  {name}
                </p>
              </FitArea>
            </div>
            <div className="absolute inset-x-0 bottom-0" style={{ top: '59%' }}>
              <FitArea fitKey={songTitle} maxRatio={0.82} minPx={minPx} className="leading-none">
                <p
                  className="font-bold italic whitespace-nowrap tracking-[0.03em] px-[0.18em]"
                  style={{ color: GOLD_TEXT, fontFamily: FANCY_SERIF, textShadow: TEXT_SHADOW }}
                  data-choir-song
                >
                  “{songTitle}”
                </p>
              </FitArea>
            </div>
          </>
        ) : (
          <div className="absolute inset-0">
            <FitArea fitKey={name} maxRatio={0.78} minPx={minPx} className="leading-none">
              <p
                className="font-black italic text-white whitespace-nowrap tracking-[0.02em] px-[0.18em]"
                style={{ fontFamily: FANCY_SERIF, textShadow: TEXT_SHADOW }}
                data-choir-name
              >
                {name}
              </p>
            </FitArea>
          </div>
        )}
      </div>
    </div>
  );
};

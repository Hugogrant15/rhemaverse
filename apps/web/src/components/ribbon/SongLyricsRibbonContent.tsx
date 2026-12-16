import React from 'react';
import { VerseItem } from '../../data/sampleData';
import { isSectionLabel, WRAP_FROM_CHARS } from '../../utils/songText';
import { FitArea } from './FitArea';
import { useSongCeiling } from '../../hooks/useSongCeiling';

interface SongLyricsRibbonContentProps {
  verse: VerseItem;
  isCompact?: boolean;
  is35?: boolean;
}

const HORN_BELL_SRC = '/image/golden-horn-bell.png';

const MusicalStaffFlank: React.FC<{ isRight?: boolean; isCompact?: boolean }> = ({
  isRight = false,
  isCompact = false
}) => (
  <div
    className={`absolute bottom-0 top-0 w-[15%] pointer-events-none overflow-hidden select-none z-0 ${
      isCompact ? 'opacity-75' : 'opacity-95'
    } ${isRight ? 'right-0 scale-x-[-1]' : 'left-0'}`}
  >
    {/* 3D Golden Horn Bell anchored in the bottom corner, facing upward-right */}
    <img
      src={HORN_BELL_SRC}
      alt=""
      aria-hidden="true"
      className="absolute object-contain pointer-events-none select-none z-0"
      style={{
        left: '-12%',
        bottom: '-18%',
        height: '96%',
        aspectRatio: '1 / 1',
        filter: 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.35))'
      }}
    />
    <svg
      viewBox="0 0 280 120"
      className="absolute inset-y-0 left-[14%] w-[86%] h-full z-10 filter drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id={`goldStaffGrad-${isRight ? 'r' : 'l'}`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#d97706" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#fbbf24" stopOpacity="0.9" />
          <stop offset="70%" stopColor="#fef08a" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* 5-Line Musical Staff Waves flowing upward across the ribbon flank */}
      <path d="M -15 118 C 35 102, 65 82, 125 92 C 175 102, 215 78, 280 72" stroke={`url(#goldStaffGrad-${isRight ? 'r' : 'l'})`} strokeWidth="1.6" />
      <path d="M -15 108 C 35 92, 65 72, 125 82 C 175 92, 215 68, 280 62" stroke={`url(#goldStaffGrad-${isRight ? 'r' : 'l'})`} strokeWidth="1.6" />
      <path d="M -15 98 C 35 82, 65 62, 125 72 C 175 82, 215 58, 280 52" stroke={`url(#goldStaffGrad-${isRight ? 'r' : 'l'})`} strokeWidth="1.6" />
      <path d="M -15 88 C 35 72, 65 52, 125 62 C 175 72, 215 48, 280 42" stroke={`url(#goldStaffGrad-${isRight ? 'r' : 'l'})`} strokeWidth="1.6" />
      <path d="M -15 78 C 35 62, 65 42, 125 52 C 175 62, 215 38, 280 32" stroke={`url(#goldStaffGrad-${isRight ? 'r' : 'l'})`} strokeWidth="1.6" />

      {/* Floating Golden Musical Notes (Treble, Eighth, Beamed) */}
      {/* 1. Eighth Note */}
      <g transform="translate(38, 48) scale(0.95)">
        <ellipse cx="6" cy="18" rx="5" ry="3.5" transform="rotate(-25 6 18)" fill="#fef08a" />
        <line x1="9.5" y1="16" x2="9.5" y2="2" stroke="#fef08a" strokeWidth="1.8" />
        <path d="M 9.5 2 Q 15 4 16 11" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
      </g>

      {/* 2. Beamed Sixteenth/Eighth Notes */}
      <g transform="translate(100, 34) scale(0.9)">
        <ellipse cx="5" cy="18" rx="4.8" ry="3.2" transform="rotate(-25 5 18)" fill="#fef08a" />
        <ellipse cx="23" cy="14" rx="4.8" ry="3.2" transform="rotate(-25 23 14)" fill="#fef08a" />
        <line x1="8.5" y1="16" x2="8.5" y2="1" stroke="#fef08a" strokeWidth="1.9" />
        <line x1="26.5" y1="12" x2="26.5" y2="-3" stroke="#fef08a" strokeWidth="1.9" />
        <polygon points="7.5,2 27.5,-2 27.5,-6 7.5,-2" fill="#fbbf24" />
      </g>

      {/* 3. High Floating Note */}
      <g transform="translate(175, 26) scale(0.8)">
        <ellipse cx="5" cy="18" rx="4.5" ry="3" transform="rotate(-25 5 18)" fill="#fde047" />
        <line x1="8.5" y1="16" x2="8.5" y2="2" stroke="#fde047" strokeWidth="1.8" />
        <path d="M 8.5 2 Q 14 5 15 11" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
      </g>

      {/* 4. Twinkling Golden Starbursts */}
      <g transform="translate(75, 22)">
        <path d="M 0 -6 Q 0 0 6 0 Q 0 0 0 6 Q 0 0 -6 0 Q 0 0 0 -6" fill="#fef08a" />
        <circle cx="0" cy="0" r="1.5" fill="#ffffff" />
      </g>
      <g transform="translate(145, 68)">
        <path d="M 0 -4 Q 0 0 4 0 Q 0 0 0 4 Q 0 0 -4 0 Q 0 0 0 -4" fill="#fde047" opacity="0.85" />
      </g>
      <g transform="translate(225, 42)">
        <path d="M 0 -5 Q 0 0 5 0 Q 0 0 0 5 Q 0 0 -5 0 Q 0 0 0 -5" fill="#fef08a" opacity="0.9" />
        <circle cx="0" cy="0" r="1.2" fill="#ffffff" />
      </g>
    </svg>
  </div>
);


/** The lyric lines to project: headings ("Chorus", "Solo:") never reach the screens */
export function songScreenLines(verse: VerseItem): string[] {
  const raw = verse.songLines || (verse.text ? verse.text.split('\n') : []);
  return raw.map((l) => l.trim()).filter((l) => l && !isSectionLabel(l));
}

const LYRIC_SHADOW = '0 2px 4px rgba(0, 0, 0, 0.95), 0 4px 14px rgba(0, 0, 0, 0.85), 0 0 20px rgba(0, 0, 0, 0.75)';

const STRIP_TEXT_CLASS = 'leading-[1.05]';
const stripLineClass = (line: string) =>
  `font-black text-white tracking-[0.01em] ${line.length >= WRAP_FROM_CHARS ? 'text-balance' : 'whitespace-nowrap'}`;

/**
 * Song lines on the strip, like the church's own: up to three lines, each lyric line on one row, packed
 * close together, bold. Every slide of a song is drawn at ONE size — the largest at which all its slides
 * fit — so a two-line slide is as big as the three-line ones, not suddenly bigger. The console's small
 * monitors fit the same way, so they show exactly what the screens show.
 */
export const SongLyricsRibbonContent: React.FC<SongLyricsRibbonContentProps> = ({ verse, isCompact = false }) => {
  const lines = songScreenLines(verse);
  const minPx = isCompact ? 5 : 12;
  const { boxRef, ceilingPx } = useSongCeiling<HTMLDivElement>({
    slides: verse.songSlides,
    textClass: STRIP_TEXT_CLASS,
    lineClass: stripLineClass,
    maxRatio: 0.4,
    minPx
  });
  return (
    <div className="w-full h-full relative overflow-hidden">
      <MusicalStaffFlank isCompact={isCompact} />
      <MusicalStaffFlank isRight={true} isCompact={isCompact} />
      <div className="relative z-10 w-full h-full px-[9%] py-[0.5%]">
        <div ref={boxRef} className="relative w-full h-full">
          <FitArea fitKey={lines.join('|')} maxRatio={0.4} maxPx={ceilingPx} minPx={minPx} className={STRIP_TEXT_CLASS}>
            {lines.map((line, i) => (
              <p key={i} className={stripLineClass(line)} style={{ textShadow: LYRIC_SHADOW }}>
                {line}
              </p>
            ))}
          </FitArea>
        </div>
      </div>
    </div>
  );
};

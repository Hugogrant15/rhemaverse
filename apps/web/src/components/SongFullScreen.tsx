import React from 'react';
import { VerseItem } from '../data/sampleData';
import { FitArea } from './ribbon/FitArea';
import { songScreenLines } from './ribbon/SongLyricsRibbonContent';
import { useSongCeiling } from '../hooks/useSongCeiling';

interface SongFullScreenProps {
  verse: VerseItem;
  /** Smallest font size in px (lower for the console's small monitors) */
  minPx?: number;
}

const FULL_TEXT_CLASS = 'leading-[1.15] space-y-[0.1em] drop-shadow-lg';
const fullLineClass = () => 'font-black text-white tracking-wide text-balance';

/**
 * The full-screen song slide — the lyric lines only, sized to fill the screen, at one size for every slide
 * of the song (no jump between a two-line and a three-line slide). Shared by the projector and the console.
 */
export const SongFullScreen: React.FC<SongFullScreenProps> = ({ verse, minPx = 12 }) => {
  const lines = songScreenLines(verse);
  const { boxRef, ceilingPx } = useSongCeiling<HTMLDivElement>({
    slides: verse.songSlides,
    textClass: FULL_TEXT_CLASS,
    lineClass: fullLineClass,
    maxRatio: 0.2,
    minPx
  });
  return (
    <div className="w-full h-full px-[6%] py-[7%]">
      <div ref={boxRef} className="relative w-full h-full">
        <FitArea fitKey={lines.join('|')} maxRatio={0.2} maxPx={ceilingPx} minPx={minPx} className={FULL_TEXT_CLASS}>
          {lines.map((line, i) => (
            <p key={i} className={fullLineClass()}>
              {line}
            </p>
          ))}
        </FitArea>
      </div>
    </div>
  );
};

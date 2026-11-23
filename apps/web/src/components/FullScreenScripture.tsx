import React from 'react';
import { VerseItem } from '../data/sampleData';
import { useFitText } from '../hooks/useFitText';

interface FullScreenScriptureProps {
  verse: VerseItem;
  accentColor: string;
}

// Full-screen projector scripture slide. Reference and verse are sized in em relative to the
// verse text, and the whole block is scaled to the largest size that fits the screen.
export const FullScreenScripture: React.FC<FullScreenScriptureProps> = ({ verse, accentColor }) => {
  const text = (verse.text || '').trim();
  const reference = `${verse.book} ${verse.chapter}:${verse.verse}${
    verse.endVerse && verse.endVerse > verse.verse ? `-${verse.endVerse}` : ''
  }`;

  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLDivElement>(`${reference}|${text}`, {
    maxRatio: 0.11,
    minPx: 20,
    fillRatio: 0.9
  });

  return (
    <div ref={boxRef} className="w-full h-full flex items-center justify-center overflow-hidden">
      <div ref={textRef} className="w-full flex flex-col items-center gap-[0.45em] text-center">
        <h1 className="text-[1.3em] font-bold tracking-wide leading-tight drop-shadow-2xl" style={{ color: accentColor }}>
          {reference}{' '}
          <span className="text-[0.45em] font-sans font-normal opacity-80 text-slate-300">— {verse.translation}</span>
        </h1>

        <p className="w-full text-slate-100 font-medium leading-snug text-balance drop-shadow-2xl">
          <sup className="text-[0.5em] text-amber-400 font-bold mr-[0.3em]">{verse.verse}</sup>
          {text}
        </p>
      </div>
    </div>
  );
};

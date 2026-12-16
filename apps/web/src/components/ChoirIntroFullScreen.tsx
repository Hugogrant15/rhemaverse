import React from 'react';
import { ChoirIntro } from '../data/sampleData';
import { FitArea } from './ribbon/FitArea';

interface ChoirIntroFullScreenProps {
  intro: ChoirIntro;
  minPx?: number;
}

const CHOIR_EMBLEM_SRC = '/image/for%20loveworld%20singers.png';
const FANCY_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const REGAL_SERIF = "'Cinzel', Georgia, serif";

/** Full-screen choir ministering intro slide (shared by Projector and console ScreenMonitor). */
export const ChoirIntroFullScreen: React.FC<ChoirIntroFullScreenProps> = ({ intro, minPx = 10 }) => {
  const label = (intro.label || 'MINISTERING').trim().toUpperCase();
  const name = (intro.name || 'LoveWorld Singers').trim();
  const songTitle = (intro.songTitle || '').trim();

  return (
    <div className="w-full h-full px-[6%] py-[5%] flex flex-col items-center justify-center gap-[3%] text-center">
      <div className="shrink-0 flex items-center justify-center" style={{ height: '42%', aspectRatio: '1 / 1' }}>
        <img
          src={CHOIR_EMBLEM_SRC}
          alt="LoveWorld Singers — Christ Embassy Central Church 1"
          className="w-full h-full object-contain"
        />
      </div>
      <div className="w-full flex-1 min-h-0">
        <FitArea
          fitKey={`${label}|${name}|${songTitle}`}
          maxRatio={0.28}
          minPx={minPx}
          className="leading-tight space-y-[0.18em] drop-shadow-lg"
        >
          <p className="text-[0.42em] font-black uppercase tracking-[0.22em] text-amber-300" style={{ fontFamily: REGAL_SERIF }}>
            {label}
          </p>
          <p className="font-black italic tracking-[0.02em] text-white px-[0.15em]" style={{ fontFamily: FANCY_SERIF }}>
            {name}
          </p>
          {songTitle && (
            <p className="text-[0.58em] font-bold italic tracking-[0.03em] text-amber-200 px-[0.15em]" style={{ fontFamily: FANCY_SERIF }}>
              “{songTitle}”
            </p>
          )}
        </FitArea>
      </div>
    </div>
  );
};

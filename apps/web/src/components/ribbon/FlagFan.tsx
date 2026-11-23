import React from 'react';

// Flags of the nations, left to right across the fan, Nigeria in the centre. Artwork: flag-icons (MIT),
// kept in public/flags so it works with no internet. To change the countries, change this list
// (two-letter country codes) and add the matching file to public/flags.
const FLAGS = ['au', 'in', 'br', 'ca', 'us', 'de', 'ng', 'fr', 'gb', 'cm', 'ke', 'za', 'gh'];
const GOLD = 'linear-gradient(180deg, #fff3b0 0%, #f5c542 35%, #b8860b 100%)';

// The plate's left end is a bend: close to an arc of a circle whose centre lies below the plate. The poles
// start at that centre, so each one comes out of the bend square to it. Sizes are in % of the fan's box
// (34% of the plate wide, the plate's full height), worked out from the plate drawing (1000 × 240).
const CENTRE = { left: '88.2%', bottom: '-37.5%' };
const BEND_RADIUS = 127; // % of the box height from the centre to the bend
const FROM_DEG = -66; // first pole, degrees from upright (leaning left)
const TO_DEG = -18; // last pole
const BOX_TOP = 122; // % of the box height from the centre up to the top of the box (flags must stay under it)

/**
 * A fan of national flags on poles, rising out of the bend at the left end of the offering plate.
 * The part of each pole behind the plate is hidden by the plate's clip (see GivingPlate).
 */
export const FlagFan: React.FC = () => {
  const last = FLAGS.length - 1;
  const mid = last / 2;
  return (
    <div className="relative w-full h-full" aria-hidden="true">
      {FLAGS.map((code, i) => {
        const angle = FROM_DEG + ((TO_DEG - FROM_DEG) * i) / last;
        // As long as the top of the box allows; every other pole shorter, so the flags overlap like a bouquet
        const tallest = Math.min(BEND_RADIUS + 34, BOX_TOP / Math.cos((angle * Math.PI) / 180));
        const pole = i % 2 === 0 ? tallest : Math.max(BEND_RADIUS + 9, tallest - 13);
        return (
          <div
            key={code}
            className="absolute w-0"
            style={{ ...CENTRE, height: `${pole}%`, transform: `rotate(${angle}deg)`, transformOrigin: 'bottom center', zIndex: 20 - Math.round(Math.abs(i - mid)) + (i % 2 === 0 ? 0 : 10) }}
          >
            <div className="absolute bottom-0 left-0 h-full -translate-x-1/2 rounded-full" style={{ width: '0.6cqh', minWidth: 1, background: GOLD }} />
            <img
              src={`/flags/${code}.svg`}
              alt=""
              className="absolute top-0 left-0 block max-w-none"
              style={{ width: '20cqh', aspectRatio: '4 / 3', objectFit: 'cover', boxShadow: '0 0.3cqh 0.9cqh rgba(0,0,0,0.55)', outline: '0.2cqh solid rgba(255,255,255,0.35)' }}
            />
          </div>
        );
      })}
    </div>
  );
};

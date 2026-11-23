import { SlideTemplate, VerseItem } from '../data/sampleData';

/**
 * How the strip (30% / 35%) is painted. With the "Church defaults" look each kind of content has its own
 * strip, taken from the church's own screens: songs the purple → blue band with gold lines, announcements /
 * offering / Rhapsody / timer the blue → purple band, scripture the blue band. Any other look paints every
 * strip the same way, so the operator can switch at any time and switch back to the defaults.
 */

export const CHURCH_DEFAULTS_ID = 'church-defaults';

export type StripKind = 'song' | 'notice' | 'scripture';

export interface StripLook {
  background: string;
  /** A photo look: the picture behind the strip, lightly darkened so the words stay readable */
  image?: string;
  overlay?: string;
  rim: string;
  rimGlow: string;
  /** Rim thickness on the screens, in px (the console's small monitors scale it down) */
  rimPx: number;
}

export const GOLD_RIM = 'linear-gradient(90deg, #e8a20c 0%, #fbbf24 15%, #fde68a 50%, #fbbf24 85%, #e8a20c 100%)';
const GOLD_GLOW = '0 0 15px rgba(245, 158, 11, 0.6)';
const LIGHT_RIM = 'linear-gradient(90deg, rgba(191,219,254,0.45) 0%, rgba(238,242,255,0.85) 50%, rgba(191,219,254,0.45) 100%)';
const LIGHT_GLOW = '0 0 10px rgba(165, 180, 252, 0.45)';
const SHADE = 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.22) 100%)';

const CHURCH_STRIPS: Record<StripKind, StripLook> = {
  // Screenshot 1: the song strip as it is now
  song: {
    background: `linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.26) 100%), linear-gradient(90deg, #741d84 0%, #671b8a 22%, #5a2093 45%, #43278f 68%, #233f98 88%, #174aa0 100%)`,
    rim: GOLD_RIM,
    rimGlow: GOLD_GLOW,
    rimPx: 7
  },
  // Screenshot 2: the offering strip — royal blue on the left turning purple on the right
  notice: {
    background: `${SHADE}, linear-gradient(90deg, #2228bf 0%, #3227c0 28%, #5523bd 58%, #7a1fba 82%, #921db4 100%)`,
    rim: LIGHT_RIM,
    rimGlow: LIGHT_GLOW,
    rimPx: 3
  },
  // Screenshot 3: the scripture strip — a deep royal blue, a touch of violet at the right
  scripture: {
    background: `${SHADE}, linear-gradient(90deg, #1b2bb3 0%, #2131ba 40%, #2c2fb8 70%, #3d2aab 100%)`,
    rim: LIGHT_RIM,
    rimGlow: LIGHT_GLOW,
    rimPx: 3
  }
};

export function stripKindOf(verse: VerseItem): StripKind {
  if (verse.isSong) return 'song';
  if (verse.isAnnouncement || verse.isGiving || verse.givingAccount || verse.isRhapsody || verse.isTimer || verse.isPledgeTracker) return 'notice';
  return 'scripture';
}

const accentRim = (accent: string) => `linear-gradient(90deg, ${accent}99 0%, ${accent} 50%, ${accent}99 100%)`;

/** The strip's paint for this look and this kind of content. */
export function stripLook(template: SlideTemplate | undefined, kind: StripKind): StripLook {
  if (!template || template.id === CHURCH_DEFAULTS_ID) return CHURCH_STRIPS[kind];
  if (template.strip) {
    return { background: template.strip, rim: template.stripRim ?? GOLD_RIM, rimGlow: GOLD_GLOW, rimPx: 6 };
  }
  if (template.backgroundImage) {
    return {
      background: template.backgroundStyle,
      image: template.backgroundImage,
      // Light enough to see which picture it is; the words keep their dark shadow on top
      overlay: 'linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.48) 100%)',
      rim: accentRim(template.accentColor),
      rimGlow: `0 0 12px ${template.accentColor}80`,
      rimPx: 4
    };
  }
  return { background: template.backgroundStyle, rim: accentRim(template.accentColor), rimGlow: `0 0 12px ${template.accentColor}80`, rimPx: 4 };
}

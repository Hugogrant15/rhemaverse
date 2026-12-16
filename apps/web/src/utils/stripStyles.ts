import { SlideTemplate, VerseItem } from '../data/sampleData';

/**
 * How the strip (30% / 35%) is painted. With the "Church defaults" look each kind of content has its own
 * strip, taken from the church's own screens: songs the purple → blue band with gold lines, announcements /
 * offering / Rhapsody / timer the blue → purple band, scripture the blue band. Any other look paints every
 * strip the same way, so the operator can switch at any time and switch back to the defaults.
 */

export const CHURCH_DEFAULTS_ID = 'church-defaults';

export type StripKind = 'song' | 'notice' | 'scripture' | 'prayer' | 'rhapsody';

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

// Beveled 3D metallic gold bar: champagne highlight on top, rich gold center, warm bronze bottom edge
export const GOLD_RIM =
  'linear-gradient(180deg, #fef9c3 0%, #fde047 22%, #f59e0b 58%, #b45309 88%, #78350f 100%)';
const GOLD_GLOW = '0 0 16px rgba(245, 158, 11, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.6)';
const WHITE_RIM = 'linear-gradient(90deg, #e2e8f0 0%, #ffffff 50%, #e2e8f0 100%)';
const WHITE_GLOW = '0 0 8px rgba(255, 255, 255, 0.45)';
const BLUE_PURPLE_SWEEP = 'linear-gradient(112deg, #0b1ec4 0%, #1426d4 46%, #5f1ec9 76%, #9c1ec6 100%)';
const SHADE = 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.22) 100%)';

const CHURCH_STRIPS: Record<StripKind, StripLook> = {
  // Screenshot 1: the song strip — purple → blue band with 10px beveled gold lines
  song: {
    background: `linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.26) 100%), linear-gradient(90deg, #741d84 0%, #671b8a 22%, #5a2093 45%, #43278f 68%, #233f98 88%, #174aa0 100%)`,
    rim: GOLD_RIM,
    rimGlow: GOLD_GLOW,
    rimPx: 10
  },
  // Announcements & notices — blue-dominant Royal Blue → Purple sweep with crisp white borders
  notice: {
    background: BLUE_PURPLE_SWEEP,
    rim: WHITE_RIM,
    rimGlow: WHITE_GLOW,
    rimPx: 4
  },
  // Opening Prayer — exact blue-dominant Royal Blue → Purple sweep with crisp white borders
  prayer: {
    background: BLUE_PURPLE_SWEEP,
    rim: WHITE_RIM,
    rimGlow: WHITE_GLOW,
    rimPx: 4
  },
  // Rhapsody of Realities — blue-dominant Royal Blue → Purple sweep with crisp white borders (no emblem)
  rhapsody: {
    background: BLUE_PURPLE_SWEEP,
    rim: WHITE_RIM,
    rimGlow: WHITE_GLOW,
    rimPx: 4
  },
  // Screenshot 3: the scripture strip — deep royal blue with 10px beveled gold lines
  scripture: {
    background: `${SHADE}, linear-gradient(90deg, #1b2bb3 0%, #2131ba 40%, #2c2fb8 70%, #3d2aab 100%)`,
    rim: GOLD_RIM,
    rimGlow: GOLD_GLOW,
    rimPx: 10
  }
};

export function stripKindOf(verse: VerseItem): StripKind {
  if (verse.isSong) return 'song';
  if (verse.isPrayerPoint) return 'prayer';
  if (verse.isRhapsody) return 'rhapsody';
  if (verse.isAnnouncement || verse.isGiving || verse.givingAccount || verse.isTimer || verse.isPledgeTracker) return 'notice';
  return 'scripture';
}

const GOLD_ACCENTS = new Set(['#fde047', '#fbbf24', '#f6c453', '#eab308']);
const beveledAccentRim = (accent: string) =>
  `linear-gradient(180deg, #ffffffcc 0%, ${accent} 32%, ${accent}cc 72%, rgba(0,0,0,0.45) 100%)`;

function rimForTemplate(template: SlideTemplate): { rim: string; rimGlow: string } {
  if (GOLD_ACCENTS.has(template.accentColor.toLowerCase())) {
    return { rim: GOLD_RIM, rimGlow: GOLD_GLOW };
  }
  return {
    rim: beveledAccentRim(template.accentColor),
    rimGlow: `0 0 12px ${template.accentColor}80, inset 0 1px 0 rgba(255, 255, 255, 0.45)`
  };
}

/** The strip's paint for this look and this kind of content. */
export function stripLook(template: SlideTemplate | undefined, kind: StripKind): StripLook {
  if (!template || template.id === CHURCH_DEFAULTS_ID) return CHURCH_STRIPS[kind];
  if (template.id === 'song-ndi') {
    return {
      background: template.backgroundStyle,
      rim: beveledAccentRim(template.accentColor),
      rimGlow: `0 0 10px ${template.accentColor}60`,
      rimPx: 3
    };
  }
  const { rim, rimGlow } = rimForTemplate(template);
  if (template.strip) {
    return { background: template.strip, rim, rimGlow, rimPx: 10 };
  }
  if (template.backgroundImage) {
    return {
      background: template.backgroundStyle,
      image: template.backgroundImage,
      // Light enough to see which picture it is; the words keep their dark shadow on top
      overlay: 'linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.48) 100%)',
      rim,
      rimGlow,
      rimPx: 10
    };
  }
  return { background: template.backgroundStyle, rim, rimGlow, rimPx: 10 };
}

/**
 * Full-screen backdrop synced with the Ribbon look so Full Screen and Ribbon never clash in color:
 * - Announcements, Opening Prayer, and Rhapsody always keep the blue-dominant Royal Blue → Purple sweep.
 * - On "Church defaults", Songs and Scripture match their strip colors.
 * - On any other template, Songs/Scripture/Choir use the active template's backgroundStyle or photo.
 */
export function fullScreenBackdrop(
  template: SlideTemplate,
  verse: VerseItem | null | undefined
): { background: string; useTemplateImage: boolean } {
  if (verse?.isAnnouncement || verse?.isPrayerPoint || verse?.isRhapsody) {
    return { background: CHURCH_STRIPS[stripKindOf(verse)].background, useTemplateImage: false };
  }
  if (template.id === CHURCH_DEFAULTS_ID && verse) {
    return { background: CHURCH_STRIPS[stripKindOf(verse)].background, useTemplateImage: false };
  }
  return { background: template.backgroundStyle, useTemplateImage: Boolean(template.backgroundImage) };
}

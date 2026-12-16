import { AnnouncementItem } from './sampleAnnouncements';
import { RhapsodySlideItem } from './sampleRhapsody';
import { PrayerPointItem } from './samplePrayerPoints';
export type { AnnouncementItem, RhapsodySlideItem, PrayerPointItem };

export interface GivingAccount {
  id: string;
  /** Older accounts only: a label shown on top before the account name took that place */
  purpose?: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  bankName2?: string;
  accountNumber2?: string;
  accountName2?: string;
  /** The plate's title tab (default: "TO GIVE USING BANK TRANSFER (NAIRA)") */
  title?: string;
  /**
   * Bank transfer (default) or Espees, LoveWorld's digital currency: givers enter the ministry's Espees code
   * in the Espees app. For Espees, accountNumber holds the code and bankName is always ESPEES_BANK_LABEL.
   */
  kind?: 'bank' | 'espees';
  /** How it shows in Ribbon mode: the broadcast plate (default) or the older full-width band */
  style?: 'plate' | 'band';
}

export interface PledgeEntry {
  id: string;
  amount: number;
  donorName?: string;
  timestamp: number;
  timeFormatted: string;
}

export interface PledgeCampaign {
  id: string;
  title: string;
  targetAmount: number;
  currency: string;
  mode: 'countdown' | 'progress'; // 'countdown' = balance to zero, 'progress' = raised towards target
  pledges: PledgeEntry[];
  /** Show the giver's name with a new pledge on screen (off by default: some givers prefer not to be named) */
  showNames?: boolean;
}

export const DEFAULT_PLEDGE_CAMPAIGN: PledgeCampaign = {
  id: 'campaign-1',
  title: 'CHURCH BUILDING & EXPANSION SEED',
  targetAmount: 300000000,
  currency: '₦',
  mode: 'countdown',
  pledges: [
    { id: 'p-1', amount: 50000000, donorName: 'Anonymous Partner', timestamp: Date.now() - 120000, timeFormatted: '10:15 AM' },
    { id: 'p-2', amount: 20000000, donorName: 'Elder Okon', timestamp: Date.now() - 90000, timeFormatted: '10:18 AM' },
    { id: 'p-3', amount: 10000000, donorName: 'Deaconess Grace', timestamp: Date.now() - 60000, timeFormatted: '10:20 AM' },
  ]
};

export interface ChoirIntro {
  label?: string;
  name: string;
  songTitle?: string;
}

export interface VerseItem {
  /** Set when this is a KJV stand-in because the translation asked for couldn't be served */
  fallbackFor?: string;
  isAnnouncement?: boolean;
  announcement?: AnnouncementItem;
  isPrayerPoint?: boolean;
  prayerPoint?: PrayerPointItem;
  isGiving?: boolean;
  givingAccount?: GivingAccount;
  isChoirIntro?: boolean;
  choirIntro?: ChoirIntro;
  isSong?: boolean;
  songLines?: string[];
  /** Song slides only: every slide of the song, so each slide is drawn at one size for the whole song */
  songSlides?: string[][];
  isTimer?: boolean;
  isPledgeTracker?: boolean;
  pledgeCampaign?: PledgeCampaign;
  /** Quick Recall: when this scripture was last on the screens (ms) */
  shownAt?: number;
  /** In Preview: go live as the strip or full screen (set by "Preview Strip / Full screen"; otherwise unchanged) */
  goLiveAs?: 'full' | 'lower-third';
  isRhapsody?: boolean;
  rhapsodySlide?: RhapsodySlideItem;
  id: string;
  book: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  translation: string;
  text: string;
  confidence?: number;
}

export interface SlideTemplate {
  id: string;
  name: string;
  category: 'custom' | 'worship' | 'scripture' | 'timer' | 'broadcast';
  backgroundStyle: string;
  backgroundImage?: string;
  fontFamily: string;
  accentColor: string;
  isLowerThird?: boolean;
  /** The strip (30% / 35%) under this look, when it is not the picture or the full-screen background */
  strip?: string;
  stripRim?: string;
  badge?: string;
}

export const SAMPLE_VERSES: VerseItem[] = [
  {
    id: 'john-3-16-kjv',
    book: 'John',
    chapter: 3,
    verse: 16,
    translation: 'KJV',
    confidence: 100,
    text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.'
  },
  {
    id: 'joshua-24-15-kjv',
    book: 'Joshua',
    chapter: 24,
    verse: 15,
    translation: 'KJV',
    confidence: 100,
    text: 'And if it seem evil unto you to serve the LORD, choose you this day whom ye will serve; whether the gods which your fathers served that were on the other side of the flood, or the gods of the Amorites, in whose land ye dwell: but as for me and my house, we will serve the LORD.'
  },
  {
    id: 'acts-16-11-bsb',
    book: 'Acts',
    chapter: 16,
    verse: 11,
    translation: 'BSB',
    confidence: 91,
    text: 'We sailed from Troas straight to Samothrace, and the following day on to Neapolis.'
  },
  {
    id: 'romans-8-28-amp',
    book: 'Romans',
    chapter: 8,
    verse: 28,
    translation: 'AMP',
    confidence: 96,
    text: 'And we know [with great confidence] that God [who is deeply concerned about us] causes all things to work together as a plan for good for those who love God, to those who are called according to His plan and purpose.'
  },
  {
    id: 'psalm-23-1-kjv',
    book: 'Psalms',
    chapter: 23,
    verse: 1,
    translation: 'KJV',
    confidence: 95,
    text: 'The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters.'
  },
  {
    id: 'philippians-4-13-nlt',
    book: 'Philippians',
    chapter: 4,
    verse: 13,
    translation: 'NLT',
    confidence: 94,
    text: 'For I can do everything through Christ, who gives me strength.'
  }
];

export const SAMPLE_TEMPLATES: SlideTemplate[] = [
  {
    // Each kind of content keeps the church's own strip (songs, notices, scripture); full screen is the night sky
    id: 'church-defaults',
    name: 'Church defaults',
    category: 'broadcast',
    backgroundImage: '/backdrops/night_sky_stars.jpg',
    backgroundStyle: 'radial-gradient(ellipse at bottom, #1b2735 0%, #090a0f 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#fde047',
    badge: 'DEFAULT'
  },
  {
    id: 'royal-praise',
    name: 'Royal Praise',
    category: 'worship',
    backgroundStyle: 'radial-gradient(ellipse at 50% 40%, #5a2093 0%, #3a1670 45%, #120a33 100%)',
    strip: 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.26) 100%), linear-gradient(90deg, #741d84 0%, #5a2093 45%, #233f98 88%, #174aa0 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#fde047',
    badge: 'PRAISE'
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    category: 'worship',
    backgroundStyle: 'radial-gradient(ellipse 70% 55% at 50% 100%, rgba(251,191,36,0.30) 0%, rgba(251,191,36,0) 70%), radial-gradient(ellipse at 50% 30%, #18224a 0%, #070a18 100%)',
    strip: 'radial-gradient(ellipse 60% 140% at 50% 120%, rgba(251,191,36,0.28) 0%, rgba(251,191,36,0) 70%), linear-gradient(90deg, #0a0f24 0%, #121a3a 50%, #0a0f24 100%)',
    stripRim: 'linear-gradient(90deg, #b7791f 0%, #f6c453 50%, #b7791f 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#f6c453',
    badge: 'GOLD'
  },
  {
    id: 'crimson-glory',
    name: 'Crimson Glory',
    category: 'worship',
    backgroundStyle: 'radial-gradient(ellipse at 50% 40%, #7c1636 0%, #4a0c21 50%, #16040a 100%)',
    strip: 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.25) 100%), linear-gradient(90deg, #3d0a1a 0%, #6e1230 45%, #7c1636 55%, #3d0a1a 100%)',
    stripRim: 'linear-gradient(90deg, #c08a1e 0%, #f6c453 50%, #c08a1e 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#f6c453',
    badge: 'CRIMSON'
  },
  {
    id: 'starry-night-sky',
    name: 'Night Sky & Stars',
    category: 'worship',
    backgroundImage: '/backdrops/night_sky_stars.jpg',
    backgroundStyle: 'radial-gradient(ellipse at bottom, #1b2735 0%, #090a0f 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#fde047',
    badge: 'STARS'
  },
  {
    id: 'cosmic-gold-nebula',
    name: 'Cosmic Stardust',
    category: 'worship',
    backgroundImage: '/backdrops/cosmic_gold_nebula.jpg',
    backgroundStyle: 'radial-gradient(circle, #0f172a 0%, #020617 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#fbbf24',
    badge: 'COSMIC'
  },
  {
    id: 'royal-aurora-worship',
    name: 'Royal Aurora',
    category: 'worship',
    backgroundImage: '/backdrops/royal_aurora_worship.jpg',
    backgroundStyle: 'radial-gradient(circle at 50% 50%, #2e1065 0%, #030712 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#e879f9',
    badge: 'AURORA'
  },
  {
    id: 'loveworld-ribbon',
    name: 'LoveWorld Live',
    category: 'broadcast',
    backgroundStyle: 'linear-gradient(90deg, #9d174d 0%, #86198f 30%, #581c87 70%, #1e1b4b 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#fde047',
    isLowerThird: true,
    badge: 'LOWER 3RD'
  },
  {
    id: 'easter-lower',
    name: 'Studio Glass Lower',
    category: 'broadcast',
    backgroundStyle: 'linear-gradient(90deg, rgba(15,23,42,0.92) 0%, rgba(30,41,59,0.95) 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#38bdf8',
    isLowerThird: true,
    badge: 'LOWER 3RD'
  },
  {
    id: 'song-ndi',
    name: 'Transparent OBS / NDI',
    category: 'broadcast',
    backgroundStyle: 'rgba(0,0,0,0)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#38bdf8',
    isLowerThird: true,
    badge: 'ALPHA'
  }
];

export const INITIAL_TRANSCRIPT = [
  { id: '1', timestamp: '20:53:15', text: 'Why are you telling the Holy Ghost to help you?' },
  { id: '2', timestamp: '20:53:15', text: 'You delete the number of everybody that triggers it.' },
  { id: '3', timestamp: '20:53:15', text: 'And so for 3 months, if you need to cry in the room, you cry.' },
  { id: '4', timestamp: '20:53:15', text: "It's called suffering in the flesh." },
  { id: '5', timestamp: '20:53:15', text: 'So when the Holy Ghost comes to mortify the flesh, but while you are waiting for the Spirit, you are suffering in the flesh.' },
  { id: '6', timestamp: '20:53:15', text: 'So in this kingdom, we burn bridges.' },
  { id: '7', timestamp: '20:53:15', text: 'If those bridges lead to sin.' },
  { id: '8', timestamp: '20:54:13', text: 'We are moth and rot cannot go to destroy, and we are teeth cannot go to steal.' }
];

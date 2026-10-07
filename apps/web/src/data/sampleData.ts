import { AnnouncementItem } from './sampleAnnouncements';
export type { AnnouncementItem };

export interface GivingAccount {
  id: string;
  purpose: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  bankName2?: string;
  accountNumber2?: string;
  accountName2?: string;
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

export interface VerseItem {
  isAnnouncement?: boolean;
  announcement?: AnnouncementItem;
  isGiving?: boolean;
  givingAccount?: GivingAccount;
  isSong?: boolean;
  songLines?: string[];
  isTimer?: boolean;
  timerTitle?: string;
  isPledgeTracker?: boolean;
  pledgeCampaign?: PledgeCampaign;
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
    id: 'acts-16-11-niv',
    book: 'Acts',
    chapter: 16,
    verse: 11,
    translation: 'NIV',
    confidence: 91,
    text: 'From Troas we put out to sea and sailed straight for Samothrace, and the next day on to Neapolis.'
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
    id: 'golden-divine-rays',
    name: 'Divine Glory Rays',
    category: 'broadcast',
    backgroundImage: '/backdrops/golden_divine_rays.jpg',
    backgroundStyle: 'linear-gradient(135deg, #451a03 0%, #1c1917 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#fef08a',
    badge: 'DIVINE'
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
    id: 'sanctuary-golden-bokeh',
    name: 'Sanctuary Cathedral',
    category: 'broadcast',
    backgroundImage: '/backdrops/sanctuary_golden_bokeh.jpg',
    backgroundStyle: 'radial-gradient(ellipse at center, #1e1b4b 0%, #020617 100%)',
    fontFamily: 'Outfit, Inter, sans-serif',
    accentColor: '#f59e0b',
    badge: 'SANCTUARY'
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

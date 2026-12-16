export interface CoverItem {
  id: string;
  title: string;
  category: 'welcome' | 'event' | 'communion' | 'prayer' | 'giving' | 'custom';
  url: string;
  description?: string;
  isCustom?: boolean;
}

export const SAMPLE_CHURCH_COVERS: CoverItem[] = [
  {
    id: 'cover-welcome-sunday',
    title: 'WELCOME TO CHURCH · SUNDAY CELEBRATION SERVICE',
    category: 'welcome',
    url: 'https://images.unsplash.com/photo-1544427920-c49ccfb85579?auto=format&fit=crop&w=1920&h=1080&q=80',
    description: 'Majestic auditorium welcome banner for pre-service & fellowship intervals'
  },
  {
    id: 'cover-healing-streams',
    title: 'HEALING STREAMS LIVE HEALING SERVICES PROMO FLIER',
    category: 'event',
    url: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=1920&h=1080&q=80',
    description: 'Global Healing Streams campaign flier with Pastor Chris'
  },
  {
    id: 'cover-communion-service',
    title: 'MIDWEEK COMMUNION & WORD FELLOWSHIP',
    category: 'communion',
    url: 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?auto=format&fit=crop&w=1920&h=1080&q=80',
    description: 'Midweek communion and worship fellowship banner'
  },
  {
    id: 'cover-praise-night',
    title: 'PRAISE NIGHT & WORSHIP CELEBRATION',
    category: 'prayer',
    url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1920&h=1080&q=80',
    description: 'Praise night, prayer and worship celebration flier'
  },
  {
    id: 'cover-giving-tithes',
    title: 'TITHES, OFFERING & THANKSGIVING SEED CELEBRATION',
    category: 'giving',
    url: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1920&h=1080&q=80',
    description: 'Offering collection & thanksgiving blessing cover'
  }
];

export type CoverBackdrop = 'blur' | 'black' | 'church';

export interface CoverTransform {
  /** Uniform zoom multiplier (1 = 100%, range 0.5 – 2.5) */
  zoom: number;
  /** Independent horizontal width scale (1 = 100%, range 0.5 – 2.0) to widen left/right edges */
  scaleX?: number;
  /** Independent vertical height scale (1 = 100%, range 0.5 – 2.0) to expand top/bottom edges */
  scaleY?: number;
  /** Horizontal pan offset in % (-50 to +50) */
  offsetX: number;
  /** Vertical pan offset in % (-50 to +50) */
  offsetY: number;
  /** Stretch image to fill exact 16:9 edges without cropping */
  stretch?: boolean;
  /** Backdrop shown behind edges when zoomed out or letterboxed */
  backdrop?: CoverBackdrop;
}

export const DEFAULT_COVER_TRANSFORM: CoverTransform = {
  zoom: 1,
  scaleX: 1,
  scaleY: 1,
  offsetX: 0,
  offsetY: 0,
  stretch: false,
  backdrop: 'blur'
};

export interface ActiveCoverState {
  id: string;
  title: string;
  url: string;
  isOnAir: boolean;
  category?: 'welcome' | 'event' | 'communion' | 'prayer' | 'giving' | 'custom' | string;
  fitMode?: CoverFitMode;
  transform?: CoverTransform;
}

// 'cover' = fills the screen edge-to-edge (crops); 'contain' = whole flier + blurred fill; 'auto' = picks per image
export type CoverFitMode = 'auto' | 'cover' | 'contain';

export const DEFAULT_ACTIVE_COVER: ActiveCoverState = {
  id: 'cover-welcome-sunday',
  title: 'WELCOME TO CHURCH · SUNDAY CELEBRATION SERVICE',
  url: 'https://images.unsplash.com/photo-1544427920-c49ccfb85579?auto=format&fit=crop&w=1920&h=1080&q=80',
  isOnAir: false,
  category: 'welcome',
  fitMode: 'auto'
};

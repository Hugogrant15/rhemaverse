import type { CoverFitMode, CoverTransform } from './sampleCovers';

export interface VideoItem {
  id: string;
  title: string;
  category: 'promo' | 'announcement' | 'countdown' | 'motion_bg' | 'custom';
  url: string;
  durationFormatted?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
  description?: string;
  isLooping?: boolean;
}

export const SAMPLE_CHURCH_VIDEOS: VideoItem[] = [
  {
    id: 'vid-healing-streams',
    title: 'HEALING STREAMS LIVE HEALING SERVICES PROMO',
    category: 'promo',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    durationFormatted: '00:15',
    durationSeconds: 15,
    description: 'Global Healing Streams campaign promo video with Pastor Chris',
    isLooping: false
  },
  {
    id: 'vid-midweek-teaser',
    title: 'MIDWEEK COMMUNION & WORSHIP SERVICE TEASER',
    category: 'announcement',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    durationFormatted: '00:45',
    durationSeconds: 45,
    description: 'Weekly communion service announcement video broadcast',
    isLooping: false
  },
  {
    id: 'vid-foundation-school',
    title: 'FOUNDATION SCHOOL GRADUATION COMMENCEMENT VIDEO',
    category: 'promo',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    durationFormatted: '01:15',
    durationSeconds: 75,
    description: '3rd Quarter graduation ceremony highlight video',
    isLooping: false
  },
  {
    id: 'vid-motion-celestial',
    title: 'CELESTIAL BLUE & GOLD WORSHIP MOTION LOOP',
    category: 'motion_bg',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    durationFormatted: 'LOOP',
    durationSeconds: 60,
    description: 'Dynamic motion background loop for worship & praise',
    isLooping: true
  }
];

export interface LivePlaybackState {
  videoId: string | null;
  videoUrl: string | null;
  title: string;
  category?: 'promo' | 'announcement' | 'countdown' | 'motion_bg' | 'custom' | string;
  fitMode?: CoverFitMode;
  transform?: CoverTransform;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number; // 0.0 to 1.0
  isMuted: boolean;
  isLoop: boolean;
  isOnAir: boolean; // projected full-screen on Projector output
  seekTrigger?: number; // Deliberate scrub/seek trigger timestamp to eliminate playback blinking
}

export const DEFAULT_PLAYBACK_STATE: LivePlaybackState = {
  videoId: null,
  videoUrl: null,
  title: '',
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1.0,
  isMuted: false,
  isLoop: false,
  isOnAir: false
};

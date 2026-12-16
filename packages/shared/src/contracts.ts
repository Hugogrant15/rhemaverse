
// Mirrors apps/web/src/data/translations.ts (the registry); NIV was retired in Oct 2026
export type TranslationCode = 'KJV' | 'BSB' | 'WEB' | 'ASV' | 'YLT' | 'NKJV' | 'NLT' | 'ESV' | 'AMP' | 'MSG' | 'NASB' | 'YOR' | 'IBO' | 'HAU';

export interface VerseItem {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  translation: TranslationCode;
  text: string;
  confidence?: number;
}

export interface SlideTemplate {
  id: string;
  name: string;
  category: 'custom' | 'worship' | 'scripture' | 'timer' | 'broadcast';
  backgroundType: 'gradient' | 'image' | 'video' | 'transparent';
  backgroundUrl?: string;
  gradientClass?: string;
  fontFamily: 'serif' | 'sans';
  fontColor: string;
  accentColor: string;
  isLowerThird?: boolean;
}

export interface AudioTranscriptSegment {
  id: string;
  timestamp: string;
  speakerTag: string;
  text: string;
  isFinal: boolean;
}

export interface LiveOutputState {
  isOnAir: boolean;
  activeVerse: VerseItem | null;
  activeTemplate: SlideTemplate;
  isTextCleared: boolean;
  isBlackout: boolean;
  activeLineIndex: number;
  latencyMs: number;
}

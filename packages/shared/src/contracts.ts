
export type TranslationCode = 'KJV' | 'NIV' | 'NLT' | 'AMP' | 'MSG' | 'NKJV' | 'ASV' | 'ESV';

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

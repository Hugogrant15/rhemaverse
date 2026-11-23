
import type { ActiveAudioState, MediaItem, MediaItemSettings, PlaylistState } from '../data/media';
import { publishState, subscribeState } from '../services/networkSync';
import { DEFAULT_TRANSITION, TransitionSettings, sanitizeTransition } from '../data/transitions';
import { useState, useEffect } from 'react';
import { SAMPLE_VERSES, SAMPLE_TEMPLATES, VerseItem, SlideTemplate, GivingAccount, PledgeCampaign, DEFAULT_PLEDGE_CAMPAIGN } from '../data/sampleData';
import { CanonicalBibleBook, isCanonicalBibleBook, normalizeBibleBook } from '../data/bibleMetadata';
import { LivePlaybackState, DEFAULT_PLAYBACK_STATE } from '../data/sampleVideos';
import { ActiveCoverState, DEFAULT_ACTIVE_COVER } from '../data/sampleCovers';
import { isPlausibleVerse } from '../utils/scriptureValidation';
import { supportedTranslationOr } from '../data/translations';
import { addToRecall, freshRecall, isRecallable } from '../utils/quickRecall';

const SYNC_CHANNEL = 'rhemaverse_sync';
const LOOKS_V2_FLAG = 'rhemaverse_looks_v2';

export type RibbonHeightMode = '30%' | '35%' | 'auto';

export type IngestChannel = 
  | 'manual_picker'
  | 'whisper_ai'
  | 'cloud_voice_ai'
  | 'remote_companion'
  | 'hotkey';

export interface DetectionAlert {
  id: string;
  channel: 'whisper_ai' | 'cloud_voice_ai';
  verse: string;
  confidence: number;
  timestamp: number;
}

export interface StudioState {
  activeVerse: VerseItem;
  stagedVerse?: VerseItem | null;
  activeTemplate: SlideTemplate;
  isOnAir: boolean;
  isTextCleared: boolean;
  isBlackout: boolean;
  isAutoLive: boolean;
  isContextEnabled: boolean;
  autoDismissSeconds: number;
  displayMode: 'full' | 'lower-third';
  ribbonHeight: RibbonHeightMode;
  givingAccounts: GivingAccount[];
  pledgeCampaign: PledgeCampaign;
  selectedTranslation: string;
  bibleNavigation: {
    book: CanonicalBibleBook;
    chapter: number;
    verse: number;
    translation: string;
  };
  hearingText: string;
  detectedAlert: DetectionAlert | null;
  latencyMs: number;
  theme: 'dark' | 'light';
  stageMessage: string | null;
  timerSeconds: number;
  timerRunning: boolean;
  timerTargetTimestamp?: number | null;
  /** Heading shown above the countdown on every screen; undefined = "SERVICE TIME", '' = no heading */
  timerTitle?: string;
  fontScale: number;
  serviceName: string;
  quickRecallList: VerseItem[];
  cameraEnabled: boolean;
  selectedCameraId: string;
  activeVideo: LivePlaybackState;
  /** Play on-air video sound through the operator console (each projector screen has its own switch) */
  consoleVideoSound?: boolean;
  activeCover?: ActiveCoverState;
  /** How every output changes between items (cut / fade / merge / wipe / stinger) */
  transition?: TransitionSettings;
  /** The zonal broadcast captured on the console; capturedAt changes on every new capture (null = none) */
  liveFeed?: { isOnAir: boolean; capturedAt: number | null; label: string };
  /** Media board: the item waiting in Preview (videos in it are pre-loaded on every screen) */
  mediaPreview?: MediaItem | null;
  /** Media board: per-item volume / loop / "when it ends" / flier fit */
  mediaSettings?: Record<string, MediaItemSettings>;
  /** An audio clip playing through the console (the screens don't change) */
  activeAudio?: ActiveAudioState | null;
  /** Fade to black (FTB): every screen fades to black with the transition's duration */
  ftb?: boolean;
  playlist?: PlaylistState;
  detectedTopic?: {
    topic: string;
    category?: string;
    summary?: string;
    primaryVerse: string;
    relatedVerses: string[];
  } | null;
}

export const DEFAULT_GIVING_ACCOUNTS: GivingAccount[] = [
  {
    id: 'give-1',
    bankName: 'PARALLEX BANK',
    accountNumber: '2030081814',
    accountName: 'TITHES, OFFERINGS, SPECIAL SEEDS, THANKSGIVING'
  },
  {
    id: 'give-2',
    bankName: 'Zenith Bank',
    accountNumber: '1012345678',
    accountName: 'Rhema Global Church',
    bankName2: 'GTBank',
    accountNumber2: '0123456789',
    accountName2: 'Rhema Global Church'
  },
  {
    id: 'give-3',
    bankName: 'Access Bank',
    accountNumber: '0098765432',
    accountName: 'Rhema Missions Worldwide'
  },
  {
    id: 'give-4',
    bankName: 'First Bank',
    accountNumber: '2034567890',
    accountName: 'Rhema Sanctuary Building Fund'
  },
  // Placeholder until the church's real Espees code is entered (Offering Accounts → Edit)
  {
    id: 'give-espees',
    kind: 'espees',
    bankName: 'ESPEES APP',
    accountNumber: 'CEXXXX',
    accountName: 'CHRIST EMBASSY CENTRAL CHURCH 1'
  }
];

const defaultState: StudioState = {
  activeVerse: SAMPLE_VERSES[0],
  stagedVerse: null,
  activeTemplate: SAMPLE_TEMPLATES[0], // Church defaults
  isOnAir: true,
  isTextCleared: false,
  isBlackout: false,
  isAutoLive: false,
  isContextEnabled: false,
  autoDismissSeconds: 0,
  displayMode: 'lower-third',
  ribbonHeight: '30%',
  givingAccounts: DEFAULT_GIVING_ACCOUNTS,
  pledgeCampaign: DEFAULT_PLEDGE_CAMPAIGN,
  selectedTranslation: 'KJV',
  bibleNavigation: {
    book: 'Genesis',
    chapter: 1,
    verse: 1,
    translation: 'KJV'
  },
  hearingText: '',
  detectedAlert: null,
  latencyMs: 4.15,
  theme: 'dark',
  stageMessage: null,
  timerSeconds: 300,
  timerRunning: false,
  timerTargetTimestamp: null,
  fontScale: 100,
  serviceName: 'Sunday Morning Service',
  quickRecallList: [],
  cameraEnabled: false,
  selectedCameraId: '',
  activeVideo: DEFAULT_PLAYBACK_STATE,
  activeCover: DEFAULT_ACTIVE_COVER,
  transition: DEFAULT_TRANSITION
};

// Only scripture slides carry a real Bible book. Timer, giving, pledge, Rhapsody, song and announcement
// slides reuse book/text for their own content and must not be "repaired" into a Bible verse on load —
// that used to turn a timer into John 3:16 on any projector opened or reloaded mid-countdown.
function isScriptureSlide(verse: VerseItem): boolean {
  return !(
    verse.isAnnouncement ||
    verse.isSong ||
    verse.isTimer ||
    verse.isGiving ||
    verse.givingAccount ||
    verse.isPledgeTracker ||
    verse.isRhapsody
  );
}

export function useStudioState() {
  const [state, setState] = useState<StudioState>(() => {
    try {
      const saved = localStorage.getItem('rhemaverse_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure template has latest properties
        let activeVerse = parsed.activeVerse || defaultState.activeVerse;
        if (activeVerse && activeVerse.text && isScriptureSlide(activeVerse)) {
          // If activeVerse claims to be a Bible verse, verify its book is a valid canonical Bible book —
          // and that its text really is scripture (a saved NIV verse may hold the publisher-dispute notice)
          if (!isCanonicalBibleBook(activeVerse.book) || !isPlausibleVerse(activeVerse.text)) {
            activeVerse = defaultState.activeVerse;
          } else {
            activeVerse = {
              ...activeVerse,
              book: normalizeBibleBook(activeVerse.book) || 'Genesis',
              text: activeVerse.text
                .replace(/([a-zA-Z]+)\d{3,5}\b/g, '$1')
                .replace(/\b\d{3,5}\b/g, '')
                .replace(/I saw:\s*Cald\..*$/i, '')
                .replace(/\s+([,.;:!?])/g, '$1')
                .trim()
            };
          }
        } else if (activeVerse?.isAnnouncement && activeVerse.announcement) {
          if (activeVerse.announcement.id === 'ann-1' && activeVerse.announcement.dateTime?.includes('Wednesday · 6:00 PM')) {
            activeVerse = {
              ...activeVerse,
              announcement: {
                ...activeVerse.announcement,
                dateTime: 'WEDNESDAY 26TH OCTOBER 2026, 6:00PM (GMT+1)'
              }
            };
          }
        }

        // Sanitize bibleNavigation: ensure it is ALWAYS a real Bible book
        let bibleNavigation = parsed.bibleNavigation;
        if (!bibleNavigation || !isCanonicalBibleBook(bibleNavigation.book)) {
          const fallbackBook = (activeVerse && !activeVerse.isSong && isCanonicalBibleBook(activeVerse.book))
            ? (normalizeBibleBook(activeVerse.book) || 'Genesis')
            : 'Genesis';
          bibleNavigation = {
            book: fallbackBook,
            chapter: (activeVerse && !activeVerse.isSong && activeVerse.chapter) || 1,
            verse: (activeVerse && !activeVerse.isSong && activeVerse.verse) || 1,
            translation: supportedTranslationOr(parsed.selectedTranslation)
          };
        } else {
          bibleNavigation = {
            ...bibleNavigation,
            book: normalizeBibleBook(bibleNavigation.book) || 'Genesis',
            translation: supportedTranslationOr(bibleNavigation.translation)
          };
        }

        // Saved slides from before the scripture check: drop any that aren't real scripture
        const keepIfReal = (v: VerseItem | null | undefined) =>
          v && isScriptureSlide(v) && v.text && !isPlausibleVerse(v.text) ? null : v ?? null;
        const stagedVerse = keepIfReal(parsed.stagedVerse);
        // Only this service's scriptures (older ones, and anything that isn't scripture, drop off)
        const quickRecallList = Array.isArray(parsed.quickRecallList)
          ? freshRecall((parsed.quickRecallList as VerseItem[]).filter((v) => keepIfReal(v) !== null))
          : defaultState.quickRecallList;

        // A removed look falls back to the first one (Church defaults). Night Sky was the old default, so it
        // moves to Church defaults once, when the per-kind strips arrived; picking it again later is kept.
        let savedLookId: string | undefined = parsed.activeTemplate?.id;
        // (the flag is set after start-up, below, as this may run twice)
        try {
          if (savedLookId === 'starry-night-sky' && localStorage.getItem(LOOKS_V2_FLAG) !== '1') savedLookId = undefined;
        } catch {
          // storage unavailable: nothing to migrate
        }
        const matchedTemplate = SAMPLE_TEMPLATES.find((t) => t.id === savedLookId) || SAMPLE_TEMPLATES[0];

        return {
          ...defaultState,
          ...parsed,
          pledgeCampaign: parsed.pledgeCampaign || defaultState.pledgeCampaign,
          activeVideo: parsed.activeVideo || defaultState.activeVideo,
          activeVerse,
          stagedVerse,
          quickRecallList,
          // A retired translation (the NIV) saved as the default becomes KJV
          selectedTranslation: supportedTranslationOr(parsed.selectedTranslation),
          activeTemplate: matchedTemplate,
          bibleNavigation,
          transition: sanitizeTransition(parsed.transition),
          detectedAlert: null,
          hearingText: ''
        };
      }
      return defaultState;
    } catch {
      return defaultState;
    }
  });

  // The one-time move from Night Sky to Church defaults (above) has happened
  useEffect(() => {
    try {
      localStorage.setItem(LOOKS_V2_FLAG, '1');
    } catch {
      // storage unavailable
    }
  }, []);

  // Keep <html> element class synchronized with current theme
  useEffect(() => {
    const isLight = state.theme === 'light';
    if (isLight) {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [state.theme]);

  // Updates from other windows on this computer and from other computers (services/networkSync.ts)
  useEffect(() => {
    const applyRemoteUpdate = (payload: Partial<StudioState>) => {
      setState((prev) => {
        const matched = payload.activeTemplate?.id
          ? SAMPLE_TEMPLATES.find((t) => t.id === payload.activeTemplate?.id) || payload.activeTemplate
          : prev.activeTemplate;
        return {
          ...prev,
          ...payload,
          activeTemplate: matched
        };
      });
    };
    return subscribeState((payload) => applyRemoteUpdate(payload as Partial<StudioState>));
  }, []);

  // Background ticker for live countdown timers (Anchored to wall-clock Date.now() to prevent double-stepping)
  useEffect(() => {
    if (!state.timerRunning) return;
    const interval = setInterval(() => {
      setState((prev) => {
        if (!prev.timerRunning) return prev;
        const target = prev.timerTargetTimestamp || (Date.now() + prev.timerSeconds * 1000);
        const nextSec = Math.max(0, Math.ceil((target - Date.now()) / 1000));

        // Exact second guard: prevent multi-instance double decrements within the same second
        if (nextSec === prev.timerSeconds) return prev;

        const next = {
          ...prev,
          timerSeconds: nextSec,
          timerRunning: nextSec > 0,
          timerTargetTimestamp: nextSec > 0 ? target : null
        };

        try {
          const channel = new BroadcastChannel(SYNC_CHANNEL);
          channel.postMessage({
            type: 'UPDATE_STATE',
            payload: {
              timerSeconds: nextSec,
              timerRunning: next.timerRunning,
              timerTargetTimestamp: next.timerTargetTimestamp
            }
          });
          channel.close();
        } catch {}

        return next;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [state.timerRunning]);

  const updateState = (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => {
    setState((prev) => {
      let next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };

      // Maintain timerTargetTimestamp consistency when running state or duration changes
      if (next.timerRunning) {
        if (!prev.timerRunning || next.timerSeconds !== prev.timerSeconds || !next.timerTargetTimestamp) {
          next.timerTargetTimestamp = Date.now() + next.timerSeconds * 1000;
        }
      } else {
        next.timerTargetTimestamp = null;
      }

      // Quick Recall: every scripture that goes on the screens, one card per passage, newest first
      if (isRecallable(next.activeVerse) && next.activeVerse.id !== prev.activeVerse?.id) {
        next = { ...next, quickRecallList: addToRecall(freshRecall(prev.quickRecallList), next.activeVerse) };
      }

      try {
        const { detectedAlert: _ignoredAlert, hearingText: _ignoredHearing, ...persisted } = next;
        localStorage.setItem('rhemaverse_state', JSON.stringify({ ...persisted, detectedAlert: null, hearingText: '' }));

        // Every other window here (instant) and every screen on the church network
        publishState(next as unknown as Record<string, unknown>);
      } catch (err) {
        console.error('Sync error:', err);
      }
      return next;
    });
  };

  return { state, updateState };
}

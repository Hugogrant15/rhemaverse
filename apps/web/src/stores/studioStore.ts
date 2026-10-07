
import { useState, useEffect } from 'react';
import { SAMPLE_VERSES, SAMPLE_TEMPLATES, VerseItem, SlideTemplate, GivingAccount, PledgeCampaign, DEFAULT_PLEDGE_CAMPAIGN } from '../data/sampleData';
import { CanonicalBibleBook, isCanonicalBibleBook, normalizeBibleBook } from '../data/bibleMetadata';

const SYNC_CHANNEL = 'rhemaverse_sync';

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
  fontScale: number;
  serviceName: string;
  quickRecallList: VerseItem[];
  cameraEnabled: boolean;
  selectedCameraId: string;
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
    purpose: 'TITHES, OFFERINGS, SPECIAL SEEDS, THANKSGIVING',
    bankName: 'PARALLEX BANK',
    accountNumber: '2030081814',
    accountName: 'RHEMA CHAPEL'
  },
  {
    id: 'give-2',
    purpose: 'Tithes & General Offerings (Dual Account)',
    bankName: 'Zenith Bank',
    accountNumber: '1012345678',
    accountName: 'Rhema Global Church',
    bankName2: 'GTBank',
    accountNumber2: '0123456789',
    accountName2: 'Rhema Global Church'
  },
  {
    id: 'give-3',
    purpose: 'Partnership & Missions Seed',
    bankName: 'Access Bank',
    accountNumber: '0098765432',
    accountName: 'Rhema Missions Worldwide'
  },
  {
    id: 'give-4',
    purpose: 'Church Building Project',
    bankName: 'First Bank',
    accountNumber: '2034567890',
    accountName: 'Rhema Sanctuary Building Fund'
  }
];

const defaultState: StudioState = {
  activeVerse: SAMPLE_VERSES[0],
  stagedVerse: null,
  activeTemplate: SAMPLE_TEMPLATES[0], // Starry Night Sky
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
  quickRecallList: [SAMPLE_VERSES[0], SAMPLE_VERSES[1]],
  cameraEnabled: false,
  selectedCameraId: ''
};

export function useStudioState() {
  const [state, setState] = useState<StudioState>(() => {
    try {
      const saved = localStorage.getItem('rhemaverse_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure template has latest properties
        let activeVerse = parsed.activeVerse || defaultState.activeVerse;
        if (activeVerse && activeVerse.text && !activeVerse.isAnnouncement && !activeVerse.isSong) {
          // If activeVerse claims to be a Bible verse, verify its book is a valid canonical Bible book!
          if (!isCanonicalBibleBook(activeVerse.book)) {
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
            translation: parsed.selectedTranslation || 'KJV'
          };
        } else {
          bibleNavigation = {
            ...bibleNavigation,
            book: normalizeBibleBook(bibleNavigation.book) || 'Genesis'
          };
        }

        const matchedTemplate = SAMPLE_TEMPLATES.find((t) => t.id === parsed.activeTemplate?.id) || SAMPLE_TEMPLATES[0];

        return {
          ...defaultState,
          ...parsed,
          pledgeCampaign: parsed.pledgeCampaign || defaultState.pledgeCampaign,
          activeVerse,
          activeTemplate: matchedTemplate,
          bibleNavigation,
          detectedAlert: null,
          hearingText: ''
        };
      }
      return defaultState;
    } catch {
      return defaultState;
    }
  });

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

  // Dual-Channel Sync: Local BroadcastChannel (Same Device 0ms) + Network WebSockets (Cross Device)
  useEffect(() => {
    const channel = new BroadcastChannel(SYNC_CHANNEL);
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

    channel.onmessage = (event) => {
      if (event.data?.type === 'UPDATE_STATE') {
        applyRemoteUpdate(event.data.payload);
      }
    };

    // Connect to WebSocket server for cross-device Wi-Fi/LAN syncing (quietly ignore if server not started)
    let ws: WebSocket | null = null;
    try {
      const wsHost = window.location.hostname || 'localhost';
      ws = new WebSocket(`ws://${wsHost}:8080`);
      ws.onerror = () => {
        // Silently swallow error when server is not running
      };
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'UPDATE_STATE') {
            applyRemoteUpdate(data.payload);
          }
        } catch {}
      };
    } catch {}

    return () => {
      channel.close();
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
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

      // Auto-append activeVerse to quick recall history
      if (next.activeVerse && next.activeVerse.id !== prev.activeVerse?.id) {
        const existing = prev.quickRecallList || [];
        const filtered = existing.filter((v) => v.id !== next.activeVerse.id);
        next = {
          ...next,
          quickRecallList: [next.activeVerse, ...filtered].slice(0, 15)
        };
      }

      try {
        const { detectedAlert: _ignoredAlert, hearingText: _ignoredHearing, ...persisted } = next;
        localStorage.setItem('rhemaverse_state', JSON.stringify({ ...persisted, detectedAlert: null, hearingText: '' }));

        // 1. Same-device instant 0ms broadcast via BroadcastChannel
        const channel = new BroadcastChannel(SYNC_CHANNEL);
        channel.postMessage({ type: 'UPDATE_STATE', payload: next });
        channel.close();
      } catch (err) {
        console.error('Sync error:', err);
      }
      return next;
    });
  };

  return { state, updateState };
}

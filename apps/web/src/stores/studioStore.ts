
import { useState, useEffect } from 'react';
import { SAMPLE_VERSES, SAMPLE_TEMPLATES, VerseItem, SlideTemplate } from '../data/sampleData';

const SYNC_CHANNEL = 'rhemaverse_sync';

export interface StudioState {
  activeVerse: VerseItem;
  activeTemplate: SlideTemplate;
  isOnAir: boolean;
  isTextCleared: boolean;
  isBlackout: boolean;
  isAutoLive: boolean;
  displayMode: 'full' | 'lower-third';
  selectedTranslation: string;
  hearingText: string;
  detectedAlert: { verse: string; confidence: number } | null;
  latencyMs: number;
  theme: 'dark' | 'light';
  stageMessage: string | null;
  timerSeconds: number;
  timerRunning: boolean;
  fontScale: number;
  serviceName: string;
  quickRecallList: VerseItem[];
  detectedTopic?: {
    topic: string;
    category?: string;
    summary?: string;
    primaryVerse: string;
    relatedVerses: string[];
  } | null;
}

const defaultState: StudioState = {
  activeVerse: SAMPLE_VERSES[0],
  activeTemplate: SAMPLE_TEMPLATES[0], // Starry Night Sky
  isOnAir: true,
  isTextCleared: false,
  isBlackout: false,
  isAutoLive: false,
  displayMode: 'lower-third',
  selectedTranslation: 'NIV',
  hearingText: '...for God so loved the world...',
  detectedAlert: { verse: 'John 3:16', confidence: 99 },
  latencyMs: 4.15,
  theme: 'dark',
  stageMessage: null,
  timerSeconds: 300,
  timerRunning: false,
  fontScale: 100,
  serviceName: 'Sunday Morning Service',
  quickRecallList: [SAMPLE_VERSES[0], SAMPLE_VERSES[1]]
};

export function useStudioState() {
  const [state, setState] = useState<StudioState>(() => {
    try {
      const saved = localStorage.getItem('rhemaverse_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure template has latest properties
        let activeVerse = parsed.activeVerse || defaultState.activeVerse;
        if (activeVerse && activeVerse.text && !activeVerse.isAnnouncement) {
          activeVerse = {
            ...activeVerse,
            text: activeVerse.text
              .replace(/([a-zA-Z]+)\d{3,5}\b/g, '$1')
              .replace(/\b\d{3,5}\b/g, '')
              .replace(/I saw:\s*Cald\..*$/i, '')
              .replace(/\s+([,.;:!?])/g, '$1')
              .trim()
          };
        }

        const matchedTemplate = SAMPLE_TEMPLATES.find((t) => t.id === parsed.activeTemplate?.id) || SAMPLE_TEMPLATES[0];

        return {
          ...defaultState,
          ...parsed,
          activeVerse,
          activeTemplate: matchedTemplate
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

    // Connect to WebSocket server for cross-device Wi-Fi/LAN syncing
    let ws: WebSocket | null = null;
    try {
      const wsHost = window.location.hostname || 'localhost';
      ws = new WebSocket(`ws://${wsHost}:8080`);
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

  // Background ticker for live countdown timers
  useEffect(() => {
    if (!state.timerRunning) return;
    const interval = setInterval(() => {
      setState((prev) => {
        if (!prev.timerRunning || prev.timerSeconds <= 0) return prev;
        const nextSec = prev.timerSeconds - 1;
        const next = { ...prev, timerSeconds: nextSec, timerRunning: nextSec > 0 };
        try {
          const channel = new BroadcastChannel(SYNC_CHANNEL);
          channel.postMessage({ type: 'UPDATE_STATE', payload: { timerSeconds: nextSec, timerRunning: next.timerRunning } });
          channel.close();
        } catch {}
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [state.timerRunning]);

  const updateState = (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => {
    setState((prev) => {
      let next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };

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
        localStorage.setItem('rhemaverse_state', JSON.stringify(next));

        // 1. Same-device instant 0ms broadcast
        const channel = new BroadcastChannel(SYNC_CHANNEL);
        channel.postMessage({ type: 'UPDATE_STATE', payload: next });
        channel.close();

        // 2. Cross-device Network WebSocket broadcast
        const wsHost = window.location.hostname || 'localhost';
        const ws = new WebSocket(`ws://${wsHost}:8080`);
        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'BROADCAST_STATE', payload: next }));
          setTimeout(() => ws.close(), 100);
        };
      } catch (err) {
        console.error('Sync error:', err);
      }
      return next;
    });
  };

  return { state, updateState };
}

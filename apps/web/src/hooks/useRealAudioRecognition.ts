import { useState, useEffect, useRef, useCallback } from 'react';
import { parseScriptureWithContext, detectTranslationSwitchIntent, detectRecallDirective, ArmedContext } from '../utils/clientScriptureNlp';
import { whisperClient, WhisperProgress } from '../services/whisperClient';
import { matchOfflineBibleQuote, preloadBibleSearchIndex } from '../services/bibleService';
import { readDeepgramApiKey, saveDeepgramApiKey, startDeepgramStream } from '../services/deepgramClient';
import { recordDeepgramSeconds } from '../utils/deepgramUsage';

export type SpeechEnginePreference = 'auto' | 'deepgram' | 'cloud' | 'offline_ai';
export type ActiveSpeechEngine = 'deepgram' | 'cloud' | 'offline_ai';

/** What the operator needs to know about voice capture right now. */
export type SpeechHealth =
  | 'idle'
  | 'live' // cloud speech returning words
  | 'slow' // cloud working, but the browser reports a slow connection
  | 'no-words' // sound is coming in but cloud speech returns nothing
  | 'reconnecting' // cloud dropped; retrying before falling back
  | 'fallback' // network too weak — offline AI is covering, cloud is retried automatically
  | 'offline'; // offline AI chosen (or no cloud speech in this browser)

export interface SpeechStatus {
  health: SpeechHealth;
  detail: string;
}

export const SPEECH_LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-NG', label: 'English (Nigeria)' },
  { code: 'en-GB', label: 'English (UK)' }
] as const;

// Minimal typing for Chrome's Web Speech API (not in TypeScript's DOM lib)
interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}
interface CloudRecognizer {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: (track?: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
}
type CloudRecognizerConstructor = new () => CloudRecognizer;

function getCloudRecognizer(): CloudRecognizerConstructor | null {
  const w = window as unknown as { SpeechRecognition?: CloudRecognizerConstructor; webkitSpeechRecognition?: CloudRecognizerConstructor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

// Newer Chrome lets start() take the exact microphone track to listen to. Without it, cloud speech
// always hears Windows' DEFAULT microphone — not the input selected in RhemaVerse. Detected once:
// a browser that supports the parameter rejects a non-track with a TypeError.
let micTrackSupport: boolean | null = null;
function cloudCanUseSelectedMic(Recognizer: CloudRecognizerConstructor): boolean {
  if (micTrackSupport !== null) return micTrackSupport;
  try {
    const probe = new Recognizer();
    probe.start('not-a-track' as unknown as MediaStreamTrack);
    probe.abort();
    micTrackSupport = false;
  } catch (err) {
    micTrackSupport = err instanceof TypeError;
  }
  return micTrackSupport;
}

const CLOUD_RETRY_DELAYS_MS = [1000, 2000, 4000]; // network errors tolerated before falling back
const CLOUD_RECOVERY_PROBE_MS = 20000; // while on fallback, try cloud again this often
const NO_WORDS_AFTER_MS = 8000; // sound with no words for this long = something is wrong
const LOUD_LEVEL = 20; // level-meter value (0-100) that counts as someone speaking
const SLOW_CONNECTIONS = ['slow-2g', '2g', '3g'];

function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
const ENGINE_PREFERENCES: SpeechEnginePreference[] = ['auto', 'deepgram', 'cloud', 'offline_ai'];
function readEnginePreference(): SpeechEnginePreference {
  const saved = readSetting('rv_speech_engine');
  return ENGINE_PREFERENCES.includes(saved as SpeechEnginePreference) ? (saved as SpeechEnginePreference) : 'auto';
}
function isElectronHost(): boolean {
  return typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent);
}
function writeSetting(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

interface AudioRecognitionOptions {
  onTranscript: (text: string, isFinal: boolean) => void;
  onScriptureDetected: (detected: {
    book: string;
    chapter: number;
    verse: number;
    rawText: string;
    translation?: string;
    isThematic?: boolean;
    themeTitle?: string;
    relatedPassages?: string[];
  }) => void;
  onTranslationSwitchRequested?: (targetTranslation: string, rawText: string) => void;
  onRecallRequested?: () => void;
  isContextEnabled?: boolean;
}

export function useRealAudioRecognition({
  onTranscript,
  onScriptureDetected,
  onTranslationSwitchRequested,
  onRecallRequested,
  isContextEnabled = false
}: AudioRecognitionOptions) {
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  // Hardware Audio Devices (Mixer / Virtual Cable / Laptop Mic)
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() => readSetting('rv_selected_audio_device') || '');

  // Speech engine state
  const [enginePreference, setEnginePreference] = useState<SpeechEnginePreference>(readEnginePreference);
  const [activeEngine, setActiveEngine] = useState<ActiveSpeechEngine>('cloud');
  const [deepgramApiKey, setDeepgramApiKeyState] = useState<string>(readDeepgramApiKey);
  const [offlineProgress, setOfflineProgress] = useState<WhisperProgress | null>(null);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>({ health: 'idle', detail: '' });
  // Whether cloud speech hears the selected input (true) or Windows' default mic (false); null until known
  const [cloudUsesSelectedMic, setCloudUsesSelectedMic] = useState<boolean | null>(null);

  // Per-computer capture settings
  const [speechLang, setSpeechLangState] = useState<string>(() => readSetting('rv_speech_lang') || 'en-US');
  const [cleanFeed, setCleanFeedState] = useState<boolean>(() => readSetting('rv_clean_audio_feed') === 'true');
  const speechLangRef = useRef(speechLang);
  const cleanFeedRef = useRef(cleanFeed);
  const deepgramApiKeyRef = useRef(deepgramApiKey);
  const deepgramSessionRef = useRef<{ stop: () => void } | null>(null);
  const deepgramMeterStartRef = useRef<number | null>(null);
  const deepgramMeterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const analyserSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<CloudRecognizer | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const shouldListenRef = useRef<boolean>(false);
  const armedContextRef = useRef<ArmedContext | null>(null);
  const activeEngineRef = useRef<ActiveSpeechEngine>('cloud');
  const enginePreferenceRef = useRef<SpeechEnginePreference>(enginePreference);

  // Cloud resilience
  const networkFailuresRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFallbackRef = useRef(false); // offline AI is covering for a failed cloud connection
  const recoveryTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Health signals
  const lastLoudAtRef = useRef(0);
  const lastWordsAtRef = useRef(0);

  // Query and enumerate audio hardware devices (Windows mics, USB mixers, OBS cables)
  const refreshAudioDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === 'audioinput');
      setAudioDevices(inputs);

      // Default to first real device if current selection is not found
      if (inputs.length > 0 && !inputs.some((d) => d.deviceId === selectedDeviceId)) {
        const defaultDev = inputs[0].deviceId;
        setSelectedDeviceId(defaultDev);
      }
    } catch (err) {
      console.warn('Could not enumerate audio devices:', err);
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    refreshAudioDevices();
    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', refreshAudioDevices);
      return () => {
        navigator.mediaDevices.removeEventListener('devicechange', refreshAudioDevices);
      };
    }
  }, [refreshAudioDevices]);

  // Monitor real mic volume level
  const updateVolume = useCallback(() => {
    if (!analyserRef.current) return;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const avg = sum / dataArray.length;
    // Normalize to 0-100
    const level = Math.min(100, Math.round((avg / 128) * 100));
    setAudioLevel(level);
    if (level >= LOUD_LEVEL) lastLoudAtRef.current = Date.now();

    animationFrameRef.current = requestAnimationFrame(updateVolume);
  }, []);

  const onTranscriptRef = useRef(onTranscript);
  const onScriptureDetectedRef = useRef(onScriptureDetected);
  const onTranslationSwitchRequestedRef = useRef(onTranslationSwitchRequested);
  const onRecallRequestedRef = useRef(onRecallRequested);
  const lastQuoteHitRef = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onScriptureDetectedRef.current = onScriptureDetected;
    onTranslationSwitchRequestedRef.current = onTranslationSwitchRequested;
    onRecallRequestedRef.current = onRecallRequested;
  });

  const handleSpeechText = useCallback((transcript: string, isFinal: boolean) => {
    lastWordsAtRef.current = Date.now();
    onTranscriptRef.current(transcript.trim(), isFinal);

    // Check if pastor requested to recall/restore previously hidden scripture ("bring it back", "bring back that scripture", etc.)
    if (onRecallRequestedRef.current && detectRecallDirective(transcript)) {
      onRecallRequestedRef.current();
      return;
    }

    // Run client-side NLP with Stateful Armed Memory Buffer (10-12s TTL) and optional Thematic Context
    const { scripture, nextContext } = parseScriptureWithContext(transcript, armedContextRef.current, isContextEnabled);
    if (nextContext) {
      armedContextRef.current = nextContext;
    }

    if (scripture) {
      onScriptureDetectedRef.current({
        book: scripture.book,
        chapter: scripture.chapter,
        verse: scripture.startVerse,
        rawText: transcript,
        translation: scripture.translation,
        isThematic: scripture.isThematic,
        themeTitle: scripture.themeTitle,
        relatedPassages: scripture.relatedPassages
      });
    } else {
      // Voice Quote-by-Memory Matching: if the pastor quotes a recognizable 5+ word verse phrase
      // without saying the reference (e.g. "God has not given us the spirit of fear"), match offline KJV.
      const wordCount = transcript.trim().split(/\s+/).length;
      if (isFinal || wordCount >= 6) {
        const quote = matchOfflineBibleQuote(transcript);
        if (quote) {
          const quoteKey = `${quote.book}-${quote.chapter}-${quote.verse}`;
          const now = Date.now();
          const prev = lastQuoteHitRef.current;
          if (!prev || prev.key !== quoteKey || now - prev.at > 15000) {
            lastQuoteHitRef.current = { key: quoteKey, at: now };
            onScriptureDetectedRef.current({
              book: quote.book,
              chapter: quote.chapter,
              verse: quote.verse,
              rawText: transcript,
              isThematic: true,
              themeTitle: `Quote match · “${quote.matchedPhrase}”`
            });
            return;
          }
        }
      }

      if (onTranslationSwitchRequestedRef.current && isFinal) {
        const requestedTranslation = detectTranslationSwitchIntent(transcript);
        if (requestedTranslation) {
          onTranslationSwitchRequestedRef.current(requestedTranslation, transcript);
        }
      }
    }
  }, [isContextEnabled]);

  // Recognizers live for minutes; always route to the latest handler (e.g. after Context AI is toggled)
  const handleSpeechTextRef = useRef(handleSpeechText);
  handleSpeechTextRef.current = handleSpeechText;

  const clearCloudTimers = () => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (recoveryTimerRef.current) {
      clearInterval(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
  };

  // Stop the cloud recognizer for good: detach handlers FIRST, or its onend watchdog restarts it
  const stopCloud = () => {
    const recognizer = recognitionRef.current;
    if (!recognizer) return;
    recognizer.onresult = null;
    recognizer.onerror = null;
    recognizer.onend = null;
    try {
      recognizer.abort();
    } catch {}
    recognitionRef.current = null;
  };

  const flushDeepgramMeter = (stopTimer: boolean) => {
    if (deepgramMeterStartRef.current !== null) {
      const elapsedSec = (Date.now() - deepgramMeterStartRef.current) / 1000;
      if (elapsedSec >= 0.5) {
        recordDeepgramSeconds(elapsedSec);
      }
      deepgramMeterStartRef.current = stopTimer ? null : Date.now();
    }
    if (stopTimer && deepgramMeterTimerRef.current) {
      clearInterval(deepgramMeterTimerRef.current);
      deepgramMeterTimerRef.current = null;
    }
  };

  const startDeepgramMeter = () => {
    flushDeepgramMeter(true);
    deepgramMeterStartRef.current = Date.now();
    deepgramMeterTimerRef.current = setInterval(() => {
      flushDeepgramMeter(false);
    }, 5000);
  };

  const stopDeepgram = () => {
    flushDeepgramMeter(true);
    if (deepgramSessionRef.current) {
      deepgramSessionRef.current.stop();
      deepgramSessionRef.current = null;
    }
  };

  // Start Offline Whisper Engine using currently active MediaStream and AudioContext
  const startOfflineWhisper = useCallback((stream: MediaStream, audioCtx?: AudioContext | null) => {
    activeEngineRef.current = 'offline_ai';
    setActiveEngine('offline_ai');
    stopCloud();
    stopDeepgram();

    const ctx = audioCtx || audioContextRef.current || new AudioContext();
    audioContextRef.current = ctx;

    whisperClient.stopRecording();
    whisperClient.startRecording(
      stream,
      ctx,
      (text) => {
        handleSpeechTextRef.current(text, true);
      },
      (prog) => {
        setOfflineProgress(prog);
      }
    );
  }, []);

  // Start Chrome's cloud speech on the given stream. With `whileOfflineCovers`, offline AI keeps
  // transcribing until cloud returns its first words (used when recovering from a fallback).
  const startCloudRecognition = useCallback((stream: MediaStream, audioCtx?: AudioContext | null, whileOfflineCovers = false) => {
    const Recognizer = getCloudRecognizer();
    if (!Recognizer) {
      console.warn('Web Speech API not available in this browser. Switching to Offline Whisper AI.');
      setSpeechStatus({ health: 'offline', detail: 'This browser has no cloud speech — using offline AI' });
      startOfflineWhisper(stream, audioCtx);
      return;
    }

    stopCloud();
    stopDeepgram();
    if (!whileOfflineCovers) {
      activeEngineRef.current = 'cloud';
      setActiveEngine('cloud');
      setSpeechStatus({ health: 'live', detail: 'Listening' });
    }

    const recognition = new Recognizer();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLangRef.current;

    recognition.onresult = (event) => {
      networkFailuresRef.current = 0;
      // Words are flowing again: clear any reconnecting / fallback / no-words warning
      setSpeechStatus((prev) =>
        prev.health === 'reconnecting' || prev.health === 'fallback' || prev.health === 'no-words'
          ? { health: 'live', detail: 'Listening' }
          : prev
      );

      // Cloud is back: hand over from the offline engine that was covering
      if (activeEngineRef.current !== 'cloud') {
        whisperClient.stopRecording();
        onFallbackRef.current = false;
        clearCloudTimers();
        activeEngineRef.current = 'cloud';
        setActiveEngine('cloud');
      }

      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          handleSpeechTextRef.current(transcript, true);
        } else {
          interimTranscript += transcript;
        }
      }
      if (interimTranscript.trim()) {
        handleSpeechTextRef.current(interimTranscript, false);
      }
    };

    recognition.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;

      if (e.error !== 'network') {
        console.warn('Speech recognition error:', e.error);
        setMicError(`Recognition: ${e.error}`);
        return;
      }

      // A recovery attempt that failed: offline AI is still covering; try again on the next probe
      if (onFallbackRef.current) {
        stopCloud();
        return;
      }

      networkFailuresRef.current += 1;
      const attempt = networkFailuresRef.current;
      if (attempt <= CLOUD_RETRY_DELAYS_MS.length) {
        setSpeechStatus({
          health: 'reconnecting',
          detail: `Cloud speech lost its connection — reconnecting (${attempt} of ${CLOUD_RETRY_DELAYS_MS.length})`
        });
        stopCloud();
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          if (shouldListenRef.current && mediaStreamRef.current && activeEngineRef.current === 'cloud') {
            startCloudRecognition(mediaStreamRef.current, audioContextRef.current);
            setSpeechStatus({ health: 'reconnecting', detail: `Reconnecting to cloud speech (attempt ${attempt})…` });
          }
        }, CLOUD_RETRY_DELAYS_MS[attempt - 1]);
        return;
      }

      // Network too weak: offline AI covers, cloud is retried in the background
      onFallbackRef.current = true;
      setSpeechStatus({
        health: 'fallback',
        detail: 'Network too weak for cloud speech — offline AI is covering. Cloud will be retried automatically.'
      });
      if (mediaStreamRef.current && shouldListenRef.current) {
        startOfflineWhisper(mediaStreamRef.current, audioContextRef.current);
        startRecoveryProbes();
      }
    };

    // Chrome ends continuous sessions periodically: restart immediately while this is the live recognizer
    recognition.onend = () => {
      if (!shouldListenRef.current || recognitionRef.current !== recognition || activeEngineRef.current !== 'cloud') return;
      const restart = () => {
        if (shouldListenRef.current && recognitionRef.current === recognition) {
          startRecognizer(recognition, stream);
        }
      };
      try {
        restart();
      } catch {
        setTimeout(() => {
          try {
            restart();
          } catch {}
        }, 60);
      }
    };

    try {
      startRecognizer(recognition, stream);
      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('Failed to start cloud recognition, trying offline engine:', err);
      setSpeechStatus({ health: 'offline', detail: 'Cloud speech could not start — using offline AI' });
      startOfflineWhisper(stream, audioCtx);
    }
    // startRecognizer / startRecoveryProbes (declared below) only use refs and state setters, so the
    // versions captured on first render stay correct
  }, [startOfflineWhisper]);

  // Give cloud speech the selected input when the browser allows it; otherwise it hears the OS default
  const startRecognizer = (recognition: CloudRecognizer, stream: MediaStream) => {
    const Recognizer = getCloudRecognizer();
    const track = stream.getAudioTracks()[0];
    const canUseTrack = Boolean(Recognizer && track && cloudCanUseSelectedMic(Recognizer));
    setCloudUsesSelectedMic(canUseTrack);
    if (canUseTrack) recognition.start(track);
    else recognition.start();
  };

  // While offline AI covers for a failed cloud connection, keep trying cloud/Deepgram in the background
  const startRecoveryProbes = () => {
    if (recoveryTimerRef.current) clearInterval(recoveryTimerRef.current);
    recoveryTimerRef.current = setInterval(() => {
      if (!shouldListenRef.current || !onFallbackRef.current || !mediaStreamRef.current) return;
      if (enginePreferenceRef.current === 'offline_ai' || !navigator.onLine) return;
      setSpeechStatus({ health: 'fallback', detail: 'Network too weak for cloud speech — offline AI is covering. Trying online speech again…' });
      if (deepgramApiKeyRef.current.trim() && enginePreferenceRef.current !== 'cloud') {
        startDeepgramRecognition(mediaStreamRef.current, audioContextRef.current);
      } else {
        startCloudRecognition(mediaStreamRef.current, audioContextRef.current, true);
      }
    }, CLOUD_RECOVERY_PROBE_MS);
  };

  const startDeepgramRecognition = (stream: MediaStream, audioCtx?: AudioContext | null) => {
    const key = deepgramApiKeyRef.current.trim();
    if (!key) {
      if (enginePreferenceRef.current === 'auto' && getCloudRecognizer() && !isElectronHost()) {
        startCloudRecognition(stream, audioCtx);
      } else {
        setSpeechStatus({ health: 'offline', detail: 'Add a Deepgram key in Setup or use Chrome/Offline AI' });
        startOfflineWhisper(stream, audioCtx);
      }
      return;
    }

    stopCloud();
    stopDeepgram();
    whisperClient.stopRecording();
    activeEngineRef.current = 'deepgram';
    setActiveEngine('deepgram');
    setSpeechStatus({ health: 'reconnecting', detail: 'Connecting to Deepgram Nova-3…' });

    const fallbackFromDeepgram = (reason: string) => {
      if (!shouldListenRef.current || !mediaStreamRef.current) return;
      onFallbackRef.current = true;
      if (enginePreferenceRef.current === 'auto' && getCloudRecognizer() && navigator.onLine && !isElectronHost()) {
        setSpeechStatus({ health: 'fallback', detail: `${reason} — switched to Chrome speech` });
        startCloudRecognition(mediaStreamRef.current, audioContextRef.current);
      } else {
        setSpeechStatus({ health: 'fallback', detail: `${reason} — offline AI is covering` });
        startOfflineWhisper(mediaStreamRef.current, audioContextRef.current);
        startRecoveryProbes();
      }
    };

    deepgramSessionRef.current = startDeepgramStream(stream, key, speechLangRef.current, {
      onReady: () => {
        if (!shouldListenRef.current) return;
        onFallbackRef.current = false;
        clearCloudTimers();
        startDeepgramMeter();
        setSpeechStatus({ health: 'live', detail: 'Deepgram Nova-3 (live · Bible terms boosted)' });
      },
      onTranscript: (text, isFinal) => {
        handleSpeechTextRef.current(text, isFinal);
      },
      onError: (msg) => {
        flushDeepgramMeter(true);
        deepgramSessionRef.current = null;
        if (enginePreferenceRef.current === 'deepgram') {
          setMicError(msg);
        }
        fallbackFromDeepgram(msg);
      },
      onClose: () => {
        flushDeepgramMeter(true);
        if (!deepgramSessionRef.current) return;
        deepgramSessionRef.current = null;
        if (shouldListenRef.current && activeEngineRef.current === 'deepgram') {
          fallbackFromDeepgram('Deepgram connection closed');
        }
      }
    });
  };

  // Network came back: try cloud/Deepgram straight away instead of waiting for the next probe
  useEffect(() => {
    const onOnline = () => {
      if (shouldListenRef.current && onFallbackRef.current && mediaStreamRef.current && enginePreferenceRef.current !== 'offline_ai') {
        if (deepgramApiKeyRef.current.trim() && enginePreferenceRef.current !== 'cloud') {
          startDeepgramRecognition(mediaStreamRef.current, audioContextRef.current);
        } else {
          startCloudRecognition(mediaStreamRef.current, audioContextRef.current, true);
        }
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startCloudRecognition]);

  // Health check: words flowing? connection slow?
  useEffect(() => {
    if (!isListening) return;
    const timer = setInterval(() => {
      if (activeEngineRef.current !== 'cloud' && activeEngineRef.current !== 'deepgram') return;
      setSpeechStatus((prev) => {
        if (prev.health === 'reconnecting' || prev.health === 'fallback' || prev.health === 'offline') return prev;
        const now = Date.now();
        const speakingNow = now - lastLoudAtRef.current < 3000;
        if (speakingNow && lastLoudAtRef.current - lastWordsAtRef.current > NO_WORDS_AFTER_MS) {
          return { health: 'no-words', detail: 'Hearing sound but cloud speech is returning no words — check the network and the selected input' };
        }
        const connection = (navigator as unknown as { connection?: { effectiveType?: string } }).connection;
        if (connection?.effectiveType && SLOW_CONNECTIONS.includes(connection.effectiveType)) {
          return { health: 'slow', detail: `Slow network (${connection.effectiveType}) — cloud speech may lag` };
        }
        return prev.health === 'live' ? prev : { health: 'live', detail: 'Listening' };
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [isListening]);

  const getMediaStreamForDevice = async (deviceId?: string): Promise<MediaStream> => {
    // A mixer/board feed is already clean: the laptop-mic clean-up (echo cancellation, noise
    // suppression, auto gain) would only damage it, so "Clean mixer feed" turns all three off
    const processing = !cleanFeedRef.current;
    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: processing,
      noiseSuppression: processing,
      autoGainControl: processing,
      channelCount: 1, // Mono channel to filter stereo bleed
      sampleRate: 48000
    };

    if (deviceId) {
      audioConstraints.deviceId = { exact: deviceId };
    }

    return await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints
    });
  };

  const startEngineFor = (stream: MediaStream, audioCtx: AudioContext | null, preference: SpeechEnginePreference) => {
    clearCloudTimers();
    onFallbackRef.current = false;
    networkFailuresRef.current = 0;
    const hasDeepgramKey = Boolean(deepgramApiKeyRef.current.trim());

    if (preference === 'offline_ai' || (preference === 'auto' && !navigator.onLine)) {
      setSpeechStatus({
        health: 'offline',
        detail: preference === 'offline_ai' ? 'Offline AI (on this computer)' : 'No internet — using offline AI'
      });
      startOfflineWhisper(stream, audioCtx);
    } else if (preference === 'deepgram' || (preference === 'auto' && hasDeepgramKey)) {
      startDeepgramRecognition(stream, audioCtx);
    } else {
      whisperClient.stopRecording();
      if (isElectronHost() && preference === 'auto') {
        setSpeechStatus({
          health: 'offline',
          detail: 'Offline AI (add Deepgram key in Setup for 0.5s cloud speech)'
        });
        startOfflineWhisper(stream, audioCtx);
      } else {
        startCloudRecognition(stream, audioCtx);
      }
    }
  };

  const startListening = async () => {
    try {
      setMicError(null);
      shouldListenRef.current = true;
      lastWordsAtRef.current = Date.now();
      preloadBibleSearchIndex();

      // 1. Request real microphone stream with strict noise cancellation & speech focus
      const stream = await getMediaStreamForDevice(selectedDeviceId);
      mediaStreamRef.current = stream;

      // 2. Set up Web Audio Analyser for live visualizer
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      analyserSourceRef.current = source;
      updateVolume();

      // 3. Choose engine based on preference and network connectivity
      startEngineFor(stream, audioContext, enginePreference);

      setIsListening(true);
      refreshAudioDevices();
    } catch (err) {
      console.error('Microphone error:', err);
      setMicError(err instanceof Error ? err.message : 'Microphone access denied');
      setIsListening(false);
      shouldListenRef.current = false;
    }
  };

  // Re-open the microphone (new device, or new capture settings) without stopping the service
  const reopenStream = async (deviceId: string) => {
    const newStream = await getMediaStreamForDevice(deviceId);

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    mediaStreamRef.current = newStream;

    // Re-link analyser to the new stream
    if (audioContextRef.current && analyserRef.current) {
      analyserSourceRef.current?.disconnect();
      const newSource = audioContextRef.current.createMediaStreamSource(newStream);
      newSource.connect(analyserRef.current);
      analyserSourceRef.current = newSource;
    }

    startEngineFor(newStream, audioContextRef.current, enginePreferenceRef.current);
  };

  // Switch hardware microphone device on the fly without stopping broadcast!
  const switchAudioDevice = async (newDeviceId: string) => {
    setSelectedDeviceId(newDeviceId);
    writeSetting('rv_selected_audio_device', newDeviceId);
    if (!isListening) return;

    try {
      await reopenStream(newDeviceId);
    } catch (err) {
      console.error('Failed to hot-swap audio device:', err);
      setMicError(`Device switch failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const setSpeechLang = (lang: string) => {
    setSpeechLangState(lang);
    speechLangRef.current = lang;
    writeSetting('rv_speech_lang', lang);
    // Applies to cloud speech; restart it so the change takes effect now
    if (isListening && mediaStreamRef.current && activeEngineRef.current === 'cloud') {
      startCloudRecognition(mediaStreamRef.current, audioContextRef.current);
    }
  };

  const setCleanFeed = async (clean: boolean) => {
    setCleanFeedState(clean);
    cleanFeedRef.current = clean;
    writeSetting('rv_clean_audio_feed', String(clean));
    if (!isListening) return;
    try {
      await reopenStream(selectedDeviceId);
    } catch (err) {
      setMicError(`Could not apply mixer-feed setting: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const stopListening = () => {
    shouldListenRef.current = false;
    armedContextRef.current = null;
    clearCloudTimers();
    onFallbackRef.current = false;
    networkFailuresRef.current = 0;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    stopCloud();
    stopDeepgram();
    whisperClient.stopRecording();

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserSourceRef.current = null;
    setIsListening(false);
    setAudioLevel(0);
    setSpeechStatus({ health: 'idle', detail: '' });
  };

  const preloadOfflineModel = () => {
    whisperClient.loadModel((prog) => {
      setOfflineProgress(prog);
    });
  };

  const switchEngine = (preference: SpeechEnginePreference) => {
    setEnginePreference(preference);
    enginePreferenceRef.current = preference;
    writeSetting('rv_speech_engine', preference); // per computer, like the speech language
    if (!isListening || !mediaStreamRef.current) return;
    startEngineFor(mediaStreamRef.current, audioContextRef.current, preference);
  };

  const setDeepgramApiKey = (nextKey: string) => {
    setDeepgramApiKeyState(nextKey);
    deepgramApiKeyRef.current = nextKey;
    saveDeepgramApiKey(nextKey);
    if (isListening && mediaStreamRef.current && (enginePreferenceRef.current === 'deepgram' || enginePreferenceRef.current === 'auto')) {
      startEngineFor(mediaStreamRef.current, audioContextRef.current, enginePreferenceRef.current);
    }
  };

  // Preload whisper model in background when page loads if user pre-cached it
  useEffect(() => {
    if (readSetting('rv_whisper_preloaded') === 'true') {
      preloadOfflineModel();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  return {
    isListening,
    audioLevel,
    micError,
    audioDevices,
    selectedDeviceId,
    switchAudioDevice,
    enginePreference,
    activeEngine,
    offlineProgress,
    speechStatus,
    cloudUsesSelectedMic,
    speechLang,
    setSpeechLang,
    cleanFeed,
    setCleanFeed,
    deepgramApiKey,
    setDeepgramApiKey,
    startListening,
    stopListening,
    switchEngine,
    preloadOfflineModel
  };
}

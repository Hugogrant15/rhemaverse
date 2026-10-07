import { useState, useEffect, useRef, useCallback } from 'react';
import { parseScriptureWithContext, detectTranslationSwitchIntent, detectRecallDirective, ArmedContext } from '../utils/clientScriptureNlp';
import { whisperClient, WhisperProgress } from '../services/whisperClient';

export type SpeechEnginePreference = 'auto' | 'cloud' | 'offline_ai';
export type ActiveSpeechEngine = 'cloud' | 'offline_ai';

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
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() => {
    return localStorage.getItem('rv_selected_audio_device') || '';
  });

  // Speech engine state
  const [enginePreference, setEnginePreference] = useState<SpeechEnginePreference>('auto');
  const [activeEngine, setActiveEngine] = useState<ActiveSpeechEngine>('cloud');
  const [offlineProgress, setOfflineProgress] = useState<WhisperProgress | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);
  const shouldListenRef = useRef<boolean>(false);
  const armedContextRef = useRef<ArmedContext | null>(null);
  const activeEngineRef = useRef<ActiveSpeechEngine>('cloud');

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
    setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));

    animationFrameRef.current = requestAnimationFrame(updateVolume);
  }, []);

  const onTranscriptRef = useRef(onTranscript);
  const onScriptureDetectedRef = useRef(onScriptureDetected);
  const onTranslationSwitchRequestedRef = useRef(onTranslationSwitchRequested);
  const onRecallRequestedRef = useRef(onRecallRequested);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onScriptureDetectedRef.current = onScriptureDetected;
    onTranslationSwitchRequestedRef.current = onTranslationSwitchRequested;
    onRecallRequestedRef.current = onRecallRequested;
  });

  const handleSpeechText = useCallback((transcript: string, isFinal: boolean) => {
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
    } else if (onTranslationSwitchRequestedRef.current && isFinal) {
      const requestedTranslation = detectTranslationSwitchIntent(transcript);
      if (requestedTranslation) {
        onTranslationSwitchRequestedRef.current(requestedTranslation, transcript);
      }
    }
  }, [isContextEnabled]);

  // Start Offline Whisper Engine using currently active MediaStream and AudioContext
  const startOfflineWhisper = useCallback((stream: MediaStream, audioCtx?: AudioContext | null) => {
    activeEngineRef.current = 'offline_ai';
    setActiveEngine('offline_ai');

    // Stop native recognition if active
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    const ctx = audioCtx || audioContextRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = ctx;

    whisperClient.startRecording(
      stream,
      ctx,
      (text) => {
        handleSpeechText(text, true);
      },
      (prog) => {
        setOfflineProgress(prog);
      }
    );
  }, [handleSpeechText]);

  // Start Browser Web Speech Recognition
  const startCloudRecognition = useCallback((stream: MediaStream, audioCtx?: AudioContext | null) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Web Speech API not available in this browser. Switching to Offline Whisper AI.');
      startOfflineWhisper(stream, audioCtx);
      return;
    }

    activeEngineRef.current = 'cloud';
    setActiveEngine('cloud');

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          handleSpeechText(transcript, true);
        } else {
          interimTranscript += transcript;
        }
      }

      if (interimTranscript.trim()) {
        handleSpeechText(interimTranscript, false);
      }
    };

    recognition.onerror = (e: any) => {
      console.warn('Speech recognition warning/error:', e.error);
      if (e.error === 'network' || !navigator.onLine) {
        console.info('⚡ Offline network detected: Falling back to local Whisper AI engine.');
        if (mediaStreamRef.current && shouldListenRef.current) {
          startOfflineWhisper(mediaStreamRef.current, audioContextRef.current);
        }
      } else if (e.error !== 'no-speech') {
        setMicError(`Recognition: ${e.error}`);
      }
    };

    // Continuous Keepalive Watchdog
    recognition.onend = () => {
      if (shouldListenRef.current && activeEngineRef.current === 'cloud' && recognitionRef.current) {
        try {
          recognition.start();
        } catch {
          setTimeout(() => {
            if (shouldListenRef.current && activeEngineRef.current === 'cloud' && recognitionRef.current) {
              try { recognition.start(); } catch {}
            }
          }, 60);
        }
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('Failed to start cloud recognition, trying offline engine:', err);
      startOfflineWhisper(stream, audioCtx);
    }
  }, [handleSpeechText, startOfflineWhisper]);

  const getMediaStreamForDevice = async (deviceId?: string): Promise<MediaStream> => {
    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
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

  const startListening = async () => {
    try {
      setMicError(null);
      shouldListenRef.current = true;

      // 1. Request real microphone stream with strict noise cancellation & speech focus
      const stream = await getMediaStreamForDevice(selectedDeviceId);
      mediaStreamRef.current = stream;

      // 2. Set up Web Audio Analyser for live visualizer
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      updateVolume();

      // 3. Choose engine based on preference and network connectivity
      const isOffline = !navigator.onLine;
      if (enginePreference === 'offline_ai' || (enginePreference === 'auto' && isOffline)) {
        startOfflineWhisper(stream, audioContext);
      } else {
        startCloudRecognition(stream, audioContext);
      }

      setIsListening(true);
      refreshAudioDevices();
    } catch (err: any) {
      console.error('Microphone error:', err);
      setMicError(err.message || 'Microphone access denied');
      setIsListening(false);
      shouldListenRef.current = false;
    }
  };

  // Switch hardware microphone device on the fly without stopping broadcast!
  const switchAudioDevice = async (newDeviceId: string) => {
    setSelectedDeviceId(newDeviceId);
    localStorage.setItem('rv_selected_audio_device', newDeviceId);

    if (!isListening) return;

    try {
      // 1. Fetch new audio stream from selected hardware
      const newStream = await getMediaStreamForDevice(newDeviceId);

      // 2. Stop old tracks
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      mediaStreamRef.current = newStream;

      // 3. Re-link analyser
      if (audioContextRef.current && analyserRef.current) {
        const newSource = audioContextRef.current.createMediaStreamSource(newStream);
        newSource.connect(analyserRef.current);
      }

      // 4. Restart active recognition engine on new stream
      if (activeEngineRef.current === 'offline_ai') {
        whisperClient.stopRecording();
        startOfflineWhisper(newStream, audioContextRef.current);
      } else {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {}
        }
        startCloudRecognition(newStream, audioContextRef.current);
      }
    } catch (err: any) {
      console.error('Failed to hot-swap audio device:', err);
      setMicError(`Device switch failed: ${err.message}`);
    }
  };

  const stopListening = () => {
    shouldListenRef.current = false;
    armedContextRef.current = null;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    whisperClient.stopRecording();

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsListening(false);
    setAudioLevel(0);
  };

  const preloadOfflineModel = () => {
    whisperClient.loadModel((prog) => {
      setOfflineProgress(prog);
    });
  };

  const switchEngine = (preference: SpeechEnginePreference) => {
    setEnginePreference(preference);
    if (!isListening || !mediaStreamRef.current) return;

    if (preference === 'offline_ai') {
      startOfflineWhisper(mediaStreamRef.current, audioContextRef.current);
    } else if (preference === 'cloud') {
      whisperClient.stopRecording();
      startCloudRecognition(mediaStreamRef.current, audioContextRef.current);
    } else {
      // auto
      if (!navigator.onLine) {
        startOfflineWhisper(mediaStreamRef.current, audioContextRef.current);
      } else {
        whisperClient.stopRecording();
        startCloudRecognition(mediaStreamRef.current, audioContextRef.current);
      }
    }
  };

  // Preload whisper model in background when page loads if user pre-cached it
  useEffect(() => {
    const cached = localStorage.getItem('rv_whisper_preloaded');
    if (cached === 'true') {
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
    startListening,
    stopListening,
    switchEngine,
    preloadOfflineModel
  };
}

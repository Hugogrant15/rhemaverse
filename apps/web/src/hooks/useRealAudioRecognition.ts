import { useState, useEffect, useRef, useCallback } from 'react';
import { parseScriptureWithContext, detectTranslationSwitchIntent, ArmedContext } from '../utils/clientScriptureNlp';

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
}

export function useRealAudioRecognition({
  onTranscript,
  onScriptureDetected,
  onTranslationSwitchRequested
}: AudioRecognitionOptions) {
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);
  const shouldListenRef = useRef<boolean>(false);
  const armedContextRef = useRef<ArmedContext | null>(null);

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

  const startListening = async () => {
    try {
      setMicError(null);
      shouldListenRef.current = true;

      // 1. Request real microphone stream with strict noise cancellation & speech focus
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1, // Mono channel to filter out ambient stereo noise in church
          sampleRate: 48000
        }
      });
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

      // 3. Set up Speech Recognition with Keepalive Watchdog
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              onTranscript(transcript.trim(), true);

              // Run client-side NLP with Stateful Armed Memory Buffer (10-12s TTL)
              const { scripture, nextContext } = parseScriptureWithContext(transcript, armedContextRef.current);
              armedContextRef.current = nextContext;

              if (scripture) {
                onScriptureDetected({
                  book: scripture.book,
                  chapter: scripture.chapter,
                  verse: scripture.startVerse,
                  rawText: transcript,
                  translation: scripture.translation,
                  isThematic: scripture.isThematic,
                  themeTitle: scripture.themeTitle,
                  relatedPassages: scripture.relatedPassages
                });
              } else if (onTranslationSwitchRequested) {
                const requestedTranslation = detectTranslationSwitchIntent(transcript);
                if (requestedTranslation) {
                  onTranslationSwitchRequested(requestedTranslation, transcript);
                }
              }
            } else {
              interimTranscript += transcript;
            }
          }

          if (interimTranscript.trim()) {
            onTranscript(interimTranscript.trim(), false);
            // Also test live interim speech for instant zero-latency trigger
            const { scripture, nextContext } = parseScriptureWithContext(interimTranscript, armedContextRef.current);
            if (nextContext) {
              armedContextRef.current = nextContext;
            }
            if (scripture) {
              onScriptureDetected({
                book: scripture.book,
                chapter: scripture.chapter,
                verse: scripture.startVerse,
                rawText: interimTranscript,
                translation: scripture.translation,
                isThematic: scripture.isThematic,
                themeTitle: scripture.themeTitle,
                relatedPassages: scripture.relatedPassages
              });
            }
          }
        };

        recognition.onerror = (e: any) => {
          if (e.error !== 'no-speech') {
            console.warn('Speech recognition warning:', e.error);
          }
        };

        // Continuous Keepalive Watchdog: Resumes immediately on pauses or silence
        recognition.onend = () => {
          if (shouldListenRef.current && recognitionRef.current) {
            try {
              recognition.start();
            } catch {
              // Retry in 50ms if browser was closing pipe
              setTimeout(() => {
                if (shouldListenRef.current && recognitionRef.current) {
                  try { recognition.start(); } catch {}
                }
              }, 50);
            }
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
      } else {
        console.warn('Web Speech API not supported in this browser; audio level monitoring will still work.');
      }

      setIsListening(true);
    } catch (err: any) {
      console.error('Microphone error:', err);
      setMicError(err.message || 'Microphone access denied');
      setIsListening(false);
      shouldListenRef.current = false;
    }
  };

  const stopListening = () => {
    shouldListenRef.current = false;
    armedContextRef.current = null;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsListening(false);
    setAudioLevel(0);
  };

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  return {
    isListening,
    audioLevel,
    micError,
    startListening,
    stopListening
  };
}

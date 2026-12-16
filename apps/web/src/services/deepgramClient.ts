export const DEEPGRAM_KEY_STORAGE = 'rv_deepgram_api_key';

export const BIBLE_KEYTERMS: readonly string[] = [
  'Corinthians',
  'Thessalonians',
  'Deuteronomy',
  'Habakkuk',
  'Philemon',
  'Colossians',
  'Galatians',
  'Philippians',
  'Ephesians',
  'Leviticus',
  'Ecclesiastes',
  'Lamentations',
  'Chronicles',
  'Zephaniah',
  'Zechariah',
  'Malachi',
  'Revelation',
  'Nehemiah',
  'Ezekiel',
  'Jeremiah',
  'Obadiah',
  'Haggai',
  'Psalms',
  'Proverbs',
  'Hebrews'
];

export function readDeepgramApiKey(): string {
  try {
    return localStorage.getItem(DEEPGRAM_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveDeepgramApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(DEEPGRAM_KEY_STORAGE, trimmed);
    else localStorage.removeItem(DEEPGRAM_KEY_STORAGE);
  } catch {}
}

/**
 * Builds the Deepgram Nova-3 live streaming WebSocket URL with Bible book keyterm boosting.
 */
export function buildDeepgramListenUrl(lang = 'en', sampleRate = 16000): string {
  const params = new URLSearchParams({
    model: 'nova-3',
    language: lang.toLowerCase().startsWith('en') ? 'en' : lang,
    encoding: 'linear16',
    sample_rate: String(Math.round(sampleRate)),
    channels: '1',
    smart_format: 'true',
    interim_results: 'true',
    endpointing: '300'
  });
  for (const term of BIBLE_KEYTERMS) {
    params.append('keyterm', term);
  }
  return `wss://api.deepgram.com/v1/listen?${params.toString()}`;
}

export interface DeepgramStreamCallbacks {
  onReady?: () => void;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (message: string) => void;
  onClose?: (code: number) => void;
}

interface DeepgramWireMessage {
  type?: string;
  error?: string;
  code?: number;
  reason?: string;
  is_final?: boolean;
  channel?: {
    alternatives?: Array<{ transcript?: string }>;
  };
}

function float32ToInt16(float32: Float32Array): ArrayBuffer {
  const out = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out.buffer;
}

/**
 * Streams live microphone audio through the local RhemaVerse server (`/ws/deepgram` proxy)
 * to Deepgram Nova-3 for ~0.5s church speech recognition in both Electron and Chrome.
 */
export function startDeepgramStream(
  stream: MediaStream,
  apiKey: string,
  lang: string,
  callbacks: DeepgramStreamCallbacks
): { stop: () => void } {
  let stopped = false;
  let captureCtx: AudioContext | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let processorNode: ScriptProcessorNode | null = null;
  let muteGain: GainNode | null = null;
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  let ws: WebSocket | null = null;

  const cleanupAudio = () => {
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer);
      keepAliveTimer = null;
    }
    try {
      processorNode?.disconnect();
    } catch {}
    try {
      sourceNode?.disconnect();
    } catch {}
    try {
      muteGain?.disconnect();
    } catch {}
    processorNode = null;
    sourceNode = null;
    muteGain = null;
    if (captureCtx) {
      captureCtx.close().catch(() => {});
      captureCtx = null;
    }
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cleanupAudio();
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'CloseStream' }));
        }
        ws.close();
      } catch {}
      ws = null;
    }
  };

  // Create capture AudioContext first so Deepgram knows the true hardware sampleRate (typically 16000 or 48000)
  let initialRate = 16000;
  try {
    captureCtx = new AudioContext({ sampleRate: 16000 });
    initialRate = captureCtx.sampleRate || 16000;
  } catch {
    try {
      captureCtx = new AudioContext();
      initialRate = captureCtx.sampleRate || 48000;
    } catch (err) {
      callbacks.onError(err instanceof Error ? err.message : 'AudioContext unavailable for Deepgram');
      return { stop };
    }
  }

  const host = typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : 'localhost';
  const proxyUrl = `ws://${host}:8080/ws/deepgram`;

  try {
    ws = new WebSocket(proxyUrl);
  } catch (err) {
    cleanupAudio();
    callbacks.onError(err instanceof Error ? err.message : 'Could not open Deepgram relay socket');
    return { stop };
  }

  ws.onopen = () => {
    if (stopped || !ws) return;
    ws.send(
      JSON.stringify({
        type: 'AUTH',
        apiKey: apiKey.trim(),
        url: buildDeepgramListenUrl(lang, initialRate)
      })
    );
  };

  ws.onmessage = (event) => {
    if (stopped) return;
    let msg: DeepgramWireMessage;
    try {
      msg = JSON.parse(String(event.data)) as DeepgramWireMessage;
    } catch {
      return;
    }

    if (msg.type === 'READY') {
      if (!captureCtx || !ws) return;
      if (captureCtx.state === 'suspended') {
        captureCtx.resume().catch(() => {});
      }
      sourceNode = captureCtx.createMediaStreamSource(stream);
      processorNode = captureCtx.createScriptProcessor(4096, 1, 1);
      muteGain = captureCtx.createGain();
      muteGain.gain.value = 0;

      processorNode.onaudioprocess = (ev) => {
        if (stopped || !ws || ws.readyState !== WebSocket.OPEN) return;
        const input = ev.inputBuffer.getChannelData(0);
        ws.send(float32ToInt16(input));
      };

      sourceNode.connect(processorNode);
      processorNode.connect(muteGain);
      muteGain.connect(captureCtx.destination);

      keepAliveTimer = setInterval(() => {
        if (!stopped && ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'KeepAlive' }));
        }
      }, 8000);

      callbacks.onReady?.();
      return;
    }

    if (msg.type === 'Results') {
      const transcript = msg.channel?.alternatives?.[0]?.transcript?.trim() ?? '';
      if (transcript) {
        callbacks.onTranscript(transcript, Boolean(msg.is_final));
      }
      return;
    }

    if (msg.type === 'ERROR') {
      cleanupAudio();
      callbacks.onError(msg.error || 'Deepgram authentication or connection error');
      return;
    }

    if (msg.type === 'CLOSED') {
      cleanupAudio();
      callbacks.onClose?.(msg.code ?? 1000);
    }
  };

  ws.onerror = () => {
    if (stopped) return;
    cleanupAudio();
    callbacks.onError('Could not reach local RhemaVerse server for Deepgram relay');
  };

  ws.onclose = (ev) => {
    if (stopped) return;
    cleanupAudio();
    callbacks.onClose?.(ev.code);
  };

  return { stop };
}

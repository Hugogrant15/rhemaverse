/**
 * RhemaVerse Offline Speech Recognition Client
 * Powered by Whisper WASM / ONNX running locally inside a Web Worker.
 * Caches permanently in browser CacheStorage so it works with zero internet.
 */

export interface WhisperProgress {
  status: 'loading' | 'progress' | 'ready' | 'error';
  progress?: number;
  file?: string;
  message?: string;
  error?: string;
}

export class WhisperClient {
  private worker: Worker | null = null;
  private isModelReady = false;
  private isModelLoading = false;
  private audioContext: AudioContext | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private audioBuffer: Float32Array[] = [];
  private totalSamples = 0;
  private silenceCounter = 0;
  private isProcessing = false;
  private pendingAudioQueue: Float32Array[] = [];

  private onTranscriptCallback: ((text: string) => void) | null = null;
  private onProgressCallback: ((progress: WhisperProgress) => void) | null = null;

  constructor() {
    this.initWorker();
  }

  private initWorker() {
    if (typeof window === 'undefined') return;

    try {
      this.worker = new Worker(
        new URL('../workers/whisperWorker.ts', import.meta.url),
        { type: 'module' }
      );

      this.worker.onmessage = (e: MessageEvent) => {
        const data = e.data;
        if (data.status === 'ready') {
          this.isModelReady = true;
          this.isModelLoading = false;
          this.onProgressCallback?.({ status: 'ready', message: 'Offline AI Model Ready' });
        } else if (data.status === 'progress') {
          const p = data.progress;
          const pct = p?.progress ? Math.round(p.progress) : undefined;
          this.onProgressCallback?.({
            status: 'progress',
            progress: pct,
            file: p?.file,
            message: pct !== undefined ? `Downloading AI Voice Pack: ${pct}%` : 'Loading model...'
          });
        } else if (data.status === 'loading') {
          this.isModelLoading = true;
          this.onProgressCallback?.({ status: 'loading', message: data.message });
        } else if (data.status === 'error') {
          this.isModelLoading = false;
          this.isProcessing = false;
          this.onProgressCallback?.({ status: 'error', error: data.error });
        } else if (data.status === 'complete') {
          this.isProcessing = false;
          const text = (data.text || '').trim();
          if (text) {
            this.onTranscriptCallback?.(text);
          }
          // Process next audio chunk if queued
          this.processNextQueue();
        }
      };

      this.worker.onerror = (err) => {
        console.error('Whisper worker error:', err);
        this.isModelLoading = false;
        this.isProcessing = false;
        this.onProgressCallback?.({ status: 'error', error: 'Worker error: ' + err.message });
      };
    } catch (err: any) {
      console.warn('Failed to initialize Whisper worker:', err);
    }
  }

  public loadModel(onProgress?: (progress: WhisperProgress) => void) {
    if (onProgress) this.onProgressCallback = onProgress;
    if (this.isModelReady) {
      this.onProgressCallback?.({ status: 'ready', message: 'Offline AI Model Ready' });
      return;
    }
    if (this.isModelLoading) return;

    if (!this.worker) {
      this.initWorker();
    }
    this.isModelLoading = true;
    this.worker?.postMessage({ type: 'LOAD' });
  }

  public getReadyState() {
    return {
      isReady: this.isModelReady,
      isLoading: this.isModelLoading
    };
  }

  public startRecording(
    stream: MediaStream,
    onTranscript: (text: string) => void,
    onProgress?: (progress: WhisperProgress) => void
  ) {
    this.onTranscriptCallback = onTranscript;
    if (onProgress) this.onProgressCallback = onProgress;

    // Ensure model is initiated
    if (!this.isModelReady && !this.isModelLoading) {
      this.loadModel();
    }

    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.audioContext = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      this.sourceNode = source;

      // 4096 buffer size gives ~90ms frames at 44.1/48kHz
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      this.processorNode = processor;

      this.audioBuffer = [];
      this.totalSamples = 0;
      this.silenceCounter = 0;
      this.isProcessing = false;
      this.pendingAudioQueue = [];

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        // Calculate RMS energy
        let sum = 0;
        for (let i = 0; i < inputData.length; i++) {
          sum += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sum / inputData.length);
        const isSpeaking = rms > 0.015; // Noise gate threshold

        if (isSpeaking) {
          this.silenceCounter = 0;
          this.audioBuffer.push(new Float32Array(inputData));
          this.totalSamples += inputData.length;
        } else if (this.totalSamples > 0) {
          this.silenceCounter++;
          this.audioBuffer.push(new Float32Array(inputData));
          this.totalSamples += inputData.length;

          // ~650ms of silence after speech (approx 7-8 frames of 4096 at 48k)
          const silenceFramesThreshold = Math.round((audioCtx.sampleRate * 0.65) / 4096);
          // Min speech duration of 0.6s to filter short clicks/pops
          const minSpeechSamples = audioCtx.sampleRate * 0.6;

          if (this.silenceCounter >= silenceFramesThreshold) {
            if (this.totalSamples >= minSpeechSamples) {
              this.flushBuffer(audioCtx.sampleRate);
            } else {
              // Too short, discard
              this.audioBuffer = [];
              this.totalSamples = 0;
              this.silenceCounter = 0;
            }
          }
        }

        // Max safety buffer duration: 5 seconds
        if (this.totalSamples >= audioCtx.sampleRate * 5) {
          this.flushBuffer(audioCtx.sampleRate);
        }
      };

      source.connect(processor);
      // Connect to destination via silent gain to keep script processor alive in modern browsers
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      processor.connect(silentGain);
      silentGain.connect(audioCtx.destination);
    } catch (err) {
      console.error('Failed to setup Whisper audio pipeline:', err);
    }
  }

  private flushBuffer(sampleRate: number) {
    if (this.audioBuffer.length === 0) return;

    // Concatenate collected chunks
    const merged = new Float32Array(this.totalSamples);
    let offset = 0;
    for (const chunk of this.audioBuffer) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    // Reset buffer for next utterance
    this.audioBuffer = [];
    this.totalSamples = 0;
    this.silenceCounter = 0;

    // Downsample to 16,000 Hz for Whisper model
    const resampled = this.downsampleTo16k(merged, sampleRate);

    // Queue for transcription
    this.pendingAudioQueue.push(resampled);
    this.processNextQueue();
  }

  private processNextQueue() {
    if (this.isProcessing || this.pendingAudioQueue.length === 0) return;
    if (!this.isModelReady) return;

    const audioToProcess = this.pendingAudioQueue.shift();
    if (!audioToProcess) return;

    this.isProcessing = true;
    this.worker?.postMessage({
      type: 'TRANSCRIBE',
      data: { audio: audioToProcess }
    });
  }

  private downsampleTo16k(buffer: Float32Array, inputRate: number): Float32Array {
    if (inputRate === 16000) return buffer;
    const ratio = inputRate / 16000;
    const newLength = Math.round(buffer.length / ratio);
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetBuffer = 0;

    while (offsetResult < result.length) {
      const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
      let accum = 0;
      let count = 0;
      for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
        accum += buffer[i];
        count++;
      }
      result[offsetResult] = count > 0 ? accum / count : 0;
      offsetResult++;
      offsetBuffer = nextOffsetBuffer;
    }
    return result;
  }

  public stopRecording() {
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.audioBuffer = [];
    this.totalSamples = 0;
    this.silenceCounter = 0;
    this.pendingAudioQueue = [];
    this.isProcessing = false;
  }

  public destroy() {
    this.stopRecording();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.isModelReady = false;
    this.isModelLoading = false;
  }
}

// Global singleton instance so model stays cached in browser RAM across component renders
export const whisperClient = new WhisperClient();

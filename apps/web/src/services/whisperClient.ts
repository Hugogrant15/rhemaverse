/**
 * RhemaVerse Offline Speech Recognition Client
 * Powered by Whisper WASM / ONNX running locally inside a Web Worker.
 * Loads 100% locally from /models/ and /wasm/ with zero external internet dependencies.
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
  private processorNode: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private audioBuffer: Float32Array[] = [];
  private totalSamples = 0;
  private silenceFrames = 0;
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
          console.info('[WhisperClient] Offline AI Model is ready for on-device transcription.');
          this.onProgressCallback?.({ status: 'ready', message: 'Offline AI Model Ready' });
        } else if (data.status === 'progress') {
          const p = data.progress;
          const pct = p?.progress ? Math.round(p.progress) : undefined;
          this.onProgressCallback?.({
            status: 'progress',
            progress: pct,
            file: p?.file,
            message: pct !== undefined ? `Loading Offline Model: ${pct}%` : 'Loading model...'
          });
        } else if (data.status === 'loading') {
          this.isModelLoading = true;
          this.onProgressCallback?.({ status: 'loading', message: data.message });
        } else if (data.status === 'error') {
          this.isModelLoading = false;
          this.isProcessing = false;
          console.error('[WhisperClient] Worker error:', data.error);
          this.onProgressCallback?.({ status: 'error', error: data.error });
        } else if (data.status === 'complete') {
          this.isProcessing = false;
          const text = (data.text || '').trim();
          if (text) {
            console.log('[WhisperClient] Transcript emitted:', `"${text}"`);
            this.onTranscriptCallback?.(text);
          }
          // Process next audio chunk if queued
          this.processNextQueue();
        }
      };

      this.worker.onerror = (err) => {
        console.error('[WhisperClient] Worker script error:', err);
        this.isModelLoading = false;
        this.isProcessing = false;
        this.onProgressCallback?.({ status: 'error', error: 'Worker error: ' + err.message });
      };
    } catch (err: any) {
      console.warn('[WhisperClient] Failed to initialize Whisper worker:', err);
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
    console.log('[WhisperClient] Requesting worker to LOAD local model...');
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
    audioCtx: AudioContext,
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
      // Ensure AudioContext is active
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch((e) => console.warn('Could not resume audio context:', e));
      }

      const source = audioCtx.createMediaStreamSource(stream);
      this.sourceNode = source;

      // 4096 buffer size gives ~85-92ms frames at 44.1/48kHz
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      this.processorNode = processor;

      this.audioBuffer = [];
      this.totalSamples = 0;
      this.silenceFrames = 0;
      this.isProcessing = false;
      this.pendingAudioQueue = [];

      const sampleRate = audioCtx.sampleRate;
      // Speech threshold: 0.003 handles soft speech and hall distance
      const speechRmsThreshold = 0.003;
      // Max silence before triggering flush: ~600ms (approx 7 frames of 4096 at 48kHz)
      const silenceFramesThreshold = Math.max(5, Math.round((sampleRate * 0.6) / 4096));
      // Min speech duration: at least 1.0 second of speech for complete phrases (e.g. "John 3:16")
      const minSpeechSamples = sampleRate * 1.0;
      // Max utterance duration before auto-flush: 3.5s
      const maxSpeechSamples = sampleRate * 3.5;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);

        // Calculate RMS energy
        let sum = 0;
        for (let i = 0; i < inputData.length; i++) {
          sum += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sum / inputData.length);
        const isSpeaking = rms >= speechRmsThreshold;

        if (isSpeaking) {
          this.silenceFrames = 0;
          this.audioBuffer.push(new Float32Array(inputData));
          this.totalSamples += inputData.length;
        } else if (this.totalSamples > 0) {
          this.silenceFrames++;
          this.audioBuffer.push(new Float32Array(inputData));
          this.totalSamples += inputData.length;

          // If silence detected after sufficient speech, flush
          if (this.silenceFrames >= silenceFramesThreshold) {
            if (this.totalSamples >= minSpeechSamples) {
              this.flushBuffer(sampleRate);
            }
          }
        }

        // Safety limit: if speech continues for 3.5s without pause, auto-flush
        if (this.totalSamples >= maxSpeechSamples) {
          this.flushBuffer(sampleRate);
        }
      };

      source.connect(processor);
      // Keep script processor active by connecting to destination with silent gain
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      processor.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      console.log('[WhisperClient] Audio pipeline attached to active microphone stream.');
    } catch (err) {
      console.error('[WhisperClient] Failed to setup Whisper audio pipeline:', err);
    }
  }

  private flushBuffer(sampleRate: number) {
    if (this.audioBuffer.length === 0) return;

    // Concatenate collected frames
    const merged = new Float32Array(this.totalSamples);
    let offset = 0;
    for (const chunk of this.audioBuffer) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    // Reset buffer for next utterance
    this.audioBuffer = [];
    this.totalSamples = 0;
    this.silenceFrames = 0;

    // Downsample to 16,000 Hz for Whisper model
    const resampled = this.downsampleTo16k(merged, sampleRate);

    // Peak AGC Normalization: scale speech up to standard 0.75 amplitude
    // Without this, quiet mic feeds produce empty string / nospeech token in Whisper!
    let maxAmp = 0;
    for (let i = 0; i < resampled.length; i++) {
      const abs = Math.abs(resampled[i]);
      if (abs > maxAmp) maxAmp = abs;
    }
    if (maxAmp > 0.001) {
      const targetGain = Math.min(25.0, 0.75 / maxAmp);
      for (let i = 0; i < resampled.length; i++) {
        resampled[i] *= targetGain;
      }
    }

    // Queue for transcription
    this.pendingAudioQueue.push(resampled);
    this.processNextQueue();
  }

  private processNextQueue() {
    if (this.isProcessing || this.pendingAudioQueue.length === 0) return;
    if (!this.isModelReady) {
      console.warn('[WhisperClient] Audio buffered, waiting for local model to finish loading...');
      return;
    }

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
    this.audioBuffer = [];
    this.totalSamples = 0;
    this.silenceFrames = 0;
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

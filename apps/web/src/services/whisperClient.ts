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
  private preRollBuffer: Float32Array[] = [];
  private speechBuffer: Float32Array[] = [];
  private totalSpeechSamples = 0;
  private isSpeaking = false;
  private silenceFrames = 0;
  private consecutiveSpeechFrames = 0;
  private ambientNoiseFloor = 0.005;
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

      // 2048 buffer size gives ~42ms frames for rapid sub-50ms reaction
      const processor = audioCtx.createScriptProcessor(2048, 1, 1);
      this.processorNode = processor;

      this.preRollBuffer = [];
      this.speechBuffer = [];
      this.totalSpeechSamples = 0;
      this.isSpeaking = false;
      this.silenceFrames = 0;
      this.consecutiveSpeechFrames = 0;
      this.ambientNoiseFloor = 0.005;
      this.isProcessing = false;
      this.pendingAudioQueue = [];

      const sampleRate = audioCtx.sampleRate;
      // Fast pause detection: trigger transcription after ~320ms of silence post-speech
      const silenceFramesThreshold = Math.max(4, Math.round((sampleRate * 0.32) / 2048));
      // Min speech duration: at least 0.8s for fast scripture utterances
      const minSpeechSamples = sampleRate * 0.8;
      // Max utterance duration before auto-flush: 5.5s
      const maxSpeechSamples = sampleRate * 5.5;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);

        // Calculate RMS energy of current audio frame
        let sum = 0;
        for (let i = 0; i < inputData.length; i++) {
          sum += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sum / inputData.length);

        if (!this.isSpeaking) {
          // Adaptively track ambient background noise floor
          this.ambientNoiseFloor = this.ambientNoiseFloor * 0.95 + rms * 0.05;
          // Dynamic threshold: at least 0.012, or 2.8x ambient noise
          const speechThreshold = Math.max(0.012, this.ambientNoiseFloor * 2.8);

          if (rms >= speechThreshold) {
            this.consecutiveSpeechFrames++;
            // Require 2 consecutive frames (~180ms) above threshold to rule out room clicks / keyboard taps
            if (this.consecutiveSpeechFrames >= 2) {
              this.isSpeaking = true;
              this.silenceFrames = 0;
              // Prepend pre-roll buffer so the first syllable (e.g. "J" in "John") is never clipped!
              this.speechBuffer = [...this.preRollBuffer, new Float32Array(inputData)];
              this.totalSpeechSamples = this.speechBuffer.reduce((acc, b) => acc + b.length, 0);
              this.preRollBuffer = [];
            }
          } else {
            this.consecutiveSpeechFrames = 0;
            // Maintain 5 frames (~210ms) of pre-roll ring buffer
            this.preRollBuffer.push(new Float32Array(inputData));
            if (this.preRollBuffer.length > 5) {
              this.preRollBuffer.shift();
            }
          }
        } else {
          // Currently accumulating speech
          this.speechBuffer.push(new Float32Array(inputData));
          this.totalSpeechSamples += inputData.length;

          const speechThreshold = Math.max(0.012, this.ambientNoiseFloor * 2.8);
          if (rms < speechThreshold * 0.7) {
            this.silenceFrames++;
            // Flush once natural pause occurs after sufficient speech
            if (this.silenceFrames >= silenceFramesThreshold && this.totalSpeechSamples >= minSpeechSamples) {
              this.flushSpeechBuffer(sampleRate);
            }
          } else {
            this.silenceFrames = 0;
          }

          // Safety limit: flush if speech reaches max utterance length
          if (this.totalSpeechSamples >= maxSpeechSamples) {
            this.flushSpeechBuffer(sampleRate);
          }
        }
      };

      source.connect(processor);
      // Keep script processor active by connecting to destination with silent gain
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      processor.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      console.log('[WhisperClient] Adaptive audio pipeline attached to active microphone stream.');
    } catch (err) {
      console.error('[WhisperClient] Failed to setup Whisper audio pipeline:', err);
    }
  }

  private flushSpeechBuffer(sampleRate: number) {
    if (this.speechBuffer.length === 0) return;

    // Concatenate collected frames
    const merged = new Float32Array(this.totalSpeechSamples);
    let offset = 0;
    for (const chunk of this.speechBuffer) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    // Reset buffer and state for next utterance
    this.speechBuffer = [];
    this.totalSpeechSamples = 0;
    this.isSpeaking = false;
    this.silenceFrames = 0;
    this.consecutiveSpeechFrames = 0;

    // High quality linear interpolation resample to 16,000 Hz for Whisper model
    const resampled = this.resampleTo16k(merged, sampleRate);

    // Peak amplitude check: ignore ambient noise bursts
    let maxAmp = 0;
    for (let i = 0; i < resampled.length; i++) {
      const abs = Math.abs(resampled[i]);
      if (abs > maxAmp) maxAmp = abs;
    }

    if (maxAmp < 0.02) {
      // Audio level too low for real human speech (just room hiss/noise)
      return;
    }

    // Gentle AGC: scale towards 0.65 amplitude (max gain capped at 4.0x)
    const targetGain = Math.min(4.0, 0.65 / maxAmp);
    for (let i = 0; i < resampled.length; i++) {
      resampled[i] = Math.max(-1.0, Math.min(1.0, resampled[i] * targetGain));
    }

    console.log(`[WhisperClient] Utterance captured: ${(resampled.length / 16000).toFixed(1)}s (peak: ${maxAmp.toFixed(3)}, gain: ${targetGain.toFixed(1)}x)`);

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

  private resampleTo16k(buffer: Float32Array, inputRate: number): Float32Array {
    if (inputRate === 16000) return buffer;
    const ratio = inputRate / 16000;
    const newLength = Math.round(buffer.length / ratio);
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const origIndex = i * ratio;
      const index1 = Math.floor(origIndex);
      const index2 = Math.min(index1 + 1, buffer.length - 1);
      const frac = origIndex - index1;
      result[i] = buffer[index1] * (1 - frac) + buffer[index2] * frac;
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
    this.preRollBuffer = [];
    this.speechBuffer = [];
    this.totalSpeechSamples = 0;
    this.isSpeaking = false;
    this.silenceFrames = 0;
    this.consecutiveSpeechFrames = 0;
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

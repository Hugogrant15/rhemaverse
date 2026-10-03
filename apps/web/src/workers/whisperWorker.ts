import { pipeline, env } from '@xenova/transformers';

// Configure transformers.js to load exclusively from local public/ directory
// NEVER contact Hugging Face or external CDNs!
env.allowLocalModels = true;
env.allowRemoteModels = false;
env.localModelPath = '/models/';

// Set wasm paths to load from local public/wasm/ directory
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.wasmPaths = '/wasm/';
  // Use multi-threaded SIMD when SharedArrayBuffer is available
  const threads = typeof self !== 'undefined' && 'SharedArrayBuffer' in self
    ? Math.min(4, Math.max(2, (self.navigator?.hardwareConcurrency || 4) - 1))
    : 1;
  env.backends.onnx.wasm.numThreads = threads;
}

class PipelineSingleton {
  static task: any = 'automatic-speech-recognition';
  static model = 'whisper-tiny.en';
  static instance: any = null;

  static async getInstance(progress_callback?: (data: any) => void) {
    if (this.instance === null) {
      console.log('[Whisper Worker] Loading local model from /models/whisper-tiny.en...');
      this.instance = await pipeline(this.task, this.model, {
        progress_callback,
        quantized: true,
      });
      console.log('[Whisper Worker] Local Whisper model loaded and ready!');
    }
    return this.instance;
  }
}

self.addEventListener('message', async (event: MessageEvent) => {
  const { type, data } = event.data;

  if (type === 'LOAD') {
    try {
      self.postMessage({ status: 'loading', message: 'Loading 100% Offline Whisper AI...' });
      await PipelineSingleton.getInstance((progress: any) => {
        self.postMessage({ status: 'progress', progress });
      });
      self.postMessage({ status: 'ready', message: 'Offline Whisper Model Ready (100% On-Device)' });
    } catch (err: any) {
      console.error('[Whisper Worker] Load error:', err);
      self.postMessage({ status: 'error', error: err?.message || String(err) });
    }
  } else if (type === 'TRANSCRIBE') {
    try {
      const transcriber = await PipelineSingleton.getInstance();
      const audioData = data.audio; // Float32Array (16kHz mono, normalized)

      if (!audioData || audioData.length < 1600) {
        // Less than 0.1s is empty
        self.postMessage({ status: 'complete', text: '' });
        return;
      }

      console.log(`[Whisper Worker] Transcribing ${audioData.length} samples (${(audioData.length / 16000).toFixed(1)}s)...`);
      
      // Native English transcription with return_timestamps: false and fast token limit
      const output = await transcriber(audioData, {
        return_timestamps: false,
        max_new_tokens: 28,
        chunk_length_s: 0
      });

      let text = Array.isArray(output) ? output[0]?.text : output?.text;
      text = (text || '').trim();
      
      // Filter out hallucinated music, blank audio, and sound tags like [music], (bell dings), *clap*, etc.
      text = text
        .replace(/\[.*?\]/g, '')
        .replace(/\(.*?\)/g, '')
        .replace(/\*.*?\*/g, '')
        .replace(/^[.\s,-]+|[.\s,-]+$/g, '')
        .trim();

      if (text) {
        console.log('[Whisper Worker] Recognized text:', `"${text}"`);
        self.postMessage({ status: 'complete', text });
      } else {
        console.log('[Whisper Worker] No speech detected in chunk.');
        self.postMessage({ status: 'complete', text: '' });
      }
    } catch (err: any) {
      console.error('[Whisper Worker] Transcribe error:', err);
      self.postMessage({ status: 'error', error: err?.message || String(err) });
    }
  }
});

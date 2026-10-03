import { pipeline, env } from '@xenova/transformers';

// Configure transformers.js to load exclusively from local public/ directory
// NEVER contact Hugging Face or external CDNs!
env.allowLocalModels = true;
env.allowRemoteModels = false;
env.localModelPath = '/models/';

// Set wasm paths to load from local public/wasm/ directory
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.wasmPaths = '/wasm/';
  env.backends.onnx.wasm.numThreads = 1;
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
      const audioData = data.audio; // Float32Array (16kHz mono)

      if (!audioData || audioData.length === 0) {
        self.postMessage({ status: 'complete', text: '' });
        return;
      }

      console.log(`[Whisper Worker] Transcribing ${audioData.length} samples (${(audioData.length / 16000).toFixed(1)}s)...`);
      const output = await transcriber(audioData, {
        chunk_length_s: 30,
        stride_length_s: 5,
        language: 'english',
        task: 'transcribe',
        return_timestamps: false
      });

      const text = Array.isArray(output) ? output[0]?.text : output?.text;
      console.log('[Whisper Worker] Recognized text:', text);
      self.postMessage({ status: 'complete', text: text || '' });
    } catch (err: any) {
      console.error('[Whisper Worker] Transcribe error:', err);
      self.postMessage({ status: 'error', error: err?.message || String(err) });
    }
  }
});

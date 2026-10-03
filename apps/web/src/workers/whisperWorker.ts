import { pipeline, env } from '@xenova/transformers';

// Configure transformers.js to use browser Cache Storage
env.allowLocalModels = false;
env.useBrowserCache = true;

// Disable multi-threading proxy workers if running inside a Web Worker
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

class PipelineSingleton {
  static task: any = 'automatic-speech-recognition';
  static model = 'Xenova/whisper-tiny.en';
  static instance: any = null;

  static async getInstance(progress_callback?: (data: any) => void) {
    if (this.instance === null) {
      this.instance = await pipeline(this.task, this.model, {
        progress_callback,
        quantized: true,
      });
    }
    return this.instance;
  }
}

self.addEventListener('message', async (event: MessageEvent) => {
  const { type, data } = event.data;

  if (type === 'LOAD') {
    try {
      self.postMessage({ status: 'loading', message: 'Initializing Whisper model...' });
      await PipelineSingleton.getInstance((progress: any) => {
        self.postMessage({ status: 'progress', progress });
      });
      self.postMessage({ status: 'ready', message: 'Offline Whisper model is ready.' });
    } catch (err: any) {
      self.postMessage({ status: 'error', error: err?.message || String(err) });
    }
  } else if (type === 'TRANSCRIBE') {
    try {
      const transcriber = await PipelineSingleton.getInstance();
      const audioData = data.audio; // Float32Array (16kHz mono)

      const output = await transcriber(audioData, {
        chunk_length_s: 30,
        stride_length_s: 5,
        language: 'english',
        task: 'transcribe',
        return_timestamps: false
      });

      const text = Array.isArray(output) ? output[0]?.text : output?.text;
      self.postMessage({ status: 'complete', text: text || '' });
    } catch (err: any) {
      self.postMessage({ status: 'error', error: err?.message || String(err) });
    }
  }
});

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
      const audioData = data.audio; // Float32Array (16kHz mono, normalized)

      if (!audioData || audioData.length < 1600) {
        // Less than 0.1s is empty
        self.postMessage({ status: 'complete', text: '' });
        return;
      }

      console.log(`[Whisper Worker] Transcribing ${audioData.length} samples (${(audioData.length / 16000).toFixed(1)}s)...`);
      
      // Direct transcription: DO NOT pass chunk_length_s or stride_length_s on short speech chunks!
      const output = await transcriber(audioData, {
        language: 'english',
        task: 'transcribe',
        return_timestamps: false
      });

      let text = Array.isArray(output) ? output[0]?.text : output?.text;
      text = (text || '').trim();
      
      // Filter out hallucinated music / sound tags like [music], (bell dings), etc.
      text = text.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '').replace(/^[.\s,-]+|[.\s,-]+$/g, '').trim();

      console.log('[Whisper Worker] Recognized text:', `"${text}"`);
      self.postMessage({ status: 'complete', text });
    } catch (err: any) {
      console.error('[Whisper Worker] Transcribe error:', err);
      self.postMessage({ status: 'error', error: err?.message || String(err) });
    }
  }
});

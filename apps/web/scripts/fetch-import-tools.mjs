// Copies the PDF reader (pdf.js) and the photo text reader (Tesseract OCR + English data) into
// public/vendor, so importing a Rhapsody PDF or photo works with no internet, like the bundled Bibles.
// They are loaded from /vendor only when a file is imported, so they never slow the console down.
//
//   npm run import-tools:fetch
//
// Installs the exact versions into a temporary folder (not this workspace) and copies the files needed.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGES = ['tesseract.js@7.0.0', 'pdfjs-dist@5.4.394', '@tesseract.js-data/eng@1.0.0'];
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'public', 'vendor');
const tmp = mkdtempSync(join(tmpdir(), 'rv-import-tools-'));

try {
  execSync(`npm install --no-save --prefix "${tmp}" ${PACKAGES.join(' ')}`, { stdio: 'inherit' });
  const nm = join(tmp, 'node_modules');
  const files = [
    ['pdfjs-dist/build/pdf.min.mjs', 'pdf/pdf.min.mjs'],
    ['pdfjs-dist/build/pdf.worker.min.mjs', 'pdf/pdf.worker.min.mjs'],
    ['tesseract.js/dist/tesseract.esm.min.js', 'ocr/tesseract.esm.min.js'],
    ['tesseract.js/dist/worker.min.js', 'ocr/worker.min.js'],
    // The engine picks the build the computer supports
    ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'ocr/core/tesseract-core-lstm.wasm.js'],
    ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'ocr/core/tesseract-core-simd-lstm.wasm.js'],
    ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'ocr/core/tesseract-core-relaxedsimd-lstm.wasm.js'],
    ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'ocr/lang/eng.traineddata.gz']
  ];
  for (const [from, to] of files) {
    mkdirSync(dirname(join(out, to)), { recursive: true });
    cpSync(join(nm, from), join(out, to));
    console.log('copied', to);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

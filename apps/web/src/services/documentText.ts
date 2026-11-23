/**
 * Reads the text out of a file the operator imports: a PDF, a photo / screenshot, or a text file.
 * The PDF reader (pdf.js) and the photo reader (Tesseract OCR) are bundled under public/vendor
 * (`npm run import-tools:fetch`) and loaded only when needed, so importing works with no internet.
 *
 * Paragraph breaks are kept as blank lines and headings stay on their own line, so the Rhapsody parser
 * can find the parts of the page.
 */

const VENDOR = `${import.meta.env.BASE_URL}vendor`;

export type ReadProgress = (message: string, fraction?: number) => void;

// ---------- the parts of pdf.js and Tesseract we use ----------

interface PdfTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}
interface PdfPage {
  getTextContent(): Promise<{ items: Array<PdfTextItem | { type: string }> }>;
  getViewport(o: { scale: number }): { width: number; height: number };
  render(o: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number }; canvas?: HTMLCanvasElement }): { promise: Promise<void> };
}
interface PdfDocument {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
}
interface PdfJs {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(o: { data: ArrayBuffer }): { promise: Promise<PdfDocument> };
}

interface OcrParagraph {
  text: string;
}
interface OcrBlock {
  paragraphs?: OcrParagraph[];
}
interface OcrWorker {
  recognize(image: Blob | HTMLCanvasElement, options?: object, output?: object): Promise<{ data: { text: string; blocks?: OcrBlock[] | null } }>;
  terminate(): Promise<unknown>;
}
interface TesseractModule {
  createWorker(lang: string, oem: number, options: object): Promise<OcrWorker>;
}

let pdfjsPromise: Promise<PdfJs> | null = null;
function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= (import(/* @vite-ignore */ `${VENDOR}/pdf/pdf.min.mjs`) as Promise<PdfJs>).then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = `${VENDOR}/pdf/pdf.worker.min.mjs`;
    return pdfjs;
  });
  return pdfjsPromise;
}

async function createOcrWorker(onProgress?: ReadProgress): Promise<OcrWorker> {
  const mod = (await import(/* @vite-ignore */ `${VENDOR}/ocr/tesseract.esm.min.js`)) as { default?: TesseractModule } & Partial<TesseractModule>;
  const tesseract = (mod.default ?? mod) as TesseractModule;
  return tesseract.createWorker('eng', 1, {
    workerPath: `${VENDOR}/ocr/worker.min.js`,
    corePath: `${VENDOR}/ocr/core`,
    langPath: `${VENDOR}/ocr/lang`,
    gzip: true,
    // Keep the English data in the browser so the next import starts faster
    cacheMethod: 'write',
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.('Reading the words…', m.progress);
    }
  });
}

/** The words in a picture, one paragraph per block of text the reader found */
async function ocrCanvas(worker: OcrWorker, canvas: HTMLCanvasElement): Promise<string> {
  const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
  const paragraphs = (data.blocks ?? []).flatMap((b) => b.paragraphs ?? []).map((p) => p.text.trim()).filter(Boolean);
  return paragraphs.length > 0 ? paragraphs.join('\n\n') : data.text;
}

/**
 * Reads a photo of a page or a two-page spread. The photo is first enlarged and turned into clean black
 * text on white (which also removes highlighter marks); then, if there is a clear gap down the middle
 * (two pages / two columns side by side), each side is read on its own so lines don't run across.
 */
async function ocr(worker: OcrWorker, image: Blob | HTMLCanvasElement): Promise<string> {
  const page = image instanceof HTMLCanvasElement ? image : await blobToCanvas(image);
  const clean = blackAndWhite(page);
  const parts = splitColumns(clean);
  const texts: string[] = [];
  for (const part of parts) texts.push(await ocrCanvas(worker, part));
  return texts.join('\n\n');
}

async function blobToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

/** Enlarged (small text reads badly), grey, then split into black and white at the best threshold (Otsu) */
function blackAndWhite(source: HTMLCanvasElement): HTMLCanvasElement {
  const scale = Math.min(4, Math.max(1, 2400 / source.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = img.data;
  const grey = new Uint8Array(px.length / 4);
  const histogram = new Array<number>(256).fill(0);
  for (let i = 0; i < grey.length; i++) {
    const g = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
    grey[i] = g;
    histogram[g]++;
  }
  // Printed text is near-black: never let a light background (highlighter green, the grey scripture box)
  // fall on the dark side, or it turns into a solid block over the words
  const threshold = Math.min(otsu(histogram, grey.length), 150);
  // Backgrounds go white; the letters keep their grey edges (hard black-and-white thins strokes: "Christ" → "Chnst")
  for (let i = 0; i < grey.length; i++) {
    const v = grey[i] > threshold ? 255 : grey[i];
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function otsu(histogram: number[], total: number): number {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];
  let sumBack = 0;
  let weightBack = 0;
  let best = 0;
  let threshold = 128;
  for (let t = 0; t < 256; t++) {
    weightBack += histogram[t];
    if (weightBack === 0) continue;
    const weightFore = total - weightBack;
    if (weightFore === 0) break;
    sumBack += t * histogram[t];
    const meanBack = sumBack / weightBack;
    const meanFore = (sum - sumBack) / weightFore;
    const between = weightBack * weightFore * (meanBack - meanFore) ** 2;
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

/** Splits at the widest empty vertical strip in the middle of the page, if there is one */
function splitColumns(canvas: HTMLCanvasElement): HTMLCanvasElement[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [canvas];
  const { width, height } = canvas;
  const px = ctx.getImageData(0, 0, width, height).data;
  const ink = new Array<number>(width).fill(0);
  let textRows = 0;
  for (let y = 0; y < height; y++) {
    let rowInk = 0;
    for (let x = 0; x < width; x++) if (px[(y * width + x) * 4] < 255) rowInk++;
    // Rows that are mostly ink are rules, bars or the photo's edge, not text: they'd bridge the gap
    if (rowInk > width * 0.35) continue;
    textRows++;
    for (let x = 0; x < width; x++) if (px[(y * width + x) * 4] < 255) ink[x]++;
  }
  // "Empty" allows a few specks (dust, a fold, a short rule that crosses the gap)
  const empty = (x: number) => ink[x] <= textRows * 0.02;
  let bestStart = -1;
  let bestLength = 0;
  for (let x = Math.floor(width * 0.3); x < width * 0.7; x++) {
    if (!empty(x)) continue;
    let end = x;
    while (end < width * 0.7 && empty(end)) end++;
    if (end - x > bestLength) {
      bestLength = end - x;
      bestStart = x;
    }
    x = end;
  }
  if (bestStart < 0 || bestLength < width * 0.008) return [canvas];
  const cut = bestStart + Math.floor(bestLength / 2);
  return [crop(canvas, 0, cut), crop(canvas, cut, width)];
}

function crop(source: HTMLCanvasElement, from: number, to: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = to - from;
  canvas.height = source.height;
  canvas.getContext('2d')?.drawImage(source, from, 0, to - from, source.height, 0, 0, to - from, source.height);
  return canvas;
}

// ---------- PDF ----------

/** One page's text, rebuilt into lines; a blank line where a new paragraph starts (indent or a gap) */
function pageText(items: PdfTextItem[]): string {
  const lines: Array<{ y: number; x: number; h: number; text: string }> = [];
  for (const item of items) {
    if (!item.str.trim()) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    const h = item.height || Math.abs(item.transform[3]) || 10;
    const line = lines.find((l) => Math.abs(l.y - y) < h * 0.5);
    if (line) {
      // Items on the same line, in reading order
      line.text = x < line.x ? `${item.str}${needsSpace(item.str, line.text) ? ' ' : ''}${line.text}` : `${line.text}${needsSpace(line.text, item.str) ? ' ' : ''}${item.str}`;
      line.x = Math.min(line.x, x);
    } else {
      lines.push({ y, x, h, text: item.str });
    }
  }
  lines.sort((a, b) => b.y - a.y);
  if (lines.length === 0) return '';

  const left = Math.min(...lines.map((l) => l.x));
  const lineHeight = median(lines.slice(1).map((l, i) => lines[i].y - l.y).filter((d) => d > 0)) || 12;
  const out: string[] = [];
  lines.forEach((line, i) => {
    const gap = i > 0 ? lines[i - 1].y - line.y : 0;
    const indented = line.x - left > line.h * 0.8;
    if (i > 0 && (gap > lineHeight * 1.45 || indented)) out.push('');
    out.push(line.text.trim());
  });
  return out.join('\n');
}

function needsSpace(before: string, after: string): boolean {
  return !/\s$/.test(before) && !/^\s/.test(after);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

async function readPdf(file: File, onProgress?: ReadProgress): Promise<string> {
  onProgress?.('Opening the PDF…');
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  let worker: OcrWorker | null = null;
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      onProgress?.(`Reading page ${n} of ${doc.numPages}…`, (n - 1) / doc.numPages);
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const text = pageText(content.items.filter((i): i is PdfTextItem => 'str' in i));
      if (text.replace(/\s/g, '').length > 40) {
        pages.push(text);
        continue;
      }
      // A scanned page (a picture of text): draw it and read the picture
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      worker ??= await createOcrWorker();
      pages.push(await ocr(worker, canvas));
    }
  } finally {
    await worker?.terminate();
  }
  return pages.join('\n\n');
}

// ---------- entry point ----------

export function isImportableFile(file: File): boolean {
  return file.type === 'application/pdf' || file.type.startsWith('image/') || file.type.startsWith('text/') || /\.(pdf|txt|png|jpe?g|webp)$/i.test(file.name);
}

/** The text of a PDF, photo or text file. Throws with a plain-language message when it can't be read. */
export async function readTextFromFile(file: File, onProgress?: ReadProgress): Promise<string> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return readPdf(file, onProgress);
  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name)) {
    onProgress?.('Getting the photo reader ready…');
    const worker = await createOcrWorker(onProgress);
    try {
      return await ocr(worker, file);
    } finally {
      await worker.terminate();
    }
  }
  if (file.type.startsWith('text/') || /\.txt$/i.test(file.name)) return file.text();
  throw new Error('This file type can’t be read. Use a PDF, a photo (JPG / PNG) or a text file.');
}

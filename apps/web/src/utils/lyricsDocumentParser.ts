/**
 * Pure TypeScript smart parser for Church Songsheets (PDF, Text, ChordPro, CCLI)
 */

export interface ParsedSongDocument {
  title: string;
  artist?: string;
  lyrics: string;
}

/**
 * Extracts plain text from raw PDF ArrayBuffer by parsing text object streams (BT...ET / Tj / TJ)
 */
export function extractTextFromPdfBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';
  // Convert binary to ascii string in chunks to avoid call stack limits
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    str += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunkSize)));
  }

  const textPieces: string[] = [];

  // Match PDF Text Objects: BT ... ET
  const btRegex = /BT[\s\S]*?ET/g;
  let match: RegExpExecArray | null;

  while ((match = btRegex.exec(str)) !== null) {
    const block = match[0];

    // 1. Literal strings: (Hello World) Tj
    const tjRegex = /\((.*?)\)\s*Tj/g;
    let tjMatch: RegExpExecArray | null;
    while ((tjMatch = tjRegex.exec(block)) !== null) {
      const clean = tjMatch[1]
        .replace(/\\([()\\])/g, '$1')
        .replace(/\\r/g, '\n')
        .replace(/\\n/g, '\n');
      textPieces.push(clean);
    }

    // 2. Kerning arrays: [(Hello) 20 (World)] TJ
    const tjArrayRegex = /\[(.*?)\]\s*TJ/g;
    let arrMatch: RegExpExecArray | null;
    while ((arrMatch = tjArrayRegex.exec(block)) !== null) {
      const inner = arrMatch[1];
      const strParts = inner.match(/\((.*?)\)/g);
      if (strParts) {
        const line = strParts
          .map((s) => s.slice(1, -1).replace(/\\([()\\])/g, '$1'))
          .join('');
        textPieces.push(line);
      }
    }
  }

  if (textPieces.length > 0) {
    return textPieces.join('\n');
  }

  // Fallback: clean general ASCII printable sequences
  const rawClean = str.replace(/[^\x20-\x7E\n\r]/g, ' ');
  return rawClean;
}

/**
 * Normalizes church songs, detecting stanzas, verses, and choruses
 */
export function formatRawLyrics(raw: string): string {
  return raw
    // Clean ChordPro chords: [G], [Em], [D/F#]
    .replace(/\[[A-G][b#]?(?:m|maj|min|dim|aug|sus)?[0-9]?(?:\/[A-G][b#]?)?\]/g, '')
    // Normalize line endings
    .replace(/\r\n/g, '\n')
    // Remove repeated whitespace
    .replace(/[ \t]+/g, ' ')
    // Ensure section headers are clean
    .replace(/(?:^|\n)\s*(verse\s*\d*|chorus\s*\d*|bridge\s*\d*|intro|outro|pre-chorus)\s*(?::|$)/gi, '\n\n[$1]\n')
    .trim();
}

/**
 * Parses an uploaded file (.pdf, .txt, .chordpro, .ccli) into a structured song
 */
export async function parseSongFile(file: File): Promise<ParsedSongDocument> {
  const fileName = file.name.replace(/\.[^/.]+$/, '');
  let detectedTitle = fileName;
  let detectedArtist = '';

  // Extract "Title - Artist" or "Artist - Title" from filename
  if (fileName.includes(' - ')) {
    const parts = fileName.split(' - ');
    detectedTitle = parts[0].trim();
    detectedArtist = parts[1].trim();
  }

  let rawContent = '';

  if (file.name.toLowerCase().endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    rawContent = extractTextFromPdfBuffer(buffer);
  } else {
    rawContent = await file.text();
  }

  const formattedLyrics = formatRawLyrics(rawContent);

  return {
    title: detectedTitle,
    artist: detectedArtist,
    lyrics: formattedLyrics
  };
}

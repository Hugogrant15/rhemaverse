
import { BOOK_ALIASES } from './bookAliases';

export interface ParsedScripture {
  book: string;
  chapter: number;
  startVerse: number;
  endVerse?: number;
  confidence: number;
}

export function parseScriptureFromTranscript(text: string): ParsedScripture | null {
  const normalized = text.toLowerCase()
    .replace(/\bfirst\b/g, '1')
    .replace(/\bsecond\b/g, '2')
    .replace(/\bthird\b/g, '3');

  // Direct reference: "Joshua 24:15", "1 Corinthians 13:4-8"
  const directPattern = /\b(\d?\s*[a-z]+)\s+(\d+)[:\s]+(\d+)(?:\s*(?:-|to|through)\s*(\d+))?\b/i;
  const match = normalized.match(directPattern);
  if (match) {
    const book = BOOK_ALIASES[match[1].trim()];
    if (book) {
      return {
        book,
        chapter: parseInt(match[2], 10),
        startVerse: parseInt(match[3], 10),
        endVerse: match[4] ? parseInt(match[4], 10) : undefined,
        confidence: 0.98
      };
    }
  }

  // Conversational reference: "book of [Book] chapter [X] verse [Y]"
  const convPattern = /(?:book of\s+)?(\d?\s*[a-z]+)(?:[,\s]+chapter\s*(?:number)?\s*(\d+))(?:[,\s]+verses?\s*(\d+)(?:\s*(?:to|through|-)\s*(\d+))?)?/i;
  const convMatch = normalized.match(convPattern);
  if (convMatch) {
    const book = BOOK_ALIASES[convMatch[1].trim()];
    if (book) {
      return {
        book,
        chapter: parseInt(convMatch[2], 10),
        startVerse: convMatch[3] ? parseInt(convMatch[3], 10) : 1,
        endVerse: convMatch[4] ? parseInt(convMatch[4], 10) : undefined,
        confidence: 0.92
      };
    }
  }

  return null;
}

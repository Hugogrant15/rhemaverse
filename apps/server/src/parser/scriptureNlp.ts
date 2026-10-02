import { BOOK_ALIASES } from './bookAliases';

export interface ParsedScripture {
  book: string;
  chapter: number;
  startVerse: number;
  endVerse?: number;
  confidence: number;
}

const NUMBER_WORDS: Record<string, number> = {
  'one': 1, 'first': 1, 'won': 1,
  'two': 2, 'second': 2, 'too': 2,
  'three': 3, 'third': 3,
  'four': 4, 'fourth': 4, 'for': 4,
  'five': 5, 'fifth': 5,
  'six': 6, 'sixth': 6,
  'seven': 7, 'seventh': 7,
  'eight': 8, 'eighth': 8, 'ate': 8,
  'nine': 9, 'ninth': 9,
  'ten': 10, 'tenth': 10,
  'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
  'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
  'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50
};

export function parseScriptureFromTranscript(text: string): ParsedScripture | null {
  let normalized = text.toLowerCase()
    .replace(/\b1st\b/g, '1')
    .replace(/\b2nd\b/g, '2')
    .replace(/\b3rd\b/g, '3')
    .replace(/\bfirst\b/g, '1')
    .replace(/\bsecond\b/g, '2')
    .replace(/\bthird\b/g, '3')
    .replace(/\bthe book of\b/g, '')
    .replace(/\bthe gospel of\b/g, '')
    .replace(/\bthe epistle of\b/g, '')
    .trim();

  // Convert spoken number words to digits
  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    const wordRegex = new RegExp(`\\b${word}\\b`, 'g');
    normalized = normalized.replace(wordRegex, String(val));
  }

  // Direct reference: "Joshua 24:15", "1 Corinthians 13:4-8", "romans 8 28"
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

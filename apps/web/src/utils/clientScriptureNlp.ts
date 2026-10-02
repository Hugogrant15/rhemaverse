const BOOK_MAP: Record<string, string> = {
  'genesis': 'Genesis', 'gen': 'Genesis',
  'exodus': 'Exodus', 'exo': 'Exodus',
  'leviticus': 'Leviticus', 'lev': 'Leviticus',
  'numbers': 'Numbers', 'num': 'Numbers',
  'deuteronomy': 'Deuteronomy', 'deut': 'Deuteronomy',
  'joshua': 'Joshua', 'josh': 'Joshua',
  'judges': 'Judges', 'ruth': 'Ruth',
  '1 samuel': '1 Samuel', 'first samuel': '1 Samuel',
  '2 samuel': '2 Samuel', 'second samuel': '2 Samuel',
  '1 kings': '1 Kings', 'first kings': '1 Kings',
  '2 kings': '2 Kings', 'second kings': '2 Kings',
  'psalms': 'Psalms', 'psalm': 'Psalms', 'ps': 'Psalms',
  'proverbs': 'Proverbs', 'prov': 'Proverbs',
  'matthew': 'Matthew', 'matt': 'Matthew',
  'mark': 'Mark', 'luke': 'Luke', 'john': 'John',
  'acts': 'Acts', 'romans': 'Romans', 'rom': 'Romans',
  '1 corinthians': '1 Corinthians', 'first corinthians': '1 Corinthians', '1 cor': '1 Corinthians',
  '2 corinthians': '2 Corinthians', 'second corinthians': '2 Corinthians', '2 cor': '2 Corinthians',
  'galatians': 'Galatians', 'ephesians': 'Ephesians',
  'philippians': 'Philippians', 'colossians': 'Colossians',
  'hebrews': 'Hebrews', 'revelation': 'Revelation'
};

const TRANSLATION_MAP: Record<string, string> = {
  'king james': 'KJV',
  'king james version': 'KJV',
  'kjv': 'KJV',
  'new international version': 'NIV',
  'niv': 'NIV',
  'amplified': 'AMP',
  'amplified bible': 'AMP',
  'amp': 'AMP',
  'new living translation': 'NLT',
  'nlt': 'NLT',
  'the message': 'MSG',
  'message': 'MSG',
  'msg': 'MSG',
  'english standard version': 'ESV',
  'esv': 'ESV',
  'new king james': 'NKJV',
  'nkjv': 'NKJV'
};

export interface ClientParsedScripture {
  book: string;
  chapter: number;
  startVerse: number;
  endVerse?: number;
  translation?: string;
}

export function parseScriptureFromText(rawText: string): ClientParsedScripture | null {
  const lower = rawText.toLowerCase();

  // 1. Detect spoken translation if present
  let detectedTranslation: string | undefined;
  for (const [phrase, code] of Object.entries(TRANSLATION_MAP)) {
    if (lower.includes(phrase)) {
      detectedTranslation = code;
      break;
    }
  }

  // 2. Normalize spoken ordinals and conversational phrases
  const normalized = lower
    .replace(/\b1st\b/g, '1')
    .replace(/\b2nd\b/g, '2')
    .replace(/\b3rd\b/g, '3')
    .replace(/\bfirst\b/g, '1')
    .replace(/\bsecond\b/g, '2')
    .replace(/\bthird\b/g, '3')
    .replace(/\bthe book of\b/g, '')
    .replace(/\bchapter\b/g, '')
    .replace(/\bverses?\b/g, '')
    .replace(/\bcorrinthians\b/g, 'corinthians'); // typo tolerance

  // Pattern A: Standard notation e.g. '2 corinthians 1:4' or '2 corinthians 6:14'
  const directPattern = /\b(\d?\s*[a-z]+)\s+(\d+)[:\s]+(\d+)(?:\s*(?:-|to|through)\s*(\d+))?\b/i;
  const match = normalized.match(directPattern);
  if (match) {
    const bookKey = match[1].trim();
    const canonical = BOOK_MAP[bookKey];
    if (canonical) {
      return {
        book: canonical,
        chapter: parseInt(match[2], 10),
        startVerse: parseInt(match[3], 10),
        endVerse: match[4] ? parseInt(match[4], 10) : undefined,
        translation: detectedTranslation
      };
    }
  }

  // Pattern B: Spoken space separated e.g. '2 corinthians 6 14'
  const conversational = /\b(\d?\s*[a-z]+)\s+(\d+)\s+(\d+)\b/i;
  const cMatch = normalized.match(conversational);
  if (cMatch) {
    const canonical = BOOK_MAP[cMatch[1].trim()];
    if (canonical) {
      return {
        book: canonical,
        chapter: parseInt(cMatch[2], 10),
        startVerse: parseInt(cMatch[3], 10),
        translation: detectedTranslation
      };
    }
  }

  return null;
}

export function detectTranslationSwitchIntent(rawText: string): string | null {
  const lower = rawText.toLowerCase();

  // Trigger keywords indicating pastor wants a translation change
  const triggerPatterns = [
    /give (?:me|it to me|us)\s+(?:in|from)?\s*([a-z0-9\s]+)/i,
    /(?:read|let's read|let us read|see|let's see)\s+(?:it\s+)?(?:in|from)\s+([a-z0-9\s]+)/i,
    /(?:what does|how does)\s+(?:the\s+)?([a-z0-9\s]+)\s+(?:say|put it)/i,
    /(?:now|switch to|put it in|change to)\s+(?:the\s+)?([a-z0-9\s]+)/i,
    /\bin\s+(?:the\s+)?(king james|kjv|amplified|amp|niv|new international|message|msg|nlt|new living|esv|nkjv)\b/i
  ];

  for (const pattern of triggerPatterns) {
    const match = lower.match(pattern);
    if (match) {
      const candidate = match[1] || match[0];
      for (const [phrase, code] of Object.entries(TRANSLATION_MAP)) {
        if (candidate.includes(phrase) || lower.includes(phrase)) {
          return code;
        }
      }
    }
  }

  return null;
}

import { detectThematicScripture, ThematicScripture } from '../data/thematicScriptures';
import { findTopicalMatch, BibleTopic, OPEN_BIBLE_TOPICS } from '../data/openBibleTopical';
import { TRANSLATIONS } from '../data/translations';

export { detectThematicScripture, findTopicalMatch, OPEN_BIBLE_TOPICS };
export type { ThematicScripture, BibleTopic };

// Comprehensive 66-Book Bible Map with all abbreviations, aliases and speech mishearings
export const BOOK_MAP: Record<string, string> = {
  // Old Testament
  'genesis': 'Genesis', 'gen': 'Genesis',
  'exodus': 'Exodus', 'exo': 'Exodus', 'ex': 'Exodus',
  'leviticus': 'Leviticus', 'lev': 'Leviticus',
  'numbers': 'Numbers', 'num': 'Numbers',
  'deuteronomy': 'Deuteronomy', 'deut': 'Deuteronomy', 'dt': 'Deuteronomy',
  'joshua': 'Joshua', 'josh': 'Joshua',
  'judges': 'Judges', 'judg': 'Judges',
  'ruth': 'Ruth',
  '1 samuel': '1 Samuel', 'first samuel': '1 Samuel', '1st samuel': '1 Samuel', '1 sam': '1 Samuel',
  '2 samuel': '2 Samuel', 'second samuel': '2 Samuel', '2nd samuel': '2 Samuel', '2 sam': '2 Samuel',
  '1 kings': '1 Kings', 'first kings': '1 Kings', '1st kings': '1 Kings', '1 kgs': '1 Kings',
  '2 kings': '2 Kings', 'second kings': '2 Kings', '2nd kings': '2 Kings', '2 kgs': '2 Kings',
  '1 chronicles': '1 Chronicles', 'first chronicles': '1 Chronicles', '1st chronicles': '1 Chronicles', '1 chron': '1 Chronicles',
  '2 chronicles': '2 Chronicles', 'second chronicles': '2 Chronicles', '2nd chronicles': '2 Chronicles', '2 chron': '2 Chronicles',
  'ezra': 'Ezra',
  'nehemiah': 'Nehemiah', 'neh': 'Nehemiah',
  'esther': 'Esther', 'esth': 'Esther',
  'job': 'Job',
  'psalms': 'Psalms', 'psalm': 'Psalms', 'ps': 'Psalms', 'psa': 'Psalms',
  'proverbs': 'Proverbs', 'prov': 'Proverbs', 'prv': 'Proverbs',
  'ecclesiastes': 'Ecclesiastes', 'eccl': 'Ecclesiastes', 'ecc': 'Ecclesiastes',
  'song of solomon': 'Song of Solomon', 'song of songs': 'Song of Solomon', 'canticles': 'Song of Solomon',
  'isaiah': 'Isaiah', 'isa': 'Isaiah',
  'jeremiah': 'Jeremiah', 'jer': 'Jeremiah',
  'lamentations': 'Lamentations', 'lam': 'Lamentations',
  'ezekiel': 'Ezekiel', 'ezek': 'Ezekiel', 'eze': 'Ezekiel',
  'daniel': 'Daniel', 'dan': 'Daniel',
  'hosea': 'Hosea', 'hos': 'Hosea',
  'joel': 'Joel',
  'amos': 'Amos',
  'obadiah': 'Obadiah', 'obad': 'Obadiah',
  'jonah': 'Jonah', 'jona': 'Jonah',
  'micah': 'Micah', 'mic': 'Micah',
  'nahum': 'Nahum', 'nah': 'Nahum',
  'habakkuk': 'Habakkuk', 'hab': 'Habakkuk',
  'zephaniah': 'Zephaniah', 'zeph': 'Zephaniah',
  'haggai': 'Haggai', 'hag': 'Haggai',
  'zechariah': 'Zechariah', 'zech': 'Zechariah',
  'malachi': 'Malachi', 'mal': 'Malachi',

  // New Testament
  'matthew': 'Matthew', 'matt': 'Matthew', 'mat': 'Matthew',
  'mark': 'Mark', 'mrk': 'Mark',
  'luke': 'Luke', 'luk': 'Luke',
  'john': 'John', 'jhn': 'John',
  'acts': 'Acts', 'acts of the apostles': 'Acts',
  'romans': 'Romans', 'rom': 'Romans',
  '1 corinthians': '1 Corinthians', 'first corinthians': '1 Corinthians', '1st corinthians': '1 Corinthians', '1 cor': '1 Corinthians',
  '2 corinthians': '2 Corinthians', 'second corinthians': '2 Corinthians', '2nd corinthians': '2 Corinthians', '2 cor': '2 Corinthians',
  'galatians': 'Galatians', 'gal': 'Galatians',
  'ephesians': 'Ephesians', 'eph': 'Ephesians',
  'philippians': 'Philippians', 'phil': 'Philippians', 'php': 'Philippians',
  'colossians': 'Colossians', 'col': 'Colossians',
  '1 thessalonians': '1 Thessalonians', 'first thessalonians': '1 Thessalonians', '1 thess': '1 Thessalonians',
  '2 thessalonians': '2 Thessalonians', 'second thessalonians': '2 Thessalonians', '2 thess': '2 Thessalonians',
  '1 timothy': '1 Timothy', 'first timothy': '1 Timothy', '1 tim': '1 Timothy',
  '2 timothy': '2 Timothy', 'second timothy': '2 Timothy', '2 tim': '2 Timothy',
  'titus': 'Titus', 'tit': 'Titus',
  'philemon': 'Philemon', 'phlm': 'Philemon',
  'hebrews': 'Hebrews', 'heb': 'Hebrews',
  'james': 'James', 'jas': 'James',
  '1 peter': '1 Peter', 'first peter': '1 Peter', '1 pet': '1 Peter',
  '2 peter': '2 Peter', 'second peter': '2 Peter', '2 pet': '2 Peter',
  '1 john': '1 John', 'first john': '1 John', '1 jhn': '1 John',
  '2 john': '2 John', 'second john': '2 John', '2 jhn': '2 John',
  '3 john': '3 John', 'third john': '3 John', '3 jhn': '3 John',
  'jude': 'Jude',
  'revelation': 'Revelation', 'revelations': 'Revelation', 'rev': 'Revelation'
};

const CANONICAL_BOOKS: string[] = Array.from(new Set(Object.values(BOOK_MAP)));

/**
 * Resolves exact aliases ("2 cor", "matt") AND 3+ letter prefixes ("2 cori", "2cori", "ephe", "philip")
 * when followed by chapter & verse numbers, so fast manual shorthand always works.
 */
function resolveBookKey(rawKey: string): string | undefined {
  const clean = rawKey.trim().toLowerCase().replace(/\s+/g, ' ');
  if (BOOK_MAP[clean]) return BOOK_MAP[clean];

  // Handle "2cori" (missing space) as well as "2 cori"
  const m = clean.match(/^([123])?\s*([a-z]+)$/);
  if (!m) return undefined;
  const num = m[1] ? `${m[1]} ` : '';
  const word = m[2];
  if (word.length < 3) return undefined;

  const targetPrefix = `${num}${word}`;
  return CANONICAL_BOOKS.find((b) => b.toLowerCase().startsWith(targetPrefix));
}

// Spoken translation names, built from the one translation registry. Matched as WHOLE words, longest
// first: plain substring matching used to hear "amp" inside "example", switch to The Message on any
// "the message of…", and turn "new king james" into KJV (because "king james" was checked first).
// Short codes that are also everyday words or word fragments (yor, ibo, hau, msg) are not spoken triggers.
const UNSPOKEN_CODES = new Set(['YOR', 'IBO', 'HAU', 'MSG']);
const TRANSLATION_PHRASES: Array<{ pattern: RegExp; code: string }> = [
  ...TRANSLATIONS.flatMap((t) => [
    ...t.spokenNames.map((name) => ({ phrase: name, code: t.code })),
    ...(UNSPOKEN_CODES.has(t.code) ? [] : [{ phrase: t.code.toLowerCase(), code: t.code }])
  ]),
  // Retired translations are still recognised, so the operator is told why they can't be shown
  { phrase: 'new international version', code: 'NIV' },
  { phrase: 'new international', code: 'NIV' },
  { phrase: 'niv', code: 'NIV' },
  // The Message only when clearly named as a version ("in the message"), never the everyday word
  { phrase: 'in the message', code: 'MSG' },
  { phrase: 'from the message', code: 'MSG' }
]
  .sort((a, b) => b.phrase.length - a.phrase.length)
  .map(({ phrase, code }) => ({ pattern: new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\']/g, '\\$&')}\\b`, 'i'), code }));

function findSpokenTranslation(text: string): string | undefined {
  return TRANSLATION_PHRASES.find(({ pattern }) => pattern.test(text))?.code;
}

export interface ClientParsedScripture {
  book: string;
  chapter: number;
  startVerse: number;
  endVerse?: number;
  translation?: string;
  isThematic?: boolean;
  themeTitle?: string;
  relatedPassages?: string[];
}

export interface ArmedContext {
  book: string;
  timestamp: number;
  translation?: string;
}

// 10 to 12 seconds expiry window for delays
export const ARMED_CONTEXT_TTL_MS = 12000;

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
  'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20,
  'twenty one': 21, 'twenty two': 22, 'twenty three': 23, 'twenty four': 24, 'twenty five': 25,
  'twenty six': 26, 'twenty seven': 27, 'twenty eight': 28, 'twenty nine': 29, 'thirty': 30,
  'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90
};

function normalizeTranscript(raw: string): string {
  let text = raw.toLowerCase()
    .replace(/\b1st\b/g, '1')
    .replace(/\b2nd\b/g, '2')
    .replace(/\b3rd\b/g, '3')
    .replace(/\bfirst\b/g, '1')
    .replace(/\bsecond\b/g, '2')
    .replace(/\bthird\b/g, '3')
    .replace(/\bthe book of\b/g, '')
    .replace(/\bthe epistle of\b/g, '')
    .replace(/\bthe gospel of\b/g, '')
    .replace(/\bcorrinthians\b/g, 'corinthians')
    .replace(/\bphillippians\b/g, 'philippians')
    .replace(/\brevelations\b/g, 'revelation')
    .trim();

  // Convert spoken word numbers to digits
  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    const wordRegex = new RegExp(`\\b${word}\\b`, 'g');
    text = text.replace(wordRegex, String(val));
  }

  return text;
}

/**
 * Parses scripture from text with support for:
 * 1. Instant match (Book Chapter:Verse in one breath -> 0.001s)
 * 2. Armed Context (Pastor pauses for up to 12s after saying Book name)
 */
export function parseScriptureWithContext(
  rawText: string,
  currentContext?: ArmedContext | null,
  enableContext = false
): { scripture: ClientParsedScripture | null; nextContext: ArmedContext | null } {
  const lower = rawText.toLowerCase();

  // Detect spoken translation if present
  const detectedTranslation = findSpokenTranslation(lower);

  const normalized = normalizeTranscript(rawText);

  // CASE 1: Full Direct pattern: "romans 8:28", "2 corinthians 5:17", or shorthand "2 cori 5 11" / "2cori 5 11"
  const directPattern = /\b(\d?\s*[a-z]+)\s+(\d+)[:\s]+(\d+)(?:\s*(?:-|to|through)\s*(\d+))?\b/i;
  const match = normalized.match(directPattern);
  if (match) {
    const canonical = resolveBookKey(match[1]);
    if (canonical) {
      return {
        scripture: {
          book: canonical,
          chapter: parseInt(match[2], 10),
          startVerse: parseInt(match[3], 10),
          endVerse: match[4] ? parseInt(match[4], 10) : undefined,
          translation: detectedTranslation
        },
        nextContext: null // resolved, clear context
      };
    }
  }

  // CASE 2: Conversational space pattern: "romans chapter 8 verse 28"
  const convPattern = /\b(\d?\s*[a-z]+)\s+(?:chapter\s+)?(\d+)\s+(?:verses?\s+)?(\d+)\b/i;
  const cMatch = normalized.match(convPattern);
  if (cMatch) {
    const canonical = resolveBookKey(cMatch[1]);
    if (canonical) {
      return {
        scripture: {
          book: canonical,
          chapter: parseInt(cMatch[2], 10),
          startVerse: parseInt(cMatch[3], 10),
          translation: detectedTranslation
        },
        nextContext: null
      };
    }
  }

  // CASE 3: Pastor has an active armed book context (< 12 seconds old)
  // And this utterance now provides the chapter and verse!
  const now = Date.now();
  if (currentContext && now - currentContext.timestamp <= ARMED_CONTEXT_TTL_MS) {
    // Look for chapter and verse numbers: e.g. "11:1", "11 1", "11.1", "chapter 8 verse 28", "11:1-5"
    const numberFollowup = /(?:chapter\s+)?(\d+)[:.\s]+(?:verses?\s+)?(\d+)(?:\s*(?:-|to|through)\s*(\d+))?/i;
    const nMatch = normalized.match(numberFollowup);
    if (nMatch) {
      return {
        scripture: {
          book: currentContext.book,
          chapter: parseInt(nMatch[1], 10),
          startVerse: parseInt(nMatch[2], 10),
          endVerse: nMatch[3] ? parseInt(nMatch[3], 10) : undefined,
          translation: detectedTranslation || currentContext.translation
        },
        nextContext: null // successfully stitched and resolved!
      };
    }

    // Look for single chapter: "chapter 8"
    const chapterOnly = /\bchapter\s+(\d+)\b/i;
    const chMatch = normalized.match(chapterOnly);
    if (chMatch) {
      return {
        scripture: {
          book: currentContext.book,
          chapter: parseInt(chMatch[1], 10),
          startVerse: 1,
          translation: detectedTranslation || currentContext.translation
        },
        nextContext: null
      };
    }
  }

  // CASE 4: The Pastor called a Book name alone (e.g. "Turn to the Book of Jonah", "Open to Romans")
  // Arm the context for 10-12 seconds!
  for (const [phrase, canonical] of Object.entries(BOOK_MAP)) {
    const bookRegex = new RegExp(`\\b${phrase}\\b`, 'i');
    if (bookRegex.test(normalized)) {
      return {
        scripture: null,
        nextContext: {
          book: canonical,
          timestamp: now,
          translation: detectedTranslation
        }
      };
    }
  }

  // CASES 5 & 6: Thematic / Sermon context matching (ONLY active when enableContext is explicitly TRUE)
  if (enableContext) {
    // CASE 5: Thematic / Story matching (e.g. "Jonah and the fish", "God created the heaven")
    const theme = detectThematicScripture(rawText);
    if (theme) {
      return {
        scripture: {
          book: theme.primaryVerse.book,
          chapter: theme.primaryVerse.chapter,
          startVerse: theme.primaryVerse.verse,
          translation: detectedTranslation,
          isThematic: true,
          themeTitle: theme.topic
        },
        nextContext: null
      };
    }

    // CASE 6: OpenBible Topical Dictionary Matching (e.g. "tithing and offering", "walking in the spirit", "overcoming fear")
    const topical = findTopicalMatch(rawText);
    if (topical) {
      return {
        scripture: {
          book: topical.primaryVerse.book,
          chapter: topical.primaryVerse.chapter,
          startVerse: topical.primaryVerse.verse,
          translation: detectedTranslation,
          isThematic: true,
          themeTitle: topical.topic,
          relatedPassages: topical.relatedVerses.map(r => r.label)
        },
        nextContext: null
      };
    }
  }

  // If previous context timed out (>12s), drop it
  const isContextValid = currentContext && now - currentContext.timestamp <= ARMED_CONTEXT_TTL_MS;
  return {
    scripture: null,
    nextContext: isContextValid ? currentContext : null
  };
}

export function parseScriptureFromText(
  rawText: string,
  currentContext?: ArmedContext | null
): ClientParsedScripture | null {
  return parseScriptureWithContext(rawText, currentContext).scripture;
}

export function detectTranslationSwitchIntent(rawText: string): string | null {
  const lower = rawText.toLowerCase();

  const triggerPatterns = [
    /give (?:me|it to me|us)\s+(?:in|from)?\s*([a-z0-9\s]+)/i,
    /(?:read|let's read|let us read|see|let's see)\s+(?:it\s+)?(?:in|from)\s+([a-z0-9\s]+)/i,
    /(?:what does|how does)\s+(?:the\s+)?([a-z0-9\s]+)\s+(?:say|put it)/i,
    /(?:now|switch to|put it in|change to)\s+(?:the\s+)?([a-z0-9\s']+)/i,
    /\b(?:in|from)\s+(?:the\s+)?([a-z0-9\s']+)/i
  ];

  // A switch needs both a switching phrase AND a translation name, so ordinary speech doesn't trigger it
  if (!triggerPatterns.some((pattern) => pattern.test(lower))) return null;
  return findSpokenTranslation(lower) ?? null;
}

export function detectRecallDirective(rawText: string): boolean {
  const lower = rawText.toLowerCase();
  const recallPatterns = [
    /\bbring\s+it\s+back\b/i,
    /\bbring\s+(?:that|the)\s+(?:scripture|verse|word)\s+back\b/i,
    /\bbring\s+back\s+(?:it|that|the\s+scripture|the\s+verse|that\s+scripture|that\s+verse|the\s+word)\b/i,
    /\bput\s+it\s+back\b/i,
    /\bput\s+(?:that|the)\s+(?:scripture|verse)\s+back\b/i,
    /\bput\s+back\s+(?:it|that|the\s+scripture|the\s+verse|that\s+scripture|that\s+verse)\b/i,
    /\bgive\s+(?:me|us)\s+back\s+(?:that|the)?\s*(?:scripture|verse)?\b/i,
    /\bshow\s+(?:that|the)?\s*(?:scripture|verse|it)\s+again\b/i,
    /\bdisplay\s+(?:that|the)?\s*(?:scripture|verse|it)\s+again\b/i,
    /\bproject\s+(?:that|the)?\s*(?:scripture|verse|it)\s+again\b/i,
    /\blet(?:'s| us)?\s+see\s+(?:it|that verse|that scripture)\s+again\b/i,
    /\bback\s+to\s+that\s+(?:verse|scripture)\b/i
  ];
  return recallPatterns.some((pattern) => pattern.test(lower));
}

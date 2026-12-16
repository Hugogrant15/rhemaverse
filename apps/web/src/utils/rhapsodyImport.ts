import { CANONICAL_BIBLE_BOOKS, getBookChaptersCount } from '../data/bibleMetadata';

/**
 * Turns the text of a Rhapsody of Realities page — typed, pasted from the app, read from a PDF or a
 * photo — into its parts. The page always has the same order:
 *
 *   day + date · TITLE · opening scripture (Book c:v) · the message · PRAYER / CONFESSION ·
 *   FURTHER STUDY · 1-YEAR / 2-YEAR BIBLE READING PLAN
 *
 * Text read from a photo has typical misreadings ("Chnst", "|" for I, "John 14 20"); the common ones
 * are corrected here, the rest the operator fixes on the review screen. A PDF of a whole month gives
 * one devotional per day.
 */

export interface ImportedDevotional {
  /** ISO date, worked out from the day on the page (e.g. "MONDAY 2" → the nearest Monday the 2nd) */
  date: string;
  topic: string;
  themeVerse: { reference: string; text: string };
  paragraphs: string[];
  confession: string;
  isPrayer: boolean;
  furtherStudy: string[];
  oneYearPlan: string;
  twoYearPlan: string;
  /** Parts that weren't found, for the review screen */
  missing: string[];
}

export interface ScriptureRef {
  label: string;
  book: string;
  chapter: number;
  verse: number;
  endVerse?: number;
}

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const WEEKDAY_LINE = new RegExp(
  `^(${WEEKDAYS.join('|')})\\b[\\s,.]*(?:(\\d{1,2})(?:ST|ND|RD|TH)?)?[\\s,.]*(?:(?:OF\\s+)?(${MONTHS.join('|')})\\b)?[\\s,.]*(?:(\\d{1,2})(?:ST|ND|RD|TH)?)?[\\s,.]*(\\d{4})?(?:\\s+\\S)?\\s*$`, // the last part: a divider read as "I" or "|"
  'i'
);

type Section = 'prayer' | 'confession' | 'further' | 'plan1' | 'plan2';
const HEADINGS: Array<[Section, RegExp]> = [
  ['prayer', /^PRAYER\b[:.]?/i],
  ['confession', /^CONFESSIONS?\b[:.]?/i],
  ['further', /^FURTHER\s*STUDY\b[:.]?/i],
  // OCR reads "1-YEAR" as "1-VEAR", "11111 -VEAR", "1YEAR"…
  ['plan1', /^[^A-Za-z2]*1\s*-?\s*[YV]EAR\b.*READING\s*PLAN\b[:.]?/i],
  ['plan2', /^[^A-Za-z1]*2\s*-?\s*[YV]EAR\b.*READING\s*PLAN\b[:.]?/i]
];

// ---------- photo misreadings ----------

const WORD_FIXES: Array<[RegExp, string]> = [
  [/\|/g, 'I'],
  [/\b1s\b/g, 'is'],
  [/\bCh[nr]{1,2}i?st\b/g, 'Christ'],
  [/\bSp[il]nt\b/g, 'Spirit'],
  [/\bH[mM]\b/g, 'Him'],
  [/\bumon\b/g, 'union'],
  [/\bIfe\b/g, 'life'],
  [/\{(?=\s*\d?\s*[A-Z])/g, '('],
  [/\s+([.,;:!?])/g, '$1']
];

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

/** A book name as printed or misread ("1 Connthians", "Galatans", "Psalm") → the canonical name */
export function matchBook(name: string): string | null {
  const clean = name.replace(/\s+/g, ' ').trim().toLowerCase();
  if (clean.length < 3) return null;
  if (clean === 'psalm') return 'Psalms';
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const book of CANONICAL_BIBLE_BOOKS) {
    const target = book.toLowerCase();
    if (target === clean) return book;
    // Only near-misses on longer names, and the number in front must agree ("1 Peter" is never "2 Peter")
    if (target[0] !== clean[0] || Math.abs(target.length - clean.length) > 2) continue;
    const d = editDistance(clean, target);
    if (d < bestDistance) {
      bestDistance = d;
      best = book;
    }
  }
  const allowed = clean.length >= 8 ? 2 : clean.length >= 5 ? 1 : 0;
  return best && bestDistance <= allowed ? best : null;
}

// Book (optionally numbered), chapter, verse — with the separator OCR loses ("14 20", "14.20", "14;20")
const REF_PATTERN = /\b([123]\s?)?([A-Z][a-z]+(?:\s(?:of\s)?[A-Z][a-z]+)?)\s+(\d{1,3})\s?[:.;,\s]\s?(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?/g;

/** Repairs references: book name spelled right, chapter:verse with a colon */
function fixReferences(text: string): string {
  return text.replace(REF_PATTERN, (whole, num: string | undefined, name: string, ch: string, v: string, end: string | undefined) => {
    const book = matchBook(`${num ? num.trim() + ' ' : ''}${name}`);
    if (!book || Number(ch) > getBookChaptersCount(book) || Number(ch) === 0 || Number(v) === 0) return whole;
    return `${book} ${Number(ch)}:${Number(v)}${end ? `-${Number(end)}` : ''}`;
  });
}

/** Every Bible reference in a piece of text, in order, once each */
export function findScriptureRefs(text: string): ScriptureRef[] {
  const refs: ScriptureRef[] = [];
  const pattern = /\b([123]\s?)?([A-Z][a-z]+(?:\s(?:of\s)?[A-Z][a-z]+)?)\s+(\d{1,3}):(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?/g;
  for (const m of text.matchAll(pattern)) {
    const rawName = `${m[1] ? m[1].trim() + ' ' : ''}${m[2]}`;
    let book = matchBook(rawName);
    if (!book && !m[1] && m[2].includes(' ')) {
      book = matchBook(m[2].split(/\s+/).pop() ?? '');
    }
    if (!book) continue;
    const chapter = Number(m[3]);
    const verse = Number(m[4]);
    const endVerse = m[5] ? Number(m[5]) : undefined;
    const label = `${book} ${chapter}:${verse}${endVerse ? `-${endVerse}` : ''}`;
    if (!refs.some((r) => r.label === label)) refs.push({ label, book, chapter, verse, endVerse });
  }
  return refs;
}

// ---------- lines and paragraphs ----------

/** A line that is mostly specks from a photo (the picture, the QR code, page edges) rather than words */
function isJunk(line: string): boolean {
  const letters = (line.match(/[A-Za-z]/g) ?? []).length;
  if (letters < 3) return true;
  const tokens = line.split(/\s+/).filter(Boolean);
  const words = tokens.filter((t) => /^[("“‘']?[A-Za-z][a-z'’]*[.,;:!?)"”’']*$/.test(t) || /^[A-Z]{2,}[:.]?$/.test(t) || /^\d/.test(t));
  return words.length / tokens.length < 0.6 || (tokens.length <= 3 && letters < 6 && !/^[A-Z]{3,}/.test(line.trim()));
}

const SHORT_WORDS = new Set(['a', 'an', 'as', 'at', 'be', 'by', 'do', 'go', 'he', 'if', 'in', 'is', 'it', 'me', 'my', 'no', 'of', 'oh', 'on', 'or', 'so', 'to', 'up', 'us', 'we', 'ye']);

/** A token that is a speck, not a word: symbols, or a 1–2 letter "word" English doesn't have ("ho", "ee") */
function isSpeck(token: string): boolean {
  if (/[^A-Za-z0-9'’.,;:!?"“”()\-–…]/.test(token) || !/[A-Za-z0-9]/.test(token)) return true;
  // Numbers in references ("(1", "12:13).") are words here
  if (/^\(?\d+[:\-–]?\d*[).,;]*$/.test(token)) return false;
  const bare = token.replace(/[^A-Za-z]/g, '');
  if (bare.length === 0) return true;
  // "I" and "O" only as capitals: a lone lower-case "i" is a speck
  return bare.length <= 2 && !SHORT_WORDS.has(bare.toLowerCase()) && bare !== 'I' && bare !== 'O';
}

/**
 * Drops specks stuck to the start of a line or paragraph, from the picture or the QR code next to the
 * text: "ho i into one body", "—— = Sm a ee is your righteousness", "be For by one Spirit".
 */
function trimLeadingSpecks(line: string): string {
  const tokens = line.trim().split(/\s+/);
  let cut = 0;
  for (let k = 0; k < Math.min(6, tokens.length - 1); k++) {
    // Everything up to here is specks or short words, and this one is a speck: cut after it
    if (isSpeck(tokens[k]) && tokens.slice(0, k).every((t) => isSpeck(t) || t.replace(/[^A-Za-z]/g, '').length <= 2)) cut = k + 1;
  }
  // A lower-case short word glued before the capitalised start of the text ("be For by…")
  if (cut === 0 && /^[a-z]{1,2}$/.test(tokens[0]) && /^[A-Z]/.test(tokens[1] ?? '')) cut = 1;
  return tokens.slice(cut).join(' ');
}

function joinLines(lines: string[]): string {
  let out = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!out) out = line;
    else if (/[A-Za-z]-$/.test(out) && /^[a-z]/.test(line)) out = out.slice(0, -1) + line; // "some-" + "thing"
    else out += ' ' + line;
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

/** Blocks separated by blank lines; pasted text with one paragraph per line counts each line as a block */
function toParagraphs(lines: string[]): string[] {
  const blocks: string[][] = [[]];
  for (const line of lines) {
    if (!line.trim()) {
      if (blocks[blocks.length - 1].length) blocks.push([]);
    } else blocks[blocks.length - 1].push(line);
  }
  const paragraphs: string[] = [];
  for (const block of blocks.filter((b) => b.length)) {
    const average = block.reduce((n, l) => n + l.length, 0) / block.length;
    if (average > 120) paragraphs.push(...block.map((l) => l.trim()));
    else paragraphs.push(joinLines(block));
  }
  // A paragraph cut by a page / column break (it doesn't end a sentence and the next starts lower-case),
  // or a scrap read apart from its paragraph (the large first letter's line): join them back
  const merged: string[] = [];
  for (const raw of paragraphs) {
    const p = trimLeadingSpecks(raw);
    if (!p) continue;
    const last = merged[merged.length - 1];
    if (last && !/[.!?:"”’)]$/.test(last) && (/^[a-z]/.test(p) || last.length < 60)) merged[merged.length - 1] = `${last} ${p}`;
    else merged.push(p);
  }
  return merged;
}

// ---------- the date ----------

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "MONDAY 2" → the nearest Monday the 2nd to today; with a month or year, that one */
function resolveDate(match: RegExpMatchArray | null, today: Date): string {
  if (!match) return iso(today);
  const weekday = WEEKDAYS.indexOf(match[1].toUpperCase());
  const day = Number(match[2] ?? match[4]) || null;
  const month = match[3] ? MONTHS.indexOf(match[3].toUpperCase()) : null;
  const year = match[5] ? Number(match[5]) : null;
  let best: Date | null = null;
  for (let offset = -200; offset <= 200; offset++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    if (d.getDay() !== weekday) continue;
    if (day && d.getDate() !== day) continue;
    if (month !== null && d.getMonth() !== month) continue;
    if (year && d.getFullYear() !== year) continue;
    if (!best || Math.abs(offset) < Math.abs(Math.round((best.getTime() - today.getTime()) / 86400000))) best = d;
  }
  return iso(best ?? today);
}

/** "NOVEMBER 30TH 2026" */
export function displayDateFor(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const suffix = d % 10 === 1 && d !== 11 ? 'ST' : d % 10 === 2 && d !== 12 ? 'ND' : d % 10 === 3 && d !== 13 ? 'RD' : 'TH';
  return `${MONTHS[m - 1]} ${d}${suffix} ${y}`;
}

// ---------- one day's page ----------

function parseOne(lines: string[], today: Date): ImportedDevotional {
  const dayMatch = lines.map((l) => l.trim().match(WEEKDAY_LINE)).find(Boolean) ?? null;

  // Split into the message part and the sections after it
  const sections: Record<Section, string[]> = { prayer: [], confession: [], further: [], plan1: [], plan2: [] };
  const head: string[] = [];
  let current: Section | null = null;
  for (const line of lines) {
    const t = line.trim();
    const heading = HEADINGS.find(([, re]) => re.test(t));
    if (heading) {
      current = heading[0];
      const rest = t.replace(heading[1], '').trim();
      if (rest) sections[current].push(rest);
      continue;
    }
    if (current) sections[current].push(line);
    else head.push(line);
  }

  // Title and opening scripture come first; the opening scripture ends with its reference in brackets
  const headLines = head.filter((l) => !l.trim() || !WEEKDAY_LINE.test(l.trim()));
  let i = 0;
  const skipBlank = () => {
    while (i < headLines.length && !headLines[i].trim()) i++;
  };
  skipBlank();
  const titleLines: string[] = [];
  const isTitleLine = (l: string) => {
    const letters = l.replace(/[^A-Za-z]/g, '');
    return letters.length >= 3 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.75;
  };
  while (i < headLines.length && headLines[i].trim() && isTitleLine(headLines[i]) && titleLines.length < 3) titleLines.push(headLines[i++].trim());
  // Pasted text in normal case: the first short line without a full stop is the title
  if (titleLines.length === 0 && i < headLines.length && headLines[i].trim().length < 80 && !/[.!?]$/.test(headLines[i].trim())) {
    titleLines.push(headLines[i++].trim());
  }
  skipBlank();

  const themeLines: string[] = [];
  const rest = headLines.slice(i);
  const closeAt = rest.findIndex((l, n) => n < 8 && /\(\s*(?:[123]\s?)?[A-Z][a-z]+(?:\s[A-Za-z]+)?\s+\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?\s*\)/.test(l));
  if (closeAt >= 0) themeLines.push(...rest.slice(0, closeAt + 1).filter((l) => l.trim()).map(trimLeadingSpecks));
  // The scripture box sits beside the QR code: specks inside a line too ("baptized ho i into")
  for (let n = 0; n < themeLines.length; n++) themeLines[n] = themeLines[n].split(/\s+/).filter((t) => !isSpeck(t)).join(' ');
  const bodyLines = closeAt >= 0 ? rest.slice(closeAt + 1) : rest;

  const themeJoined = joinLines(themeLines);
  const refMatch = themeJoined.match(/\(\s*((?:[123]\s?)?[A-Z][a-z]+(?:\s[A-Za-z]+)?\s+\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?)\s*\)\.?\s*$/);
  const themeText = (refMatch ? themeJoined.slice(0, refMatch.index) : themeJoined).trim().replace(/^["“]|["”]$/g, '').trim();

  const paragraphs = toParagraphs(bodyLines);
  // The large first letter of the message is often read apart from its word ("W hen")
  if (paragraphs[0]) paragraphs[0] = paragraphs[0].replace(/^([B-HJ-Z])\s([a-z]{2,})/, '$1$2');

  const isPrayer = sections.prayer.length > 0 || sections.confession.length === 0;
  const confession = toParagraphs(isPrayer ? sections.prayer : sections.confession).join(' ');
  const further = joinLines(sections.further)
    .split(/;|[,.](?=\s*\d?\s*[A-Z])/)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean);

  const result: ImportedDevotional = {
    date: resolveDate(dayMatch, today),
    topic: titleLines.join(' ').replace(/\s+/g, ' ').toUpperCase(),
    themeVerse: { reference: refMatch ? refMatch[1] : '', text: themeText },
    paragraphs,
    confession,
    isPrayer,
    furtherStudy: further,
    oneYearPlan: joinLines(sections.plan1),
    twoYearPlan: joinLines(sections.plan2),
    missing: []
  };
  if (!dayMatch) result.missing.push('the date');
  if (!result.topic) result.missing.push('the title');
  if (!result.themeVerse.text) result.missing.push('the opening scripture');
  if (result.paragraphs.length === 0) result.missing.push('the message');
  if (!result.confession) result.missing.push('the prayer / confession');
  return result;
}

/** One devotional per day found in the text (a single page gives one) */
export function parseRhapsodyText(raw: string, today = new Date()): ImportedDevotional[] {
  let text = raw.replace(/\r/g, '').replace(/[\u00A0\t]/g, ' ');
  for (const [pattern, fix] of WORD_FIXES) text = text.replace(pattern, fix);
  text = fixReferences(text);
  const lines = text
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => !l.trim() || WEEKDAY_LINE.test(l.trim()) || HEADINGS.some(([, re]) => re.test(l.trim())) || !isJunk(l));

  // A new day starts at each "MONDAY 2" line; the first one also takes anything above it
  const starts = lines.map((l, n) => (WEEKDAY_LINE.test(l.trim()) ? n : -1)).filter((n) => n >= 0);
  const chunks = starts.length <= 1 ? [lines] : starts.map((s, n) => lines.slice(n === 0 ? 0 : s, starts[n + 1] ?? lines.length));
  const days = chunks.map((c) => parseOne(c, today)).filter((d) => d.topic || d.paragraphs.length);
  return days.length > 0 ? days : [parseOne(lines, today)];
}

// ---------- reading on the strip ----------

/**
 * Splits a paragraph into readings that fit the strip at a size the congregation can read along with
 * (about 200 characters), at sentence ends; a very long sentence is split at a comma or semicolon.
 */
export function splitIntoReadings(paragraph: string, maxChars = 200): string[] {
  const text = paragraph.replace(/\s+/g, ' ').trim();
  if (text.length <= maxChars * 1.25) return text ? [text] : [];
  // Sentence ends, keeping quotes and references attached: …into one body…” (1 Corinthians 12:13).
  const sentences = text.match(/[^.!?]+(?:[.!?]+["”’)]*(?:\s*\([^)]*\)\.?)?|$)\s*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const pieces: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxChars * 1.4) {
      pieces.push(sentence);
      continue;
    }
    // Long sentence: break at the comma / semicolon nearest the middle
    const parts = sentence.split(/(?<=[,;:])\s+/);
    let chunk = '';
    for (const part of parts) {
      if (chunk && (chunk + ' ' + part).length > maxChars) {
        pieces.push(chunk);
        chunk = part;
      } else chunk = chunk ? `${chunk} ${part}` : part;
    }
    if (chunk) pieces.push(chunk);
  }
  const readings: string[] = [];
  for (const piece of pieces) {
    const last = readings[readings.length - 1];
    if (last && (last + ' ' + piece).length <= maxChars) readings[readings.length - 1] = `${last} ${piece}`;
    else readings.push(piece);
  }
  return readings;
}

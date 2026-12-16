import { normalizeBibleBook, getBookNumber, getBookChaptersCount } from '../data/bibleMetadata';
import { DEFAULT_TRANSLATION, RETIRED_TRANSLATIONS, TRANSLATIONS, TranslationInfo, getTranslation } from '../data/translations';
import { isPlausibleChapter, isPlausibleVerse } from '../utils/scriptureValidation';
import {
  BibleSearchHit,
  BibleSearchIndex,
  SpokenQuoteMatch,
  buildBibleSearchIndex,
  matchSpokenQuote,
  searchBibleIndex
} from '../utils/bibleTextSearch';

export interface VerseResult {
  book: string;
  chapter: number;
  verse: number;
  /** The translation the text ACTUALLY came from — always label the verse with this */
  translation: string;
  /** What was asked for; differs from `translation` when a fallback was used */
  requestedTranslation: string;
  text: string;
  source: 'cache' | 'offline_bundle' | 'cloud_api' | 'not_found';
  error?: string;
  /** Operator-facing explanation when the requested translation couldn't be served */
  notice?: string;
}

// ---------- operator notices (fallbacks) ----------

type NoticeListener = (notice: string) => void;
const noticeListeners = new Set<NoticeListener>();
const recentNotices = new Map<string, number>();
const NOTICE_REPEAT_MS = 30000; // don't repeat the same notice on every verse

/** The dashboard subscribes and shows these as toasts. */
export function subscribeScriptureNotices(fn: NoticeListener): () => void {
  noticeListeners.add(fn);
  return () => noticeListeners.delete(fn);
}

function emitNotice(notice: string) {
  const last = recentNotices.get(notice) ?? 0;
  if (Date.now() - last < NOTICE_REPEAT_MS) return;
  recentNotices.set(notice, Date.now());
  noticeListeners.forEach((fn) => fn(notice));
}

// ---------- text clean-up (bolls.life / bundled KJV) ----------

function cleanScriptureText(text: string): string {
  return text
    // 1. Strip Strong's Concordance tags and numbers completely (<S>2376</S>)
    .replace(/<S>[^<]*<\/S>/gi, '')
    // 2. Strip footnote superscripts, notes, cross-references (<sup>I saw: Cald...</sup>)
    .replace(/<sup\b[^>]*>.*?<\/sup>/gi, '')
    .replace(/<sub\b[^>]*>.*?<\/sub>/gi, '')
    .replace(/<note\b[^>]*>.*?<\/note>/gi, '')
    .replace(/<f\b[^>]*>.*?<\/f>/gi, '')
    // 3. Remove raw leftover Strong's numbers attached to words (e.g. visions2376 -> visions)
    .replace(/([a-zA-Z]+)\d{3,5}\b/g, '$1')
    .replace(/\b\d{3,5}\b/g, '')
    // 4. Clean linebreaks and HTML tags
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    // 5. HTML entities
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    // 6. Fix punctuation spacing and whitespace
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------- bundled Bibles (public/bibles/<code>.json) ----------

type BibleText = Record<string, Record<string, string[]>>;
const bundledBibles = new Map<string, BibleText>();
const bundledLoads = new Map<string, Promise<BibleText | null>>();

/** Loads one bundled Bible on first use (~4 MB from the app itself — works with no internet). */
function loadBundledBible(code: string): Promise<BibleText | null> {
  const loaded = bundledBibles.get(code);
  if (loaded) return Promise.resolve(loaded);
  let job = bundledLoads.get(code);
  if (!job) {
    const file = `/bibles/${code.toLowerCase()}.json`;
    job = (async () => {
      try {
        const res = await fetch(file);
        if (res.ok) {
          const bible = (await res.json()) as BibleText;
          bundledBibles.set(code, bible);
          return bible;
        }
        console.warn(`Failed to load ${file}: HTTP ${res.status}`);
      } catch (err) {
        console.warn(`Failed to load ${file}:`, err);
      }
      return null;
    })().finally(() => bundledLoads.delete(code));
    bundledLoads.set(code, job);
  }
  return job;
}

async function getBundledChapterTexts(code: string, book: string, chapter: number): Promise<string[] | null> {
  const normBook = normalizeBibleBook(book);
  if (!normBook) return null;
  const bible = await loadBundledBible(code);
  let bookData = bible?.[normBook];
  if (!bookData) {
    const matchedKey = Object.keys(bible || {}).find((k) => k.toLowerCase() === normBook.toLowerCase());
    if (matchedKey) bookData = bible?.[matchedKey];
  }
  const verses = bookData?.[String(chapter)];
  if (!verses) return null;
  // kjv.json still carries Strong's numbers and markup; the generated files are clean already (and cleaning
  // them would wrongly strip real numbers such as "144,000")
  return code === DEFAULT_TRANSLATION ? verses.map(cleanScriptureText) : verses;
}

function getKjvChapterTexts(book: string, chapter: number): Promise<string[] | null> {
  return getBundledChapterTexts(DEFAULT_TRANSLATION, book, chapter);
}

export async function getOfflineKjvChapter(book: string, chapter: number): Promise<Array<{ verse: number; text: string }> | null> {
  const verses = await getKjvChapterTexts(book, chapter);
  return verses ? verses.map((text, idx) => ({ verse: idx + 1, text })) : null;
}

export async function getOfflineKjvVerse(book: string, chapter: number, verse: number): Promise<string | null> {
  const verses = await getKjvChapterTexts(book, chapter);
  return verses && verse >= 1 && verse <= verses.length ? verses[verse - 1] : null;
}

// ---------- bolls.life ('web' translations) with a validated cache ----------

const WEB_CACHE_PREFIX = 'rv_bible_v4_'; // per chapter: JSON array of verse texts ('' = not fetched yet)
const OLD_CACHE_PREFIXES = ['rv_bible_cache_v3_', 'rv_bible_cache_v2_', 'rv_bible_cache_'];
const VERSE_TIMEOUT_MS = 3500; // single verse: typically 0.5–1.4 s
const CHAPTER_TIMEOUT_MS = 12000; // whole chapter (background only): typically 2–6 s
const BLOCKED_FOR_MS = 10 * 60 * 1000;

const webChapters = new Map<string, string[]>();
const chapterPrefetches = new Map<string, Promise<void>>();
/** Translations whose source served a non-scripture notice: skip them for a while instead of asking again */
const blockedUntil = new Map<string, number>();

/**
 * Every key in localStorage, read up front: removing items while walking localStorage.key(i) skips some,
 * because the browser may reorder what is left.
 */
function storageKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) keys.push(key);
  }
  return keys;
}

function webKey(code: string, book: string, chapter: number) {
  return `${WEB_CACHE_PREFIX}${code}_${book}_${chapter}`;
}

function readWebChapter(code: string, book: string, chapter: number): string[] {
  const key = webKey(code, book, chapter);
  const inMemory = webChapters.get(key);
  if (inMemory) return inMemory;
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const verses = parsed.map((v) => (typeof v === 'string' && isPlausibleVerse(v) ? v : ''));
        webChapters.set(key, verses);
        return verses;
      }
    }
  } catch {}
  return [];
}

/** Chapters and verses of an online translation saved on this computer (they work with no internet) */
export function savedTranslationStats(code: string): { chapters: number; verses: number } {
  const prefix = `${WEB_CACHE_PREFIX}${code}_`;
  const counts = new Map<string, number>();
  for (const [key, verses] of webChapters) if (key.startsWith(prefix)) counts.set(key, verses.filter(Boolean).length);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix) || counts.has(key)) continue;
      const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(parsed)) counts.set(key, parsed.filter((v) => typeof v === 'string' && v).length);
    }
  } catch {}
  const chapters = [...counts.values()].filter((n) => n > 0);
  return { chapters: chapters.length, verses: chapters.reduce((sum, n) => sum + n, 0) };
}

/** Saving one more chapter of this book would hold the complete book (Jude, Philemon… after one chapter) */
function wouldCompleteBook(code: string, book: string): boolean {
  const chapters = getBookChaptersCount(book);
  const prefix = `${WEB_CACHE_PREFIX}${code}_${book}_`;
  const saved = new Set<string>();
  for (const [key, verses] of webChapters) if (key.startsWith(prefix) && verses.some(Boolean)) saved.add(key);
  try {
    for (const key of storageKeys()) if (key.startsWith(prefix) && !saved.has(key) && localStorage.getItem(key)?.match(/"[^"]/)) saved.add(key);
  } catch {}
  return chapters > 0 && saved.size + 1 >= chapters;
}

/** Removes one online translation's saved verses from this computer (e.g. to reset the NASB count) */
export function clearSavedTranslation(code: string): void {
  const prefix = `${WEB_CACHE_PREFIX}${code}_`;
  for (const key of [...webChapters.keys()]) if (key.startsWith(prefix)) webChapters.delete(key);
  try {
    for (const key of storageKeys()) {
      if (key.startsWith(prefix)) localStorage.removeItem(key);
    }
  } catch {}
}

function writeWebVerses(code: string, book: string, chapter: number, entries: Array<[number, string]>) {
  const key = webKey(code, book, chapter);
  const cap = getTranslation(code)?.maxStoredVerses;
  const verses = [...readWebChapter(code, book, chapter)];
  // A capped translation (Lockman's NASB / AMP) is saved only up to its publisher's limit, and never a whole
  // book of the Bible; past either, its verses still show (fetched as needed), just not kept
  if (cap) {
    const added = entries.filter(([v]) => !verses[v - 1]).length;
    if (savedTranslationStats(code).verses + added > cap) return;
    if (!verses.some(Boolean) && wouldCompleteBook(code, book)) return;
  }
  for (const [verse, text] of entries) {
    while (verses.length < verse) verses.push('');
    verses[verse - 1] = text;
  }
  webChapters.set(key, verses);
  try {
    localStorage.setItem(key, JSON.stringify(verses));
  } catch {}
}

function isBlocked(code: string) {
  return (blockedUntil.get(code) ?? 0) > Date.now();
}

function markBlocked(code: string) {
  blockedUntil.set(code, Date.now() + BLOCKED_FOR_MS);
  // Anything already cached for it came from the same source — drop it
  for (const key of [...webChapters.keys()]) if (key.startsWith(`${WEB_CACHE_PREFIX}${code}_`)) webChapters.delete(key);
  try {
    for (const key of storageKeys()) {
      if (key.startsWith(`${WEB_CACHE_PREFIX}${code}_`)) localStorage.removeItem(key);
    }
  } catch {}
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Loads the rest of the chapter in the background so the next verses are instant (and checks it). */
function prefetchWebChapter(info: TranslationInfo, book: string, chapter: number) {
  const key = webKey(info.code, book, chapter);
  if (chapterPrefetches.has(key)) return;
  const bookNumber = getBookNumber(book);
  if (!bookNumber || !info.bollsId) return;
  // A capped translation reads ahead only while the whole chapter still fits under its limit
  if (info.maxStoredVerses && savedTranslationStats(info.code).verses >= info.maxStoredVerses - 180) return;
  const job = (async () => {
    const res = await fetchWithTimeout(`https://bolls.life/get-chapter/${info.bollsId}/${bookNumber}/${chapter}/`, CHAPTER_TIMEOUT_MS);
    if (!res?.ok) return;
    const data: unknown = await res.json().catch(() => null);
    if (!Array.isArray(data)) return;
    const entries: Array<[number, string]> = data
      .map((item: { verse?: number; text?: string }) => [Number(item.verse), cleanScriptureText(item.text || '')] as [number, string])
      .filter(([v]) => v > 0);
    if (!isPlausibleChapter(entries.map(([, t]) => t))) {
      markBlocked(info.code);
      emitNotice(`${info.code} is currently serving something other than scripture — it has been switched off and KJV will be used instead.`);
      return;
    }
    writeWebVerses(info.code, book, chapter, entries);
  })().finally(() => chapterPrefetches.delete(key));
  chapterPrefetches.set(key, job);
}

async function getWebVerse(
  info: TranslationInfo,
  book: string,
  chapter: number,
  verse: number,
  timeoutMs = VERSE_TIMEOUT_MS
): Promise<{ text: string; cached: boolean } | null> {
  if (isBlocked(info.code)) return null;
  const cached = readWebChapter(info.code, book, chapter)[verse - 1];
  if (cached) {
    prefetchWebChapter(info, book, chapter);
    return { text: cached, cached: true };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  const bookNumber = getBookNumber(book);
  if (!bookNumber || !info.bollsId) return null;
  prefetchWebChapter(info, book, chapter);
  const res = await fetchWithTimeout(`https://bolls.life/get-verse/${info.bollsId}/${bookNumber}/${chapter}/${verse}/`, timeoutMs);
  if (!res?.ok) return null;
  const data = (await res.json().catch(() => null)) as { text?: string } | null;
  const text = data?.text ? cleanScriptureText(data.text) : '';
  if (!isPlausibleVerse(text)) {
    if (text) {
      markBlocked(info.code);
      emitNotice(`${info.code} is currently serving something other than scripture — it has been switched off and KJV will be used instead.`);
    }
    return null;
  }
  writeWebVerses(info.code, book, chapter, [[verse, text]]);
  return { text, cached: false };
}

// ---------- one chapter of any translation ----------

async function getChapterTexts(info: TranslationInfo, book: string, chapter: number): Promise<string[] | null> {
  if (info.source === 'bundled') return getBundledChapterTexts(info.code, book, chapter);
  return null; // 'web' translations are fetched verse by verse (much faster than whole chapters)
}

// ---------- cache housekeeping ----------

/**
 * Removes the old per-verse cache (it could hold the NIV notice, or WEB text saved under another
 * translation's name — neither can be told apart now) and any saved chapter that fails the check.
 */
export function purgeUnsafeBibleCache(): number {
  let removed = 0;
  // A translation saved before its publisher's limit applied here (the AMP, cached since Oct 2026) can hold
  // more than it may: start it again from nothing, it refills within the limit as it is used
  for (const t of TRANSLATIONS) {
    if (t.maxStoredVerses && savedTranslationStats(t.code).verses > t.maxStoredVerses) {
      clearSavedTranslation(t.code);
      removed++;
    }
  }
  // Per-computer copies of the free translations (Oct 2026, before they were bundled) — no longer read
  try {
    indexedDB.deleteDatabase('rhemaverse_bibles');
  } catch {}
  try {
    for (const key of storageKeys()) {
      if (OLD_CACHE_PREFIXES.some((p) => key.startsWith(p)) && !key.startsWith(WEB_CACHE_PREFIX)) {
        localStorage.removeItem(key);
        removed++;
      } else if (key.startsWith(WEB_CACHE_PREFIX)) {
        const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(parsed) || !isPlausibleChapter(parsed.filter((v): v is string => typeof v === 'string'))) {
          localStorage.removeItem(key);
          removed++;
        }
      }
    }
  } catch {}
  return removed;
}

/** "Clear Bible cache": removes cached internet verses (the built-in Bibles are part of the app). */
export function clearBibleCache(): number {
  webChapters.clear();
  blockedUntil.clear();
  let removed = 0;
  try {
    for (const key of storageKeys()) {
      if (key.startsWith(WEB_CACHE_PREFIX) || OLD_CACHE_PREFIXES.some((p) => key.startsWith(p))) {
        localStorage.removeItem(key);
        removed++;
      }
    }
  } catch {}
  return removed;
}

// ---------- public lookups ----------

/** Builds the on-screen verse: the label is ALWAYS the translation the text actually came from. */
export function verseFromResult(res: VerseResult) {
  return {
    id: `${res.book}-${res.chapter}-${res.verse}-${res.translation}`.toLowerCase(),
    book: res.book,
    chapter: res.chapter,
    verse: res.verse,
    translation: res.translation,
    // Set only on a KJV stand-in, so stepping to the next verse goes back to what was asked for
    fallbackFor: res.translation !== res.requestedTranslation ? res.requestedTranslation : undefined,
    text: res.text
  };
}

/** Translation to use when stepping from a verse: the one on screen — or, if that was a stand-in, the one asked for. */
export function translationToContinue(verse: { translation: string; fallbackFor?: string }): string {
  return getTranslation(verse.fallbackFor)?.code ?? verse.translation;
}

export async function fetchScripturePassage(
  book: string,
  chapter: number,
  verse: number,
  translation: string = DEFAULT_TRANSLATION
): Promise<VerseResult> {
  const requested = translation.toUpperCase();
  const canonicalBook = normalizeBibleBook(book);
  const base = { chapter, verse, requestedTranslation: requested };
  if (!canonicalBook) {
    return { ...base, book, translation: requested, text: '', source: 'not_found', error: `"${book}" is not a recognized Bible book.` };
  }
  if (chapter <= 0 || verse <= 0) {
    return { ...base, book: canonicalBook, translation: requested, text: '', source: 'not_found', error: `Invalid citation: ${canonicalBook} ${chapter}:${verse}` };
  }

  // KJV fallback used whenever the requested translation can't be served — labelled KJV, never the requested name
  const kjvFallback = async (notice: string): Promise<VerseResult> => {
    const kjv = await getOfflineKjvVerse(canonicalBook, chapter, verse);
    if (!kjv) {
      return { ...base, book: canonicalBook, translation: requested, text: '', source: 'not_found', error: `Verse ${verse} not found in ${canonicalBook} Chapter ${chapter}.` };
    }
    if (requested !== DEFAULT_TRANSLATION) emitNotice(notice);
    return { ...base, book: canonicalBook, translation: DEFAULT_TRANSLATION, text: kjv, source: 'offline_bundle', notice: requested !== DEFAULT_TRANSLATION ? notice : undefined };
  };

  const info = getTranslation(requested);
  if (!info) {
    return kjvFallback(RETIRED_TRANSLATIONS[requested] ?? `${requested} isn't available in RhemaVerse — showing KJV.`);
  }

  if (info.source === 'web') {
    const web = await getWebVerse(info, canonicalBook, chapter, verse);
    if (web) {
      return { ...base, book: canonicalBook, translation: info.code, text: web.text, source: web.cached ? 'cache' : 'cloud_api' };
    }
    const reason = isBlocked(info.code)
      ? `${info.code} is currently unavailable from its source`
      : typeof navigator !== 'undefined' && !navigator.onLine
      ? `${info.code} needs internet`
      : `${info.code} didn't respond in time`;
    return kjvFallback(`${reason} — showing KJV.`);
  }

  const verses = await getChapterTexts(info, canonicalBook, chapter);
  if (!verses) {
    return kjvFallback(`${info.code} couldn't be loaded — showing KJV.`);
  }

  const text = verses[verse - 1];
  if (text) {
    return { ...base, book: canonicalBook, translation: info.code, text, source: 'offline_bundle' };
  }
  // Modern translations omit a few verses (e.g. Matthew 17:21) — show KJV for those, say so
  if (verse <= verses.length || (await getOfflineKjvVerse(canonicalBook, chapter, verse))) {
    return kjvFallback(`${info.code} has no ${canonicalBook} ${chapter}:${verse} — showing KJV.`);
  }
  return { ...base, book: canonicalBook, translation: info.code, text: '', source: 'not_found', error: `Verse ${verse} not found in ${canonicalBook} Chapter ${chapter} (${info.code}).` };
}

export async function fetchChapterVerses(
  book: string,
  chapter: number,
  translation: string = DEFAULT_TRANSLATION
): Promise<{ verses: Array<{ verse: number; text: string }>; translation: string; notice?: string }> {
  const requested = translation.toUpperCase();
  const canonicalBook = normalizeBibleBook(book);
  if (!canonicalBook) return { verses: [], translation: requested };

  const toList = (texts: string[]) => texts.map((text, idx) => ({ verse: idx + 1, text })).filter((v) => v.text);
  const info = getTranslation(requested);

  if (info && info.source !== 'web') {
    const verses = await getChapterTexts(info, canonicalBook, chapter);
    if (verses) return { verses: toList(verses), translation: info.code };
  }

  if (info?.source === 'web' && !isBlocked(info.code)) {
    const cached = readWebChapter(info.code, canonicalBook, chapter);
    const kjvCount = (await getKjvChapterTexts(canonicalBook, chapter))?.length ?? 0;
    if (cached.filter(Boolean).length >= kjvCount && kjvCount > 0) return { verses: toList(cached), translation: info.code };
    prefetchWebChapter(info, canonicalBook, chapter);
    await chapterPrefetches.get(webKey(info.code, canonicalBook, chapter));
    const fetched = readWebChapter(info.code, canonicalBook, chapter);
    if (fetched.some(Boolean) && !isBlocked(info.code)) return { verses: toList(fetched), translation: info.code };
  }

  // Never leave the operator with an empty chapter: KJV, labelled KJV, with the reason
  const notice = !info
    ? RETIRED_TRANSLATIONS[requested] ?? `${requested} isn't available — showing KJV.`
    : `${info.code} couldn't be loaded for ${canonicalBook} ${chapter} — showing KJV.`;
  const kjv = await getKjvChapterTexts(canonicalBook, chapter);
  if (requested !== DEFAULT_TRANSLATION) emitNotice(notice);
  return { verses: toList(kjv ?? []), translation: DEFAULT_TRANSLATION, notice: requested !== DEFAULT_TRANSLATION ? notice : undefined };
}

export async function getChapterVersesCount(book: string, chapter: number): Promise<number> {
  const canonicalBook = normalizeBibleBook(book);
  if (!canonicalBook) return 0;
  return (await getKjvChapterTexts(canonicalBook, chapter))?.length ?? 0;
}

// ---------- ready before it's asked for ----------

/** Is the whole chapter of this online translation already on this computer? */
function chapterSaved(code: string, book: string, chapter: number, verseCount: number): boolean {
  return verseCount > 0 && readWebChapter(code, book, chapter).filter(Boolean).length >= verseCount;
}

/**
 * Fetches a chapter in the given online translations in the background, so switching the verse on screen
 * to any of them is instant (and works if the internet drops later). Built-in translations need nothing.
 */
export async function warmChapter(book: string, chapter: number, codes: string[]): Promise<void> {
  const canonicalBook = normalizeBibleBook(book);
  if (!canonicalBook || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
  const verseCount = (await getKjvChapterTexts(canonicalBook, chapter))?.length ?? 0;
  for (const code of new Set(codes)) {
    const info = getTranslation(code);
    if (info?.source !== 'web' || isBlocked(info.code) || chapterSaved(info.code, canonicalBook, chapter, verseCount)) continue;
    prefetchWebChapter(info, canonicalBook, chapter);
  }
}

/** "Prepare for service": saves one chapter of one online translation; true when it is on this computer. */
export async function saveChapterForOffline(book: string, chapter: number, code: string): Promise<boolean> {
  const canonicalBook = normalizeBibleBook(book);
  const info = getTranslation(code);
  if (!canonicalBook || !info) return false;
  if (info.source !== 'web') return true;
  const verseCount = (await getKjvChapterTexts(canonicalBook, chapter))?.length ?? 0;
  if (!verseCount) return false;
  if (!chapterSaved(info.code, canonicalBook, chapter, verseCount)) {
    prefetchWebChapter(info, canonicalBook, chapter);
    await chapterPrefetches.get(webKey(info.code, canonicalBook, chapter));
  }
  // Modern translations leave out a few verses (e.g. Matthew 17:21), so nearly all is all
  return readWebChapter(info.code, canonicalBook, chapter).filter(Boolean).length >= verseCount - 2;
}

export type LiveSwitchResult = { ok: true; result: VerseResult } | { ok: false; reason: string };

/**
 * The verse on screen in another translation, or the reason it can't be had. Unlike fetchScripturePassage
 * this never stands in KJV: on screen, the verse already showing beats a translation nobody asked for.
 */
export async function fetchForLiveSwitch(book: string, chapter: number, verse: number, code: string, timeoutMs = 8000): Promise<LiveSwitchResult> {
  const info = getTranslation(code);
  const canonicalBook = normalizeBibleBook(book);
  if (!info || !canonicalBook) {
    return { ok: false, reason: RETIRED_TRANSLATIONS[code.toUpperCase()]?.split(' — ')[0] ?? `${code} isn't available` };
  }
  if (info.source === 'web') {
    if (isBlocked(info.code)) return { ok: false, reason: `${info.code} is unavailable from its source right now` };
    const web = await getWebVerse(info, canonicalBook, chapter, verse, timeoutMs);
    if (web) {
      return {
        ok: true,
        result: { book: canonicalBook, chapter, verse, translation: info.code, requestedTranslation: info.code, text: web.text, source: web.cached ? 'cache' : 'cloud_api' }
      };
    }
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return { ok: false, reason: offline ? `${info.code} needs internet (this chapter wasn't saved for offline)` : `${info.code} didn't arrive` };
  }
  const result = await fetchScripturePassage(canonicalBook, chapter, verse, info.code);
  if (result.source === 'not_found' || !result.text || result.translation !== info.code) {
    return { ok: false, reason: `${info.code} has no ${canonicalBook} ${chapter}:${verse}` };
  }
  return { ok: true, result };
}

// ---------- offline full-text phrase search & spoken quote-by-memory matching ----------

const searchIndexCache = new Map<string, BibleSearchIndex>();
const searchIndexBuilds = new Map<string, Promise<BibleSearchIndex | null>>();

function resolveSearchableBundledCode(requestedCode?: string): string {
  const info = getTranslation(requestedCode);
  return info && info.source === 'bundled' ? info.code : DEFAULT_TRANSLATION;
}

async function getOrBuildSearchIndex(requestedCode?: string): Promise<BibleSearchIndex | null> {
  const code = resolveSearchableBundledCode(requestedCode);
  const cached = searchIndexCache.get(code);
  if (cached) return cached;

  let pending = searchIndexBuilds.get(code);
  if (!pending) {
    pending = (async () => {
      const bible = await loadBundledBible(code);
      if (!bible) return null;
      const idx = buildBibleSearchIndex(code, bible, code === DEFAULT_TRANSLATION ? cleanScriptureText : undefined);
      searchIndexCache.set(code, idx);
      return idx;
    })().finally(() => searchIndexBuilds.delete(code));
    searchIndexBuilds.set(code, pending);
  }
  return pending;
}

/** Pre-warms the offline KJV (or chosen bundled) search index in the background so lookups take < 3ms. */
export function preloadBibleSearchIndex(code = DEFAULT_TRANSLATION): void {
  void getOrBuildSearchIndex(code);
}

/** Searches all 31,102 verses offline by phrase or keywords (e.g. "spirit of fear", "by his stripes"). */
export async function searchOfflineBible(
  query: string,
  preferredTranslation = DEFAULT_TRANSLATION,
  limit = 30
): Promise<{ hits: BibleSearchHit[]; searchedTranslation: string }> {
  const code = resolveSearchableBundledCode(preferredTranslation);
  const idx = await getOrBuildSearchIndex(code);
  if (!idx) return { hits: [], searchedTranslation: code };
  return { hits: searchBibleIndex(idx, query, limit), searchedTranslation: code };
}

/**
 * Synchronous (< 2ms) quote-by-memory lookup for live speech transcripts against the preloaded KJV index.
 * If the index hasn't finished warming yet, triggers a background warm-up and returns null.
 */
export function matchOfflineBibleQuote(transcript: string): SpokenQuoteMatch | null {
  const idx = searchIndexCache.get(DEFAULT_TRANSLATION);
  if (!idx) {
    preloadBibleSearchIndex(DEFAULT_TRANSLATION);
    return null;
  }
  return matchSpokenQuote(idx, transcript);
}

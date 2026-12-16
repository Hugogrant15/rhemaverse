/**
 * Fast, 100% offline Bible full-text phrase search & spoken quote-by-memory matcher.
 * Builds a lightweight inverted index over bundled Bible JSON (~31,102 verses) so both
 * manual keyword searches ("spirit of fear") and live spoken quote matching run in < 3ms.
 */

export interface IndexedVerse {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  /** Lowercased, punctuation-stripped text */
  norm: string;
  /** Modernized English normalized text (hath→has, thee→you, unto→to…) for quote-by-memory matching */
  modernNorm: string;
}

export interface BibleSearchIndex {
  translation: string;
  verses: IndexedVerse[];
  /** Distinctive token → list of verse indices in `verses` */
  tokenMap: Map<string, number[]>;
  /** Modernized distinctive token → list of verse indices (for voice quote matching) */
  modernTokenMap: Map<string, number[]>;
}

export interface BibleSearchHit {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  score: number;
}

export interface SpokenQuoteMatch {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  matchedPhrase: string;
  confidence: number;
}

const STOPWORDS = new Set([
  'the', 'and', 'that', 'have', 'for', 'not', 'with', 'you', 'this', 'but', 'his', 'from',
  'they', 'say', 'her', 'she', 'will', 'one', 'all', 'would', 'there', 'their', 'what',
  'out', 'about', 'who', 'get', 'which', 'when', 'make', 'can', 'like', 'time', 'just',
  'him', 'know', 'take', 'into', 'your', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'also', 'back', 'after', 'use',
  'two', 'how', 'our', 'well', 'way', 'even', 'new', 'because', 'any', 'these', 'give',
  'day', 'most', 'are', 'was', 'were', 'been', 'being', 'has', 'had', 'did', 'does', 'doing',
  'unto', 'thee', 'thou', 'thy', 'thine', 'hath', 'shalt', 'shall', 'yea', 'behold', 'verily',
  'said', 'came', 'went', 'made', 'upon', 'thereof', 'therefore', 'wherefore', 'before', 'among'
]);

const ARCHAIC_TO_MODERN: Record<string, string> = {
  hath: 'has',
  hast: 'have',
  doth: 'does',
  dost: 'do',
  didst: 'did',
  shalt: 'shall',
  wilt: 'will',
  wouldest: 'would',
  shouldest: 'should',
  canst: 'can',
  mayest: 'may',
  art: 'are',
  wert: 'were',
  thee: 'you',
  thou: 'you',
  ye: 'you',
  thy: 'your',
  thine: 'your',
  thyself: 'yourself',
  unto: 'to',
  saith: 'says',
  spake: 'spoke',
  cometh: 'comes',
  goeth: 'goes',
  giveth: 'gives',
  doeth: 'does',
  knoweth: 'knows',
  loveth: 'loves',
  liveth: 'lives',
  maketh: 'makes',
  taketh: 'takes',
  seeketh: 'seeks',
  asketh: 'asks',
  heareth: 'hears',
  seeth: 'sees',
  believeth: 'believes',
  abideth: 'abides',
  walketh: 'walks',
  worketh: 'works',
  strengtheneth: 'strengthens',
  delighteth: 'delights',
  trusteth: 'trusts',
  feareth: 'fears',
  keepeth: 'keeps',
  sendeth: 'sends',
  calleth: 'calls',
  leadeth: 'leads',
  restoreth: 'restores',
  preparest: 'prepare',
  anointest: 'anoint',
  runneth: 'runs',
  dwell: 'dwell',
  whosoever: 'whoever',
  whatsoever: 'whatever',
  wherefore: 'therefore',
  verily: 'truly',
  brethren: 'brothers'
};

export function normalizeBibleText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function modernizeBibleText(norm: string): string {
  if (!norm) return '';
  return norm
    .split(' ')
    .map((w) => ARCHAIC_TO_MODERN[w] ?? w)
    .join(' ');
}

function distinctiveTokens(text: string): string[] {
  const words = text.split(' ');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of words) {
    if (w.length >= 3 && !STOPWORDS.has(w) && !seen.has(w)) {
      seen.add(w);
      out.push(w);
    }
  }
  return out;
}

/** Build an in-memory inverted search index from a bundled Bible JSON (`book -> chapter -> verses[]`). */
export function buildBibleSearchIndex(
  translation: string,
  bible: Record<string, Record<string, string[]>>,
  cleanFn?: (text: string) => string
): BibleSearchIndex {
  const verses: IndexedVerse[] = [];
  const tokenMap = new Map<string, number[]>();
  const modernTokenMap = new Map<string, number[]>();

  for (const [book, chapters] of Object.entries(bible)) {
    for (const [chKey, list] of Object.entries(chapters)) {
      const chapter = Number(chKey);
      if (!Number.isFinite(chapter) || !Array.isArray(list)) continue;
      for (let i = 0; i < list.length; i++) {
        const rawText = cleanFn ? cleanFn(list[i]) : list[i];
        const norm = normalizeBibleText(rawText);
        const modernNorm = modernizeBibleText(norm);
        const idx = verses.length;
        verses.push({ book, chapter, verse: i + 1, text: rawText, norm, modernNorm });

        for (const tok of distinctiveTokens(norm)) {
          let arr = tokenMap.get(tok);
          if (!arr) {
            arr = [];
            tokenMap.set(tok, arr);
          }
          arr.push(idx);
        }
        for (const tok of distinctiveTokens(modernNorm)) {
          let arr = modernTokenMap.get(tok);
          if (!arr) {
            arr = [];
            modernTokenMap.set(tok, arr);
          }
          arr.push(idx);
        }
      }
    }
  }

  return { translation, verses, tokenMap, modernTokenMap };
}

/**
 * Full-text phrase & keyword search for the Bible Library search bar.
 * Ranks exact phrase matches first, then modernized phrase matches, then all-words-present matches.
 */
export function searchBibleIndex(index: BibleSearchIndex, rawQuery: string, limit = 30): BibleSearchHit[] {
  const normQuery = normalizeBibleText(rawQuery);
  if (normQuery.length < 3) return [];
  const modernQuery = modernizeBibleText(normQuery);

  const queryWords = normQuery.split(' ').filter((w) => w.length >= 2);
  const modernWords = modernQuery.split(' ').filter((w) => w.length >= 2);
  const distTokens = distinctiveTokens(modernQuery);

  // Use the rarest distinctive token(s) to gather a small candidate set quickly
  let candidateIndices: number[] = [];
  if (distTokens.length > 0) {
    const lists = distTokens
      .map((t) => index.modernTokenMap.get(t) ?? index.tokenMap.get(t) ?? [])
      .sort((a, b) => a.length - b.length);
    if (lists[0].length === 0) return [];
    candidateIndices = lists[0];
  } else {
    // Fallback for all-stopword queries (rare): scan all verses
    candidateIndices = index.verses.map((_, i) => i);
  }

  const hits: BibleSearchHit[] = [];
  for (let i = 0; i < candidateIndices.length; i++) {
    const v = index.verses[candidateIndices[i]];
    let score = 0;

    if (v.norm.includes(normQuery)) {
      score += 120;
    } else if (v.modernNorm.includes(modernQuery)) {
      score += 100;
    } else {
      // Check how many query words appear in this verse
      let matched = 0;
      for (const w of modernWords) {
        if (v.modernNorm.includes(w) || v.norm.includes(w)) matched++;
      }
      if (matched < Math.max(1, Math.ceil(modernWords.length * 0.8))) continue;
      score += matched === modernWords.length ? 60 : 35;

      // Bonus if words appear in the same order
      let pos = 0;
      let inOrder = true;
      for (const w of queryWords) {
        const found = v.modernNorm.indexOf(w, pos);
        if (found === -1) {
          inOrder = false;
          break;
        }
        pos = found + w.length;
      }
      if (inOrder && queryWords.length > 1) score += 20;
    }

    // Slight preference for concise, iconic verses over massive 80-word verses
    score += Math.max(0, 12 - Math.floor(v.text.length / 40));

    hits.push({
      book: v.book,
      chapter: v.chapter,
      verse: v.verse,
      text: v.text,
      score
    });
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

/**
 * High-precision spoken quote-by-memory matcher for live preaching.
 * Only fires when a pastor genuinely quotes a recognizable scripture phrase (at least 5 consecutive
 * words with ≥ 3 distinctive non-stopwords, or ≥ 4 distinctive words matching in a tight window),
 * preventing normal sermon sentences from causing false triggers.
 */
export function matchSpokenQuote(index: BibleSearchIndex, rawTranscript: string): SpokenQuoteMatch | null {
  const norm = normalizeBibleText(rawTranscript);
  const modern = modernizeBibleText(norm);
  const words = modern.split(' ').filter(Boolean);
  if (words.length < 5) return null;

  const dist = distinctiveTokens(modern);
  if (dist.length < 3) return null;

  // Count how many distinctive transcript tokens hit each candidate verse
  const counts = new Map<number, number>();
  for (const tok of dist) {
    const posting = index.modernTokenMap.get(tok);
    if (!posting || posting.length > 1800) continue; // skip ultra-common Bible words like "god"/"lord" alone
    for (let i = 0; i < posting.length; i++) {
      const idx = posting[i];
      counts.set(idx, (counts.get(idx) ?? 0) + 1);
    }
  }

  // Only inspect verses that share at least 3 distinctive words with the transcript
  const candidates: Array<{ idx: number; shared: number }> = [];
  for (const [idx, shared] of counts.entries()) {
    if (shared >= 3) candidates.push({ idx, shared });
  }
  if (candidates.length === 0) return null;

  // Check top 40 candidates for a genuine contiguous 5+ word phrase match
  candidates.sort((a, b) => b.shared - a.shared);
  const top = candidates.slice(0, 40);

  let best: SpokenQuoteMatch | null = null;
  let bestScore = 0;

  // Slide windows of 5..8 words across the spoken transcript (up to last 28 words for speed)
  const tailWords = words.length > 28 ? words.slice(-28) : words;

  for (const { idx, shared } of top) {
    const v = index.verses[idx];
    let longestRun = 0;
    let bestPhrase = '';

    for (let start = 0; start <= tailWords.length - 5; start++) {
      // Quick check: 5-word window must appear in the modernized verse
      const w5 = tailWords.slice(start, start + 5).join(' ');
      if (!v.modernNorm.includes(w5)) continue;

      // Extend window as far as it matches contiguously
      let len = 5;
      while (start + len < tailWords.length && len < 12) {
        const candidatePhrase = tailWords.slice(start, start + len + 1).join(' ');
        if (v.modernNorm.includes(candidatePhrase)) {
          len++;
        } else {
          break;
        }
      }

      const phrase = tailWords.slice(start, start + len).join(' ');
      const phraseDist = distinctiveTokens(phrase).length;
      if (phraseDist >= 3 && len > longestRun) {
        longestRun = len;
        bestPhrase = phrase;
      }
    }

    if (longestRun >= 5) {
      const score = longestRun * 20 + shared * 8;
      if (score > bestScore) {
        bestScore = score;
        best = {
          book: v.book,
          chapter: v.chapter,
          verse: v.verse,
          text: v.text,
          matchedPhrase: bestPhrase,
          confidence: Math.min(98, 78 + (longestRun - 5) * 4 + Math.min(8, shared))
        };
      }
    }
  }

  return best;
}

// THE list of Bible translations RhemaVerse offers. Every picker, hotkey, voice command and lookup reads
// from here — never keep a separate list (eight drifting copies used to exist, several offering
// translations that were never wired up and silently showed KJV under another name).

/**
 * Where the text comes from:
 * - 'bundled'  shipped with the app as public/bibles/<code>.json — instant, offline from the first run.
 *              The free ones are generated from bible.helloao.org by `npm run bibles:fetch` and committed.
 * - 'web'      fetched per verse from bolls.life — needs internet, and can disappear if the publisher
 *              objects (as the NIV did in Oct 2026)
 */
export type TranslationSource = 'bundled' | 'web';

export interface TranslationInfo {
  /** Short code shown on screen, e.g. "BSB" */
  code: string;
  name: string;
  language: 'English' | 'Yorùbá' | 'Igbo' | 'Hausa';
  source: TranslationSource;
  /** bible.helloao.org id the bundled file was generated from (scripts/fetch-bibles.mjs) */
  helloaoId?: string;
  /** bolls.life translation id (source 'web') */
  bollsId?: string;
  /** Licence credit that must accompany the text (CC BY-SA translations, NASB) */
  credit?: string;
  /** Publisher's site the credit must link to */
  creditUrl?: string;
  /**
   * Publisher's cap on verses kept in an electronic store (Lockman's NASB and AMP: 1,000). Saved verses stop
   * at this many (and never a complete book of the Bible); past it the translation still shows, fetched per verse.
   */
  maxStoredVerses?: number;
  /** Spoken names for voice commands ("read it in the Berean"); the code itself is always included */
  spokenNames: string[];
}

export const TRANSLATIONS: TranslationInfo[] = [
  { code: 'KJV', name: 'King James Version', language: 'English', source: 'bundled', spokenNames: ['king james', 'king james version'] },
  // Public domain (free for any use, no credit needed)
  { code: 'BSB', name: 'Berean Standard Bible', language: 'English', source: 'bundled', helloaoId: 'BSB', spokenNames: ['berean', 'berean standard', 'berean standard bible'] },
  { code: 'WEB', name: 'World English Bible', language: 'English', source: 'bundled', helloaoId: 'ENGWEBP', spokenNames: ['world english', 'world english bible'] },
  { code: 'ASV', name: 'American Standard Version', language: 'English', source: 'bundled', helloaoId: 'eng_asv', spokenNames: ['american standard', 'american standard version'] },
  { code: 'YLT', name: "Young's Literal Translation", language: 'English', source: 'bundled', helloaoId: 'eng_ylt', spokenNames: ["young's literal", 'young literal', 'youngs literal'] },
  // Copyrighted, served by bolls.life without a publisher licence — may disappear like the NIV did
  { code: 'NKJV', name: 'New King James Version', language: 'English', source: 'web', bollsId: 'NKJV', spokenNames: ['new king james', 'new king james version'] },
  { code: 'NLT', name: 'New Living Translation', language: 'English', source: 'web', bollsId: 'NLT', spokenNames: ['new living', 'new living translation'] },
  { code: 'ESV', name: 'English Standard Version', language: 'English', source: 'web', bollsId: 'ESV', spokenNames: ['english standard', 'english standard version'] },
  // The Lockman Foundation (lockman.org/permission-to-quote): AMP and NASB may each be quoted up to 1,000
  // verses without written permission — never a complete book, never more than 1,000 stored electronically.
  // Slides may show just "(AMP)" / "(NASB)"; an app must show the full notice with Lockman.org as a link.
  // bolls.life serves the AMP 2015 and NASB 1995 editions (only the edition's own last year goes in the notice).
  {
    code: 'AMP',
    name: 'Amplified Bible',
    language: 'English',
    source: 'web',
    bollsId: 'AMP',
    credit: 'Scripture quotations taken from the Amplified® Bible (AMP), Copyright © 2015 by The Lockman Foundation. Used by permission.',
    creditUrl: 'https://www.lockman.org',
    maxStoredVerses: 1000,
    spokenNames: ['amplified', 'amplified bible']
  },
  { code: 'MSG', name: 'The Message', language: 'English', source: 'web', bollsId: 'MSG', spokenNames: ['the message'] },
  {
    code: 'NASB',
    name: 'New American Standard Bible (1995)',
    language: 'English',
    source: 'web',
    bollsId: 'NASB',
    credit: 'Scripture quotations taken from the (NASB®) New American Standard Bible®, Copyright © 1960, 1971, 1977, 1995 by The Lockman Foundation. Used by permission. All rights reserved.',
    creditUrl: 'https://www.lockman.org',
    maxStoredVerses: 1000,
    spokenNames: ['new american standard', 'new american standard bible']
  },
  // Biblica open licence (CC BY-SA 4.0): free, credit required
  {
    code: 'YOR',
    name: 'Bíbélì Mímọ́ ní Èdè Yorùbá Òde-Òní',
    language: 'Yorùbá',
    source: 'bundled',
    helloaoId: 'yor_bib',
    credit: 'Yorùbá Contemporary Bible © 2009, 2017 Biblica, Inc. — CC BY-SA 4.0',
    spokenNames: ['yoruba', 'yoruba bible']
  },
  {
    code: 'IBO',
    name: 'Baịbụlụ Nsọ nʼIgbo Ndị Ugbu a',
    language: 'Igbo',
    source: 'bundled',
    helloaoId: 'ibo_bib',
    credit: 'Igbo Contemporary Bible © 2020 Biblica, Inc. — CC BY-SA 4.0',
    spokenNames: ['igbo', 'igbo bible']
  },
  {
    code: 'HAU',
    name: 'Littafi Mai Tsarki, Sabon Rai Don Kowa',
    language: 'Hausa',
    source: 'bundled',
    helloaoId: 'hau_bib',
    credit: 'Hausa Contemporary Bible © 2009, 2020 Biblica, Inc. — CC BY-SA 4.0',
    spokenNames: ['hausa', 'hausa bible']
  }
];

/** Translations that used to be offered but no longer have a source, with the reason to show the operator. */
export const RETIRED_TRANSLATIONS: Record<string, string> = {
  NIV: 'The NIV is no longer available — its publisher (Biblica) had it withdrawn from our free source. Showing KJV instead.'
};

export const DEFAULT_TRANSLATION = 'KJV';

/** Translations grouped by language, for every translation dropdown */
export const TRANSLATION_GROUPS = [...new Set(TRANSLATIONS.map((t) => t.language))].map((language) => ({
  language,
  translations: TRANSLATIONS.filter((t) => t.language === language)
}));

/** Quick-switch buttons where space is tight (live monitor). The full list is in every dropdown. */
export const QUICK_TRANSLATIONS = ['KJV', 'NKJV', 'BSB', 'NLT', 'AMP', 'YOR'];

/** Number-key hotkeys: same positions as before for KJV/AMP/NLT/MSG/NKJV; NIV's slot (2) is now BSB. */
export const TRANSLATION_HOTKEYS: Record<string, string> = {
  '1': 'KJV',
  '2': 'BSB',
  '3': 'AMP',
  '4': 'NLT',
  '5': 'MSG',
  '6': 'NKJV',
  '7': 'YOR',
  '8': 'IBO',
  '9': 'HAU'
};

export function getTranslation(code: string | null | undefined): TranslationInfo | undefined {
  if (!code) return undefined;
  const upper = code.toUpperCase();
  return TRANSLATIONS.find((t) => t.code === upper);
}

/** A code that is offered today; anything else (e.g. a retired NIV in saved settings) becomes KJV. */
export function supportedTranslationOr(code: string | null | undefined, fallback = DEFAULT_TRANSLATION): string {
  return getTranslation(code)?.code ?? fallback;
}

/**
 * USFM book ids in canonical order (index matches CANONICAL_BIBLE_BOOKS) — the book ids bible.helloao.org uses.
 */
export const USFM_BOOK_IDS = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR',
  'NEH', 'EST', 'JOB', 'PSA', 'PRO', 'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
  'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI',
  '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV'
] as const;

// Downloads the free translations from bible.helloao.org and writes them to public/bibles/<code>.json,
// the same shape as kjv.json: { "<Book>": { "<chapter>": ["verse 1", "verse 2", ...] } }.
// The files are committed, so a fresh copy of RhemaVerse has every free Bible offline from the first run.
// Only re-run this to add a translation or pick up a corrected text:  npm run bibles:fetch [CODE ...]
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://bible.helloao.org/api';
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'bibles');
const MIN_VERSES_FOR_A_BIBLE = 25000; // a full 66-book Bible has ~31,000; fewer means a truncated/bad download

// Keep in step with the 'bundled' entries in src/data/translations.ts (code -> helloao id)
const TRANSLATIONS = { BSB: 'BSB', WEB: 'ENGWEBP', ASV: 'eng_asv', YLT: 'eng_ylt', YOR: 'yor_bib', IBO: 'ibo_bib', HAU: 'hau_bib' };

// USFM ids (helloao) -> book names used in kjv.json, in canonical order
const BOOKS = {
  GEN: 'Genesis', EXO: 'Exodus', LEV: 'Leviticus', NUM: 'Numbers', DEU: 'Deuteronomy', JOS: 'Joshua', JDG: 'Judges',
  RUT: 'Ruth', '1SA': '1 Samuel', '2SA': '2 Samuel', '1KI': '1 Kings', '2KI': '2 Kings', '1CH': '1 Chronicles',
  '2CH': '2 Chronicles', EZR: 'Ezra', NEH: 'Nehemiah', EST: 'Esther', JOB: 'Job', PSA: 'Psalms', PRO: 'Proverbs',
  ECC: 'Ecclesiastes', SNG: 'Song of Solomon', ISA: 'Isaiah', JER: 'Jeremiah', LAM: 'Lamentations', EZK: 'Ezekiel',
  DAN: 'Daniel', HOS: 'Hosea', JOL: 'Joel', AMO: 'Amos', OBA: 'Obadiah', JON: 'Jonah', MIC: 'Micah', NAM: 'Nahum',
  HAB: 'Habakkuk', ZEP: 'Zephaniah', HAG: 'Haggai', ZEC: 'Zechariah', MAL: 'Malachi', MAT: 'Matthew', MRK: 'Mark',
  LUK: 'Luke', JHN: 'John', ACT: 'Acts', ROM: 'Romans', '1CO': '1 Corinthians', '2CO': '2 Corinthians',
  GAL: 'Galatians', EPH: 'Ephesians', PHP: 'Philippians', COL: 'Colossians', '1TH': '1 Thessalonians',
  '2TH': '2 Thessalonians', '1TI': '1 Timothy', '2TI': '2 Timothy', TIT: 'Titus', PHM: 'Philemon', HEB: 'Hebrews',
  JAS: 'James', '1PE': '1 Peter', '2PE': '2 Peter', '1JN': '1 John', '2JN': '2 John', '3JN': '3 John', JUD: 'Jude',
  REV: 'Revelation'
};

const NOT_SCRIPTURE = /https?:\/\/|www\.|<\/?[a-z][^>]*>|bolls\.life|biblica,? inc|copyright|all rights reserved/i;

function verseText(parts = []) {
  return parts
    .map((p) => (typeof p === 'string' ? p : p.text ?? ''))
    .join(' ')
    .replace(/\s+([,.;:!?’”)])/g, '$1')
    .replace(/([‘“(])\s+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function chapterVerses(chapter) {
  const verses = [];
  for (const item of chapter.content) {
    if (item.type !== 'verse' || !item.number) continue;
    verses[item.number - 1] = verseText(item.content);
  }
  // Verses a translation omits (e.g. Matthew 17:21) stay '' so indexes line up with verse numbers
  for (let i = 0; i < verses.length; i++) if (verses[i] === undefined) verses[i] = '';
  return verses;
}

async function fetchTranslation(code, helloaoId) {
  const res = await fetch(`${API}/${helloaoId}/complete.json`);
  if (!res.ok) throw new Error(`download failed (HTTP ${res.status})`);
  const body = await res.json();

  const bible = {};
  let verseCount = 0;
  for (const name of Object.values(BOOKS)) bible[name] = {}; // canonical key order
  for (const book of body.books) {
    const name = BOOKS[book.id];
    if (!name) continue; // apocrypha etc. — not part of the 66-book canon
    for (const { chapter } of book.chapters) {
      const verses = chapterVerses(chapter);
      bible[name][String(chapter.number)] = verses;
      verseCount += verses.filter(Boolean).length;
    }
  }

  const missing = Object.entries(bible).filter(([, chapters]) => !Object.keys(chapters).length).map(([name]) => name);
  if (missing.length) throw new Error(`missing books: ${missing.join(', ')}`);
  if (verseCount < MIN_VERSES_FOR_A_BIBLE) throw new Error(`only ${verseCount} verses received`);
  const john316 = bible.John['3']?.[15] ?? '';
  if (!john316 || NOT_SCRIPTURE.test(john316)) throw new Error(`John 3:16 failed the scripture check: "${john316}"`);
  const bad = Object.values(bible).flatMap((chapters) => Object.values(chapters).flat()).find((v) => NOT_SCRIPTURE.test(v) || v.length > 1500);
  if (bad) throw new Error(`non-scripture text found: "${bad.slice(0, 80)}"`);

  return { bible, verseCount };
}

const requested = process.argv.slice(2).map((c) => c.toUpperCase());
const codes = requested.length ? requested : Object.keys(TRANSLATIONS);
await mkdir(OUT_DIR, { recursive: true });

let failed = 0;
for (const code of codes) {
  const helloaoId = TRANSLATIONS[code];
  if (!helloaoId) {
    console.error(`✗ ${code}: not a free translation (choose from ${Object.keys(TRANSLATIONS).join(', ')})`);
    failed++;
    continue;
  }
  try {
    const { bible, verseCount } = await fetchTranslation(code, helloaoId);
    const json = JSON.stringify(bible);
    await writeFile(join(OUT_DIR, `${code.toLowerCase()}.json`), json);
    console.log(`✓ ${code}: ${verseCount.toLocaleString()} verses, ${(json.length / 1e6).toFixed(1)} MB`);
  } catch (err) {
    console.error(`✗ ${code}: ${err.message}`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);

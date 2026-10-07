export interface BookMetadata {
  name: string;
  testament: 'OT' | 'NT';
  category: 'Law' | 'History' | 'Poetry' | 'Major Prophets' | 'Minor Prophets' | 'Gospels' | 'History NT' | 'Pauline Epistles' | 'General Epistles' | 'Prophecy';
  chapters: number;
}

export const BIBLE_METADATA: BookMetadata[] = [
  // Old Testament (39 Books)
  { name: 'Genesis', testament: 'OT', category: 'Law', chapters: 50 },
  { name: 'Exodus', testament: 'OT', category: 'Law', chapters: 40 },
  { name: 'Leviticus', testament: 'OT', category: 'Law', chapters: 27 },
  { name: 'Numbers', testament: 'OT', category: 'Law', chapters: 36 },
  { name: 'Deuteronomy', testament: 'OT', category: 'Law', chapters: 34 },
  { name: 'Joshua', testament: 'OT', category: 'History', chapters: 24 },
  { name: 'Judges', testament: 'OT', category: 'History', chapters: 21 },
  { name: 'Ruth', testament: 'OT', category: 'History', chapters: 4 },
  { name: '1 Samuel', testament: 'OT', category: 'History', chapters: 31 },
  { name: '2 Samuel', testament: 'OT', category: 'History', chapters: 24 },
  { name: '1 Kings', testament: 'OT', category: 'History', chapters: 22 },
  { name: '2 Kings', testament: 'OT', category: 'History', chapters: 25 },
  { name: '1 Chronicles', testament: 'OT', category: 'History', chapters: 29 },
  { name: '2 Chronicles', testament: 'OT', category: 'History', chapters: 36 },
  { name: 'Ezra', testament: 'OT', category: 'History', chapters: 10 },
  { name: 'Nehemiah', testament: 'OT', category: 'History', chapters: 13 },
  { name: 'Esther', testament: 'OT', category: 'History', chapters: 10 },
  { name: 'Job', testament: 'OT', category: 'Poetry', chapters: 42 },
  { name: 'Psalms', testament: 'OT', category: 'Poetry', chapters: 150 },
  { name: 'Proverbs', testament: 'OT', category: 'Poetry', chapters: 31 },
  { name: 'Ecclesiastes', testament: 'OT', category: 'Poetry', chapters: 12 },
  { name: 'Song of Solomon', testament: 'OT', category: 'Poetry', chapters: 8 },
  { name: 'Isaiah', testament: 'OT', category: 'Major Prophets', chapters: 66 },
  { name: 'Jeremiah', testament: 'OT', category: 'Major Prophets', chapters: 52 },
  { name: 'Lamentations', testament: 'OT', category: 'Major Prophets', chapters: 5 },
  { name: 'Ezekiel', testament: 'OT', category: 'Major Prophets', chapters: 48 },
  { name: 'Daniel', testament: 'OT', category: 'Major Prophets', chapters: 12 },
  { name: 'Hosea', testament: 'OT', category: 'Minor Prophets', chapters: 14 },
  { name: 'Joel', testament: 'OT', category: 'Minor Prophets', chapters: 3 },
  { name: 'Amos', testament: 'OT', category: 'Minor Prophets', chapters: 9 },
  { name: 'Obadiah', testament: 'OT', category: 'Minor Prophets', chapters: 1 },
  { name: 'Jonah', testament: 'OT', category: 'Minor Prophets', chapters: 4 },
  { name: 'Micah', testament: 'OT', category: 'Minor Prophets', chapters: 7 },
  { name: 'Nahum', testament: 'OT', category: 'Minor Prophets', chapters: 3 },
  { name: 'Habakkuk', testament: 'OT', category: 'Minor Prophets', chapters: 3 },
  { name: 'Zephaniah', testament: 'OT', category: 'Minor Prophets', chapters: 3 },
  { name: 'Haggai', testament: 'OT', category: 'Minor Prophets', chapters: 2 },
  { name: 'Zechariah', testament: 'OT', category: 'Minor Prophets', chapters: 14 },
  { name: 'Malachi', testament: 'OT', category: 'Minor Prophets', chapters: 4 },

  // New Testament (27 Books)
  { name: 'Matthew', testament: 'NT', category: 'Gospels', chapters: 28 },
  { name: 'Mark', testament: 'NT', category: 'Gospels', chapters: 16 },
  { name: 'Luke', testament: 'NT', category: 'Gospels', chapters: 24 },
  { name: 'John', testament: 'NT', category: 'Gospels', chapters: 21 },
  { name: 'Acts', testament: 'NT', category: 'History NT', chapters: 28 },
  { name: 'Romans', testament: 'NT', category: 'Pauline Epistles', chapters: 16 },
  { name: '1 Corinthians', testament: 'NT', category: 'Pauline Epistles', chapters: 16 },
  { name: '2 Corinthians', testament: 'NT', category: 'Pauline Epistles', chapters: 13 },
  { name: 'Galatians', testament: 'NT', category: 'Pauline Epistles', chapters: 6 },
  { name: 'Ephesians', testament: 'NT', category: 'Pauline Epistles', chapters: 6 },
  { name: 'Philippians', testament: 'NT', category: 'Pauline Epistles', chapters: 4 },
  { name: 'Colossians', testament: 'NT', category: 'Pauline Epistles', chapters: 4 },
  { name: '1 Thessalonians', testament: 'NT', category: 'Pauline Epistles', chapters: 5 },
  { name: '2 Thessalonians', testament: 'NT', category: 'Pauline Epistles', chapters: 3 },
  { name: '1 Timothy', testament: 'NT', category: 'Pauline Epistles', chapters: 6 },
  { name: '2 Timothy', testament: 'NT', category: 'Pauline Epistles', chapters: 4 },
  { name: 'Titus', testament: 'NT', category: 'Pauline Epistles', chapters: 3 },
  { name: 'Philemon', testament: 'NT', category: 'Pauline Epistles', chapters: 1 },
  { name: 'Hebrews', testament: 'NT', category: 'General Epistles', chapters: 13 },
  { name: 'James', testament: 'NT', category: 'General Epistles', chapters: 5 },
  { name: '1 Peter', testament: 'NT', category: 'General Epistles', chapters: 5 },
  { name: '2 Peter', testament: 'NT', category: 'General Epistles', chapters: 3 },
  { name: '1 John', testament: 'NT', category: 'General Epistles', chapters: 5 },
  { name: '2 John', testament: 'NT', category: 'General Epistles', chapters: 1 },
  { name: '3 John', testament: 'NT', category: 'General Epistles', chapters: 1 },
  { name: 'Jude', testament: 'NT', category: 'General Epistles', chapters: 1 },
  { name: 'Revelation', testament: 'NT', category: 'Prophecy', chapters: 22 }
];

export const CANONICAL_BIBLE_BOOKS = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy',
  'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
  '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra',
  'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs',
  'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations',
  'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk',
  'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts',
  'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians',
  'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy',
  '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James',
  '1 Peter', '2 Peter', '1 John', '2 John', '3 John',
  'Jude', 'Revelation'
] as const;

export type CanonicalBibleBook = typeof CANONICAL_BIBLE_BOOKS[number];

export function isCanonicalBibleBook(name: unknown): name is CanonicalBibleBook {
  if (typeof name !== 'string') return false;
  const clean = name.trim().toLowerCase();
  if (clean === 'psalm') return true;
  return CANONICAL_BIBLE_BOOKS.some(b => b.toLowerCase() === clean);
}

export function normalizeBibleBook(name: string): CanonicalBibleBook | null {
  if (!name || typeof name !== 'string') return null;
  const clean = name.trim().toLowerCase();
  if (clean === 'psalm' || clean === 'psalms') return 'Psalms';
  const found = CANONICAL_BIBLE_BOOKS.find(b => b.toLowerCase() === clean);
  return found || null;
}

export function getBookChaptersCount(bookName: string): number {
  const norm = normalizeBibleBook(bookName);
  if (!norm) return 0;
  const found = BIBLE_METADATA.find(b => b.name === norm);
  return found ? found.chapters : 0;
}

export function getBookNumber(bookName: string): number | null {
  const norm = normalizeBibleBook(bookName);
  if (!norm) return null;
  const index = BIBLE_METADATA.findIndex(b => b.name === norm);
  return index >= 0 ? index + 1 : null;
}
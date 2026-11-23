// Translation swaps and verse steps fetch text first, and answers arrive in whatever order the internet
// allows (an online NKJV can answer after an offline KJV tapped later). Only the most recent request may
// change the screen — otherwise rapid tapping could end on the wrong translation or an old verse.

let latest = 0;

/** Call when a live change starts; the returned check is true only while no newer change has started. */
export function beginLiveChange(): () => boolean {
  const id = ++latest;
  return () => id === latest;
}

/** Same passage (book, chapter, verse)? Used so a late answer never lands on a different verse. */
export function samePassage(
  a: { book: string; chapter: number; verse: number } | null | undefined,
  b: { book: string; chapter: number; verse: number } | null | undefined
): boolean {
  return Boolean(a && b && a.book === b.book && a.chapter === b.chapter && a.verse === b.verse);
}

// The translation the live verse is being switched to, while its text is on the way — so the tapped button
// can show it is working (the console only; nothing about it reaches the screens)
let pendingTranslation: string | null = null;
const pendingListeners = new Set<() => void>();

export function setPendingTranslation(code: string | null): void {
  pendingTranslation = code;
  pendingListeners.forEach((fn) => fn());
}

export function getPendingTranslation(): string | null {
  return pendingTranslation;
}

export function subscribePendingTranslation(fn: () => void): () => void {
  pendingListeners.add(fn);
  return () => pendingListeners.delete(fn);
}

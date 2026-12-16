import { VerseItem } from '../data/sampleData';

/** How many scriptures Quick Recall keeps, and how long one stays (a service, not last Sunday's) */
export const RECALL_MAX = 30;
export const RECALL_MAX_AGE_MS = 12 * 60 * 60 * 1000;

// Songs, the timer, offering accounts, target giving, Rhapsody and announcements borrow a verse's fields for
// their own content; only real Bible passages belong in Quick Recall
export function isRecallable(v: VerseItem | null | undefined): v is VerseItem {
  return Boolean(
    v && v.text && !(v.isSong || v.isChoirIntro || v.isPrayerPoint || v.isTimer || v.isGiving || v.givingAccount || v.isPledgeTracker || v.isRhapsody || v.isAnnouncement)
  );
}

/** One card per passage, whatever the translation */
function passageKey(v: VerseItem): string {
  return `${v.book}|${v.chapter}|${v.verse}|${v.endVerse ?? ''}`.toLowerCase();
}

/** The list with this scripture on top (replacing its card if the passage is already there, e.g. a new translation) */
export function addToRecall(list: VerseItem[], verse: VerseItem, now = Date.now()): VerseItem[] {
  const key = passageKey(verse);
  return [{ ...verse, shownAt: now }, ...list.filter((v) => passageKey(v) !== key)].slice(0, RECALL_MAX);
}

/** Only this service's scriptures: anything older than 12 hours (or saved before times were kept) drops off */
export function freshRecall(list: VerseItem[] | undefined, now = Date.now()): VerseItem[] {
  return (list ?? []).filter((v) => isRecallable(v) && typeof v.shownAt === 'number' && now - v.shownAt < RECALL_MAX_AGE_MS);
}

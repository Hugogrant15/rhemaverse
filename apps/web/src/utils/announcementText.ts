import { AnnouncementItem } from '../data/sampleAnnouncements';

const GENERIC_TITLES = ['CHURCH ANNOUNCEMENT', 'ANNOUNCEMENT'];

/** The headline, unless it's empty or an old placeholder ("Church Announcement") */
export function realTitle(ann: AnnouncementItem): string | undefined {
  const title = ann.title?.trim();
  return title && !GENERIC_TITLES.includes(title.toUpperCase()) ? title : undefined;
}

/**
 * What the strip says after the headline: the operator's own sentence, or one built from the date and
 * place ("comes up on … at …") so they never have to type them twice.
 */
export function stripSentence(ann: AnnouncementItem): string {
  const body = ann.body?.trim();
  if (body) return body;
  if (ann.dateTime && ann.venue) return `comes up on ${ann.dateTime} at ${ann.venue}.`;
  if (ann.dateTime) return `takes place on ${ann.dateTime}.`;
  if (ann.venue) return `holding at ${ann.venue}.`;
  return '';
}

/** The plain text of an announcement on air (search, history, the stage screen's fallback) */
export function announcementLiveText(ann: AnnouncementItem): string {
  const title = realTitle(ann);
  const sentence = stripSentence(ann);
  if (title && sentence) return `${title} ${sentence}`;
  return title || sentence || ann.details?.[0] || 'Church Announcement';
}

/** How many of the full-screen-only extras are filled in */
export function countExtras(ann: Pick<AnnouncementItem, 'dateTime' | 'venue' | 'details' | 'ctaOrContact'>): number {
  return [ann.dateTime, ann.venue, ann.details?.length ? 'x' : '', ann.ctaOrContact].filter(Boolean).length;
}

import { describe, it, expect } from 'vitest';
import {
  givingTitle,
  givingLines,
  sharedGivingName,
  givingLiveText,
  givingPlateTitle,
  givingPlateLabels,
  isEspees,
  isGivingPlate,
  DEFAULT_GIVING_TITLE,
  DEFAULT_ESPEES_TITLE
} from '../utils/givingText';
import { realTitle, stripSentence, announcementLiveText, countExtras, parseBulkLines } from '../utils/announcementText';
import { GivingAccount } from '../data/sampleData';
import { AnnouncementItem } from '../data/sampleAnnouncements';

describe('givingText', () => {
  const bankAcc: GivingAccount = {
    id: 'g1',
    accountName: 'TITHES & OFFERINGS',
    accountNumber: '2030081814',
    bankName: 'PARALLEX BANK'
  };

  const dualAcc: GivingAccount = {
    ...bankAcc,
    accountNumber2: '0123456789',
    bankName2: 'GTBANK'
  };

  const espeesAcc: GivingAccount = {
    id: 'g2',
    kind: 'espees',
    accountName: 'CHRIST EMBASSY',
    accountNumber: 'CEPH1',
    bankName: 'ESPEES APP'
  };

  it('falls back to legacy purpose when accountName is absent', () => {
    const legacy: GivingAccount = { id: 'old', purpose: 'Building Seed', accountName: '', accountNumber: '123', bankName: 'Zenith' };
    expect(givingTitle(legacy)).toBe('Building Seed');
  });

  it('builds single and dual giving lines and detects shared names', () => {
    expect(givingLines(bankAcc)).toHaveLength(1);
    const lines = givingLines(dualAcc);
    expect(lines).toHaveLength(2);
    expect(sharedGivingName(lines)).toBe('TITHES & OFFERINGS');
    expect(givingLiveText(dualAcc)).toContain('2030081814 · PARALLEX BANK | TITHES & OFFERINGS · 0123456789 · GTBANK');
  });

  it('handles Espees vs bank plate labels, titles, and style', () => {
    expect(isEspees(espeesAcc)).toBe(true);
    expect(givingPlateTitle(espeesAcc)).toBe(DEFAULT_ESPEES_TITLE);
    expect(givingPlateLabels(espeesAcc)).toEqual({ number: 'ESPEES CODE:', bank: 'PAY WITH:' });

    expect(isEspees(bankAcc)).toBe(false);
    expect(givingPlateTitle(bankAcc)).toBe(DEFAULT_GIVING_TITLE);
    expect(givingPlateLabels(bankAcc)).toEqual({ number: 'ACCOUNT NO:', bank: 'BANK:' });
    expect(isGivingPlate(bankAcc)).toBe(true);
    expect(isGivingPlate({ ...bankAcc, style: 'band' })).toBe(false);
  });
});

describe('announcementText', () => {
  const base: AnnouncementItem = { id: 'a1', active: true, order: 1 };

  it('filters out generic placeholder titles', () => {
    expect(realTitle({ ...base, title: 'CHURCH ANNOUNCEMENT' })).toBeUndefined();
    expect(realTitle({ ...base, title: 'Announcement' })).toBeUndefined();
    expect(realTitle({ ...base, title: 'MIDWEEK SERVICE' })).toBe('MIDWEEK SERVICE');
  });

  it('builds stripSentence from body or falls back to dateTime and venue', () => {
    expect(stripSentence({ ...base, body: 'starts at 6pm.' })).toBe('starts at 6pm.');
    expect(stripSentence({ ...base, dateTime: 'Sunday', venue: 'Main Hall' })).toBe('comes up on Sunday at Main Hall.');
    expect(stripSentence({ ...base, dateTime: 'Sunday' })).toBe('takes place on Sunday.');
    expect(stripSentence({ ...base, venue: 'Main Hall' })).toBe('holding at Main Hall.');
  });

  it('computes announcementLiveText and countExtras', () => {
    const ann: AnnouncementItem = {
      ...base,
      title: 'FOUNDATION SCHOOL',
      body: 'holds this Sunday.',
      dateTime: 'Sunday 10am',
      venue: 'Hall B',
      details: ['Bring your manual'],
      ctaOrContact: 'Register at desk'
    };
    expect(announcementLiveText(ann)).toBe('FOUNDATION SCHOOL holds this Sunday.');
    expect(countExtras(ann)).toBe(4);
  });

  it('parses bulk pasted lists, stripping numbering and splitting Headline: details', () => {
    const pasted = [
      '1. MIDWEEK SERVICE: holds Wednesday at 6:00 PM.',
      '2. THE 3RD QUARTER GRADUATION comes up this Sunday.',
      '• CELL LEADERS — meet right after service.'
    ].join('\n');

    expect(parseBulkLines(pasted)).toEqual([
      { title: 'MIDWEEK SERVICE', body: 'holds Wednesday at 6:00 PM.' },
      { body: 'THE 3RD QUARTER GRADUATION comes up this Sunday.' },
      { title: 'CELL LEADERS', body: 'meet right after service.' }
    ]);
  });
});

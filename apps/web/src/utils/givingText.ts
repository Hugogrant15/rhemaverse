import { GivingAccount } from '../data/sampleData';

/** One account as the church reads it: the account name on top, the number, the bank underneath. */
export interface GivingLine {
  name: string;
  number: string;
  bank: string;
}

/** The account name shown on top (accounts saved before the name took over the top line fall back to "purpose"). */
export function givingTitle(g: GivingAccount): string {
  return (g.accountName || g.purpose || '').trim();
}

/** The account(s) to show: one, or two when a second number and bank are set. */
export function givingLines(g: GivingAccount): GivingLine[] {
  const first: GivingLine = { name: givingTitle(g), number: g.accountNumber.trim(), bank: g.bankName.trim() };
  if (!g.accountNumber2?.trim() || !g.bankName2?.trim()) return [first];
  return [first, { name: (g.accountName2 || '').trim() || first.name, number: g.accountNumber2.trim(), bank: g.bankName2.trim() }];
}

/** The name, when every account shares it — shown once across the top instead of over each account. */
export function sharedGivingName(lines: GivingLine[]): string | null {
  const name = lines[0]?.name ?? '';
  return lines.every((l) => l.name.toLowerCase() === name.toLowerCase()) ? name : null;
}

/** Plain-text version for the stage display, history and live labels. */
export function givingLiveText(g: GivingAccount): string {
  return givingLines(g)
    .map((l) => [l.name, l.number, l.bank].filter(Boolean).join(' · '))
    .join(' | ');
}

/** The title on the offering plate's white tab, unless the account has its own */
export const DEFAULT_GIVING_TITLE = 'TO GIVE USING BANK TRANSFER (NAIRA)';
export const DEFAULT_ESPEES_TITLE = 'TO GIVE USING ESPEES';
/** Where an Espees account's "bank" goes: the app the giver pays in */
export const ESPEES_BANK_LABEL = 'ESPEES APP';
/** Shown until the church's real Espees code is entered */
export const PLACEHOLDER_ESPEES_CODE = 'CEXXXX';

export function isEspees(g: GivingAccount): boolean {
  return g.kind === 'espees';
}

export function defaultGivingTitle(g: Pick<GivingAccount, 'kind'>): string {
  return g.kind === 'espees' ? DEFAULT_ESPEES_TITLE : DEFAULT_GIVING_TITLE;
}

export function givingPlateTitle(g: GivingAccount): string {
  return (g.title || '').trim() || defaultGivingTitle(g);
}

/** The labels on the plate: a bank account's number and bank, or an Espees code and the app */
export function givingPlateLabels(g: GivingAccount): { number: string; bank: string } {
  return isEspees(g) ? { number: 'ESPEES CODE:', bank: 'PAY WITH:' } : { number: 'ACCOUNT NO:', bank: 'BANK:' };
}

/** Plate (the default) or the older full-width band */
export function isGivingPlate(g: GivingAccount): boolean {
  return g.style !== 'band';
}

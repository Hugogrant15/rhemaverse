import { PledgeCampaign, PledgeEntry } from '../data/sampleData';

/**
 * Format a number into clean church currency strings:
 * e.g. formatMoney(300000000, '₦') => '₦300,000,000'
 */
export function formatMoney(amount: number, currency = '₦'): string {
  const formatted = Math.abs(amount).toLocaleString('en-US');
  const prefix = amount < 0 ? `-${currency}` : currency;
  return `${prefix}${formatted}`;
}

/**
 * Format compact money for badges/buttons:
 * e.g. 50000000 => '50M', 500000 => '500K'
 */
export function formatCompactMoney(amount: number, currency = '₦'): string {
  if (amount >= 1_000_000_000) {
    return `${currency}${(amount / 1_000_000_000).toFixed(amount % 1_000_000_000 === 0 ? 0 : 1)}B`;
  }
  if (amount >= 1_000_000) {
    return `${currency}${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  if (amount >= 1_000) {
    return `${currency}${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}K`;
  }
  return `${currency}${amount}`;
}

/**
 * Smart amount parser allowing shorthand inputs like:
 * '5m' -> 5,000,000
 * '2.5m' -> 2,500,000
 * '500k' -> 500,000
 * '100000' -> 100,000
 */
export function parseQuickAmount(input: string): number | null {
  if (!input) return null;
  const clean = input.trim().toLowerCase().replace(/,/g, '').replace(/[₦$£€]/g, '');
  if (!clean) return null;

  if (clean.endsWith('b')) {
    const val = parseFloat(clean.slice(0, -1));
    return isNaN(val) ? null : Math.round(val * 1_000_000_000);
  }
  if (clean.endsWith('m')) {
    const val = parseFloat(clean.slice(0, -1));
    return isNaN(val) ? null : Math.round(val * 1_000_000);
  }
  if (clean.endsWith('k')) {
    const val = parseFloat(clean.slice(0, -1));
    return isNaN(val) ? null : Math.round(val * 1_000);
  }

  const num = parseFloat(clean);
  return isNaN(num) || num <= 0 ? null : Math.round(num);
}

/**
 * Compute campaign totals and progress
 */
export function getCampaignStats(campaign: PledgeCampaign) {
  const totalRaised = campaign.pledges.reduce((acc, p) => acc + p.amount, 0);
  const remaining = campaign.targetAmount - totalRaised;
  const isTargetMet = remaining <= 0;
  const surplus = isTargetMet ? Math.abs(remaining) : 0;
  const progressPercent =
    campaign.targetAmount > 0
      ? Math.min(100, Math.round((totalRaised / campaign.targetAmount) * 100))
      : 0;
  const donorCount = campaign.pledges.length;

  return {
    totalRaised,
    remaining: Math.max(0, remaining),
    isTargetMet,
    surplus,
    progressPercent,
    donorCount
  };
}

export type CampaignStats = ReturnType<typeof getCampaignStats>;

/**
 * Export giving ledger as a CSV file download for the church accounts/audit team
 */
export function exportPledgesToCSV(campaign: PledgeCampaign) {
  if (!campaign.pledges.length) {
    alert('No pledges recorded yet to export.');
    return;
  }

  let runningTotal = 0;
  const rows = [
    ['Index', 'Time', 'Donor / Department', `Pledge Amount (${campaign.currency})`, `Running Total (${campaign.currency})`, `Remaining Target (${campaign.currency})`],
    ...campaign.pledges.map((p, idx) => {
      runningTotal += p.amount;
      const rem = Math.max(0, campaign.targetAmount - runningTotal);
      return [
        (idx + 1).toString(),
        p.timeFormatted,
        `"${(p.donorName || 'Anonymous Partner').replace(/"/g, '""')}"`,
        p.amount.toString(),
        runningTotal.toString(),
        rem.toString()
      ];
    })
  ];

  const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `RhemaVerse_Target_Giving_Ledger_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

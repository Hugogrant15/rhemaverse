import { useEffect, useRef, useState } from 'react';
import { PledgeCampaign, PledgeEntry } from '../data/sampleData';
import { getCampaignStats } from '../utils/pledgeUtils';

/** How long a new pledge's line stays up, and how long the "target reached" celebration lasts */
export const PLEDGE_FLASH_MS = 4000;
export const CELEBRATION_MS = 6000;
/** A pledge older than this when a screen opens is not news: no pop-up for it */
const FRESH_MS = 8000;

/** Counts smoothly to `value` (about 1.5 s, easing out), so a new pledge visibly moves the figure. */
export function useCountTo(value: number, ms = 1500): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const t0 = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(start + (value - start) * eased);
      from.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shown;
}

/**
 * The live moments of a campaign on screen: the pledge that just came in (for a few seconds), and the
 * celebration when the target is reached while the screen is showing it. A screen that opens on an
 * already-reached target, or on an old pledge, doesn't replay them.
 */
export function useTargetMoments(campaign: PledgeCampaign): { flash: PledgeEntry | null; celebrating: boolean } {
  const latest = campaign.pledges[campaign.pledges.length - 1];
  const met = getCampaignStats(campaign).isTargetMet;
  const [flash, setFlash] = useState<PledgeEntry | null>(() => (latest && Date.now() - latest.timestamp < FRESH_MS ? latest : null));
  const [celebrating, setCelebrating] = useState(false);
  const seenId = useRef(latest?.id);
  const wasMet = useRef(met);

  useEffect(() => {
    if (!latest || latest.id === seenId.current) {
      seenId.current = latest?.id;
      if (!latest) setFlash(null);
      return;
    }
    seenId.current = latest.id;
    setFlash(latest);
  }, [latest]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), Math.max(0, PLEDGE_FLASH_MS - Math.max(0, Date.now() - flash.timestamp)));
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    if (met && !wasMet.current) setCelebrating(true);
    wasMet.current = met;
  }, [met]);

  useEffect(() => {
    if (!celebrating) return;
    const t = setTimeout(() => setCelebrating(false), CELEBRATION_MS);
    return () => clearTimeout(t);
  }, [celebrating]);

  return { flash, celebrating };
}

import React from 'react';
import { PledgeCampaign } from '../data/sampleData';
import { formatMoney, getCampaignStats } from '../utils/pledgeUtils';
import { useCountTo, useTargetMoments } from '../hooks/useTargetMoments';
import { FitArea, BROADCAST_SHADOW } from './ribbon/FitArea';

interface TargetGivingFullScreenProps {
  campaign: PledgeCampaign;
  /** Smallest font size in px (lower for the console's small monitors) */
  minPx?: number;
}

const GOLD = '#ffe14d';
// Latest pledges along the bottom: fewer when names are shown, so the row never runs off the screen
const RECENT = 5;
const RECENT_WITH_NAMES = 3;

/**
 * Target giving full screen, over the chosen look: the title on top; a gold progress ring with the
 * percentage beside the headline figure (BALANCE, or RAISED in progress mode); RAISED / GOAL / PLEDGES
 * once each; and the latest pledges along the bottom. The same live moments as the strip: the figure
 * counts, a new pledge pops up, reaching the target sweeps gold light across the screen.
 * Sized in container units, so the console's small monitors show the same layout.
 */
export const TargetGivingFullScreen: React.FC<TargetGivingFullScreenProps> = ({ campaign, minPx = 12 }) => {
  const stats = getCampaignStats(campaign);
  const { flash, celebrating } = useTargetMoments(campaign);
  const balance = useCountTo(stats.remaining);
  const raised = useCountTo(stats.totalRaised);
  const above = useCountTo(stats.surplus);
  const money = (n: number) => formatMoney(n, campaign.currency);
  const isCountdown = campaign.mode === 'countdown';

  const label = stats.isTargetMet ? (celebrating || stats.surplus === 0 ? '' : 'ABOVE TARGET') : isCountdown ? 'BALANCE' : 'RAISED';
  const headline = stats.isTargetMet ? (celebrating || stats.surplus === 0 ? 'TARGET REACHED!' : `+${money(above)}`) : isCountdown ? money(balance) : money(raised);
  const recent = campaign.pledges.slice(-(campaign.showNames ? RECENT_WITH_NAMES : RECENT)).reverse();
  const nameOf = (donor?: string) => (campaign.showNames && donor ? donor : '');

  // Progress ring
  const r = 44;
  const circumference = 2 * Math.PI * r;
  const shownPercent = Math.min(100, stats.progressPercent);

  return (
    <div className="absolute inset-0 font-sans text-white" style={{ containerType: 'size', textShadow: BROADCAST_SHADOW }} data-target-full>
      {celebrating && <div className="absolute inset-0 pointer-events-none rv-target-sweep" data-target-celebration />}

      {/* Title */}
      <div className="absolute inset-x-[6%] top-[5%] h-[15%] flex flex-col items-center justify-center gap-[1.2cqh]">
        <span className="px-[2cqh] py-[0.5cqh] rounded-full border font-black uppercase tracking-[0.2em]" style={{ fontSize: '2.2cqh', color: GOLD, borderColor: `${GOLD}88`, background: 'rgba(0,0,0,0.35)' }}>
          Target giving
        </span>
        <div className="w-full h-[8cqh]">
          <FitArea fitKey={campaign.title} maxRatio={0.95} minPx={minPx} className="leading-none">
            <p className="font-black uppercase tracking-wide whitespace-nowrap" data-target-title>{campaign.title}</p>
          </FitArea>
        </div>
      </div>

      {/* Ring and headline */}
      <div className="absolute inset-x-[6%] top-[23%] h-[50%] flex items-center justify-center gap-[5%]">
        <div className="relative h-full aspect-square shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="target-ring-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff3b0" />
                <stop offset="0.5" stopColor="#f5c542" />
                <stop offset="1" stopColor="#b8860b" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r={r} fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.14)" strokeWidth="7" />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="url(#target-ring-gold)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - Math.max(1, shownPercent) / 100)}
              style={{ transition: 'stroke-dashoffset 1.5s ease-out' }}
              data-target-ring
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className="font-black tabular-nums" style={{ fontSize: '11cqh', color: GOLD }} data-target-percent>
              {stats.progressPercent}%
            </span>
            <span className="font-black uppercase tracking-widest text-white/85" style={{ fontSize: '2.4cqh' }}>
              of goal
            </span>
          </div>
        </div>

        <div className="h-full flex-1 min-w-0 flex flex-col justify-center gap-[2cqh] text-left">
          {label && (
            <p className="font-black uppercase tracking-[0.18em]" style={{ fontSize: '4cqh', color: GOLD }}>
              {label}
            </p>
          )}
          <div className="h-[16cqh]">
            <FitArea fitKey={`${campaign.mode}|${stats.isTargetMet}|${celebrating}|${String(stats.totalRaised).length}`} maxRatio={0.95} minPx={minPx} className="leading-none !text-left">
              <p className={`font-black tabular-nums whitespace-nowrap ${celebrating ? 'rv-target-glow' : ''}`} style={{ color: stats.isTargetMet ? '#fff3b0' : GOLD }} data-target-headline>
                {headline}
              </p>
            </FitArea>
          </div>
          {/* The pledge that just came in */}
          <div className="h-[6cqh]">
            {flash && (
              <p key={flash.id} className="font-black uppercase whitespace-nowrap rv-pledge-pop" style={{ fontSize: '5cqh', color: GOLD }} data-target-flash>
                +{money(flash.amount)}
                {nameOf(flash.donorName) && <span className="text-white"> · {nameOf(flash.donorName)}</span>}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Raised · Goal · Pledges, once each */}
      <div className="absolute inset-x-[10%] top-[76%] h-[9%] grid grid-cols-3 gap-[2%]" data-target-figures>
        {[
          ['Raised', money(raised)],
          ['Goal', money(campaign.targetAmount)],
          ['Pledges', String(stats.donorCount)]
        ].map(([k, v]) => (
          <div key={k} className="rounded-[1.5cqh] flex flex-col items-center justify-center border" style={{ background: 'rgba(0,0,0,0.45)', borderColor: `${GOLD}55` }}>
            <span className="font-black uppercase tracking-widest" style={{ fontSize: '2cqh', color: GOLD }}>{k}</span>
            <span className="font-black tabular-nums whitespace-nowrap" style={{ fontSize: '4cqh' }}>{v}</span>
          </div>
        ))}
      </div>

      {/* Latest pledges */}
      {recent.length > 0 && (
        <div className="absolute inset-x-[6%] top-[88%] h-[7%] flex items-center justify-center gap-[1.5%] overflow-hidden" data-target-recent>
          {recent.map((p, i) => (
            <span
              key={p.id}
              className="min-w-0 max-w-[32%] truncate px-[1.6cqh] py-[0.6cqh] rounded-full font-black whitespace-nowrap tabular-nums"
              style={{ fontSize: '2.6cqh', background: i === 0 ? `${GOLD}30` : 'rgba(0,0,0,0.4)', border: `1px solid ${GOLD}${i === 0 ? 'aa' : '44'}`, opacity: 1 - i * 0.14 }}
            >
              <span style={{ color: GOLD }}>+{money(p.amount)}</span>
              {nameOf(p.donorName) && <span className="text-white/90"> · {nameOf(p.donorName)}</span>}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

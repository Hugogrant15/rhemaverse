import React from 'react';
import { PledgeCampaign } from '../../data/sampleData';
import { CampaignStats, formatMoney } from '../../utils/pledgeUtils';
import { useFitText } from '../../hooks/useFitText';
import { useCountTo, useTargetMoments } from '../../hooks/useTargetMoments';
import { BROADCAST_SHADOW } from './FitArea';

interface TargetGivingRibbonContentProps {
  campaign: PledgeCampaign;
  campaignStats: CampaignStats;
  isCompact?: boolean;
  is35?: boolean;
}

const GOLD = '#ffe14d';

/**
 * Target giving on the strip: the campaign title, the headline figure large in gold (the BALANCE still to
 * give, or the amount RAISED in progress mode), and a gold progress bar with RAISED · % · GOAL. Each new
 * pledge counts the figure down and shows "+₦10,000,000 · ELDER OKON" in the title's place for a few
 * seconds (names only when the console allows); reaching the target sweeps a gold light across the strip.
 */
export const TargetGivingRibbonContent: React.FC<TargetGivingRibbonContentProps> = ({ campaign, campaignStats, isCompact = false }) => {
  const isCountdown = campaign.mode === 'countdown';
  const { isTargetMet, totalRaised, remaining, surplus, progressPercent } = campaignStats;
  const { flash, celebrating } = useTargetMoments(campaign);
  const balance = useCountTo(remaining);
  const raised = useCountTo(totalRaised);
  const above = useCountTo(surplus);
  const money = (n: number) => formatMoney(n, campaign.currency);

  const headlineLabel = isTargetMet ? (celebrating || surplus === 0 ? '' : 'ABOVE TARGET') : isCountdown ? 'BALANCE' : 'RAISED';
  const headline = isTargetMet
    ? celebrating || surplus === 0
      ? 'TARGET REACHED!'
      : `+${money(above)}`
    : isCountdown
    ? money(balance)
    : money(raised);
  const detail = isCountdown
    ? `RAISED ${money(raised)} · ${progressPercent}% · GOAL ${money(campaign.targetAmount)}`
    : `${progressPercent}% · GOAL ${money(campaign.targetAmount)}${isTargetMet ? '' : ` · BALANCE ${money(balance)}`}`;
  const flashName = flash && campaign.showNames && flash.donorName ? flash.donorName : '';

  // Sized from the longest the strip will show, so the size doesn't jump while the figure counts
  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLDivElement>(
    `${campaign.title}|${campaign.mode}|${campaign.targetAmount}|${isTargetMet}|${String(totalRaised).length}`,
    { maxRatio: 0.5, fillRatio: 0.9, minPx: isCompact ? 4 : 12 }
  );

  return (
    <div className="relative w-full h-full px-[2.5%]" data-target-strip>
      {celebrating && <div className="absolute inset-0 pointer-events-none rv-target-sweep" data-target-celebration />}
      <div ref={boxRef} className="w-full h-full flex items-center justify-center overflow-hidden">
        <div ref={textRef} className="w-full flex flex-col items-center text-center leading-none gap-[0.1em] font-sans" style={{ textShadow: BROADCAST_SHADOW }}>
          {/* Title — or, for a few seconds, the pledge that just came in */}
          <div className="h-[0.42em] flex items-center justify-center w-full">
            {flash ? (
              <p key={flash.id} className="text-[0.36em] font-black uppercase tracking-wide whitespace-nowrap rv-pledge-pop" style={{ color: GOLD }} data-target-flash>
                +{money(flash.amount)}
                {flashName && <span className="text-white"> · {flashName}</span>}
              </p>
            ) : (
              <p className="text-[0.36em] font-black uppercase tracking-wider text-white whitespace-nowrap" data-target-title>
                {campaign.title}
              </p>
            )}
          </div>

          {/* Headline figure */}
          <p className="whitespace-nowrap font-black tabular-nums" style={{ color: isTargetMet ? '#fff3b0' : GOLD }} data-target-headline>
            {headlineLabel && <span className="text-[0.42em] tracking-wider mr-[0.3em] align-middle">{headlineLabel}</span>}{headlineLabel && ' '}
            <span className={celebrating ? 'rv-target-glow' : ''}>{headline}</span>
          </p>

          {/* Progress bar and the figures behind it */}
          <div className="w-[82%] flex flex-col items-center gap-[0.08em]">
            <div className="w-full h-[0.13em] rounded-full bg-black/40 border border-yellow-300/40 overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-[1500ms] ease-out"
                style={{ width: `${Math.max(2, Math.min(100, progressPercent))}%`, background: 'linear-gradient(90deg, #b8860b, #f5c542 60%, #fff3b0)' }}
                data-target-bar
              />
            </div>
            <p className="text-[0.26em] font-black uppercase tracking-wide text-white whitespace-nowrap tabular-nums" data-target-detail>
              {detail}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

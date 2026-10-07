import React from 'react';
import { PledgeCampaign } from '../../data/sampleData';
import { CampaignStats, formatMoney } from '../../utils/pledgeUtils';

interface TargetGivingRibbonContentProps {
  campaign: PledgeCampaign;
  campaignStats: CampaignStats;
  isCompact?: boolean;
  is35?: boolean;
}

export const TargetGivingRibbonContent: React.FC<TargetGivingRibbonContentProps> = ({
  campaign,
  campaignStats,
  isCompact = false,
  is35 = false
}) => {
  return (
    <div
      className={`w-full h-full flex flex-col justify-center text-center overflow-hidden ${
        isCompact ? 'space-y-0.5' : is35 ? 'space-y-1.5 md:space-y-2.5' : 'space-y-1 md:space-y-1.5'
      }`}
    >
      {/* Row 1: Title + Bright Goal & Raised Numbers (Clean Text, No Black Boxes, No %, No Gifts) */}
      <div className={`flex items-center justify-center ${
        isCompact ? 'flex-nowrap gap-1.5 overflow-hidden' : 'flex-wrap gap-2 sm:gap-3 md:gap-5'
      }`}>
        <span
          className={`font-black uppercase tracking-wider text-amber-300 ${
            isCompact
              ? is35
                ? 'text-[10px] truncate max-w-[140px] sm:max-w-[180px]'
                : 'text-[9px] truncate max-w-[120px] sm:max-w-[150px]'
              : is35
              ? 'text-base sm:text-lg md:text-xl lg:text-2xl'
              : 'text-xs sm:text-base md:text-lg lg:text-xl'
          }`}
        >
          {campaign.title}
        </span>

        {/* Target Goal (Bright Emerald Text, No Box/Border) */}
        <span
          className={`font-mono font-black uppercase tracking-wide text-emerald-400 shrink-0 ${
            isCompact
              ? is35
                ? 'text-[8.5px]'
                : 'text-[8px]'
              : is35
              ? 'text-sm sm:text-base md:text-lg'
              : 'text-xs sm:text-sm md:text-base'
          }`}
        >
          GOAL: {formatMoney(campaign.targetAmount, campaign.currency)}
        </span>

        {/* Separator bullet */}
        <span className="text-amber-400/60 font-bold select-none shrink-0">•</span>

        {/* Total Raised (Bright Yellow/Gold Text, No Box/Border, No %) */}
        <span
          className={`font-mono font-black uppercase tracking-wide text-yellow-300 shrink-0 ${
            isCompact
              ? is35
                ? 'text-[8.5px]'
                : 'text-[8px]'
              : is35
              ? 'text-sm sm:text-base md:text-lg'
              : 'text-xs sm:text-sm md:text-base'
          }`}
        >
          RAISED: {formatMoney(campaignStats.totalRaised, campaign.currency)}
        </span>
      </div>

      {/* Row 2: Live Figures - Countdown Deficit / Surplus or Progress Bar (Bright, No Black Box) */}
      {campaign.mode === 'countdown' ? (
        <div className={`flex items-center justify-center whitespace-nowrap ${
          isCompact ? 'flex-nowrap gap-1.5' : 'flex-wrap gap-2 sm:gap-3 md:gap-4'
        }`}>
          <p
            className={`font-mono font-black tracking-normal sm:tracking-wider leading-none whitespace-nowrap ${
              campaignStats.isTargetMet
                ? 'text-emerald-300 animate-pulse'
                : 'text-rose-400'
            } ${
              isCompact
                ? is35
                  ? 'text-base sm:text-lg'
                  : 'text-xs sm:text-sm'
                : is35
                ? 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl'
                : 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl'
            }`}
          >
            {campaignStats.isTargetMet
              ? `+${formatMoney(campaignStats.surplus, campaign.currency)}`
              : formatMoney(campaignStats.remaining, campaign.currency)}
          </p>

          {campaignStats.isTargetMet && (
            <span
              className={`font-mono font-black uppercase tracking-wider text-emerald-300 shrink-0 ${
                isCompact
                  ? is35
                    ? 'text-[9px]'
                    : 'text-[8px]'
                  : is35
                  ? 'text-sm sm:text-base md:text-lg'
                  : 'text-xs sm:text-sm md:text-base'
              }`}
            >
              SURPLUS
            </span>
          )}

          <span
            className={`font-black uppercase tracking-wider shrink-0 ${
              campaignStats.isTargetMet
                ? 'text-emerald-300 animate-bounce'
                : 'text-rose-300'
            } ${
              isCompact
                ? is35
                  ? 'text-[9.5px]'
                  : 'text-[8px]'
                : is35
                ? 'text-xs sm:text-base md:text-lg'
                : 'text-[11px] sm:text-sm md:text-base'
            }`}
          >
            {campaignStats.isTargetMet ? 'TARGET SURPASSED!' : 'REMAINING DEFICIT'}
          </span>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto w-full space-y-1">
          <div
            className={`flex items-center justify-between font-mono font-black px-1 ${
              isCompact ? 'text-[9px]' : is35 ? 'text-sm md:text-base' : 'text-xs md:text-sm'
            }`}
          >
            <span className="text-white">
              {formatMoney(campaignStats.totalRaised, campaign.currency)} RAISED
            </span>
            <span className="text-amber-400 font-bold">
              {campaignStats.progressPercent}% COMPLETED
            </span>
          </div>
          <div
            className={`w-full rounded-full bg-slate-900 border border-amber-500/50 p-0.5 overflow-hidden ${
              isCompact ? 'h-2' : is35 ? 'h-3 md:h-4' : 'h-2.5 md:h-3.5'
            }`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(3, campaignStats.progressPercent))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};


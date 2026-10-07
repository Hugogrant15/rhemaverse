import React from 'react';
import { BookOpen, Music, Megaphone, CreditCard, Clock, Target } from 'lucide-react';
import { VerseItem, SlideTemplate } from '../data/sampleData';
import { useStudioState, RibbonHeightMode } from '../stores/studioStore';
import { getCampaignStats } from '../utils/pledgeUtils';
import { ScriptureRibbonContent } from './ribbon/ScriptureRibbonContent';
import { SongLyricsRibbonContent } from './ribbon/SongLyricsRibbonContent';
import { TargetGivingRibbonContent } from './ribbon/TargetGivingRibbonContent';
import { GivingRibbonContent } from './ribbon/GivingRibbonContent';
import { AnnouncementRibbonContent } from './ribbon/AnnouncementRibbonContent';
import { TimerRibbonContent } from './ribbon/TimerRibbonContent';

export interface LoveWorldRibbonProps {
  verse: VerseItem;
  isCompact?: boolean;
  template?: SlideTemplate;
  ribbonHeight?: RibbonHeightMode;
}

export const LoveWorldRibbon: React.FC<LoveWorldRibbonProps> = ({
  verse,
  isCompact = false,
  template,
  ribbonHeight: propHeight
}) => {
  const { state } = useStudioState();
  const isSong = Boolean(verse.isSong);
  const isAnnouncement = Boolean(verse.isAnnouncement);
  const isGiving = Boolean(verse.isGiving || verse.givingAccount);
  const isTimer = Boolean(verse.isTimer);
  const isPledgeTracker = Boolean(verse.isPledgeTracker);

  const campaign = verse.pledgeCampaign || state.pledgeCampaign;
  const campaignStats = isPledgeTracker && campaign ? getCampaignStats(campaign) : null;
  const ann = verse.announcement;
  const giving = verse.givingAccount;

  const rawLines = verse.songLines || (verse.text ? verse.text.split('\n') : []);
  const charCount = rawLines.join(' ').length;
  const accentColor = template?.accentColor || '#fde047';

  // Dynamic height mode (30%, 35%, or auto-adaptive)
  const activeHeightMode = propHeight || state.ribbonHeight || '30%';
  const is35 = activeHeightMode === '35%' || (activeHeightMode === 'auto' && charCount > 120);

  const heightClass = isCompact
    ? 'h-full max-h-full'
    : is35
    ? 'h-[35vh] max-h-[35vh]'
    : 'h-[30vh] max-h-[30vh]';

  return (
    <div
      className={`w-full relative overflow-hidden select-none animate-slide-up flex flex-col transition-all duration-300 ${heightClass}`}
      style={{ fontFamily: template?.fontFamily || 'Outfit, Inter, sans-serif' }}
    >
      {/* 1. Golden Glowing Top Rim Line (uses template accentColor) */}
      <div
        className="h-[3px] md:h-[4px] w-full shrink-0 shadow-lg"
        style={{
          background: `linear-gradient(90deg, ${accentColor} 0%, #eab308 50%, ${accentColor} 100%)`,
          boxShadow: `0 -2px 15px ${accentColor}90`
        }}
      />

      {/* 2. Main Broadcast Ribbon Body with Dynamic Template Backdrop */}
      <div
        className={`w-full relative flex-1 flex items-center justify-between transition-all duration-300 overflow-hidden ${
          isCompact
            ? is35
              ? 'py-1 px-3'
              : 'py-0.5 px-2.5'
            : is35
            ? 'py-2.5 md:py-3.5 px-6 md:px-12'
            : 'py-2 md:py-2.5 px-6 md:px-12'
        }`}
        style={{
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)'
        }}
      >
        {/* Template Image or Gradient Background */}
        {template?.backgroundImage ? (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              src={template.backgroundImage}
              alt=""
              className={`w-full h-full object-cover object-bottom scale-105 filter ${
                isSong ? 'brightness-100 contrast-105' : 'brightness-75 contrast-110'
              }`}
            />
            {/* Rich gradient overlay so text remains razor sharp */}
            <div
              className={`absolute inset-0 ${
                isSong
                  ? 'bg-gradient-to-r from-slate-950/40 via-purple-950/30 to-slate-950/40'
                  : 'bg-gradient-to-r from-slate-950/90 via-purple-950/80 to-slate-950/90'
              } backdrop-blur-[0.5px]`}
            />
          </div>
        ) : (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                template?.backgroundStyle ||
                'linear-gradient(90deg, #9d174d 0%, #86198f 30%, #581c87 70%, #1e1b4b 100%)'
            }}
          />
        )}

        {/* Subtle Ambient Glow Overlays */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(244,114,182,0.2)_0%,transparent_60%)] pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-48 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.15)_0%,transparent_70%)] pointer-events-none" />

        {/* Left Section: Golden Emblem with template accent color */}
        <div className="flex items-center gap-4 relative z-10 shrink-0">
          <div
            className={`rounded-full p-[2.5px] shadow-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
              isCompact ? (is35 ? 'w-10 h-10' : 'w-7 h-7') : is35 ? 'w-16 h-16 md:w-20 md:h-20' : 'w-14 h-14 md:w-16 md:h-16'
            }`}
            style={{
              background: isTimer
                ? 'linear-gradient(135deg, #ef4444, #991b1b)'
                : `linear-gradient(135deg, ${accentColor}, #d97706)`,
              boxShadow: isTimer
                ? '0 0 20px rgba(239, 68, 68, 0.45)'
                : `0 0 20px ${accentColor}40`
            }}
          >
            <div
              className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-bold"
              style={{ color: isTimer ? '#ef4444' : accentColor }}
            >
              {isPledgeTracker ? (
                <Target className={isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-7 h-7 md:w-8 md:h-8'} />
              ) : isTimer ? (
                <Clock className={isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-7 h-7 md:w-8 md:h-8'} />
              ) : isGiving ? (
                <CreditCard className={isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-7 h-7 md:w-8 md:h-8'} />
              ) : isAnnouncement ? (
                <Megaphone className={isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-7 h-7 md:w-8 md:h-8'} />
              ) : isSong ? (
                <Music className={isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-7 h-7 md:w-8 md:h-8'} />
              ) : (
                <BookOpen className={isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-8 h-8 md:w-10 md:h-10' : 'w-7 h-7 md:w-8 md:h-8'} />
              )}
            </div>
          </div>
        </div>

        {/* Center Section: Dedicated Slot Router to Isolated Components */}
        <div className={`flex-1 ${isCompact ? 'px-2 md:px-3' : 'px-4 md:px-8'} text-center relative z-10 overflow-hidden h-full flex flex-col justify-center`}>
          {isPledgeTracker && campaign && campaignStats ? (
            <TargetGivingRibbonContent
              campaign={campaign}
              campaignStats={campaignStats}
              isCompact={isCompact}
              is35={is35}
            />
          ) : isTimer ? (
            <TimerRibbonContent
              timerSeconds={state.timerSeconds}
              isCompact={isCompact}
              is35={is35}
            />
          ) : isGiving && giving ? (
            <GivingRibbonContent
              giving={giving}
              isCompact={isCompact}
              is35={is35}
            />
          ) : isAnnouncement && ann ? (
            <AnnouncementRibbonContent
              announcement={ann}
              isCompact={isCompact}
              is35={is35}
            />
          ) : isSong ? (
            <SongLyricsRibbonContent
              verse={verse}
              isCompact={isCompact}
              is35={is35}
            />
          ) : (
            <ScriptureRibbonContent
              verse={verse}
              isCompact={isCompact}
              is35={is35}
              template={template}
            />
          )}
        </div>

        {/* Right Section: Empty Spacer to maintain perfect optical balance with the left emblem */}
        <div
          className={`shrink-0 pointer-events-none ${
            isCompact
              ? is35
                ? 'w-10'
                : 'w-7'
              : is35
              ? 'w-16 md:w-20'
              : 'w-14 md:w-16'
          }`}
        />
      </div>
    </div>
  );
};
import React from 'react';
import { Clock } from 'lucide-react';
import { VerseItem, SlideTemplate } from '../data/sampleData';
import { useStudioState, RibbonHeightMode } from '../stores/studioStore';
import { getCampaignStats } from '../utils/pledgeUtils';
import { stripKindOf, stripLook } from '../utils/stripStyles';
import { ScriptureRibbonContent } from './ribbon/ScriptureRibbonContent';
import { SongLyricsRibbonContent } from './ribbon/SongLyricsRibbonContent';
import { TargetGivingRibbonContent } from './ribbon/TargetGivingRibbonContent';
import { GivingRibbonContent } from './ribbon/GivingRibbonContent';
import { GivingPlate } from './ribbon/GivingPlate';
import { ChoirIntroPlate } from './ribbon/ChoirIntroPlate';
import { isGivingPlate } from '../utils/givingText';
import { AnnouncementRibbonContent } from './ribbon/AnnouncementRibbonContent';
import { PrayerPointRibbonContent } from './ribbon/PrayerPointRibbonContent';
import { TimerRibbonContent } from './ribbon/TimerRibbonContent';
import { RhapsodyRibbonContent } from './ribbon/RhapsodyRibbonContent';
import { resolveTimerTitle } from '../utils/timerTitles';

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
  const isPrayerPoint = Boolean(verse.isPrayerPoint && verse.prayerPoint);
  const isRhapsody = Boolean(verse.isRhapsody && verse.rhapsodySlide);
  const isGiving = Boolean(verse.isGiving || verse.givingAccount);
  const isTimer = Boolean(verse.isTimer);
  const isPledgeTracker = Boolean(verse.isPledgeTracker);
  // Only the timer keeps the round emblem; everything else uses the full width
  const hasEmblem = isTimer;

  const campaign = verse.pledgeCampaign || state.pledgeCampaign;
  const campaignStats = isPledgeTracker && campaign ? getCampaignStats(campaign) : null;
  const ann = verse.announcement;
  const rhapsodySlide = verse.rhapsodySlide;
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

  // An offering account shows as a plate over the camera, not as a full-width strip
  if (isGiving && giving && isGivingPlate(giving)) {
    return (
      <div className={`w-full relative overflow-visible select-none animate-slide-up ${heightClass}`}>
        <GivingPlate giving={giving} isCompact={isCompact} is35={is35} />
      </div>
    );
  }

  // Choir / LoveWorld Singers intro bumper plate over the camera
  if (verse.isChoirIntro && verse.choirIntro) {
    return (
      <div className={`w-full relative overflow-visible select-none animate-slide-up ${heightClass}`}>
        <ChoirIntroPlate intro={verse.choirIntro} isCompact={isCompact} />
      </div>
    );
  }

  // Announcements, Opening Prayer & Rhapsody always keep the blue-dominant Royal Blue → Purple + crisp white border look
  const look = stripLook(isPrayerPoint || isAnnouncement || isRhapsody ? undefined : template, stripKindOf(verse));
  const rimStyle: React.CSSProperties = {
    height: isCompact ? Math.max(1, look.rimPx * 0.3) : look.rimPx,
    background: look.rim,
    boxShadow: look.rimGlow
  };
  const emblemIcon = isCompact ? (is35 ? 'w-5 h-5' : 'w-3.5 h-3.5') : is35 ? 'w-7 h-7 md:w-8 md:h-8' : 'w-6 h-6 md:w-7 md:h-7';

  return (
    <div
      className={`w-full relative overflow-hidden select-none animate-slide-up flex flex-col transition-all duration-300 ${heightClass}`}
      style={{ fontFamily: template?.fontFamily || 'Outfit, Inter, sans-serif' }}
    >
      {/* 1. Top rim line */}
      <div className="w-full shrink-0" style={rimStyle} />

      {/* 2. Strip body */}
      <div
        className={`w-full relative flex-1 flex items-center justify-between transition-all duration-300 overflow-hidden ${
          !hasEmblem
            ? isCompact
              ? 'py-0.5 px-2'
              : 'py-1 px-3 md:px-5'
            : isCompact
            ? is35
              ? 'py-1 px-3'
              : 'py-0.5 px-2.5'
            : is35
            ? 'py-1.5 md:py-2 px-5 md:px-8'
            : 'py-1 md:py-1.5 px-4 md:px-8'
        }`}
        style={{ boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)' }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ background: look.background }} />
        {look.image && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img src={look.image} alt="" className="w-full h-full object-cover object-center" />
            <div className="absolute inset-0" style={{ background: look.overlay }} />
          </div>
        )}

        {/* Soft ambient glow */}
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(ellipse_at_top_left,rgba(244,114,182,0.2)_0%,transparent_60%)] pointer-events-none" />
        <div className="absolute right-0 opacity-40 top-0 bottom-0 w-48 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.15)_0%,transparent_70%)] pointer-events-none" />

        {/* Left: emblem (timer and pledge tracker only) */}
        {hasEmblem && (
          <div className="flex items-center gap-4 relative z-10 shrink-0">
            <div
              className={`rounded-full p-[2.5px] shadow-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
                isCompact ? (is35 ? 'w-10 h-10' : 'w-7 h-7') : is35 ? 'w-14 h-14 md:w-16 md:h-16' : 'w-12 h-12 md:w-14 md:h-14'
              }`}
              style={{
                background: isTimer ? 'linear-gradient(135deg, #ef4444, #991b1b)' : `linear-gradient(135deg, ${accentColor}, #d97706)`,
                boxShadow: isTimer ? '0 0 20px rgba(239, 68, 68, 0.45)' : `0 0 20px ${accentColor}40`
              }}
            >
              <div
                className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-bold"
                style={{ color: isTimer ? '#ef4444' : accentColor }}
              >
                <Clock className={emblemIcon} />
              </div>
            </div>
          </div>
        )}

        {/* Center: the content for this kind of item */}
        <div className={`flex-1 ${!hasEmblem ? 'px-0' : isCompact ? 'px-2 md:px-3' : 'px-2 md:px-4'} text-center relative z-10 overflow-hidden h-full flex flex-col justify-center`}>
          {isPledgeTracker && campaign && campaignStats ? (
            <TargetGivingRibbonContent campaign={campaign} campaignStats={campaignStats} isCompact={isCompact} is35={is35} />
          ) : isTimer ? (
            <TimerRibbonContent timerSeconds={state.timerSeconds} title={resolveTimerTitle(state.timerTitle)} isCompact={isCompact} is35={is35} />
          ) : isGiving && giving ? (
            <GivingRibbonContent giving={giving} isCompact={isCompact} is35={is35} />
          ) : isPrayerPoint && verse.prayerPoint ? (
            <PrayerPointRibbonContent prayer={verse.prayerPoint} isCompact={isCompact} />
          ) : isAnnouncement && ann ? (
            <AnnouncementRibbonContent announcement={ann} isCompact={isCompact} is35={is35} />
          ) : isRhapsody && rhapsodySlide ? (
            <RhapsodyRibbonContent slide={rhapsodySlide} isCompact={isCompact} is35={is35} />
          ) : isSong ? (
            <SongLyricsRibbonContent verse={verse} isCompact={isCompact} is35={is35} />
          ) : (
            <ScriptureRibbonContent verse={verse} isCompact={isCompact} is35={is35} template={template} />
          )}
        </div>

        {/* Right: spacer balancing the emblem */}
        {hasEmblem && (
          <div className={`shrink-0 pointer-events-none ${isCompact ? (is35 ? 'w-10' : 'w-7') : is35 ? 'w-14 md:w-16' : 'w-12 md:w-14'}`} />
        )}
      </div>

      {/* 3. Bottom rim line */}
      <div className="w-full shrink-0" style={rimStyle} />
    </div>
  );
};

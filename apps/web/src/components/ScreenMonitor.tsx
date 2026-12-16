import React from 'react';
import { User, XCircle } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { VerseItem } from '../data/sampleData';
import { LoveWorldRibbon } from './LoveWorldRibbon';
import { CameraLiveLayer } from './CameraLiveLayer';
import { TimerDisplay } from './TimerDisplay';
import { resolveTimerTitle } from '../utils/timerTitles';
import { formatMoney, getCampaignStats } from '../utils/pledgeUtils';
import { countExtras } from '../utils/announcementText';
import { FitArea } from './ribbon/FitArea';
import { TargetGivingFullScreen } from './TargetGivingFullScreen';
import { GivingFullScreen } from './GivingFullScreen';
import { SongFullScreen } from './SongFullScreen';
import { ChoirIntroFullScreen } from './ChoirIntroFullScreen';
import { fullScreenBackdrop } from '../utils/stripStyles';

interface ScreenMonitorProps {
  state: StudioState;
  /** What this monitor shows: the live verse (Program) or the staged one (Preview) */
  verse: VerseItem | null | undefined;
  /** Program only: the live camera behind the text */
  cameraStream?: MediaStream | null;
  isBlackout?: boolean;
  isTextCleared?: boolean;
  /** Program only: layers drawn over the backdrop (on-air video, cover flier) */
  children?: React.ReactNode;
}


/** A scaled copy of what the projector shows — used for both the Preview and the Program monitor. */
export const ScreenMonitor: React.FC<ScreenMonitorProps> = ({ state, verse, cameraStream, isBlackout = false, isTextCleared = false, children }) => {
  const { activeTemplate } = state;
  const isLowerThird = state.displayMode === 'lower-third';
  const showCamera = Boolean(state.cameraEnabled && cameraStream !== undefined);
  const isLongText = (verse?.text?.length || 0) > 130;
  const fullBackdrop = fullScreenBackdrop(activeTemplate, !isTextCleared ? verse : null);

  return (
    <div
      className={`w-full rounded-lg border border-slate-300 dark:border-slate-800 relative isolate flex flex-col overflow-hidden aspect-video ${
        isLowerThird ? 'justify-end bg-slate-950/80 p-0' : `justify-center text-center ${isLongText ? 'p-3 md:p-4' : 'p-4 md:p-5'}`
      }`}
      style={{ fontFamily: activeTemplate.fontFamily }}
    >
      {/* Backdrop */}
      {showCamera ? (
        <>
          <CameraLiveLayer stream={cameraStream ?? null} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
        </>
      ) : isBlackout ? (
        <div className="absolute inset-0 bg-black pointer-events-none" />
      ) : isLowerThird ? (
        <div className="absolute inset-0 bg-gradient-to-b from-[#1e1b4b] via-[#0f172a] to-[#020617] pointer-events-none" />
      ) : fullBackdrop.useTemplateImage && activeTemplate.backgroundImage ? (
        <>
          <img src={activeTemplate.backgroundImage} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
          {!verse?.isSong && <div className="absolute inset-0 bg-black/40 pointer-events-none" />}
        </>
      ) : (
        <div className="absolute inset-0 pointer-events-none" style={{ background: fullBackdrop.background }} />
      )}

      {children}

      {/* Ribbon mode: the camera area above the strap */}
      {isLowerThird && !isBlackout && !showCamera && (
        <div className="flex-1 flex items-center justify-center text-slate-500 pointer-events-none">
          <User className="w-6 h-6 opacity-50" />
        </div>
      )}

      {isLowerThird && !isBlackout && !isTextCleared && verse && (
        <div
          className={`w-full z-10 shrink-0 ${state.ribbonHeight === '35%' ? 'h-[35%] max-h-[35%]' : 'h-[30%] max-h-[30%]'} ${
            (verse.isGiving && verse.givingAccount && verse.givingAccount.style !== 'band') ||
            (verse.isAnnouncement && verse.announcement && verse.announcement.style !== 'band') ||
            verse.isChoirIntro
              ? 'overflow-visible'
              : 'overflow-hidden'
          } flex flex-col justify-end`}
        >
          <LoveWorldRibbon verse={verse} isCompact={true} template={activeTemplate} ribbonHeight={state.ribbonHeight} />
        </div>
      )}

      {/* Full screen: timer */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isTimer && (
        <div className="absolute inset-0 z-10 p-2 pointer-events-none">
          <TimerDisplay timerSeconds={state.timerSeconds} title={resolveTimerTitle(state.timerTitle)} />
        </div>
      )}

      {/* Full screen: announcement, laid out like the projector's slide and sized to fit the monitor */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isAnnouncement && verse.announcement && (
        <div className="absolute inset-0 z-10 px-[6%] py-[5%] pointer-events-none">
          <FitArea
            fitKey={JSON.stringify(verse.announcement)}
            maxRatio={0.12}
            minPx={5}
            className="leading-tight space-y-[0.4em] font-black uppercase tracking-wide drop-shadow-md"
          >
            {verse.announcement.title && <p className="text-white">{verse.announcement.title}</p>}
            {verse.announcement.body && countExtras(verse.announcement) === 0 && (
              <p className="text-[0.7em] normal-case font-bold text-slate-100">{verse.announcement.body}</p>
            )}
            {verse.announcement.dateTime && <p className="text-[0.6em] tracking-wider text-amber-300">{verse.announcement.dateTime}</p>}
            {verse.announcement.venue && <p className="text-[0.5em] tracking-wider text-slate-100">{verse.announcement.venue}</p>}
            {verse.announcement.details?.map((point, i) => (
              <p key={i} className="text-[0.55em] text-slate-100">
                {point}
              </p>
            ))}
            {verse.announcement.ctaOrContact && <p className="text-[0.55em] tracking-wider text-amber-400">{verse.announcement.ctaOrContact}</p>}
          </FitArea>
        </div>
      )}

      {/* Full screen: offering account, the same slide the projector shows */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isGiving && verse.givingAccount && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          <GivingFullScreen giving={verse.givingAccount} minPx={5} />
        </div>
      )}

      {/* Full screen: choir ministering intro */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isChoirIntro && verse.choirIntro && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          <ChoirIntroFullScreen intro={verse.choirIntro} minPx={5} />
        </div>
      )}

      {/* Full screen: song lines, the same slide the projector shows */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isSong && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          <SongFullScreen verse={verse} minPx={5} />
        </div>
      )}

      {/* Full screen: opening prayer point */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isPrayerPoint && verse.prayerPoint && (
        <div className="absolute inset-0 z-10 px-[6%] py-[5%] pointer-events-none">
          <FitArea
            fitKey={JSON.stringify(verse.prayerPoint)}
            maxRatio={0.14}
            minPx={5}
            className="leading-tight space-y-[0.35em] font-black uppercase tracking-wide drop-shadow-md"
          >
            {verse.prayerPoint.label && <p className="text-[0.55em] tracking-[0.16em] text-amber-300">{verse.prayerPoint.label}</p>}
            <p className="text-white">{verse.prayerPoint.text}</p>
            {verse.prayerPoint.reference && <p className="text-[0.55em] normal-case font-bold text-amber-100">{verse.prayerPoint.reference}</p>}
          </FitArea>
        </div>
      )}

      {/* Full screen: Rhapsody of Realities */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse?.isRhapsody && verse.rhapsodySlide && (
        <div className="absolute inset-0 z-10 px-[6%] py-[5%] pointer-events-none">
          <FitArea
            fitKey={JSON.stringify(verse.rhapsodySlide)}
            maxRatio={0.14}
            minPx={5}
            className="leading-tight space-y-[0.35em] font-black tracking-wide drop-shadow-md"
          >
            {verse.rhapsodySlide.type === 'title' ? (
              <>
                {verse.rhapsodySlide.subtitle && <p className="text-[0.55em] uppercase tracking-[0.16em] text-amber-300">{verse.rhapsodySlide.subtitle}</p>}
                <p className="uppercase text-white">{verse.rhapsodySlide.title}</p>
              </>
            ) : (
              <>
                {(verse.rhapsodySlide.reference || (verse.rhapsodySlide.type !== 'body' && verse.rhapsodySlide.title)) && (
                  <p className="text-[0.55em] uppercase tracking-wider text-amber-300">
                    {verse.rhapsodySlide.reference || verse.rhapsodySlide.title}
                  </p>
                )}
                <p className={verse.rhapsodySlide.type === 'confession' ? 'text-amber-100' : 'text-white'}>
                  {verse.rhapsodySlide.type === 'anchor' ? `“${verse.rhapsodySlide.content}”` : verse.rhapsodySlide.content}
                </p>
              </>
            )}
          </FitArea>
        </div>
      )}

      {/* Full screen: scripture, pledge */}
      {!isLowerThird && !isBlackout && !isTextCleared && verse && !verse.isTimer && !verse.isSong && !(verse.isChoirIntro && verse.choirIntro) && !(verse.isPrayerPoint && verse.prayerPoint) && !(verse.isRhapsody && verse.rhapsodySlide) && !(verse.isAnnouncement && verse.announcement) && !(verse.isGiving && verse.givingAccount) && (
        <div className="relative z-10 w-full text-center space-y-1 overflow-y-auto scrollbar-none flex flex-col justify-center">
          {verse.isPledgeTracker && (verse.pledgeCampaign || state.pledgeCampaign) ? (
            <div className="relative w-full aspect-video max-h-full">
              <TargetGivingFullScreen campaign={verse.pledgeCampaign || state.pledgeCampaign} minPx={3} />
            </div>
          ) : (
            <>
              <h2
                className={`font-bold tracking-wide drop-shadow-md ${isLongText ? 'text-sm md:text-base mb-0.5' : 'text-base md:text-lg mb-1'}`}
                style={{ color: activeTemplate.accentColor }}
              >
                {verse.book} {verse.chapter}:{verse.verse}{' '}
                <span className="text-xs font-sans font-normal opacity-80 text-slate-300">— {verse.translation}</span>
              </h2>
              <p className={`text-slate-100 font-medium drop-shadow-lg ${isLongText ? 'text-[11px] md:text-xs leading-normal' : 'text-xs md:text-sm leading-relaxed'}`}>
                <sup className="text-[10px] text-amber-400 font-bold mr-1">{verse.verse}</sup>
                {verse.text}
              </p>
            </>
          )}
        </div>
      )}

      {isBlackout && (
        <div className="text-xs flex items-center justify-center gap-2 z-10 h-full text-rose-500 font-bold">
          <XCircle className="w-5 h-5" />
          <span>Blackout (Esc)</span>
        </div>
      )}
    </div>
  );
};

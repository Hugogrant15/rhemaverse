import React from 'react';
import { BookOpen, Music, Megaphone } from 'lucide-react';
import { VerseItem, SlideTemplate } from '../data/sampleData';

interface LoveWorldRibbonProps {
  verse: VerseItem;
  isCompact?: boolean;
  template?: SlideTemplate;
}

export const LoveWorldRibbon: React.FC<LoveWorldRibbonProps> = ({
  verse,
  isCompact = false,
  template
}) => {
  const isSong = Boolean(verse.isSong);
  const isAnnouncement = Boolean(verse.isAnnouncement);
  const ann = verse.announcement;
  const lines = verse.songLines || [verse.text];
  const fullText = lines.join(' ');
  const charCount = fullText.length;

  const accentColor = template?.accentColor || '#fde047';

  // Dynamic font sizing tuned specifically for 30% viewport height
  const getScriptureFontSize = () => {
    if (isCompact) return 'text-[10px] md:text-xs leading-snug';
    if (charCount > 240) return 'text-base md:text-xl lg:text-2xl leading-relaxed';
    if (charCount > 120) return 'text-lg md:text-2xl lg:text-3xl leading-snug';
    return 'text-2xl md:text-3xl lg:text-4xl leading-tight';
  };

  return (
    <div
      className={`w-full relative overflow-hidden select-none animate-slide-up flex flex-col ${
        isCompact ? 'h-auto' : 'h-[30vh] min-h-[30vh]'
      }`}
      style={{ fontFamily: template?.fontFamily || 'Outfit, Inter, sans-serif' }}
    >
      {/* 1. Golden Glowing Top Rim Line (uses template accentColor) */}
      <div
        className="h-[4px] w-full shrink-0 shadow-lg"
        style={{
          background: `linear-gradient(90deg, ${accentColor} 0%, #eab308 50%, ${accentColor} 100%)`,
          boxShadow: `0 -2px 15px ${accentColor}90`
        }}
      />

      {/* 2. Main Broadcast Ribbon Body with Dynamic Template Backdrop */}
      <div
        className={`w-full relative flex-1 flex items-center justify-between transition-all duration-300 ${
          isCompact ? 'py-2 px-3' : 'py-5 px-8 md:px-14'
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
              className="w-full h-full object-cover object-bottom scale-105 filter brightness-75 contrast-110"
            />
            {/* Rich gradient overlay so text remains razor sharp */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-purple-950/80 to-slate-950/90 backdrop-blur-[1px]" />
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
            className={`rounded-full p-[2.5px] shadow-lg flex items-center justify-center shrink-0 ${
              isCompact ? 'w-8 h-8' : 'w-16 h-16 md:w-20 md:h-20'
            }`}
            style={{
              background: `linear-gradient(135deg, ${accentColor}, #d97706)`,
              boxShadow: `0 0 20px ${accentColor}40`
            }}
          >
            <div
              className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-bold"
              style={{ color: accentColor }}
            >
              {isAnnouncement ? (
                <Megaphone className={isCompact ? 'w-4 h-4' : 'w-8 h-8 md:w-10 md:h-10 stroke-[2.2]'} />
              ) : isSong ? (
                <Music className={isCompact ? 'w-4 h-4' : 'w-8 h-8 md:w-10 md:h-10 stroke-[2.2]'} />
              ) : (
                <BookOpen className={isCompact ? 'w-4 h-4' : 'w-8 h-8 md:w-10 md:h-10 stroke-[2.2]'} />
              )}
            </div>
          </div>
        </div>

        {/* Center Section: Announcement, Lyrics, or Scripture */}
        <div className="flex-1 px-4 md:px-8 text-center relative z-10">
          {isAnnouncement && ann ? (
            /* ANNOUNCEMENT BROADCAST FORMAT */
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 bg-amber-400/25 text-amber-300 border border-amber-300/60 font-black uppercase tracking-widest ${
                    isCompact ? 'text-[9px]' : 'text-xs md:text-sm'
                  }`}
                >
                  ANNOUNCEMENTS
                </span>
                <span className={`text-slate-200 font-bold ${isCompact ? 'text-[9px]' : 'text-xs'}`}>
                  {ann.dateTime}
                </span>
              </div>

              <h2
                className={`font-black text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tracking-wide uppercase ${
                  isCompact ? 'text-xs md:text-sm' : 'text-xl md:text-3xl'
                }`}
                style={{
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 0 25px rgba(0, 0, 0, 0.7)'
                }}
              >
                {ann.title}
              </h2>

              <p
                className={`font-bold text-amber-200 truncate ${
                  isCompact ? 'text-[10px]' : 'text-sm md:text-base'
                }`}
              >
                {ann.venue} {ann.ctaOrContact ? `· ${ann.ctaOrContact}` : ''}
              </p>
            </div>
          ) : (
            /* SCRIPTURE OR SONG FORMAT */
            <>
              {!isSong && (
                <div className="flex items-center justify-center gap-2 mb-1">
                  <span
                    className={`font-black uppercase tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                      isCompact ? 'text-[11px]' : 'text-base md:text-xl'
                    }`}
                    style={{ color: accentColor }}
                  >
                    {verse.book} {verse.chapter}:{verse.verse}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.2 font-bold uppercase ${
                      isCompact ? 'text-[9px]' : 'text-xs'
                    }`}
                    style={{
                      background: `${accentColor}25`,
                      color: accentColor,
                      border: `1px solid ${accentColor}50`
                    }}
                  >
                    {verse.translation}
                  </span>
                </div>
              )}

              <div className="space-y-1">
                {lines.map((line, i) => (
                  <p
                    key={i}
                    className={`font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tracking-wide ${getScriptureFontSize()}`}
                    style={{
                      textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 0 25px rgba(0, 0, 0, 0.7)'
                    }}
                  >
                    {line.trim()}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Section: Empty Spacer to maintain perfect optical balance with the left emblem */}
        <div className={`shrink-0 pointer-events-none ${isCompact ? 'w-8' : 'w-16 md:w-20'}`} />
      </div>
    </div>
  );
};
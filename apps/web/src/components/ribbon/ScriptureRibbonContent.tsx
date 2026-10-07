import React from 'react';
import { VerseItem, SlideTemplate } from '../../data/sampleData';

interface ScriptureRibbonContentProps {
  verse: VerseItem;
  isCompact?: boolean;
  is35?: boolean;
  template?: SlideTemplate;
}

export const ScriptureRibbonContent: React.FC<ScriptureRibbonContentProps> = ({
  verse,
  isCompact = false,
  is35 = false,
  template
}) => {
  const accentColor = template?.accentColor || '#fde047';
  const text = verse.text || '';
  const charCount = text.length;

  // Dedicated line-aware responsive typography scale for Scripture & Songs
  const getScriptureFontSize = () => {
    if (isCompact) {
      if (charCount > 180) {
        return is35
          ? 'text-[9.5px] md:text-[10px] font-bold leading-tight'
          : 'text-[8px] md:text-[9px] font-bold leading-tight';
      }
      if (charCount > 120) {
        return is35
          ? 'text-[10.5px] md:text-[11.5px] font-bold leading-tight'
          : 'text-[9px] md:text-[10px] font-bold leading-tight';
      }
      return is35
        ? 'text-xs md:text-sm font-extrabold leading-snug'
        : 'text-[10px] md:text-xs font-bold leading-tight';
    }

    // Full Projector / OBS Stream mode
    if (is35) {
      // 35% Height gives extra vertical headroom
      if (charCount > 260) return 'text-sm md:text-lg lg:text-xl xl:text-2xl leading-snug font-extrabold';
      if (charCount > 180) return 'text-base md:text-xl lg:text-2xl xl:text-3xl leading-snug font-extrabold';
      if (charCount > 110) return 'text-lg md:text-2xl lg:text-3xl xl:text-4xl leading-snug font-extrabold';
      if (charCount > 60) return 'text-xl md:text-3xl lg:text-4xl xl:text-5xl leading-snug font-black';
      return 'text-2xl md:text-4xl lg:text-5xl xl:text-6xl leading-tight font-black';
    }

    // 30% Standard Broadcast Height
    if (charCount > 260) return 'text-xs md:text-base lg:text-lg xl:text-xl leading-snug font-extrabold';
    if (charCount > 180) return 'text-sm md:text-lg lg:text-xl xl:text-2xl leading-snug font-extrabold';
    if (charCount > 110) return 'text-base md:text-xl lg:text-2xl xl:text-3xl leading-snug font-extrabold';
    if (charCount > 60) return 'text-lg md:text-2xl lg:text-3xl xl:text-4xl leading-snug font-black';
    return 'text-xl md:text-3xl lg:text-4xl xl:text-5xl leading-tight font-black';
  };

  // Scaled reference header font size (John 3:16 KJV)
  const getReferenceFontSize = () => {
    if (isCompact) {
      return is35 ? 'text-[10.5px] md:text-xs' : 'text-[9px] md:text-[10px]';
    }
    if (charCount > 160) {
      return is35 ? 'text-sm md:text-base lg:text-lg' : 'text-xs md:text-sm lg:text-base';
    }
    return is35 ? 'text-base md:text-xl lg:text-2xl' : 'text-sm md:text-lg lg:text-xl';
  };

  return (
    <div className="w-full h-full flex flex-col justify-center items-center text-center overflow-hidden">
      <div className={`flex items-center justify-center gap-2 ${isCompact ? 'mb-0.5' : is35 ? 'mb-1.5' : 'mb-1'}`}>
        <span
          className={`font-black uppercase tracking-wider transition-all ${getReferenceFontSize()}`}
          style={{ color: accentColor }}
        >
          {verse.book} {verse.chapter}:{verse.verse}
        </span>
        <span
          className={`rounded font-bold uppercase transition-all ${
            isCompact
              ? is35
                ? 'text-[8.5px] px-1 py-0.2'
                : 'text-[7.5px] px-1 py-0.2'
              : is35
              ? 'text-xs md:text-sm px-2 py-0.5'
              : 'text-[11px] md:text-xs px-1.5 py-0.5'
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

      <div className="w-full max-w-5xl mx-auto">
        <p
          className={`font-extrabold text-white tracking-wide ${getScriptureFontSize()}`}
        >
          {text.trim()}
        </p>
      </div>
    </div>
  );
};

import React from 'react';
import { VerseItem } from '../../data/sampleData';

interface SongLyricsRibbonContentProps {
  verse: VerseItem;
  isCompact?: boolean;
  is35?: boolean;
}

export const SongLyricsRibbonContent: React.FC<SongLyricsRibbonContentProps> = ({
  verse,
  isCompact = false,
  is35 = false
}) => {
  const isSectionTag = (l: string) =>
    /^(?:\[|\()?(\bverse\s*\d*|\bchorus\s*\d*|\bpre-?chorus\s*\d*|\bbridge\s*\d*|\bintro\s*\d*|\boutro\s*\d*|\btag\s*\d*|\bhook\s*\d*|\bstanza\s*\d*|\bslide\s*\d*|\brefrain\s*\d*|\binterlude\s*\d*)(?:\:\s*|\s*|\)?|\]?)$/i.test(
      l.trim()
    );

  const rawLines = verse.songLines || (verse.text ? verse.text.split('\n') : []);
  const lines = rawLines.filter((l) => l.trim() && !isSectionTag(l));
  const fullText = lines.join(' ');
  const charCount = fullText.length;

  const getLyricsFontSize = () => {
    if (isCompact) {
      if (charCount > 160) {
        return is35
          ? 'text-[10px] md:text-[11px] font-bold leading-tight'
          : 'text-[8.5px] md:text-[9.5px] font-bold leading-tight';
      }
      return is35
        ? 'text-xs md:text-sm font-extrabold leading-snug'
        : 'text-[10px] md:text-xs font-bold leading-tight';
    }

    if (is35) {
      if (charCount > 180) return 'text-xl md:text-2xl lg:text-3xl leading-snug font-extrabold';
      if (charCount > 90) return 'text-2xl md:text-3xl lg:text-4xl leading-snug font-black';
      return 'text-3xl md:text-4xl lg:text-5xl leading-tight font-black';
    }

    if (charCount > 180) return 'text-lg md:text-xl lg:text-2xl leading-snug font-extrabold';
    if (charCount > 90) return 'text-xl md:text-2xl lg:text-3xl leading-snug font-black';
    return 'text-2xl md:text-3xl lg:text-4xl leading-tight font-black';
  };

  return (
    <div className="w-full h-full flex flex-col justify-center items-center text-center overflow-hidden">
      <div className={`w-full max-w-5xl mx-auto ${isCompact ? 'space-y-0.5' : is35 ? 'space-y-1' : 'space-y-0.5'}`}>
        {lines.map((line, i) => (
          <p
            key={i}
            className={`font-extrabold text-white tracking-wide ${getLyricsFontSize()}`}
          >
            {line.trim()}
          </p>
        ))}
      </div>
    </div>
  );
};

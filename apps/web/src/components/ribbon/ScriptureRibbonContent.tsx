import React, { useLayoutEffect, useState } from 'react';
import { VerseItem, SlideTemplate } from '../../data/sampleData';
import { BROADCAST_SHADOW } from './FitArea';
import { useFitText } from '../../hooks/useFitText';

interface ScriptureRibbonContentProps {
  verse: VerseItem;
  isCompact?: boolean;
  is35?: boolean;
  template?: SlideTemplate;
}

const LINE_HEIGHT = 1.2;
// The widest gap between words justifying may make (about twice a normal space); wider and the verse is centred
const MAX_GAP_EM = 0.6;

/**
 * A verse on the strip, like the church's own: the reference small in yellow pinned to the top-right corner
 * ("2 Corinthians 3:18 (KJV)"), the verse in heavy white below it in long lines across the full width,
 * justified edge to edge (last line centred) — as big as the strip allows at 30% or 35%. Every verse is
 * shown whole, never split: a long one just comes out smaller. The console's small monitors lay out the same way.
 */
export const ScriptureRibbonContent: React.FC<ScriptureRibbonContentProps> = ({ verse, isCompact = false, template }) => {
  const accentColor = template?.accentColor || '#fde047';
  const text = (verse.text || '').trim();
  const reference = `${verse.book} ${verse.chapter}:${verse.verse}${verse.endVerse && verse.endVerse > verse.verse ? `-${verse.endVerse}` : ''}`;

  const { boxRef, textRef, fontPx } = useFitText<HTMLDivElement, HTMLParagraphElement>(text, {
    // The largest size, so a very short verse ("Jesus wept.") doesn't fill the strip with one giant word
    maxRatio: 0.38,
    minPx: isCompact ? 5 : 12
  });

  // Justify only when it keeps the word gaps tight: measure each line's words, work out the gap justifying
  // would need, and centre the verse instead if any line would need a wide one. Word widths and line breaks
  // don't depend on the alignment, so the answer is the same either way (no flip-flopping).
  const [justify, setJustify] = useState(true);
  useLayoutEffect(() => {
    const el = textRef.current;
    const node = el?.firstChild;
    if (!el || !fontPx || !node || node.nodeType !== Node.TEXT_NODE) return;
    const range = document.createRange();
    const lines = new Map<number, { words: number; width: number }>();
    for (const m of text.matchAll(/\S+/g)) {
      range.setStart(node, m.index ?? 0);
      range.setEnd(node, (m.index ?? 0) + m[0].length);
      const r = range.getBoundingClientRect();
      const key = Math.round(r.top / (fontPx * LINE_HEIGHT * 0.5));
      const line = lines.get(key) ?? { words: 0, width: 0 };
      lines.set(key, { words: line.words + 1, width: line.width + r.width });
    }
    // The last line is centred, never stretched, so it doesn't count
    const stretched = [...lines.values()].slice(0, -1);
    const widestGap = Math.max(0, ...stretched.map((l) => (l.words > 1 ? (el.clientWidth - l.width) / (l.words - 1) : Infinity)));
    setJustify(stretched.length > 0 && widestGap <= fontPx * MAX_GAP_EM);
  }, [fontPx, text, textRef]);

  return (
    <div className="w-full h-full flex flex-col px-[1.5%] pt-[0.3%] pb-[0.6%]" style={{ containerType: 'size' }}>
      <p
        className="shrink-0 text-right font-black tracking-wide leading-none"
        style={{ color: accentColor, fontSize: '14cqh', textShadow: BROADCAST_SHADOW }}
      >
        {reference} ({verse.translation})
      </p>
      <div ref={boxRef} className="flex-1 min-h-0 pt-[0.8%] flex items-center justify-center overflow-hidden">
        <p
          ref={textRef}
          className="w-full font-black text-white tracking-wide"
          style={{
            lineHeight: LINE_HEIGHT,
            textShadow: BROADCAST_SHADOW,
            textAlign: justify ? 'justify' : 'center',
            textAlignLast: 'center',
            // No lone word on the last line
            textWrap: 'pretty'
          }}
        >
          {text}
        </p>
      </div>
    </div>
  );
};

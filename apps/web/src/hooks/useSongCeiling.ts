import { useLayoutEffect, useRef, useState } from 'react';

interface SongCeilingOptions {
  /** Every slide of the song (its lines); undefined = not a song, no shared size */
  slides: string[][] | undefined;
  /** Classes of the fitted text block — the same as the FitArea's className */
  textClass: string;
  /** Classes of one line — the same as the rendered lines */
  lineClass: (line: string) => string;
  maxRatio: number;
  minPx: number;
  fillRatio?: number;
}

/**
 * One text size for every slide of a song: the largest size at which *each* of its slides fits the box.
 * So a two-line slide is drawn as big as the three-line slides around it, not bigger — no jump in size
 * from slide to slide. The slides are measured off-screen in the real font; the result is the ceiling
 * passed to the FitArea (`maxPx`), which still shrinks a slide if something unexpected doesn't fit.
 * The returned `boxRef` goes on an element exactly the size of the FitArea's box.
 */
export function useSongCeiling<T extends HTMLElement>({ slides, textClass, lineClass, maxRatio, minPx, fillRatio = 0.94 }: SongCeilingOptions) {
  const boxRef = useRef<T>(null);
  const [ceilingPx, setCeilingPx] = useState<number | undefined>(undefined);
  const lineClassRef = useRef(lineClass);
  lineClassRef.current = lineClass;
  const key = slides && slides.length ? JSON.stringify(slides) : '';

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || !key) {
      setCeilingPx(undefined);
      return;
    }
    const groups: string[][] = JSON.parse(key);

    const measure = () => {
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (!width || !height) return;
      const sizer = document.createElement('div');
      sizer.className = `w-full text-center ${textClass}`;
      Object.assign(sizer.style, { position: 'absolute', left: '0', top: '0', width: `${width}px`, visibility: 'hidden', pointerEvents: 'none' });
      box.appendChild(sizer);
      const maxH = height * fillRatio;
      const fits = (px: number) => {
        sizer.style.fontSize = `${px}px`;
        return sizer.scrollHeight <= maxH && sizer.scrollWidth <= width + 1;
      };

      let ceiling = Math.max(minPx, height * maxRatio);
      for (const lines of groups) {
        sizer.replaceChildren(
          ...lines.map((line) => {
            const p = document.createElement('p');
            p.className = lineClassRef.current(line);
            p.textContent = line;
            return p;
          })
        );
        if (fits(ceiling)) continue;
        let lo = minPx;
        let hi = ceiling;
        while (hi - lo > 0.5) {
          const mid = (lo + hi) / 2;
          if (fits(mid)) lo = mid;
          else hi = mid;
        }
        ceiling = lo;
      }
      sizer.remove();
      setCeilingPx(Math.floor(ceiling));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    // Web fonts can swap in after the first measurement; a replaced effect's late callback is ignored
    // ("ready" resolves at once if the font hasn't started loading yet: also re-measure when any font finishes)
    let current = true;
    document.fonts?.ready.then(() => current && measure()).catch(() => {});
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      current = false;
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [key, textClass, maxRatio, minPx, fillRatio]);

  return { boxRef, ceilingPx };
}

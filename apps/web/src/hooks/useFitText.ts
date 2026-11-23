import { useLayoutEffect, useRef, useState } from 'react';

interface FitTextOptions {
  /** Largest allowed font size, as a fraction of the box height (keeps short verses from becoming enormous) */
  maxRatio: number;
  /** Largest font size in px, whatever the box allows (e.g. one size for every slide of a song) */
  maxPx?: number;
  /** Smallest font size in px before we accept overflow */
  minPx?: number;
  /** Share of the box height the text may fill, leaving breathing room above and below */
  fillRatio?: number;
  enabled?: boolean;
}

// Finds the largest font size at which the text fits inside its box without clipping.
// Sizing follows the box (ribbon height), never the viewport width, so a 720p window,
// a 1080p TV and a wide LED wall all get text that fills the ribbon without overflowing.
export function useFitText<TBox extends HTMLElement, TText extends HTMLElement>(
  text: string,
  { maxRatio, maxPx, minPx = 12, fillRatio = 0.94, enabled = true }: FitTextOptions
) {
  const boxRef = useRef<TBox>(null);
  const textRef = useRef<TText>(null);
  const [fontPx, setFontPx] = useState<number | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const el = textRef.current;
    if (!enabled || !box || !el) return;

    const fit = () => {
      const maxH = box.clientHeight * fillRatio;
      const fits = (px: number) => {
        el.style.fontSize = `${px}px`;
        return el.scrollHeight <= maxH && el.scrollWidth <= el.clientWidth + 1;
      };

      let lo = minPx;
      let hi = Math.max(minPx, Math.min(maxPx ?? Infinity, box.clientHeight * maxRatio));
      if (fits(hi)) {
        lo = hi;
      } else {
        while (hi - lo > 0.5) {
          const mid = (lo + hi) / 2;
          if (fits(mid)) lo = mid;
          else hi = mid;
        }
      }
      const result = Math.floor(lo);
      el.style.fontSize = `${result}px`;
      setFontPx(result);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    // Web fonts can swap in after the first measurement and change line breaks. Once this effect is replaced
    // (new text or a new ceiling) its late font callback must not run: it would put back an old size.
    // "ready" resolves at once if the font hasn't started loading yet, so also refit when any font finishes.
    let current = true;
    document.fonts?.ready.then(() => current && fit()).catch(() => {});
    document.fonts?.addEventListener('loadingdone', fit);
    return () => {
      current = false;
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
    };
  }, [text, maxRatio, maxPx, minPx, fillRatio, enabled]);

  return { boxRef, textRef, fontPx };
}

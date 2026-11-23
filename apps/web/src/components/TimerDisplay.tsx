import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { useFitText } from '../hooks/useFitText';
import { formatClock, formatCountdown, formatLongDate, useNow } from '../hooks/useNow';

interface TimerDisplayProps {
  timerSeconds: number;
  /** Heading above the countdown; empty string shows none */
  title: string;
}

/**
 * Full-screen countdown slide: date + current time, the operator's heading, then the countdown.
 * Every part is sized in em relative to the countdown digits, and the whole block is scaled to fill
 * its box — so the projector and the studio mirror show the same layout, and nothing is cut off on
 * a short screen (720p window, LED wall).
 */
export const TimerDisplay: React.FC<TimerDisplayProps> = ({ timerSeconds, title }) => {
  const now = useNow();
  const countdown = formatCountdown(timerSeconds);
  const date = formatLongDate(now);
  const clock = formatClock(now);

  // Re-fit when the layout can change width/height — not on every second's tick
  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLDivElement>(`${title}|${date}|${clock}|${countdown.length}`, {
    maxRatio: 0.42,
    minPx: 24,
    fillRatio: 0.88
  });

  const digitColor = timerSeconds === 0 ? 'text-red-600 animate-pulse' : timerSeconds < 60 ? 'text-red-400 animate-pulse' : 'text-red-500';

  return (
    <div ref={boxRef} className="w-full h-full flex items-center justify-center overflow-hidden select-none">
      <div ref={textRef} className="w-full flex flex-col items-center text-center leading-none">
        {/* Date | current time */}
        <div className="flex flex-wrap items-center justify-center gap-x-[0.6em] gap-y-[0.25em] text-[0.12em] font-bold uppercase tracking-widest text-red-400">
          <span className="flex items-center gap-[0.45em]">
            <Calendar className="w-[1.1em] h-[1.1em] shrink-0" />
            {date}
          </span>
          <span className="text-red-400/40" aria-hidden="true">|</span>
          <span className="flex items-center gap-[0.45em]">
            <Clock className="w-[1.1em] h-[1.1em] shrink-0" />
            {clock}
          </span>
        </div>

        {/* Operator's heading, e.g. SERVICE TIME */}
        {title && (
          <h2 className="mt-[0.45em] text-[0.2em] font-black uppercase tracking-[0.12em] text-white leading-tight text-balance drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
            {title}
          </h2>
        )}

        {/* Countdown */}
        <span
          className={`mt-[0.06em] font-mono font-black tracking-widest leading-none ${digitColor}`}
          style={{ textShadow: '0 0 60px rgba(239, 68, 68, 0.55), 0 8px 32px rgba(0, 0, 0, 0.95)' }}
        >
          {countdown}
        </span>
      </div>
    </div>
  );
};

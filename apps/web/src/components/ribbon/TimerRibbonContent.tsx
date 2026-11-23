import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { useFitText } from '../../hooks/useFitText';
import { formatClock, formatCountdown, formatLongDate, formatShortDate, useNow } from '../../hooks/useNow';

interface TimerRibbonContentProps {
  timerSeconds: number;
  /** Heading shown beside the countdown; empty string shows none */
  title: string;
  isCompact?: boolean;
  is35?: boolean;
}

export const TimerRibbonContent: React.FC<TimerRibbonContentProps> = ({
  timerSeconds,
  title,
  isCompact = false,
  is35 = false
}) => {
  const now = useNow();
  const countdown = formatCountdown(timerSeconds);
  const clock = formatClock(now);
  const isTimerExpired = timerSeconds === 0;

  const digitColor = isTimerExpired
    ? 'text-red-600 animate-pulse drop-shadow-[0_0_30px_rgba(220,38,38,0.95)]'
    : timerSeconds < 60
    ? 'text-red-400 animate-pulse drop-shadow-[0_0_25px_rgba(239,68,68,0.85)]'
    : 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]';

  // Projector / OBS: sized in em relative to the countdown and scaled to fill the ribbon at any screen size
  const date = formatLongDate(now);
  const { boxRef, textRef } = useFitText<HTMLDivElement, HTMLDivElement>(`${title}|${date}|${clock}|${countdown.length}|${is35}`, {
    maxRatio: 0.62,
    fillRatio: 0.9,
    enabled: !isCompact
  });

  if (!isCompact) {
    return (
      <div ref={boxRef} className="w-full h-full flex items-center justify-center overflow-hidden">
        <div ref={textRef} className="w-full flex flex-col items-center text-center leading-none gap-[0.1em]">
          {/* Date | current time */}
          <div className="flex items-center justify-center gap-[0.6em] text-[0.15em] font-bold uppercase tracking-wider text-red-300 whitespace-nowrap">
            <span className="flex items-center gap-[0.4em]">
              <Calendar className="w-[1.1em] h-[1.1em] text-red-400 shrink-0" />
              {date}
            </span>
            <span className="text-red-400/40" aria-hidden="true">|</span>
            <span className="flex items-center gap-[0.4em]">
              <Clock className="w-[1.1em] h-[1.1em] text-red-400 shrink-0" />
              {clock}
            </span>
          </div>

          {/* Heading beside the countdown */}
          <div className="flex items-center justify-center gap-[0.3em]">
            {title && (
              <span className="max-w-[5.5em] text-[0.24em] font-black uppercase tracking-wider text-white text-right leading-tight text-balance">
                {title}
              </span>
            )}
            <p className={`font-mono font-black tracking-widest leading-none ${digitColor}`}>{countdown}</p>
          </div>
        </div>
      </div>
    );
  }

  // Studio preview (compact)
  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-center overflow-hidden py-0.5">
      <div className="flex items-center justify-center gap-1.5 select-none text-red-300 font-bold uppercase tracking-wider text-[9px] mb-0.5">
        <Calendar className="w-3 h-3 text-red-400 shrink-0" />
        <span>{formatShortDate(now)}</span>
        <span className="text-red-400/40">|</span>
        <Clock className="w-3 h-3 text-red-400 shrink-0" />
        <span>{clock}</span>
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {title && <span className="text-[8px] font-black uppercase tracking-wider text-white leading-tight max-w-[70px] text-right">{title}</span>}
        <p className={`font-mono font-black tracking-widest leading-none ${digitColor} ${is35 ? 'text-3xl md:text-4xl' : 'text-2xl md:text-3xl'}`}>
          {countdown}
        </p>
      </div>
    </div>
  );
};

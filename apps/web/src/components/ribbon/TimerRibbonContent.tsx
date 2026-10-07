import React from 'react';
import { Calendar } from 'lucide-react';

interface TimerRibbonContentProps {
  timerSeconds: number;
  isCompact?: boolean;
  is35?: boolean;
}

export const TimerRibbonContent: React.FC<TimerRibbonContentProps> = ({
  timerSeconds,
  isCompact = false,
  is35 = false
}) => {
  const timerMins = Math.floor(timerSeconds / 60);
  const timerSecs = timerSeconds % 60;
  const timeFormatted = `${timerMins.toString().padStart(2, '0')}:${timerSecs.toString().padStart(2, '0')}`;
  const isTimerExpired = timerSeconds === 0;

  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).toUpperCase();

  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-center overflow-hidden py-0.5">
      {/* 1. The Day's Date (Clean text, no pill box) */}
      <div className="flex items-center justify-center gap-1.5 select-none text-red-300 font-bold uppercase tracking-wider text-[10px] md:text-xs lg:text-sm mb-0.5">
        <Calendar className="w-3.5 h-3.5 text-red-400 shrink-0" />
        <span>{dateFormatted}</span>
      </div>

      {/* 2. Massive Vibrant Digital Studio Red Countdown Clock (High Visibility for Pastor) */}
      <p
        className={`font-mono font-black tracking-widest leading-none ${
          isTimerExpired
            ? 'text-red-600 animate-pulse drop-shadow-[0_0_30px_rgba(220,38,38,0.95)]'
            : timerSeconds < 60
            ? 'text-red-400 animate-pulse drop-shadow-[0_0_25px_rgba(239,68,68,0.85)]'
            : 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]'
        } ${
          isCompact
            ? is35
              ? 'text-3xl md:text-4xl'
              : 'text-2xl md:text-3xl'
            : is35
            ? 'text-6xl md:text-8xl lg:text-9xl'
            : 'text-5xl md:text-7xl lg:text-8xl'
        }`}
      >
        {isTimerExpired ? '00:00' : timeFormatted}
      </p>
    </div>
  );
};

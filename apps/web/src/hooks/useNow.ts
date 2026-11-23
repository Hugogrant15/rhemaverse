import { useEffect, useState } from 'react';

/**
 * The current time, re-rendering only when the minute changes (the on-screen clocks show no seconds).
 * Runs on its own, so the clock keeps going while a countdown is paused or finished.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow((prev) => {
        const next = new Date();
        return Math.floor(next.getTime() / 60000) !== Math.floor(prev.getTime() / 60000) ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** "10:42 AM" */
export function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

/** "TUESDAY, OCTOBER 27, 2026" */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).toUpperCase();
}

/** "TUE, OCT 27, 2026" — for tight spaces */
export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
}

/** Countdown "MM:SS" (minutes keep counting past 60, e.g. "90:00") */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

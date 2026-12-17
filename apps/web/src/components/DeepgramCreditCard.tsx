import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Coins, ExternalLink, RefreshCw } from 'lucide-react';
import {
  DEEPGRAM_BILLING_URL,
  DEFAULT_STARTING_CREDITS_USD,
  DeepgramUsageRecord,
  computeDeepgramUsageSummary,
  formatDurationShort,
  formatUsd,
  readDeepgramUsage,
  resetDeepgramUsage,
  subscribeDeepgramUsage,
  syncDeepgramBalance
} from '../utils/deepgramUsage';

interface DeepgramCreditCardProps {
  compact?: boolean;
}

export const DeepgramCreditCard: React.FC<DeepgramCreditCardProps> = ({ compact = false }) => {
  const [record, setRecord] = useState<DeepgramUsageRecord>(() => readDeepgramUsage());
  const [editingBalance, setEditingBalance] = useState(false);
  const [balanceInput, setBalanceInput] = useState('');

  useEffect(() => {
    setRecord(readDeepgramUsage());
    return subscribeDeepgramUsage((next) => setRecord(next));
  }, []);

  const summary = computeDeepgramUsageSummary(record);

  const barTone =
    summary.estimatedRemainingUsd <= 5
      ? 'bg-rose-500'
      : summary.isLowCredit
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const remainingTextTone =
    summary.estimatedRemainingUsd <= 5
      ? 'text-rose-600 dark:text-rose-400'
      : summary.isLowCredit
      ? 'text-amber-700 dark:text-amber-300'
      : 'text-emerald-700 dark:text-emerald-400';

  const handleOpenSync = () => {
    setBalanceInput(summary.estimatedRemainingUsd.toFixed(2));
    setEditingBalance(true);
  };

  const handleSaveSync = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(balanceInput);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setRecord(syncDeepgramBalance(parsed));
    setEditingBalance(false);
  };

  const handleReset = () => {
    setRecord(resetDeepgramUsage(DEFAULT_STARTING_CREDITS_USD));
    setEditingBalance(false);
  };

  return (
    <div
      className={`rounded-lg border transition-colors ${
        compact
          ? 'p-2 bg-[#fbfaf7] dark:bg-slate-900/70 border-stone-200/90 dark:border-slate-700/80 space-y-1.5'
          : 'p-4 rounded-xl bg-[#f5f2ea] dark:bg-slate-900/60 border-stone-200 dark:border-slate-800 space-y-2.5'
      }`}
    >
      {/* Top Row: Title + Remaining Dollar Estimate */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#141926] dark:text-slate-200">
          <Coins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>{compact ? 'Credit Tracker' : 'Deepgram Nova-3 Credit & Usage Tracker'}</span>
        </span>
        <span className={`font-mono font-bold text-[11px] ${remainingTextTone}`}>
          ~{formatUsd(summary.estimatedRemainingUsd)} left
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barTone}`}
          style={{ width: `${Math.max(2, summary.percentRemaining)}%` }}
        />
      </div>

      {/* Metrics Row */}
      <div className="flex items-center justify-between gap-2 text-[10px] text-[#525866] dark:text-slate-400">
        <span>
          Today: <strong className="text-[#141926] dark:text-slate-200">{formatDurationShort(summary.todaySeconds)}</strong> ({formatUsd(summary.todaySpentUsd)})
        </span>
        <span className="font-mono">
          ~{Math.round(summary.estimatedRemainingHours)}h remaining
        </span>
      </div>

      {!compact && (
        <div className="flex items-center justify-between gap-2 text-[10px] text-[#525866] dark:text-slate-400">
          <span>Total tracked on this PC: {summary.totalHoursAllTime.toFixed(1)} hrs</span>
          <span>
            {summary.syncedAt
              ? `Synced ${new Date(summary.syncedAt).toLocaleDateString()}`
              : 'Est. from $200 starter credit'}
          </span>
        </div>
      )}

      {/* Low Credit Alert */}
      {summary.isLowCredit && (
        <div className="flex items-start gap-1.5 px-2 py-1.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[10px] text-amber-800 dark:text-amber-300 leading-snug">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Estimated credit is under $20 — check Deepgram billing soon (Automatic mode falls back to Offline AI if exhausted).
          </span>
        </div>
      )}

      {/* Inline Sync Form OR Action Links */}
      {editingBalance ? (
        <form onSubmit={handleSaveSync} className="flex items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-mono text-[#525866] dark:text-slate-400">$</span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={balanceInput}
            onChange={(e) => setBalanceInput(e.target.value)}
            placeholder="184.50"
            aria-label="Current Deepgram dollar balance"
            className="flex-1 min-w-0 bg-white dark:bg-slate-950 border border-stone-300 dark:border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-[#141926] dark:text-slate-100 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer"
          >
            <Check className="w-3 h-3" /> Save
          </button>
          <button
            type="button"
            onClick={() => setEditingBalance(false)}
            className="px-2 py-1 rounded bg-stone-200 dark:bg-slate-800 text-[#262c3a] dark:text-slate-300 text-[10px] font-semibold cursor-pointer"
          >
            Cancel
          </button>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenSync}
              className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              title="Enter your exact balance shown on Deepgram Console"
            >
              <RefreshCw className="w-3 h-3" /> Sync balance
            </button>
            {!compact && (
              <button
                type="button"
                onClick={handleReset}
                className="text-[#525866] dark:text-slate-500 hover:text-[#141926] dark:hover:text-slate-300 cursor-pointer"
              >
                Reset ($200)
              </button>
            )}
          </div>
          <a
            href={DEEPGRAM_BILLING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#525866] dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-200"
          >
            <span>Billing Console</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
};

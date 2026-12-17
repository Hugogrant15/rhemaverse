export const DEEPGRAM_USAGE_STORAGE = 'rv_deepgram_usage_v1';
export const DEEPGRAM_NOVA3_USD_PER_MIN = 0.0077; // Nova-3 streaming rate (~$0.462/hr)
export const DEFAULT_STARTING_CREDITS_USD = 200;
export const LOW_CREDIT_WARNING_USD = 20;
export const DEEPGRAM_BILLING_URL = 'https://console.deepgram.com/';

const MAX_SINGLE_TICK_SECONDS = 300;

export interface DeepgramUsageRecord {
  baseBalanceUsd: number;
  secondsSinceBase: number;
  totalSecondsAllTime: number;
  todayDate: string;
  todaySeconds: number;
  syncedAt: string | null;
}

export interface DeepgramUsageSummary {
  baseBalanceUsd: number;
  spentSinceBaseUsd: number;
  estimatedRemainingUsd: number;
  estimatedRemainingHours: number;
  todaySeconds: number;
  todaySpentUsd: number;
  totalHoursAllTime: number;
  percentRemaining: number;
  isLowCredit: boolean;
  syncedAt: string | null;
}

type UsageListener = (record: DeepgramUsageRecord) => void;
const listeners = new Set<UsageListener>();

function emitUsage(record: DeepgramUsageRecord): void {
  listeners.forEach((fn) => {
    try {
      fn(record);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function subscribeDeepgramUsage(listener: UsageListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function localDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function defaultUsageRecord(now = new Date()): DeepgramUsageRecord {
  return {
    baseBalanceUsd: DEFAULT_STARTING_CREDITS_USD,
    secondsSinceBase: 0,
    totalSecondsAllTime: 0,
    todayDate: localDateKey(now),
    todaySeconds: 0,
    syncedAt: null
  };
}

function resolveStorage(explicit?: Storage): Storage | null {
  if (explicit) return explicit;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readDeepgramUsage(storage?: Storage, now = new Date()): DeepgramUsageRecord {
  const fallback = defaultUsageRecord(now);
  const store = resolveStorage(storage);
  if (!store) return fallback;

  try {
    const raw = store.getItem(DEEPGRAM_USAGE_STORAGE);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DeepgramUsageRecord>;
    const today = localDateKey(now);
    const sameDay = parsed.todayDate === today;

    const baseBalanceUsd =
      typeof parsed.baseBalanceUsd === 'number' && Number.isFinite(parsed.baseBalanceUsd) && parsed.baseBalanceUsd >= 0
        ? parsed.baseBalanceUsd
        : DEFAULT_STARTING_CREDITS_USD;
    const secondsSinceBase =
      typeof parsed.secondsSinceBase === 'number' && Number.isFinite(parsed.secondsSinceBase) && parsed.secondsSinceBase >= 0
        ? parsed.secondsSinceBase
        : 0;
    const totalSecondsAllTime =
      typeof parsed.totalSecondsAllTime === 'number' && Number.isFinite(parsed.totalSecondsAllTime) && parsed.totalSecondsAllTime >= 0
        ? parsed.totalSecondsAllTime
        : secondsSinceBase;
    const todaySeconds =
      sameDay && typeof parsed.todaySeconds === 'number' && Number.isFinite(parsed.todaySeconds) && parsed.todaySeconds >= 0
        ? parsed.todaySeconds
        : 0;

    return {
      baseBalanceUsd,
      secondsSinceBase,
      totalSecondsAllTime,
      todayDate: today,
      todaySeconds,
      syncedAt: typeof parsed.syncedAt === 'string' ? parsed.syncedAt : null
    };
  } catch {
    return fallback;
  }
}

function writeDeepgramUsage(record: DeepgramUsageRecord, storage?: Storage): DeepgramUsageRecord {
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.setItem(DEEPGRAM_USAGE_STORAGE, JSON.stringify(record));
    } catch {
      // Ignore quota / private-mode storage errors
    }
  }
  emitUsage(record);
  return record;
}

export function recordDeepgramSeconds(deltaSeconds: number, storage?: Storage, now = new Date()): DeepgramUsageRecord {
  const current = readDeepgramUsage(storage, now);
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return current;

  const safeDelta = Math.min(MAX_SINGLE_TICK_SECONDS, deltaSeconds);
  const next: DeepgramUsageRecord = {
    ...current,
    secondsSinceBase: current.secondsSinceBase + safeDelta,
    totalSecondsAllTime: current.totalSecondsAllTime + safeDelta,
    todayDate: localDateKey(now),
    todaySeconds: current.todaySeconds + safeDelta
  };
  return writeDeepgramUsage(next, storage);
}

export function syncDeepgramBalance(exactUsd: number, storage?: Storage, now = new Date()): DeepgramUsageRecord {
  const current = readDeepgramUsage(storage, now);
  const clamped = Number.isFinite(exactUsd) ? Math.max(0, Math.round(exactUsd * 100) / 100) : current.baseBalanceUsd;
  const next: DeepgramUsageRecord = {
    ...current,
    baseBalanceUsd: clamped,
    secondsSinceBase: 0,
    syncedAt: now.toISOString()
  };
  return writeDeepgramUsage(next, storage);
}

export function resetDeepgramUsage(
  startingUsd = DEFAULT_STARTING_CREDITS_USD,
  storage?: Storage,
  now = new Date()
): DeepgramUsageRecord {
  const fresh: DeepgramUsageRecord = {
    baseBalanceUsd: Number.isFinite(startingUsd) ? Math.max(0, startingUsd) : DEFAULT_STARTING_CREDITS_USD,
    secondsSinceBase: 0,
    totalSecondsAllTime: 0,
    todayDate: localDateKey(now),
    todaySeconds: 0,
    syncedAt: null
  };
  return writeDeepgramUsage(fresh, storage);
}

export function computeDeepgramUsageSummary(record: DeepgramUsageRecord): DeepgramUsageSummary {
  const usdPerSecond = DEEPGRAM_NOVA3_USD_PER_MIN / 60;
  const spentSinceBaseUsd = record.secondsSinceBase * usdPerSecond;
  const estimatedRemainingUsd = Math.max(0, record.baseBalanceUsd - spentSinceBaseUsd);
  const usdPerHour = DEEPGRAM_NOVA3_USD_PER_MIN * 60;
  const estimatedRemainingHours = estimatedRemainingUsd / usdPerHour;
  const todaySpentUsd = record.todaySeconds * usdPerSecond;
  const totalHoursAllTime = record.totalSecondsAllTime / 3600;
  const denominator = Math.max(DEFAULT_STARTING_CREDITS_USD, record.baseBalanceUsd || 1);
  const percentRemaining = Math.max(0, Math.min(100, (estimatedRemainingUsd / denominator) * 100));

  return {
    baseBalanceUsd: record.baseBalanceUsd,
    spentSinceBaseUsd,
    estimatedRemainingUsd,
    estimatedRemainingHours,
    todaySeconds: record.todaySeconds,
    todaySpentUsd,
    totalHoursAllTime,
    percentRemaining,
    isLowCredit: estimatedRemainingUsd <= LOW_CREDIT_WARNING_USD,
    syncedAt: record.syncedAt
  };
}

export function formatDurationShort(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return `$${safe.toFixed(2)}`;
}

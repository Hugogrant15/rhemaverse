import { useSyncExternalStore } from 'react';
import { getPendingTranslation, subscribePendingTranslation } from '../services/liveChange';

/** The translation the live verse is switching to right now (null when none) */
export function usePendingTranslation(): string | null {
  return useSyncExternalStore(subscribePendingTranslation, getPendingTranslation);
}

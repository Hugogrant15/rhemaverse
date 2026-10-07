
import { useEffect } from 'react';
import { StudioState } from '../stores/studioStore';
import { fetchScripturePassage } from '../services/bibleService';

interface HotkeyOptions {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
  onSwitchTranslation?: (tr: string) => void;
}

const TRANSLATION_KEYS: Record<string, string> = {
  '1': 'KJV',
  '2': 'NIV',
  '3': 'AMP',
  '4': 'NLT',
  '5': 'MSG',
  '6': 'NKJV'
};

export function useBroadcastHotkeys({ state, updateState, onShowToast, onSwitchTranslation }: HotkeyOptions) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing inside an input field
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      // [Spacebar] -> Push to Live / Approve Staged Verse
      if (e.code === 'Space') {
        e.preventDefault();
        if (state.stagedVerse) {
          const staged = state.stagedVerse;
          updateState({
            activeVerse: staged,
            stagedVerse: null,
            isOnAir: true,
            isTextCleared: false,
            isBlackout: false
          });
          onShowToast?.(`⚡ APPROVED & PROJECTED: ${staged.book} ${staged.chapter}:${staged.verse} (${staged.translation})`);
        } else {
          updateState({ isOnAir: true, isTextCleared: false, isBlackout: false });
          onShowToast?.('⚡ PUSHED TO LIVE (Spacebar)');
        }
        return;
      }

      // [Escape] -> Emergency Blackout
      if (e.code === 'Escape') {
        e.preventDefault();
        updateState((prev) => ({ ...prev, isBlackout: !prev.isBlackout }));
        onShowToast?.('⬛ EMERGENCY BLACKOUT TOGGLED (Esc)');
        return;
      }

      // [L] or [l] -> Toggle Lower-Third (Bottom) vs Fullscreen
      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          displayMode: prev.displayMode === 'lower-third' ? 'full' : 'lower-third'
        }));
        onShowToast?.(`📺 DISPLAY MODE: ${state.displayMode === 'lower-third' ? 'FULL SLIDE' : 'BOTTOM STRAP (PASTOR VISIBLE)'} (L)`);
        return;
      }

      // [C] or [c] -> Clear Text (leave background alive)
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        updateState((prev) => ({ ...prev, isTextCleared: !prev.isTextCleared }));
        onShowToast?.('🧹 CLEAR TEXT TOGGLED (C)');
        return;
      }

      // [ArrowRight] -> Next Verse (fetches real scripture text)
      if (e.code === 'ArrowRight') {
        e.preventDefault();
        const v = state.activeVerse;
        if (!v || v.isSong || v.isAnnouncement) return;
        const targetVerse = v.verse + 1;
        fetchScripturePassage(v.book, v.chapter, targetVerse, v.translation).then((res) => {
          if (res.source === 'not_found' || !res.text) {
            onShowToast?.(`⚠️ No verse ${targetVerse} in ${v.book} ${v.chapter}`);
            return;
          }
          updateState({
            activeVerse: {
              ...v,
              id: `${v.book}-${v.chapter}-${targetVerse}-${v.translation}`.toLowerCase(),
              verse: targetVerse,
              text: res.text
            }
          });
          onShowToast?.(`▶ NEXT VERSE: ${v.book} ${v.chapter}:${targetVerse} (→)`);
        });
        return;
      }

      // [ArrowLeft] -> Previous Verse (fetches real scripture text)
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const v = state.activeVerse;
        if (!v || v.isSong || v.isAnnouncement || v.verse <= 1) return;
        const targetVerse = v.verse - 1;
        fetchScripturePassage(v.book, v.chapter, targetVerse, v.translation).then((res) => {
          if (res.source === 'not_found' || !res.text) {
            onShowToast?.(`⚠️ No verse ${targetVerse} in ${v.book} ${v.chapter}`);
            return;
          }
          updateState({
            activeVerse: {
              ...v,
              id: `${v.book}-${v.chapter}-${targetVerse}-${v.translation}`.toLowerCase(),
              verse: targetVerse,
              text: res.text
            }
          });
          onShowToast?.(`◀ PREV VERSE: ${v.book} ${v.chapter}:${targetVerse} (←)`);
        });
        return;
      }

      // Number keys [1] - [6] -> Hot-swap Translations & Live Verse Text
      if (TRANSLATION_KEYS[e.key]) {
        e.preventDefault();
        const tr = TRANSLATION_KEYS[e.key];
        if (onSwitchTranslation) {
          onSwitchTranslation(tr);
        } else {
          updateState({ selectedTranslation: tr });
          onShowToast?.(`📖 TRANSLATION SWAPPED TO ${tr} (${e.key})`);
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, updateState, onShowToast]);
}

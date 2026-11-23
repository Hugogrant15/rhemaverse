
import { useEffect } from 'react';
import { StudioState } from '../stores/studioStore';
import { fetchScripturePassage, translationToContinue, verseFromResult } from '../services/bibleService';
import { DEFAULT_ACTIVE_COVER } from '../data/sampleCovers';
import { TRANSLATION_HOTKEYS } from '../data/translations';
import { beginLiveChange, samePassage } from '../services/liveChange';

interface HotkeyOptions {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
  onSwitchTranslation?: (tr: string) => void;
}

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
            isBlackout: false,
            ...(staged.goLiveAs ? { displayMode: staged.goLiveAs } : {})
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

      // [B] or [b] -> Emergency cover: block the whole projector screen with the last-used flier
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        const willCover = !state.activeCover?.isOnAir;
        updateState((prev) => ({
          ...prev,
          activeCover: { ...(prev.activeCover || DEFAULT_ACTIVE_COVER), isOnAir: !prev.activeCover?.isOnAir }
        }));
        onShowToast?.(willCover ? '🛡️ COVER ON — projector screen blocked (B)' : '🛡️ COVER OFF (B)');
        return;
      }

      // [ArrowRight] / [ArrowLeft] -> Next / Previous Verse (fetches real scripture text)
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        e.preventDefault();
        const v = state.activeVerse;
        const delta = e.code === 'ArrowRight' ? 1 : -1;
        // Only Bible verses step (a Rhapsody reading or giving account isn't a chapter to step through)
        if (!v || v.isSong || v.isAnnouncement || v.isRhapsody || v.isGiving) return;
        if (v.verse + delta < 1) return;
        const targetVerse = v.verse + delta;
        const isLatest = beginLiveChange();
        // Keep the translation on screen (or the one asked for, if this verse was a KJV stand-in)
        fetchScripturePassage(v.book, v.chapter, targetVerse, translationToContinue(v)).then((res) => {
          if (!isLatest()) return; // a newer key press / change wins
          if (res.source === 'not_found' || !res.text) {
            onShowToast?.(`⚠️ No verse ${targetVerse} in ${v.book} ${v.chapter}`);
            return;
          }
          updateState((prev) => (samePassage(prev.activeVerse, v) ? { ...prev, activeVerse: { ...v, ...verseFromResult(res) } } : prev));
          onShowToast?.(
            delta > 0
              ? `▶ NEXT VERSE: ${v.book} ${v.chapter}:${targetVerse} (→)`
              : `◀ PREV VERSE: ${v.book} ${v.chapter}:${targetVerse} (←)`
          );
        });
        return;
      }

      // Number keys [1] - [9] -> Hot-swap Translations & Live Verse Text
      if (TRANSLATION_HOTKEYS[e.key]) {
        e.preventDefault();
        const tr = TRANSLATION_HOTKEYS[e.key];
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

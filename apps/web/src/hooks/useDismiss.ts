import { RefObject, useEffect } from 'react';

/**
 * Closes a pop-up menu when the operator clicks anywhere outside it.
 * (Not on Esc — Esc is the blackout hotkey and must keep working while a menu is open.)
 */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [ref, open, onClose]);
}

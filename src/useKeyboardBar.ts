import { useEffect, useState } from 'react';

export interface KeyboardBar {
  /** A points box in the entry form has focus, so the on-screen keyboard is (or is about to be) open. */
  active: boolean;
  /** Distance from the bottom of the layout viewport to the top of the keyboard, in px. */
  bottom: number;
}

/**
 * Tracks the on-screen keyboard so the سجّل button can float right above it.
 * Where the page shrinks for the keyboard (Android, the native apps) `bottom` stays 0;
 * where it doesn't (Safari on iPhone) the visual viewport gives the keyboard's height.
 */
export function useKeyboardBar(): KeyboardBar {
  const [state, setState] = useState<KeyboardBar>({ active: false, bottom: 0 });

  useEffect(() => {
    const vv = window.visualViewport;
    const update = () => {
      const el = document.activeElement as HTMLElement | null;
      const active = !!el && el.tagName === 'INPUT' && !!el.closest('.entry');
      const bottom = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
      setState((s) => (s.active === active && s.bottom === bottom ? s : { active, bottom }));
    };
    // focus moving between the two boxes fires focusout then focusin; wait a tick so the bar doesn't flicker
    const later = () => window.setTimeout(update, 0);

    document.addEventListener('focusin', update);
    document.addEventListener('focusout', later);
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    return () => {
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', later);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
    };
  }, []);

  return state;
}

/** Props that keep the input focused (and the keyboard open) when the floating button is tapped. */
export const keepFocus = {
  onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
  onPointerDown: (e: React.PointerEvent) => e.preventDefault(),
};

import { useEffect, type RefObject } from 'react';
import { holdScroll } from '@/services/smoothScroll';

/** Keyboard behaviour of a modal: focus moves in, stays in, and returns to where it was. Escape closes. */
export function useDialog(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const before = document.activeElement as HTMLElement | null;
    const items = () => [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, video[controls], [tabindex]:not([tabindex="-1"])')].filter((n) => n.getClientRects().length);
    (el.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0] ?? el).focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const list = items(), first = list[0], last = list.at(-1);
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden'; el.setAttribute('data-lenis-prevent', ''); holdScroll(true);
    return () => { document.removeEventListener('keydown', key); document.documentElement.style.overflow = overflow; holdScroll(false); before?.focus?.(); };
    // onClose must be stable (useCallback) or the dialog would refocus on each render.
  }, [ref, open, onClose]);
}

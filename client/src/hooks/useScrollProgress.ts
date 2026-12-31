import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef, type RefObject } from 'react';
import './useReveal';

/** 0 to 1 while `target` scrolls between `start` and `end`. A ref, so scrolling never re-renders React. */
export function useScrollProgress(target: RefObject<HTMLElement | null>, start = 'top top', end: string | (() => string) = 'bottom bottom', onChange?: (p: number) => void) {
  const progress = useRef(0), change = useRef(onChange);
  change.current = onChange;
  useGSAP(() => {
    const set = (s: ScrollTrigger) => { progress.current = s.progress; change.current?.(s.progress); };
    ScrollTrigger.create({ trigger: target.current, start, end, onUpdate: set, onRefresh: set });
  }, { scope: target });
  return progress;
}

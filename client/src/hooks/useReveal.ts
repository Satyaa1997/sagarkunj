import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { RefObject } from 'react';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Elements that already have an entrance. A page and a section inside it may both look for them, and two entrances on one element would leave it hidden. */
const claimed = new WeakSet<HTMLElement>();

/** Lays each element back in space and raises it to the surface while it scrolls into view. Only transform and opacity change. */
export const riseFromDepth = (els: HTMLElement[]) => els.forEach((el) => gsap.fromTo(el, { rotationX: -26, y: 90, z: -220, opacity: 0.2, transformPerspective: 1300, transformOrigin: '50% 0%' },
  { rotationX: 0, y: 0, z: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'clamp(top 104%)', end: 'clamp(top 62%)', scrub: 0.5 } }));

/**
 * Entrance motion for a section. Mark children with data-reveal ("lines", "up", "group", "image", "draw" or "depth").
 * Everything is visible by default, so the page reads normally without scripts or with reduced motion.
 */
export function useReveal(scope: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const mine: HTMLElement[] = [];
      const each = (kind: string, run: (el: HTMLElement, st: ScrollTrigger.Vars) => void) =>
        gsap.utils.toArray<HTMLElement>(`[data-reveal="${kind}"]`, scope.current).forEach((el) => {
          if (claimed.has(el)) return;
          claimed.add(el); mine.push(el);
          // Already scrolled past or on screen at load: leave it alone, a late animation would only blink.
          if (el.getBoundingClientRect().top < innerHeight * 0.6 && performance.now() < 3000 && scrollY < 10) return;
          run(el, { trigger: el, start: 'top 86%', once: true });
        });
      each('lines', (el, scrollTrigger) => gsap.from(el.querySelectorAll('.line > span'), { yPercent: 112, duration: 1.1, ease: 'power3.out', stagger: 0.1, scrollTrigger }));
      each('up', (el, scrollTrigger) => gsap.from(el, { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger }));
      each('group', (el, scrollTrigger) => gsap.from(el.children, { y: 28, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, scrollTrigger }));
      each('image', (el, scrollTrigger) => gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut', clearProps: 'clipPath', scrollTrigger }));
      each('draw', (el, scrollTrigger) => gsap.from(el.querySelectorAll('path, line, circle'), { strokeDashoffset: 1, duration: 2.2, ease: 'power2.inOut', stagger: 0.04, scrollTrigger }));
      // Children turn up out of the depth of the page, in step with scrolling.
      each('depth', (el) => riseFromDepth([...el.children] as HTMLElement[]));
      return () => mine.forEach((el) => claimed.delete(el));
    });
    return () => mm.revert();
  }, { scope, dependencies: deps, revertOnUpdate: true });
}

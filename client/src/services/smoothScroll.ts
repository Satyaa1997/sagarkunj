import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

let lenis: Lenis | null = null;

/** Turns the steps of a mouse wheel into one continuous movement. Touch, keyboard and scroll bar stay native. */
export function startSmoothScroll() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Fingers already scroll smoothly; the extra work would only cost phones battery.
  if (!matchMedia('(any-pointer: fine)').matches) return undefined;
  const own = (lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true }));
  own.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => own.raf(time * 1000);
  gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); own.destroy(); if (lenis === own) lenis = null; };
}
export function scrollToY(top: number, instant = false) {
  if (lenis) lenis.scrollTo(top, { immediate: instant, force: true, duration: 1.1 });
  else window.scrollTo({ top, behavior: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
/** Holds the page still while a dialog is open. */
export const holdScroll = (hold: boolean) => { if (hold) lenis?.stop(); else lenis?.start(); };

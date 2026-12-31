import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import '@/hooks/useReveal';

/** A statement whose words light up one after another while it is scrolled through. */
export function LitText({ text, className = 'statement' }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(ref.current!.querySelectorAll('span'), { opacity: 0.2 }, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: ref.current, start: 'top 78%', end: 'bottom 52%', scrub: 0.4 } });
    });
    return () => mm.revert();
  }, { scope: ref, dependencies: [text], revertOnUpdate: true });
  return <div className={className} ref={ref}>{text.split(/\n{2,}/).map((p, i) => <p key={i}>{p.split(/\s+/).map((word, n) => <span key={n}>{word} </span>)}</p>)}</div>;
}

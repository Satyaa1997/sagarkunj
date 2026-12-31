import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import '@/hooks/useReveal';
import { PHOTO_LABEL, Photo, type PhotoName } from '../ui/Photo';

export interface Panel { title: string; text: string; photo: PhotoName; alt: string }

/** Full-height panels that hold still while the next one slides over them. The covered one leans back into the page. */
export function StackedPanels({ panels, numbered = true }: { panels: Panel[]; numbered?: boolean }) {
  const ref = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const all = [...ref.current!.children] as HTMLElement[];
      all.forEach((li, i) => {
        gsap.fromTo(li.querySelector('img'), { yPercent: -7 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: li, start: 'top bottom', end: 'top top', scrub: true } });
        const next = all[i + 1], card = li.firstElementChild as HTMLElement;
        if (!next) return;
        gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true,
          // A panel that is fully covered need not be drawn.
          onLeave: () => { card.style.visibility = 'hidden'; }, onEnterBack: () => { card.style.visibility = ''; } } })
          .fromTo(card, { scale: 1, rotationX: 0, transformPerspective: 1600, transformOrigin: '50% 0%' }, { scale: 0.93, rotationX: 5 }, 0)
          .fromTo(li.querySelector('.panel-shade'), { opacity: 0 }, { opacity: 0.6 }, 0);
      });
      return () => all.forEach((li) => { (li.firstElementChild as HTMLElement).style.visibility = ''; });
    });
    return () => mm.revert();
  }, { scope: ref, dependencies: [panels.length], revertOnUpdate: true });
  return (
    <ol className="panels" ref={ref}>
      {panels.map((p, i) => (
        <li key={p.photo}>
          <article className="panel">
            <div className="wrap panel-in">
              <div className="panel-text">{numbered && <span className="panel-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>}<h3>{p.title}</h3><p>{p.text}</p></div>
              <figure className="arch"><Photo name={p.photo} alt={p.alt} sizes="(max-width: 1023px) 92vw, 44vw" /><figcaption>{PHOTO_LABEL}</figcaption></figure>
            </div>
            <i className="panel-shade" aria-hidden="true" />
          </article>
        </li>
      ))}
    </ol>
  );
}

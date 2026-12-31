import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { LitText } from '../motion/LitText';
import { ButtonLink, Eyebrow, Heading } from '../ui';
import { PHOTO_LABEL, Photo } from '../ui/Photo';

/** Slides over the hero. The statement lights up word by word between two pictures that drift at their own speed. */
export function BrandIntro({ t }: { t: (k: string) => string }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 768px)', () => {
      gsap.utils.toArray<HTMLElement>('figure', ref.current).forEach((f, i) => gsap.fromTo(f, { y: i ? 70 : 130 }, { y: i ? -50 : -90, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } }));
    });
    return () => mm.revert();
  }, { scope: ref });
  return (
    <section className="intro ivory" ref={ref} id="welcome" aria-labelledby="intro-title">
      <div className="wrap intro-in">
        <div className="intro-head"><Eyebrow>{t('intro.eyebrow')}</Eyebrow><Heading id="intro-title" className="h-page" text={t('intro.heading')} /></div>
        <figure className="arch intro-tall"><Photo name="river-pavilion" alt="A red sandstone pavilion at the end of a bridge over a lake in Lucknow" sizes="(max-width: 767px) 80vw, 34vw" /><figcaption>{PHOTO_LABEL}</figcaption></figure>
        <LitText text={t('intro.description')} />
        <figure className="intro-wide"><Photo name="drawing-hands" alt="Hands drawing a plan with a pencil and a wooden ruler" sizes="(max-width: 767px) 92vw, 40vw" /><figcaption>{PHOTO_LABEL}</figcaption></figure>
        <div className="intro-cta"><ButtonLink to="/about" variant="navy">{t('intro.cta')}</ButtonLink></div>
      </div>
    </section>
  );
}

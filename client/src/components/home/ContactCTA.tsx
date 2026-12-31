import { useRef } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { ButtonLink, Heading } from '../ui';
import { PHOTO_LABEL, Photo } from '../ui/Photo';

/** An arched picture rises under the invitation while outlined lettering drifts past behind it. */
export function ContactCTA({ heading, text, button }: { heading: string; text: string; button: string }) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, 'top bottom', 'bottom bottom', (p) => ref.current?.style.setProperty('--p', p.toFixed(4)));
  useReveal(ref);
  return (
    <section className="cta navy" ref={ref} aria-labelledby="cta-title">
      <i className="cta-dawn" aria-hidden="true" />
      <div className="wrap cta-in"><Heading id="cta-title" text={heading} className="h-page" /><p className="lead" data-reveal="up">{text}</p><ButtonLink to="/contact">{button}</ButtonLink></div>
      <div className="cta-scene">
        <p className="cta-drift" aria-hidden="true">Beyond Spaces. Towards Tomorrow.</p>
        <figure className="arch"><Photo name="balconies" alt="Balconies of an apartment building catching the last light of a pink evening sky" sizes="(max-width: 767px) 76vw, 460px" /><figcaption>{PHOTO_LABEL}</figcaption></figure>
      </div>
    </section>
  );
}

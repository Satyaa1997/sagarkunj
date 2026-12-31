import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useCallback, useRef } from 'react';
import { ContactForm } from '@/components/contact/ContactForm';
import { ContactInfo } from '@/components/contact/ContactInfo';
import { EmailLink, PhoneLink, WhatsAppLink } from '@/components/contact/links';
import { LocationMap } from '@/components/contact/LocationMap';
import { FrameSequence } from '@/components/motion/FrameSequence';
import { Seo } from '@/components/layout/Seo';
import { ConceptLabel, Eyebrow, Heading } from '@/components/ui';
import { useReveal } from '@/hooks/useReveal';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { usePageContent, useSettings } from '@/hooks/useSite';

export default function Contact() {
  const { t, seo } = usePageContent('contact'), s = useSettings(), ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  // The visitor walks up to the building once by itself; scrolling goes the rest of the way.
  const hero = useRef<HTMLElement>(null), scroll = useScrollProgress(hero, 'top top', 'bottom top'), evening = useRef({ p: 0 });
  useGSAP(() => { gsap.to(evening.current, { p: 1, delay: 1.2, duration: 5, ease: 'sine.inOut' }); });
  const room = useRef<HTMLElement>(null), roomProgress = useScrollProgress(room, 'top 90%', 'bottom 10%');
  const frameAt = useCallback((p: number) => evening.current.p * 0.55 + p * 0.45, []);
  return (
    <div ref={ref}>
      <Seo {...seo} />
      <section className="contact-hero navy" ref={hero} aria-labelledby="contact-title">
        <FrameSequence name="arrival" fit="cover" blend until={0.3} progress={scroll} map={frameAt} still="arrival" eager alt="Architectural concept: walking up to a glass and timber building in the evening, with its lights on" />
        <div className="wrap"><Eyebrow>{t('hero.eyebrow')}</Eyebrow><Heading as="h1" id="contact-title" className="h-page" text={t('hero.heading')} /><p className="lead">{t('hero.description')}</p><ConceptLabel>Architectural Concept</ConceptLabel></div>
      </section>
      <section className="contact ivory" aria-label="Contact and enquiry">
        <div className="wrap contact-in">
          <div className="contact-info"><Heading text={t('info.heading')} /><ContactInfo /><figure className="arch contact-walk" ref={room}><FrameSequence name="arrival" from={0.48} until={0.74} fit="cover" blend progress={roomProgress} still="reception" alt="Architectural concept: walking through the entrance into a reception with timber walls" /><figcaption>Architectural Concept</figcaption></figure></div>
          <div className="contact-form"><Heading text={t('form.heading')} className="h-sub" /><ContactForm button={t('form.button')} /></div>
        </div>
      </section>
      <LocationMap />
      {(s.contactNumber || s.whatsappNumber || s.email) && (
        <section className="quick-band navy" aria-label="Quick contact"><div className="wrap">
          {s.contactNumber && <PhoneLink s={s} className="btn btn-line"><span>Call us</span></PhoneLink>}{s.whatsappNumber && <WhatsAppLink s={s} className="btn btn-line"><span>WhatsApp us</span></WhatsAppLink>}{s.email && <EmailLink s={s} className="btn btn-line"><span>Email us</span></EmailLink>}
        </div></section>
      )}
    </div>
  );
}

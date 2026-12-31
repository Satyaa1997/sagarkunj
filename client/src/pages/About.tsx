import { useRef } from 'react';
import { ContactCTA } from '@/components/home/ContactCTA';
import { SplitOpen } from '@/components/motion/SplitOpen';
import { StackedPanels } from '@/components/motion/StackedPanels';
import { Seo } from '@/components/layout/Seo';
import { SceneFrame } from '@/components/three/SceneFrame';
import { Eyebrow, Heading, Paragraphs } from '@/components/ui';
import { Photo } from '@/components/ui/Photo';
import { ValueIcon } from '@/components/ui/ValueIcon';
import { useReveal } from '@/hooks/useReveal';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { usePageContent } from '@/hooks/useSite';

export default function About() {
  const { t, seo } = usePageContent('about');
  const page = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null);
  const heroProgress = useScrollProgress(hero, 'top top', 'bottom top');
  useReveal(page);
  return (
    <div ref={page}>
      <Seo {...seo} />
      <section className="about-hero navy" ref={hero} aria-labelledby="about-title">
        <SceneFrame scene="pillar" progress={heroProgress} still="pillar" eager transparent alt="" />
        <div className="wrap about-hero-copy"><Eyebrow>{t('hero.eyebrow')}</Eyebrow><Heading as="h1" id="about-title" className="h-page" text={t('hero.heading')} /><p className="lead">{t('hero.description')}</p></div>
      </section>

      <section className="company ivory" aria-labelledby="company-title">
        <div className="wrap company-in">
          <div className="company-pictures">
            <figure className="arch"><Photo name="rumi-darwaza" alt="The Rumi Darwaza gateway in Lucknow under a blue sky" sizes="(max-width: 900px) 92vw, 38vw" /><figcaption>Rumi Darwaza, Lucknow</figcaption></figure>
          </div>
          <div className="company-copy"><Heading id="company-title" className="h-page" text={t('company.heading')} /><Paragraphs text={t('company.description')} /></div>
        </div>
      </section>

      <SplitOpen id="philosophy-title" heading={t('philosophy.heading')} text={t('philosophy.description')} alt="Architectural concept: walking from the reception through a timber hall into a boardroom" />

      <section className="purpose navy" aria-label="Vision and mission">
        <h2 className="sr-only">Vision and mission</h2>
        <StackedPanels numbered={false} panels={[
          { title: t('vision.heading'), text: t('vision.description'), photo: 'crane-dawn', alt: 'A tower crane above rooftops at dawn' },
          { title: t('mission.heading'), text: t('mission.description'), photo: 'plan-tools', alt: 'A floor plan with pencils, a scale and drawing tools on it' },
        ]} />
      </section>

      <section className="values ivory" aria-labelledby="values-title">
        <div className="wrap values-in"><Heading id="values-title" className="h-page" text={t('values.heading')} />
          <ul data-reveal="depth">{[1, 2, 3, 4, 5, 6].map((n) => <li key={n}><ValueIcon index={n - 1} /><h3>{t(`values.value${n}.title`)}</h3><p>{t(`values.value${n}.text`)}</p></li>)}</ul>
        </div>
      </section>
      <ContactCTA heading={t('closing.heading')} text={t('closing.description')} button={t('closing.button')} />
    </div>
  );
}

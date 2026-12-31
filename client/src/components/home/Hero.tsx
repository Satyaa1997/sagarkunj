import { useRef, useState } from 'react';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { FrameSequence } from '../motion/FrameSequence';
import { ButtonLink, ConceptLabel, Eyebrow, Heading } from '../ui';

type T = (key: string) => string;
const STARTS = [0.24, 0.48, 0.76];

const ALT = 'Architectural concept: a glass and timber building at dusk, with a lit double-height lobby behind a golden entrance';

/** A walk from the street through the entrance, lobby and studio into the boardroom. Each stop has its own words. */
export function Hero({ t }: { t: T }) {
  const ref = useRef<HTMLElement>(null), [stop, setStop] = useState(0);
  const progress = useScrollProgress(ref, 'top top', () => `+=${Math.max(1, (ref.current?.offsetHeight ?? 0) - innerHeight * 2)}`, (p) => {
    ref.current?.style.setProperty('--walk', p.toFixed(4));
    setStop(STARTS.filter((s) => p >= s).length);
  });
  // The introduction slides over the last screen of the hero, which steps back a little.
  useScrollProgress(ref, 'bottom 200%', 'bottom 100%', (p) => ref.current?.style.setProperty('--cover', p.toFixed(4)));
  const actions = <div className="actions"><a className="btn btn-gold" href="#welcome"><span>{t('hero.primaryCta')}</span></a><ButtonLink to="/contact" variant="line">{t('hero.secondaryCta')}</ButtonLink></div>;
  return (
    <section className="hero" ref={ref} aria-labelledby="hero-title">
      <div className="hero-stick">
        <FrameSequence name="arrival" fit="cover" blend progress={progress} still="arrival" eager alt={ALT} />
        <div className="wrap hero-copy">
          <div className="hero-stop" data-on={stop === 0} inert={stop !== 0}>
            <Eyebrow>{t('hero.eyebrow')}</Eyebrow>
            <Heading as="h1" id="hero-title" className="h-hero" text={t('hero.heading')} />
            <p className="lead">{t('hero.description')}</p>
            {actions}
          </div>
          {[1, 2, 3].map((n) => (
            <div className="hero-stop hero-next" data-on={stop === n} inert={stop !== n} key={n}>
              <Eyebrow>{t(`hero.stop${n}.eyebrow`)}</Eyebrow>
              <h2 className="h-hero"><Accent text={t(`hero.stop${n}.heading`)} /></h2>
              <p className="lead">{t(`hero.stop${n}.text`)}</p>
              {n === 3 && actions}
            </div>
          ))}
        </div>
        <div className="wrap hero-foot">
          <a href="#welcome" className="walk"><span>Scroll to walk</span><i aria-hidden="true" /><span aria-hidden="true">{stop + 1} / 4</span></a>
          <ConceptLabel>Architectural Concept</ConceptLabel>
        </div>
      </div>
    </section>
  );
}

/** The last word in gold. */
function Accent({ text }: { text: string }) {
  const cut = text.trim().lastIndexOf(' ') + 1;
  return <>{text.slice(0, cut)}<em>{text.slice(cut)}</em></>;
}

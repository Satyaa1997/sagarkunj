import { useRef } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { StackedPanels } from '../motion/StackedPanels';
import { Eyebrow, Heading } from '../ui';
import type { PhotoName } from '../ui/Photo';

/** The picture for each principle, in the order of the texts. */
const PICTURES: [PhotoName, string][] = [
  ['plan-tools', 'A floor plan with pencils, a scale and drawing tools on it'],
  ['facade-lines', 'Angled balconies crossing the front of a modern building'],
  ['timber-house', 'A house with a carved timber upper floor above a stone wall'],
  ['crane-dawn', 'A tower crane above rooftops at dawn'],
  ['daylight-room', 'A bright living room with a tall window and a stone fireplace'],
];

export function OurApproach({ t }: { t: (k: string) => string }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  return (
    <section className="approach navy" ref={ref} aria-labelledby="approach-title">
      <div className="wrap approach-head"><div><Eyebrow>{t('approach.eyebrow')}</Eyebrow><Heading id="approach-title" className="h-page" text={t('approach.heading')} /></div><p className="lead" data-reveal="up">{t('approach.description')}</p></div>
      <StackedPanels panels={PICTURES.map(([photo, alt], i) => ({ photo, alt, title: t(`approach.principle${i + 1}.title`), text: t(`approach.principle${i + 1}.text`) }))} />
    </section>
  );
}

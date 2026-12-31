import { useRef, useState } from 'react';
import { HALL_PICTURES } from '@/config/hall';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { FrameSequence } from '../motion/FrameSequence';
import { ConceptLabel, Eyebrow, Heading } from '../ui';
import { PHOTO_LABEL } from '../ui/Photo';

/** The share of the scroll during which the page title stands in the entrance of the hall. */
const INTRO = 0.13;
const nearest = (p: number) => (p < INTRO ? -1 : HALL_PICTURES.reduce((best, x, i) => (Math.abs(x.p - p) < Math.abs(HALL_PICTURES[best]!.p - p) ? i : best), 0));

/** Scrolling walks through a hall with pictures on its walls. The frames come from our own 3D scene (components/three/hall.ts). */
export function GalleryHall({ eyebrow, heading, text, onOpen }: { eyebrow: string; heading: string; text: string; onOpen: (photo: string) => void }) {
  const ref = useRef<HTMLElement>(null), [at, setAt] = useState(-1);
  const progress = useScrollProgress(ref, 'top top', 'bottom bottom', (p) => { ref.current?.style.setProperty('--p', p.toFixed(4)); setAt(nearest(p)); });
  const picture = HALL_PICTURES[at];
  return (
    <section className="hall navy" ref={ref} aria-labelledby="gallery-title">
      <div className="hall-stick">
        <FrameSequence name="hall" fit="cover" blend progress={progress} still="gallery-hall" eager alt="Architectural concept: a gallery hall with navy walls, timber ceiling and framed photographs on both sides" />
        <div className="wrap hall-copy">
          <div className="hall-title" data-on={at < 0}><Eyebrow>{eyebrow}</Eyebrow><Heading as="h1" id="gallery-title" className="h-page" text={heading} /><p className="lead">{text}</p></div>
          <div className="hall-caption" data-on={at >= 0} inert={at < 0}>
            {picture && <p key={picture.photo}><b>{picture.title}</b><span>{PHOTO_LABEL}</span></p>}
            <button type="button" className="btn btn-line" onClick={() => picture && onOpen(picture.photo)}>View picture</button>
          </div>
        </div>
        <i className="hall-line" aria-hidden="true" />
        <div className="wrap hall-foot"><ConceptLabel>Architectural Concept</ConceptLabel></div>
      </div>
    </section>
  );
}

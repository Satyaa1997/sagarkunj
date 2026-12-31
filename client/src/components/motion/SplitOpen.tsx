import { useRef } from 'react';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { PHOTO_LABEL, Photo, type PhotoName } from '../ui/Photo';
import { FrameSequence } from './FrameSequence';

const ease = (x: number) => x * x * (3 - 2 * x), part = (p: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))));

/** The heading parts at its line break, or near its middle. */
function halves(text: string): [string, string] {
  if (text.includes('\n')) { const [a = '', ...rest] = text.split('\n'); return [a, rest.join(' ')]; }
  const words = text.split(' '), cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
}

/** The walk begins when the window is on screen. */
const walk = (p: number) => part(p, 0.2, 1);

/** Two halves of a heading move apart while the picture between them opens to the full screen. */
export function SplitOpen({ id, heading, text, photo, alt }: { id: string; heading: string; text: string; /** Without a photograph, the picture is a walk through our 3D building. */ photo?: PhotoName; alt: string }) {
  const ref = useRef<HTMLElement>(null), [first, second] = halves(heading);
  const progress = useScrollProgress(ref, 'top bottom', 'bottom bottom', (p) => { const s = ref.current?.style; s?.setProperty('--open', part(p, 0.32, 0.76).toFixed(4)); s?.setProperty('--say', part(p, 0.72, 0.88).toFixed(4)); });
  return (
    <section className="split" data-walk={!photo || undefined} ref={ref} aria-labelledby={id}>
      <div className="split-stick">
        <div className="split-window">{photo ? <Photo name={photo} alt={alt} /> : <FrameSequence name="arrival" from={0.5} progress={progress} map={walk} fit="cover" blend still="work-hall" alt={alt} />}</div>
        <h2 id={id} className="split-words"><span>{first} </span><span>{second}</span></h2>
        <div className="wrap split-foot"><div>{text.split(/\n{2,}/).map((p) => <p key={p}>{p}</p>)}</div><p className="concept">{photo ? PHOTO_LABEL : 'Architectural Concept'}</p></div>
      </div>
    </section>
  );
}

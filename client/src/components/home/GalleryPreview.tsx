import { useGSAP } from '@gsap/react';
import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useReveal } from '@/hooks/useReveal';
import { fetchGallery, mediaSrc } from '@/services/api';
import { scrollToY } from '@/services/smoothScroll';
import { mediaLabel } from '@/utils/media';
import { ButtonLink, Eyebrow, Heading } from '../ui';

/** On large screens, scrolling down moves the pictures sideways while the section is held. Elsewhere it is a rail to swipe. */
export function GalleryPreview({ t }: { t: (k: string) => string }) {
  const ref = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null), rail = useRef<HTMLUListElement>(null), slide = useRef<ScrollTrigger | null>(null);
  const { data } = useQuery({ queryKey: ['gallery', 'featured'], queryFn: () => fetchGallery({ featured: true, limit: 8 }), staleTime: 60_000, retry: 1 });
  const items = data?.items ?? [];
  useReveal(ref);
  useGSAP(() => {
    if (!items.length) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)', () => {
      const section = ref.current!, row = track.current!, far = () => Math.max(0, row.scrollWidth - innerWidth);
      const fit = () => { section.style.height = `${innerHeight + far()}px`; };
      section.dataset.slide = 'true'; rail.current!.scrollLeft = 0; fit(); ScrollTrigger.addEventListener('refreshInit', fit);
      const move = gsap.to(row, { x: () => -far(), ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
      slide.current = move.scrollTrigger ?? null;
      gsap.utils.toArray<HTMLElement>('img', row).forEach((img) => gsap.fromTo(img, { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: img.closest('li'), containerAnimation: move, start: 'left right', end: 'right left', scrub: true } }));
      // Each picture turns towards the middle of the screen as it passes.
      gsap.utils.toArray<HTMLElement>('.rail-pic', row).forEach((a) => gsap.fromTo(a, { rotationY: -16, transformPerspective: 1400 }, { rotationY: 16, ease: 'none', scrollTrigger: { trigger: a.closest('li'), containerAnimation: move, start: 'left right', end: 'right left', scrub: true } }));
      // The section became taller, so everything after it has moved.
      ScrollTrigger.sort(); ScrollTrigger.refresh();
      return () => { ScrollTrigger.removeEventListener('refreshInit', fit); slide.current = null; delete section.dataset.slide; section.style.height = ''; };
    });
    return () => mm.revert();
  }, { scope: ref, dependencies: [items.length], revertOnUpdate: true });
  const move = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  /** Brings a picture reached with the keyboard into view. */
  const reveal = (el: HTMLElement) => {
    const st = slide.current, li = el.closest('li'), row = track.current;
    if (!st || !li || !row || !el.matches(':focus-visible')) return;
    row.parentElement!.scrollLeft = rail.current!.scrollLeft = 0;
    scrollToY(st.start + Math.min(st.end - st.start, Math.max(0, li.offsetLeft - (innerWidth - li.offsetWidth) / 2)));
  };
  return (
    <section className="preview ivory" ref={ref} aria-labelledby="preview-title">
      <div className="preview-stick">
        <div className="preview-track" ref={track}>
          <div className="preview-head"><Eyebrow>{t('gallery.eyebrow')}</Eyebrow><Heading id="preview-title" className="h-page" text={t('gallery.heading')} /><p className="body" data-reveal="up">{t('gallery.description')}</p></div>
          {items.length > 0 && (
            <ul className="rail" ref={rail} aria-label="Selected visuals">
              {items.map((g) => (
                <li key={g._id} style={{ aspectRatio: Math.min(1.25, Math.max(0.72, (g.width ?? 4) / (g.height ?? 3))) }}>
                  <Link to={`/gallery?item=${g._id}`} onFocus={(e) => reveal(e.currentTarget)}>
                    <span className="rail-pic"><img src={mediaSrc(g.thumbnailUrl || g.mediaUrl)} alt={g.altText} loading="lazy" decoding="async" /></span>
                    <span className="rail-cap"><b>{g.title}</b><span>{mediaLabel(g)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {items.length > 0 && (
            <div className="rail-nav">
              <button type="button" onClick={() => move(-1)} aria-label="Scroll back"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M24 6H2M7 1L2 6l5 5" /></svg></button>
              <button type="button" onClick={() => move(1)} aria-label="Scroll forward"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M0 6h22M17 1l5 5-5 5" /></svg></button>
            </div>
          )}
          <div className="preview-end"><ButtonLink to="/gallery" variant="navy">{t('gallery.cta')}</ButtonLink></div>
        </div>
      </div>
    </section>
  );
}

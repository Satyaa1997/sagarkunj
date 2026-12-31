import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { riseFromDepth } from '@/hooks/useReveal';
import { mediaSrc } from '@/services/api';
import type { GalleryItem } from '@/types';
import { mediaLabel } from '@/utils/media';

/** Column widths out of twelve, row after row. The last row is always filled. */
function spans(count: number) {
  const rows = [[7, 5], [4, 4, 4], [5, 7], [12]], out: number[] = [];
  for (let r = 0; out.length < count; r++) { const left = count - out.length, row = rows[r % rows.length]!; out.push(...(row.length <= left ? row : left === 1 ? [12] : [7, 5])); }
  return out;
}

export function GalleryGrid({ items, onOpen }: { items: GalleryItem[]; onOpen: (index: number) => void }) {
  const list = useRef<HTMLUListElement>(null), widths = spans(items.length);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    // Tiles already on screen stay as they are.
    mm.add('(prefers-reduced-motion: no-preference)', () => riseFromDepth(([...list.current!.children] as HTMLElement[]).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.8)));
    return () => mm.revert();
  }, { scope: list, dependencies: [items.length], revertOnUpdate: true });
  return (
    <ul className="masonry" ref={list}>
      {items.map((g, i) => {
        const src = mediaSrc(g.thumbnailUrl || (g.mediaType === 'image' ? g.mediaUrl : ''));
        return (
          <li key={g._id} data-span={widths[i]}>
            <button type="button" onClick={() => onOpen(i)} aria-label={`Open ${g.title}${g.mediaType === 'video' ? ', video' : ''}`}>
              <span className="tile">{src ? <img src={src} alt={g.altText} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" /> : <video src={mediaSrc(g.mediaUrl)} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" />}
                {g.mediaType === 'video' && <span className="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor" /></svg></span>}</span>
              <span className="tile-cap"><b>{g.title}</b><span>{mediaLabel(g)}</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { mediaSrc } from '@/services/api';
import type { GalleryItem } from '@/types';
import { mediaLabel } from '@/utils/media';
import { useDialog } from '../ui/useDialog';

interface Props { items: GalleryItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }
export function Lightbox({ items, index, onIndex, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null), touch = useRef<number | null>(null), item = items[index];
  useDialog(ref, true, onClose);
  const go = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === 'VIDEO') return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [go]);
  if (!item) return null;
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} ref={ref}
      onTouchStart={(e) => { touch.current = e.touches.length === 1 ? e.touches[0]!.clientX : null; }}
      onTouchEnd={(e) => { if (touch.current === null) return; const d = e.changedTouches[0]!.clientX - touch.current; touch.current = null; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }}>
      <button type="button" className="lb-close" onClick={onClose} aria-label="Close" data-autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" /></svg></button>
      <div className="lb-stage" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={item._id} className="lb-media" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {item.mediaType === 'video' ? <video src={mediaSrc(item.mediaUrl)} poster={item.thumbnailUrl ? mediaSrc(item.thumbnailUrl) : undefined} controls playsInline aria-label={item.altText} /> : <img src={mediaSrc(item.mediaUrl)} alt={item.altText} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="lb-bar">
        <div aria-live="polite"><p className="lb-title">{item.title}</p><p>{item.isConceptual && <span className="lb-tag">{mediaLabel(item)}. </span>}{item.description}</p></div>
        {items.length > 1 && <div className="lb-nav"><button type="button" onClick={() => go(-1)} aria-label="Previous"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M24 6H2M7 1L2 6l5 5" /></svg></button><span>{index + 1} / {items.length}</span><button type="button" onClick={() => go(1)} aria-label="Next"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M0 6h22M17 1l5 5-5 5" /></svg></button></div>}
      </div>
    </div>, document.body);
}

import { useEffect, useRef, useState, type RefObject } from 'react';
import { SEQUENCES, type SequenceName } from '@/config/sequences';
import { useReducedMotion } from '@/hooks/useSite';
import { WebGLFallback } from '../three/WebGLFallback';

interface Props { name: SequenceName; progress: RefObject<number>; still: string; alt: string; fit?: 'contain' | 'cover'; /** Turns scroll progress into sequence progress. */ map?: (p: number) => number; eager?: boolean; /** Fades between neighbouring pictures while moving, for large camera moves. */ blend?: boolean; /** Plays, and loads, only this part of the pictures: 0 is the first, 1 the last. */ from?: number; until?: number }

/** Coarse frames first, so any scroll position has a picture near it almost at once. */
function loadOrder(count: number, from: number) {
  const order: number[] = [from], seen = new Set(order);
  for (const step of [12, 6, 3, 1]) for (let i = 0; i < count; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  return order;
}

/** Plays pictures rendered from our own 3D scenes in step with scrolling. Only a few decoded frames are kept in memory. */
export function FrameSequence({ name, progress, still, alt, fit = 'contain', map, eager, blend, from = 0, until = 1 }: Props) {
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), convert = useRef(map), reduced = useReducedMotion();
  convert.current = map;
  const [on, setOn] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => {
    const saves = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setOn(!reduced && !saves && 'createImageBitmap' in window && new URLSearchParams(location.search).get('3d') !== 'off');
  }, [reduced]);

  useEffect(() => {
    const el = host.current, view = canvas.current, ctx = view?.getContext('2d');
    if (!on || !el || !view || !ctx) return;
    const { frames: wide, small, tall } = SEQUENCES[name], phone = innerWidth < 768, upright = tall > 0 && innerHeight > innerWidth, folder = upright ? `${name}-tall` : name, all = (upright ? tall : wide) - 1, skip = Math.round(all * from), frames = Math.max(2, Math.round(all * until) - skip + 1);
    const url = (i: number) => `/images/sequences/${folder}/${small && phone ? 's' : ''}${String(i + skip).padStart(3, '0')}.webp`;
    const blobs: (Blob | undefined)[] = [], bitmaps = new Map<number, ImageBitmap>(), busy = new Set<number>(), stop = new AbortController();
    let raf = 0, visible = false, started = false, current = -1, shown = -1, mixed = 0, last = 0, dirty = true, live = true;
    const target = () => { const p = Math.min(1, Math.max(0, progress.current ?? 0)); return (convert.current?.(p) ?? p) * (frames - 1); };

    const load = () => {
      if (started) return;
      started = true;
      const queue = loadOrder(frames, Math.round(target()));
      const worker = async () => { for (let i = queue.shift(); i !== undefined && live; i = queue.shift()) { try { const r = await fetch(url(i), { signal: stop.signal }); if (r.ok) blobs[i] = await r.blob(); } catch { /* A missing frame is bridged by its neighbours. */ } } };
      for (let n = 0; n < 5; n++) void worker();
    };
    const decode = (i: number) => {
      const blob = blobs[i];
      if (!blob || bitmaps.has(i) || busy.has(i) || busy.size > 3) return;
      busy.add(i);
      createImageBitmap(blob).then((b) => { if (live) bitmaps.set(i, b); else b.close(); }).catch(() => { blobs[i] = undefined; }).finally(() => busy.delete(i));
    };
    const nearest = (at: number, has: (i: number) => boolean) => { for (let d = 0; d < frames; d++) { if (has(at - d)) return at - d; if (has(at + d)) return at + d; } return -1; };
    const draw = (now: number) => {
      raf = visible ? requestAnimationFrame(draw) : 0;
      const goal = blend ? Math.round(target()) : target(), k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * 14); last = now;
      const before = current; current = current < 0 ? goal : current + (goal - current) * k;
      if (Math.abs(goal - current) < 0.02) current = goal;
      const at = blend ? Math.floor(current) : Math.round(current), mix = current - at, way = goal >= before ? 1 : -1;
      const first = nearest(at, (i) => Boolean(blobs[i])); if (first >= 0) decode(first);
      for (const d of [1, 2, 3]) decode(at + d * way);
      const use = nearest(at, (i) => bitmaps.has(i));
      // The next picture lies over this one, as strongly as the position is close to it. At rest only one picture shows.
      const next = blend && use === at && mix > 0 ? bitmaps.get(at + 1) : undefined, weight = next ? mix : 0;
      if (use < 0 || (use === shown && weight === mixed && !dirty)) return;
      const b = bitmaps.get(use)!, s = (fit === 'cover' ? Math.max : Math.min)(view.width / b.width, view.height / b.height), dw = b.width * s, dh = b.height * s;
      ctx.clearRect(0, 0, view.width, view.height); ctx.drawImage(b, (view.width - dw) / 2, (view.height - dh) / 2, dw, dh);
      if (next) { ctx.globalAlpha = weight; ctx.drawImage(next, (view.width - dw) / 2, (view.height - dh) / 2, dw, dh); ctx.globalAlpha = 1; }
      shown = use; mixed = weight; dirty = false; setReady(true);
      for (const [i, old] of bitmaps) if (Math.abs(i - at) > 7 && i !== use) { old.close(); bitmaps.delete(i); }
    };
    const size = new ResizeObserver(() => { const r = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(el.clientWidth * r), h = Math.round(el.clientHeight * r); if (w !== view.width || h !== view.height) { view.width = w; view.height = h; dirty = true; } });
    const near = new IntersectionObserver(([e]) => { if (e!.isIntersecting) load(); }, { rootMargin: '250% 0px' });
    const seen = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }, { rootMargin: '20% 0px' });
    size.observe(el); near.observe(el); seen.observe(el);
    return () => { live = false; stop.abort(); cancelAnimationFrame(raf); size.disconnect(); near.disconnect(); seen.disconnect(); bitmaps.forEach((b) => b.close()); setReady(false); };
  }, [on, name, fit, progress, blend, from, until]);

  return (
    <div ref={host} className="scene" data-scene={name} data-state={ready ? 'ready' : 'still'}>
      <WebGLFallback name={still} alt={alt} eager={eager} />
      {on && <canvas ref={canvas} className="scene-frames" aria-hidden="true" style={{ opacity: ready ? 1 : 0 }} />}
    </div>
  );
}

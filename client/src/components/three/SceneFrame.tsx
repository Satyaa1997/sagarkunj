import { Suspense, lazy, useEffect, useRef, useState, type RefObject } from 'react';
import { useSceneMode } from '@/hooks/useSceneMode';
import type { Layer } from '@/config/models';
import { SceneBoundary, WebGLFallback } from './WebGLFallback';

const SceneCanvas = lazy(() => import('./SceneCanvas'));
export type SceneName = 'hero' | 'arrival' | 'hall' | 'columns' | 'garden' | 'place' | 'experience' | 'blueprint' | 'exploded' | 'pillar' | 'towers' | 'floating';
export interface SceneProps { progress: RefObject<number>; high: boolean; active?: Layer | null; onSelect?: (l: Layer) => void; images?: string[] }

interface Props extends Omit<SceneProps, 'high' | 'progress'> {
  scene: SceneName; progress?: RefObject<number>; still: string; alt: string; eager?: boolean; className?: string; transparent?: boolean;
}

/** Hosts one scene. It mounts shortly before it scrolls into view, pauses off screen, and frees the GPU when far away. */
export function SceneFrame({ scene, progress, still, alt, eager, className = '', transparent, ...rest }: Props) {
  const mode = useSceneMode();
  const host = useRef<HTMLDivElement>(null);
  const zero = useRef(0);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || mode === 'off') return;
    const a = new IntersectionObserver(([e]) => { setNear(e!.isIntersecting); if (!e!.isIntersecting) setReady(false); }, { rootMargin: '70% 0px' });
    const b = new IntersectionObserver(([e]) => setVisible(e!.isIntersecting));
    // The hero waits for the first paint, so its heading and still image are never held up by 3D work.
    const start = () => { a.observe(el); b.observe(el); };
    const timer = window.setTimeout(start, eager ? 350 : 0);
    return () => { clearTimeout(timer); a.disconnect(); b.disconnect(); };
  }, [mode, eager]);

  const live = mode !== 'off' && near && !failed;
  return (
    <div ref={host} className={`scene ${className}`} data-scene={scene} data-state={live ? (ready ? 'ready' : 'loading') : 'still'}>
      <WebGLFallback name={still} alt={alt} eager={eager} />
      {live && (
        <div className="scene-live" style={{ opacity: ready ? 1 : 0 }} aria-hidden="true">
          <SceneBoundary onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <SceneCanvas scene={scene} high={mode === 'high'} running={visible} transparent={transparent} progress={progress ?? zero}
                onReady={() => setReady(true)} onLost={() => setFailed(true)} {...rest} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}

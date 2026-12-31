import { useEffect, useMemo, useState } from 'react';
import { CameraController, type Shot } from '@/components/three/CameraController';
import { DUSK_PATH, HERO_PATH } from '@/components/three/ArchitecturalHero';
import { useResidence } from '@/components/three/ModelLoader';
import SceneCanvas from '@/components/three/SceneCanvas';
import type { Layer } from '@/config/models';
import type { SceneName } from '@/components/three/SceneFrame';
import { SceneLighting } from '@/components/three/SceneLighting';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/** Development only: renders the stills and gallery studies. See scripts/capture.mjs. */
const SHOTS: Record<string, { shot: Shot; fov: number; dusk?: boolean }> = {
  entrance: { shot: HERO_PATH[0]!, fov: 38 },
  dusk: { shot: DUSK_PATH[1]!, fov: 30, dusk: true },
  garden: { shot: { at: [-10.5, 1.9, 31], look: [-0.5, 5, 8] }, fov: 46 },
  colonnade: { shot: { at: [-6.8, 1.5, 15.5], look: [1.2, 8.4, 7.2] }, fov: 56 },
  pool: { shot: { at: [16.5, 3.6, 21.5], look: [6, 3.4, 5] }, fov: 50 },
  masterplan: { shot: { at: [-20, 58, 40], look: [0, 0, 7] }, fov: 36 },
  siteplan: { shot: { at: [30, 27, 44], look: [0, 1.5, 7] }, fov: 38 },
};
declare global { interface Window { __frames?: number; __progress?: { current: number }; __active?: (layer: Layer | null) => void } }
const Count = () => { useFrame(() => { window.__frames = (window.__frames ?? 0) + 1; }); return null; };

function Still({ id }: { id: string }) {
  const { shot, fov, dusk } = SHOTS[id]!;
  const model = useResidence({ detail: 'high', surroundings: true, lamps: dusk ? 3.4 : 0.5 });
  const path = useMemo(() => [shot, shot], [shot]), still = useMemo(() => ({ current: 0 }), []);
  return (
    <>
      <SceneLighting mood={dusk ? 'dusk' : 'morning'} high fog={id === 'masterplan' || id === 'siteplan' ? [90, 260] : [42, 150]} model={model} />
      <CameraController path={path} progress={still} fov={fov} parallax={0} />
      {dusk && <><pointLight position={[0, 8.5, 7.6]} color="#ffc27a" intensity={70} distance={22} decay={1.9} /><pointLight position={[9, 3.3, 7.6]} color="#ffc27a" intensity={34} distance={16} decay={1.9} /><pointLight position={[-9, 3, 8.4]} color="#ffc27a" intensity={22} distance={14} decay={1.9} /></>}
      {model && <><primitive object={model.root} /><Count /></>}
    </>
  );
}

export default function Capture() {
  const q = new URLSearchParams(location.search), shot = q.get('shot') ?? 'entrance', scene = q.get('scene') as SceneName | null;
  const [progress] = useState(() => (window.__progress ??= { current: Number(new URLSearchParams(location.search).get('p') ?? 0) }));
  const [active, setActive] = useState<Layer | null>(null);
  window.__active = setActive;
  const background = q.get('bg') === 'ivory' ? '#f6f3ec' : q.get('bg') === 'none' ? 'transparent' : '#081c32';
  useEffect(() => { if (background === 'transparent') document.documentElement.style.background = document.body.style.background = 'transparent'; }, [background]);
  return (
    <div style={{ position: 'fixed', inset: 0, background }}>
      {scene ? <SceneCanvas scene={scene} high running transparent={q.get('bg') !== null} progress={progress} active={active} images={(q.get('images') ?? '').split(',').filter(Boolean)} onReady={() => { window.__frames = 1; }} onLost={() => {}} />
        : <Canvas shadows="soft" dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping }}><Still id={shot} /></Canvas>}
    </div>
  );
}

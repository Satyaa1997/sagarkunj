import { useFrame } from '@react-three/fiber';
import { CameraController, type Shot } from './CameraController';
import { useResidence } from './ModelLoader';
import type { BuiltModel } from './residence';
import type { SceneProps } from './SceneFrame';
import { SceneLighting } from './SceneLighting';

/** Wide view first, then along the path to the entrance. */
export const HERO_PATH: Shot[] = [
  { at: [-8.5, 2.5, 39], look: [-5.6, 6.6, 5] }, { at: [-5.4, 2.4, 33], look: [-3, 6.2, 5] }, { at: [-1.8, 2.2, 26], look: [-0.4, 5.6, 5] }, { at: [0, 2.1, 18.5], look: [0, 4.8, 5] },
];
export const DUSK_PATH: Shot[] = [
  { at: [12.5, 2.4, 37], look: [3.5, 5.6, 4] }, { at: [10.5, 3, 32], look: [2.6, 5.4, 4] }, { at: [6.5, 3.8, 29], look: [1.4, 5.4, 4] },
];

function Water({ model }: { model: BuiltModel }) {
  useFrame((_, d) => { const w = model.materials.water?.bumpMap; if (w) { w.offset.x += d * 0.008; w.offset.y += d * 0.013; } });
  return null;
}

export function ArchitecturalHero({ progress, high }: SceneProps) {
  const model = useResidence({ detail: high ? 'high' : 'low', surroundings: true, lamps: 0.5 });
  return (
    <>
      <SceneLighting mood="morning" high={high} fog={[42, 150]} model={model} />
      <CameraController path={HERO_PATH} progress={progress} parallax={high ? 0.9 : 0} drift={0.25} />
      {model && <><primitive object={model.root} /><Water model={model} /></>}
    </>
  );
}

export function ExperienceScene({ progress, high }: SceneProps) {
  const model = useResidence({ detail: high ? 'high' : 'low', surroundings: true, lamps: 3.4 });
  return (
    <>
      <SceneLighting mood="dusk" high={high} fog={[36, 140]} model={model} />
      <CameraController path={DUSK_PATH} progress={progress} fov={34} parallax={high ? 0.5 : 0} drift={0.2} />
      <pointLight position={[0, 8.5, 7.6]} color="#ffc27a" intensity={70} distance={22} decay={1.9} />
      <pointLight position={[9, 3.3, 7.6]} color="#ffc27a" intensity={34} distance={16} decay={1.9} />
      <pointLight position={[-9, 3, 8.4]} color="#ffc27a" intensity={22} distance={14} decay={1.9} />
      {model && <><primitive object={model.root} /><Water model={model} /></>}
    </>
  );
}

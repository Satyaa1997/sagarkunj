import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CameraController, type Shot } from './CameraController';
import { useResidence } from './ModelLoader';
import type { SceneProps } from './SceneFrame';
import { SceneLighting } from './SceneLighting';

/** Under the portico, looking up, from the outer column to the door. */
const COLUMNS: Shot[] = [
  { at: [-6.8, 1.5, 15.5], look: [1.2, 8.4, 7.2] }, { at: [-4.6, 1.6, 15.2], look: [1, 8.2, 6.6] }, { at: [-2, 1.7, 14.6], look: [0.6, 7.6, 6] }, { at: [0, 1.8, 13.8], look: [0, 6.6, 5] },
];
/** Through the garden, past the trees. */
const GARDEN: Shot[] = [
  { at: [-12.6, 2.3, 38], look: [-3, 5.2, 8] }, { at: [-11.2, 2.1, 32], look: [-2, 5.2, 8] }, { at: [-9.2, 2, 26], look: [-1, 5.4, 7] }, { at: [-6.8, 1.9, 21], look: [0.4, 5.8, 6] },
];

/** The two daylight walks of the About page. Visitors see them as rendered pictures, see scripts/sequences.mjs. */
function Daylight({ progress, high, path, fov }: SceneProps & { path: Shot[]; fov: number }) {
  const model = useResidence({ detail: high ? 'high' : 'low', surroundings: true, lamps: 0.7 });
  return (
    <>
      <SceneLighting mood="morning" high={high} fog={[42, 150]} model={model} />
      <CameraController path={path} progress={progress} fov={fov} parallax={0} />
      {model && <primitive object={model.root} />}
    </>
  );
}
export const ColumnsScene = (p: SceneProps) => <Daylight {...p} path={COLUMNS} fov={50} />;
export const GardenScene = (p: SceneProps) => <Daylight {...p} path={GARDEN} fov={44} />;

const step = THREE.MathUtils.smoothstep;
/** Contact: the model turns in the evening, its lights come on and a golden marker comes down on the path. */
export function PlaceScene({ progress, high }: SceneProps) {
  const model = useResidence({ detail: high ? 'high' : 'low', site: 'plate', lamps: 3.4 });
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const pin = useRef<THREE.Group>(null), rings = useRef<THREE.Group>(null), glow = useRef<THREE.Group>(null);
  const marker = useMemo(() => {
    // A drop: the round head runs down into a point.
    const outline = Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * Math.PI * 0.72; return new THREE.Vector2(Math.sin(a) * 1.5, 4.6 + Math.cos(a) * 1.5); });
    outline.push(new THREE.Vector2(0.001, 0)); outline[0]!.x = 0.001;
    return new THREE.LatheGeometry(outline.reverse(), 48);
  }, []);
  useEffect(() => () => marker.dispose(), [marker]);
  useFrame(() => {
    const p = THREE.MathUtils.clamp(progress.current ?? 0, 0, 1), a = -0.75 + p * 1.25, r = 98 - step(p, 0, 0.7) * 10;
    camera.fov = 30; camera.position.set(Math.sin(a) * r, 35 - p * 8, Math.cos(a) * r + 4); camera.lookAt(0, 4.2, 4); camera.updateProjectionMatrix();
    const on = step(p, 0.12, 0.5), down = step(p, 0.32, 0.62), bounce = Math.sin(Math.min(1, Math.max(0, (p - 0.62) / 0.1)) * Math.PI) * 0.5;
    if (model?.materials.interior) model.materials.interior.emissiveIntensity = 0.03 + on * 0.55;
    if (model?.materials.lamp) model.materials.lamp.emissiveIntensity = 0.2 + on * 5.2;
    glow.current?.children.forEach((l) => { (l as THREE.PointLight).intensity = on * (l.userData.power as number); });
    if (pin.current) { pin.current.position.y = 0.5 + (1 - down) * 16 + bounce; pin.current.scale.setScalar(Math.max(0.001, step(p, 0.3, 0.42))); pin.current.rotation.y = p * 5; }
    rings.current?.children.forEach((o, i) => { const k = step(p, 0.58 + i * 0.08, 0.86 + i * 0.07); o.scale.setScalar(0.2 + k * (1 + i * 0.55)); (((o as THREE.Mesh).material) as THREE.MeshBasicMaterial).opacity = (k > 0 ? 0.95 : 0) * (1 - i * 0.28); });
  });
  return (
    <>
      <SceneLighting mood="dusk" high={high} backdrop={false} model={model} />
      <hemisphereLight args={['#9db9dc', '#2a2f2a', 1.1]} />
      <group ref={glow}>
        <pointLight position={[0, 8.5, 7.6]} color="#ffc27a" userData={{ power: 80 }} intensity={0} distance={24} decay={1.9} />
        <pointLight position={[9, 3.3, 7.6]} color="#ffc27a" userData={{ power: 40 }} intensity={0} distance={16} decay={1.9} />
        <pointLight position={[-9, 3, 8.4]} color="#ffc27a" userData={{ power: 30 }} intensity={0} distance={14} decay={1.9} />
      </group>
      <group position={[0, 0.12, 16.5]}>
        <group ref={pin}><mesh geometry={marker} castShadow><meshStandardMaterial color="#d9b36f" metalness={0.92} roughness={0.24} emissive="#8a5a1c" emissiveIntensity={0.45} /></mesh></group>
        <group ref={rings}>{[0, 1, 2].map((i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06 + i * 0.01, 0]}><ringGeometry args={[1.86, 2, 72]} /><meshBasicMaterial color="#e2c78d" transparent opacity={0} depthWrite={false} /></mesh>)}</group>
      </group>
      {model && <primitive object={model.root} />}
    </>
  );
}

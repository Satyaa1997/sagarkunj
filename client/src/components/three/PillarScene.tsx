import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flutedColumn } from './residence';
import type { SceneProps } from './SceneFrame';
import { SceneLighting } from './SceneLighting';
import { travertine } from './textures';

/** A flat wave ribbon, the material of the waves at the foot of the logo's pillar. */
function wave(radius: number, y: number, amp: number, phase: number, width: number) {
  const pos: number[] = [], idx: number[] = [], n = 180;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, lift = Math.sin(a * 2 + phase) * amp + Math.sin(a * 3 + phase * 1.7) * amp * 0.35, r = radius + Math.sin(a * 2 + phase) * 0.18;
    for (const [dr, dy] of [[0, 0], [width, 0.05], [width, -0.09], [0, -0.14]] as const) pos.push(Math.cos(a) * (r + dr), y + lift + dy, Math.sin(a) * (r + dr));
    if (i < n) for (let s = 0; s < 4; s++) { const p = i * 4 + s, q = i * 4 + ((s + 1) % 4); idx.push(p, q, p + 4, q, q + 4, p + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); g.dispose();
  return flat;
}
const slab = (w: number, h: number, y: number) => new THREE.BoxGeometry(w, h, w).translate(0, y + h / 2, 0);

/** Pillar, rising sun and waves: a sculpture that follows the company logo. */
export function PillarScene({ progress, high }: SceneProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, size = useThree((s) => s.size);
  const turn = useRef<THREE.Group>(null), sun = useRef<THREE.Group>(null), eased = useRef(0);
  const kit = useMemo(() => {
    const skin = travertine(high ? 512 : 256);
    for (const t of [skin.map, skin.bumpMap]) t.repeat.set(0.4, 0.4);
    const m = {
      stone: new THREE.MeshStandardMaterial({ ...skin, bumpScale: 1, roughness: 0.7, side: THREE.DoubleSide }),
      gold: new THREE.MeshStandardMaterial({ color: '#c6a36b', metalness: 0.95, roughness: 0.28 }),
      slate: new THREE.MeshStandardMaterial({ color: '#46607a', metalness: 0.6, roughness: 0.34, side: THREE.DoubleSide }),
      copper: new THREE.MeshStandardMaterial({ color: '#b8794f', metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide }),
    };
    const shaft = flutedColumn(1, 7, 20, high ? 8 : 5);
    const stone = mergeGeometries([slab(2.7, 0.22, 7.06), slab(3.1, 0.3, 7.46), slab(2.5, 0.24, -0.2)].map((g) => g.toNonIndexed()))!;
    const gold = mergeGeometries([slab(2.3, 0.08, 6.98), slab(2.8, 0.18, 7.28)].map((g) => g.toNonIndexed()))!;
    const half = new THREE.Shape(); half.absarc(0, 0, 0.92, 0, Math.PI, false);
    const disc = new THREE.ExtrudeGeometry(half, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, curveSegments: 40 }).translate(0, 0, -0.11);
    const rays = mergeGeometries(Array.from({ length: 9 }, (_, i) => {
      const long = i % 2 === 0 ? 1.95 : 1.62, s = new THREE.Shape(); s.moveTo(1.2, -0.13); s.lineTo(long, 0); s.lineTo(1.2, 0.13); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 }).translate(0, 0, -0.06).rotateZ((i / 8) * Math.PI);
    }))!;
    const waves = [wave(1.35, 0.95, 0.42, 0, 0.42), wave(1.85, 0.6, 0.46, 0.7, 0.12), wave(2.1, 0.45, 0.46, 0.9, 0.5), wave(2.72, 0.1, 0.42, 1.6, 0.1), wave(2.95, -0.05, 0.36, 1.8, 0.55)];
    return { m, shaft, stone, gold, disc, rays, waves, dispose: () => { [shaft, stone, gold, disc, rays, ...waves].forEach((g) => g.dispose()); Object.values(m).forEach((x) => x.dispose()); skin.map.dispose(); skin.bumpMap.dispose(); } };
  }, [high]);
  useEffect(() => () => kit.dispose(), [kit]);
  useEffect(() => {
    const wide = size.width / size.height > 1;
    camera.fov = 30; camera.position.set(0, 4.6, wide ? 23 : 27); camera.lookAt(0, wide ? 4.6 : 4.2, 0); camera.updateProjectionMatrix();
  }, [camera, size]);
  useFrame(({ clock }, d) => {
    eased.current += ((progress.current ?? 0) - eased.current) * (1 - Math.exp(-d * 4));
    const p = eased.current;
    if (turn.current) { turn.current.rotation.y = -0.5 + p * 1.5 + Math.sin(clock.elapsedTime * 0.2) * 0.05; turn.current.position.x = size.width > 900 ? 4.6 : 0; }
    if (sun.current) sun.current.position.y = 7.86 + Math.min(1, clock.elapsedTime / 2.4) * 0.12 + p * 0.25;
  });
  const cast = { castShadow: true, receiveShadow: true };
  return (
    <>
      <SceneLighting mood="studio" high={high} backdrop={false} reach={11} animatedShadows model={kit} />
      <group ref={turn}>
        <mesh geometry={kit.shaft} material={kit.m.stone} {...cast} /><mesh geometry={kit.stone} material={kit.m.stone} {...cast} /><mesh geometry={kit.gold} material={kit.m.gold} {...cast} />
        <group ref={sun}><mesh geometry={kit.disc} material={kit.m.gold} {...cast} /><mesh geometry={kit.rays} material={kit.m.gold} {...cast} /></group>
        {kit.waves.map((g, i) => <mesh key={i} geometry={g} material={i % 2 ? kit.m.copper : kit.m.slate} {...cast} />)}
      </group>
    </>
  );
}

const FLOORS = 26;
/** Vision and Mission: two towers that lean around each other from one shared base. */
export function TowersScene({ progress, high }: SceneProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, size = useThree((s) => s.size);
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null), ga = useRef<THREE.InstancedMesh>(null), gb = useRef<THREE.InstancedMesh>(null), eased = useRef(0);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => { const w = size.width / size.height; camera.fov = 28; camera.position.set(15, 9.5, 25).multiplyScalar(w < 1 ? 1.3 : 1.05); camera.lookAt(0, 5.6, 0); camera.updateProjectionMatrix(); }, [camera, size]);
  useFrame((_, d) => {
    eased.current += (THREE.MathUtils.smoothstep(progress.current ?? 0, 0.05, 0.6) - eased.current) * (1 - Math.exp(-d * 3));
    const rise = eased.current;
    ([[a, ga, -1, 1], [b, gb, 1, 0.82]] as const).forEach(([plate, glass, side, height]) => {
      if (!plate.current || !glass.current) return;
      for (let i = 0; i < FLOORS; i++) {
        const t = i / (FLOORS - 1), y = 0.5 + i * 0.44 * height * (0.12 + rise * 0.88), s = 1 - t * 0.34;
        o.rotation.set(0, side * t * 0.95 * rise + 0.2, 0); o.position.set(side * (1.95 - Math.sin(t * Math.PI) * 0.5 * rise), y, side * t * 0.7 * rise); o.scale.set(s, 1, s); o.updateMatrix(); plate.current.setMatrixAt(i, o.matrix);
        o.position.y += 0.22 * height * (0.12 + rise * 0.88); o.scale.set(s * 0.9, height * (0.12 + rise * 0.88), s * 0.9); o.updateMatrix(); glass.current.setMatrixAt(i, o.matrix);
      }
      plate.current.instanceMatrix.needsUpdate = glass.current.instanceMatrix.needsUpdate = true;
    });
  });
  return (
    <>
      <SceneLighting mood="studio" high={high} backdrop={false} reach={14} animatedShadows model={null} />
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow><boxGeometry args={[8.6, 0.5, 5]} /><meshStandardMaterial color="#e9dfcc" roughness={0.8} /></mesh>
      <mesh position={[0, -0.26, 0]} receiveShadow><boxGeometry args={[10.4, 0.22, 6.6]} /><meshStandardMaterial color="#c6a36b" metalness={0.8} roughness={0.4} /></mesh>
      {([[a, ga, '#efe7d8'], [b, gb, '#46607a']] as const).map(([plate, glass, color]) => (
        <group key={color}>
          <instancedMesh ref={plate} args={[undefined, undefined, FLOORS]} castShadow receiveShadow frustumCulled={false}><boxGeometry args={[2.9, 0.1, 2.9]} /><meshStandardMaterial color={color} roughness={0.6} metalness={0.15} /></instancedMesh>
          <instancedMesh ref={glass} args={[undefined, undefined, FLOORS]} castShadow frustumCulled={false}><boxGeometry args={[2.8, 0.34, 2.8]} /><meshStandardMaterial color="#7f9db8" roughness={0.16} metalness={0.85} /></instancedMesh>
        </group>
      ))}
    </>
  );
}

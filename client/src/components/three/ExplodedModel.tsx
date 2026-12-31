import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { LAYERS, type Layer } from '@/config/models';
import { useResidence } from './ModelLoader';
import type { BuiltModel } from './residence';
import type { SceneProps } from './SceneFrame';
import { SceneLighting } from './SceneLighting';

const LIFT: Record<Layer, number> = { landscape: -13, foundation: -5.5, infrastructure: -1.5, structure: 9.5, facade: 21 };

/** Gives the model its own materials for this scene. It changes the model, so it must run once per model, in an effect. */
function separate(model: BuiltModel) {
  const own: THREE.Material[] = [], swaps: [THREE.Mesh, THREE.Material][] = [], outlines = {} as Record<Layer, THREE.LineBasicMaterial>;
  const tones = {} as Record<Layer, { m: THREE.MeshStandardMaterial; color: THREE.Color; glow: number }[]>;
  const geos: THREE.BufferGeometry[] = [], lines: THREE.LineSegments[] = [];
  for (const layer of LAYERS) {
    const copies = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const line = (outlines[layer] = new THREE.LineBasicMaterial({ color: '#e2c78d', transparent: true, opacity: 0 })); own.push(line); tones[layer] = [];
    for (const mesh of [...model.layers[layer].children] as THREE.Mesh[]) {
      const source = mesh.material as THREE.MeshStandardMaterial;
      if (!copies.has(source)) { const c = source.clone(); c.onBeforeCompile = source.onBeforeCompile; copies.set(source, c); own.push(c); tones[layer].push({ m: c, color: c.color.clone(), glow: c.emissiveIntensity }); }
      swaps.push([mesh, source]); mesh.material = copies.get(source)!;
      if (!['leaf', 'tree', 'lawn', 'soil', 'lamp', 'interior'].includes(mesh.name)) {
        const g = new THREE.EdgesGeometry(mesh.geometry, 40), l = new THREE.LineSegments(g, line); l.raycast = () => {}; geos.push(g); lines.push(l); model.layers[layer].add(l);
      }
    }
  }
  return { outlines, tones, dispose: () => { lines.forEach((l) => l.removeFromParent()); swaps.forEach(([m, o]) => { m.material = o; }); own.forEach((m) => m.dispose()); geos.forEach((g) => g.dispose()); } };
}

/** The residence separated into its five layers. The chosen layer keeps its colour and gains a gold outline. */
export function ExplodedModel({ progress, high, active, onSelect }: SceneProps) {
  const model = useResidence({ detail: 'low', lamps: 0.6, site: 'plate' });
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, size = useThree((s) => s.size);
  const pivot = useRef<THREE.Group>(null), open = useRef(0), pointer = useRef(0);

  const [rig, setRig] = useState<ReturnType<typeof separate> | null>(null);
  useEffect(() => {
    if (!model) return;
    const made = separate(model); setRig(made);
    return () => { setRig(null); made.dispose(); };
  }, [model]);

  useEffect(() => {
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') pointer.current = (e.clientX / innerWidth) * 2 - 1; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);
  useEffect(() => {
    const aspect = size.width / size.height;
    camera.fov = 30; camera.near = 1; camera.far = 400;
    camera.position.set(-46, 34, 74).multiplyScalar(Math.max(1.12, 1.02 / Math.min(aspect, 1)));
    camera.lookAt(0, 7.5, 0); camera.updateProjectionMatrix();
  }, [camera, size]);

  const tint = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }, delta) => {
    if (!model || !rig || !pivot.current) return;
    const k = 1 - Math.exp(-delta * 4);
    open.current += (THREE.MathUtils.smoothstep(progress.current ?? 0, 0.12, 0.62) - open.current) * k;
    pivot.current.rotation.y += (((progress.current ?? 0) - 0.5) * 0.7 + pointer.current * 0.22 + Math.sin(clock.elapsedTime * 0.15) * 0.06 - pivot.current.rotation.y) * k * 0.5;
    for (const layer of LAYERS) {
      model.layers[layer].position.y = LIFT[layer] * open.current;
      const on = !active || active === layer;
      for (const t of rig.tones[layer]) { tint.copy(t.color).multiplyScalar(on ? 1 : 0.2); t.m.color.lerp(tint, k); t.m.emissiveIntensity += ((on ? t.glow : 0) - t.m.emissiveIntensity) * k; }
      const o = rig.outlines[layer]; o.opacity += ((active === layer ? 0.9 : 0.1) - o.opacity) * k;
    }
  });
  const layerOf = (e: ThreeEvent<MouseEvent>): Layer | null => {
    for (let o: THREE.Object3D | null = e.object; o; o = o.parent) if ((LAYERS as string[]).includes(o.name)) return o.name as Layer;
    return null;
  };
  return (
    <>
      <SceneLighting mood="studio" high={high} backdrop={false} reach={42} animatedShadows model={model} />
      <group ref={pivot} onClick={(e) => { e.stopPropagation(); const l = layerOf(e); if (l) onSelect?.(l); }}>{model && <primitive object={model.root} />}</group>
    </>
  );
}

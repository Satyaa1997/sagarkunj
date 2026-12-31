import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LAYERS, type Layer } from '@/config/models';
import { CameraController, type Shot } from './CameraController';
import { useResidence } from './ModelLoader';
import type { BuiltModel } from './residence';
import type { SceneProps } from './SceneFrame';
import { SceneLighting } from './SceneLighting';

const PATH: Shot[] = [{ at: [-30, 39, 40], look: [0, 1, 2] }, { at: [-31, 26, 42], look: [0, 3.5, 2] }, { at: [-29, 13, 45], look: [0, 4.8, 2] }];
const span = (p: number, a: number, b: number) => THREE.MathUtils.smoothstep(p, a, b);
/** When each layer appears as plain massing. Materials follow for everything at the end. */
const RISE: Record<Layer, [number, number]> = { foundation: [0.24, 0.38], infrastructure: [0.32, 0.5], structure: [0.36, 0.56], facade: [0.52, 0.74], landscape: [0.84, 1] };
const LOW = -1.6, HIGH = 14.5;

/** Gives the model its own materials for this scene. It changes the model, so it must run once per model, in an effect. */
function stage(model: BuiltModel) {
  const clay = new THREE.MeshStandardMaterial({ color: '#d9cdb8', roughness: 0.95 });
  const real = new THREE.Plane(new THREE.Vector3(0, -1, 0), LOW), extra: THREE.Material[] = [clay];
  const tops = {} as Record<Layer, THREE.Plane>, massing = new THREE.Group(), swaps: [THREE.Mesh, THREE.Material][] = [];
  const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LOW);
  const linesPos: number[] = [];
  for (const layer of LAYERS) {
    if (layer === 'landscape') continue;
    const top = (tops[layer] = new THREE.Plane(new THREE.Vector3(0, -1, 0), LOW));
    const clayMat = clay.clone(); clayMat.clippingPlanes = [top, above]; clayMat.clipShadows = true; extra.push(clayMat);
    for (const mesh of model.layers[layer].children as THREE.Mesh[]) {
      const copy = new THREE.Mesh(mesh.geometry, clayMat); copy.castShadow = copy.receiveShadow = true;
      if (mesh.name !== 'glass') massing.add(copy);
      const own = (mesh.material as THREE.Material).clone(); own.clippingPlanes = [real]; own.clipShadows = true; extra.push(own);
      swaps.push([mesh, mesh.material as THREE.Material]); mesh.material = own;
      if (layer !== 'infrastructure' && mesh.name !== 'lamp') {
        const e = new THREE.EdgesGeometry(mesh.geometry, 40), a = e.attributes.position!.array; for (let i = 0; i < a.length; i++) linesPos.push(a[i]!); e.dispose();
      }
    }
  }
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linesPos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: '#1f4468', transparent: true, opacity: 0.55 });
  const grid = new THREE.GridHelper(44, 22, '#a88a56', '#c9b78f'); grid.position.y = -0.95; (grid.material as THREE.Material).transparent = true;
  const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false;
  return { real, above, tops, massing, lines, lineMat, lineGeo, grid, count: linesPos.length / 3, dispose: () => { swaps.forEach(([m, o]) => { m.material = o; }); extra.forEach((m) => m.dispose()); lineGeo.dispose(); lineMat.dispose(); grid.geometry.dispose(); (grid.material as THREE.Material).dispose(); } };
}

/** Scroll-driven: plan drawing, foundation, frame, facade, materials, then planting. */
export function BlueprintScene({ progress, high }: SceneProps) {
  const model = useResidence({ detail: high ? 'high' : 'low', lamps: 0.3, site: 'plate' });
  const eased = useRef(0);

  const [rig, setRig] = useState<ReturnType<typeof stage> | null>(null);
  useEffect(() => {
    if (!model) return;
    const made = stage(model); setRig(made);
    return () => { setRig(null); made.dispose(); };
  }, [model]);

  useFrame((_, delta) => {
    if (!model || !rig) return;
    eased.current += (THREE.MathUtils.clamp(progress.current ?? 0, 0, 1) - eased.current) * (1 - Math.exp(-delta * 5));
    const p = eased.current;
    rig.lineGeo.setDrawRange(0, Math.floor((rig.count * span(p, -0.12, 0.17)) / 2) * 2);
    rig.lines.scale.y = Math.max(0.001, span(p, 0.14, 0.32));
    rig.lineMat.opacity = 0.6 * (1 - span(p, 0.68, 0.84));
    (rig.grid.material as THREE.Material).opacity = 1 - span(p, 0.8, 0.95);
    for (const [layer, plane] of Object.entries(rig.tops)) { const [a, b] = RISE[layer as Layer]; plane.constant = LOW + (HIGH - LOW) * span(p, a, b); }
    const finish = LOW + (HIGH - LOW) * span(p, 0.7, 0.88);
    rig.real.constant = finish; rig.above.constant = -finish;
    const site = span(p, ...RISE.landscape), land = model.layers.landscape;
    land.visible = site > 0.002; land.scale.set(1, Math.max(0.001, site), 1); land.position.y = (1 - site) * -0.4;
  });

  return (
    <>
      <SceneLighting mood="studio" high={high} backdrop={false} animatedShadows model={model} />
      <CameraController path={PATH} progress={progress} fov={38} parallax={high ? 1.4 : 0} />
      {model && rig && <><primitive object={model.root} /><primitive object={rig.massing} /><primitive object={rig.lines} /><primitive object={rig.grid} /></>}
    </>
  );
}

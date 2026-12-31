import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { LAYERS, residenceModel, type Layer, type ModelConfig } from '@/config/models';
import { buildResidence, type BuildOptions, type BuiltModel } from './residence';

async function loadGltf(config: Extract<ModelConfig, { source: 'gltf' }>): Promise<BuiltModel> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync(config.url);
  const root = new THREE.Group();
  const layers = Object.fromEntries(LAYERS.map((l) => { const g = new THREE.Group(); g.name = l; root.add(g); return [l, g]; })) as Record<Layer, THREE.Group>;
  // Objects that match no name go with the facade, so nothing silently disappears.
  for (const child of [...scene.children]) layers[LAYERS.find((l) => config.layers[l].some((n) => child.name.startsWith(n))) ?? 'facade'].add(child);
  const used = new Set<THREE.Material>();
  root.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; for (const m of [o.material].flat()) used.add(m); } });
  return {
    root, layers, materials: {},
    dispose: () => {
      root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      for (const m of used) { for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose(); m.dispose(); }
    },
  };
}

/** The residence for a scene: the built-in one, or the GLB named in config/models.ts. */
export function useResidence(options: BuildOptions): BuiltModel | null {
  const [model, setModel] = useState<BuiltModel | null>(null);
  const key = JSON.stringify(options);
  const stable = useMemo(() => JSON.parse(key) as BuildOptions, [key]);
  useEffect(() => {
    let live = true, built: BuiltModel | undefined, timer = 0;
    const use = (m: BuiltModel) => { if (live) { built = m; setModel(m); } else m.dispose(); };
    if (residenceModel.source === 'gltf') {
      loadGltf(residenceModel).then(use).catch((e: unknown) => { console.error('The 3D model could not be loaded; using the built-in one.', e); use(buildResidence(stable)); });
    // A moment later than the lights and sky, so the two pieces of work never land in one frame.
    } else timer = window.setTimeout(() => use(buildResidence(stable)), 80);
    return () => { live = false; clearTimeout(timer); built?.dispose(); setModel(null); };
  }, [stable]);
  return model;
}

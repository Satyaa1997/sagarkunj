import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import * as THREE from 'three';
import { ArchitecturalHero, ExperienceScene } from './ArchitecturalHero';
import { BlueprintScene } from './BlueprintScene';
import { capturing } from './CameraController';
import { ExplodedModel } from './ExplodedModel';
import { FloatingGallery } from './FloatingGallery';
import { PillarScene, TowersScene } from './PillarScene';
import { Arrival, Hall } from './Arrival';
import { ColumnsScene, GardenScene, PlaceScene } from './WalkScenes';
import type { SceneName, SceneProps } from './SceneFrame';

const SCENES: Record<SceneName, ComponentType<SceneProps>> = {
  hero: ArchitecturalHero, arrival: Arrival, hall: Hall, columns: ColumnsScene, garden: GardenScene, place: PlaceScene, experience: ExperienceScene, blueprint: BlueprintScene, exploded: ExplodedModel, pillar: PillarScene, towers: TowersScene, floating: FloatingGallery,
};

/** Reports once something has really been drawn, so the still never gives way to an empty canvas. */
function Signals({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  const gl = useThree((s) => s.gl), drawn = useRef(0), calls = useRef({ onReady, onLost });
  calls.current = { onReady, onLost };
  useFrame(({ scene }) => {
    if (drawn.current < 0) return;
    let meshes = 0; scene.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
    if (meshes && ++drawn.current > 3) { drawn.current = -1; calls.current.onReady(); }
  });
  useEffect(() => {
    // R3F also loses the context on unmount; only a loss while mounted counts as a failure.
    let mounted = true;
    const lost = (e: Event) => { e.preventDefault(); if (mounted) calls.current.onLost(); };
    gl.domElement.addEventListener('webglcontextlost', lost);
    return () => { mounted = false; gl.domElement.removeEventListener('webglcontextlost', lost); };
  }, [gl]);
  return null;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Compiles every material in the background, two at a time: all at once, they can fill the processor and hold up the scene that
 * is on screen. The number of clipping planes is part of a shader, but Three.js's compile() uses whatever number the last draw
 * left behind, so an empty draw with that many planes sets the right one first.
 */
async function compileAll(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, live: () => boolean) {
  const objects: [number, THREE.Object3D][] = [], seen = new Set<string>();
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material; if (!m) return;
    const key = [o.type, o instanceof THREE.InstancedMesh, ...Object.keys((o as THREE.Mesh).geometry.attributes), ...[m].flat().map((x) => x.uuid)].join();
    if (!seen.has(key)) { seen.add(key); objects.push([[m].flat()[0]?.clippingPlanes?.length ?? 0, o]); }
  });
  const speck = new THREE.WebGLRenderTarget(1, 1), empty = new THREE.Scene(), clips = objects.some(([n]) => n > 0);
  // A material disposed in the meantime has no program any more and counts as finished.
  const busy = (m: THREE.Material) => { const program = (gl.properties.get(m) as { currentProgram?: { isReady: () => boolean } }).currentProgram; return program ? !program.isReady() : false; };
  let pending: THREE.Material[] = [];
  const settle = async (most: number) => { while (live() && (pending = pending.filter(busy)).length > most) await pause(16); };
  try {
    for (const [planes, object] of objects) {
      await settle(1);
      if (!live()) return;
      if (clips) {
        gl.clippingPlanes = Array.from({ length: planes }, () => new THREE.Plane());
        gl.setRenderTarget(speck); gl.render(empty, camera); gl.clippingPlanes = [];
      }
      // The output format is part of a shader too, so compile for the screen.
      gl.setRenderTarget(null);
      const only = { traverse: (run: (o: THREE.Object3D) => void) => run(object), traverseVisible: () => undefined } as unknown as THREE.Object3D;
      pending.push(...gl.compile(only, camera, scene));
    }
    await settle(0);
  } finally { speck.dispose(); }
}

/** Builds the shaders in the background before the first frame. Drawn directly, a new scene would freeze the page while they compile. */
function Warm({ onWarm }: { onWarm: () => void }) {
  const { gl, scene, camera } = useThree(), done = useRef(onWarm);
  done.current = onWarm;
  useEffect(() => {
    let live = true, timer = 0;
    const attempt = () => {
      let meshes = 0; scene.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
      if (!meshes) { timer = window.setTimeout(attempt, 60); return; }
      void compileAll(gl, scene, camera, () => live).catch(() => undefined).then(() => { if (live) done.current(); });
    };
    timer = window.setTimeout(attempt, 60);
    return () => { live = false; clearTimeout(timer); };
  }, [gl, scene, camera]);
  return null;
}

interface Props extends SceneProps { scene: SceneName; running: boolean; transparent?: boolean; onReady: () => void; onLost: () => void }
export default function SceneCanvas({ scene, running, transparent, onReady, onLost, ...props }: Props) {
  const Scene = SCENES[scene];
  const top = Math.min(window.devicePixelRatio || 1, props.high ? 1.75 : 1.25);
  const [dpr, setDpr] = useState(top), [warm, setWarm] = useState(false);
  // `resize`: by default the canvas is only created once scrolling has paused, which piles all the work up at that moment.
  return (
    <Canvas resize={{ scroll: false, debounce: 0 }} shadows="soft" dpr={dpr} frameloop={running && warm ? 'always' : 'never'} camera={{ fov: 38, position: [0, 4, 60] }}
      gl={{ antialias: true, alpha: Boolean(transparent), powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; gl.debug.checkShaderErrors = import.meta.env.DEV; }}>
      {!capturing() && <PerformanceMonitor bounds={() => [38, 58]} flipflops={3} onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))} onIncline={() => setDpr((d) => Math.min(top, d + 0.25))} />}
      <Scene {...props} />
      <Warm onWarm={() => setWarm(true)} />
      <Signals onReady={onReady} onLost={onLost} />
    </Canvas>
  );
}

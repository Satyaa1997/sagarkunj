import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { SceneProps } from './SceneFrame';

/** x, y, z and height of each hanging panel. The left side stays free for the heading. */
const PLACES: [number, number, number, number][] = [[3.4, 0.2, 0, 3.3], [7.8, 1.8, -1.6, 3], [6.4, -3, -1, 2.3], [3.4, 3.3, -3, 2.1], [1.6, -3.3, -1, 2.4], [3, -4, -2.5, 2.1]];

export function FloatingGallery({ progress, images = [] }: SceneProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, size = useThree((s) => s.size), gl = useThree((s) => s.gl);
  const [maps, setMaps] = useState<THREE.Texture[]>([]);
  const group = useRef<THREE.Group>(null), pointer = useRef([0, 0]), eased = useRef([0, 0, 0]);
  const key = images.join('|');
  useEffect(() => {
    let live = true; const loaded: THREE.Texture[] = [], loader = new THREE.TextureLoader().setCrossOrigin('anonymous');
    void Promise.allSettled(key.split('|').filter(Boolean).slice(0, PLACES.length).map((u) => loader.loadAsync(u))).then((r) => {
      for (const x of r) if (x.status === 'fulfilled') { x.value.colorSpace = THREE.SRGBColorSpace; x.value.anisotropy = 8; loaded.push(x.value); }
      if (live) setMaps(loaded); else loaded.forEach((t) => t.dispose());
    });
    return () => { live = false; loaded.forEach((t) => t.dispose()); };
  }, [key]);
  useEffect(() => { gl.toneMapping = THREE.NoToneMapping; }, [gl]);
  useEffect(() => {
    const move = (e: PointerEvent) => { pointer.current = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);
  useEffect(() => { camera.fov = 40; camera.position.set(0, 0, 12.5); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); }, [camera, size]);
  useFrame(({ clock }, d) => {
    const e = eased.current, k = 1 - Math.exp(-d * 3), g = group.current; if (!g) return;
    e[0]! += (pointer.current[0]! - e[0]!) * k; e[1]! += (pointer.current[1]! - e[1]!) * k; e[2]! += ((progress.current ?? 0) - e[2]!) * k;
    g.rotation.y = -0.16 + e[0]! * 0.07; g.rotation.x = e[1]! * 0.04; g.position.set(size.width < 900 ? -3.2 : 0, size.width < 900 ? -1.4 : 0, 0);
    g.children.forEach((c, i) => { c.position.y = PLACES[i]![1] + e[2]! * (2.5 + i * 0.9) + Math.sin(clock.elapsedTime * 0.35 + i * 1.7) * 0.08; });
  });
  return (
    <group ref={group}>
      {maps.map((map, i) => {
        const [x, y, z, h] = PLACES[i]!, img = map.image as { width: number; height: number }, w = (h * img.width) / img.height;
        return (
          <group key={map.uuid} position={[x, y, z]}>
            <mesh position={[0, 0, -0.03]}><boxGeometry args={[w + 0.07, h + 0.07, 0.04]} /><meshBasicMaterial color="#8a7048" /></mesh>
            <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} color={new THREE.Color().setScalar(1 + z * 0.075)} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

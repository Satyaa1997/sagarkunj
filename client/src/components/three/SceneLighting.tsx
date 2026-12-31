import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { MOODS, sky, type Mood } from './textures';

interface Props { mood: Mood; high: boolean; backdrop?: boolean; reach?: number; fog?: [number, number]; animatedShadows?: boolean; model: unknown }

/** One sun plus light from a matching sky. Shadows of still scenes are drawn once, not every frame. */
export function SceneLighting({ mood, high, backdrop = true, reach = 34, fog, animatedShadows = false, model }: Props) {
  const { gl, scene } = useThree();
  const light = useRef<THREE.DirectionalLight>(null);
  const m = MOODS[mood];
  useEffect(() => {
    const texture = sky(mood, high && backdrop ? 1536 : 512), pmrem = new THREE.PMREMGenerator(gl), env = pmrem.fromEquirectangular(texture);
    scene.environment = env.texture;
    scene.environmentIntensity = m.env;
    if (backdrop) scene.background = texture;
    gl.toneMappingExposure = m.exposure;
    return () => { scene.environment = null; if (backdrop) scene.background = null; env.dispose(); texture.dispose(); pmrem.dispose(); };
  }, [gl, scene, mood, high, backdrop, m]);
  const [near, far] = fog ?? [0, 0];
  useEffect(() => {
    if (!far) return;
    scene.fog = new THREE.Fog(m.fog, near, far);
    return () => { scene.fog = null; };
  }, [scene, near, far, m.fog]);
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = animatedShadows;
    gl.shadowMap.needsUpdate = true;
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl, animatedShadows, model]);
  const size = high ? 2048 : 1024;
  return (
    <directionalLight ref={light} position={m.sun.map((v) => v * 1.6) as [number, number, number]} color={m.sunColor} intensity={m.sunPower} castShadow
      shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.05} shadow-radius={3}
      shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-near={1} shadow-camera-far={150} />
  );
}

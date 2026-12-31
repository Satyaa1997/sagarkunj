import { useEffect, useState } from 'react';
import { useReducedMotion } from './useSite';

export type SceneMode = 'off' | 'low' | 'high';
let cached: SceneMode | undefined;

function detect(): SceneMode {
  const forced = new URLSearchParams(location.search).get('3d');
  if (forced === 'off') return 'off';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: forced !== 'on' });
  if (!gl) return 'off';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (forced === 'on') return 'high';
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return 'off';
  return matchMedia('(max-width: 900px), (pointer: coarse)').matches || (nav.deviceMemory ?? 8) <= 4 ? 'low' : 'high';
}

/** Which version of the 3D scenes this device gets. "off" shows the still image instead. */
export function useSceneMode(): SceneMode {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<SceneMode>('off');
  useEffect(() => setMode(reduced ? 'off' : (cached ??= detect())), [reduced]);
  return mode;
}

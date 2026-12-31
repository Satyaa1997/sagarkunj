import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';

type V3 = [number, number, number];
export interface Shot { at: V3; look: V3 }
interface Props { path: Shot[]; progress: RefObject<number>; fov?: number; parallax?: number; drift?: number; /** Raises the picture on portrait screens, by this share of the height, to clear text at the bottom. */ lift?: number }

/** Moves the camera along a path with scroll progress, plus a slight response to the pointer unless `parallax` is 0. */
/** The page that renders our picture sequences needs exact positions: no easing, no sway. */
export const capturing = () => import.meta.env.DEV && location.pathname === '/__capture';

export function CameraController({ path, progress, fov = 38, parallax = 0.6, drift = 0, lift = 0 }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const pointer = useRef(new THREE.Vector2());
  const eased = useRef({ p: progress.current ?? 0, x: 0, y: 0 });
  const curves = useMemo(() => {
    const curve = (k: keyof Shot) => new THREE.CatmullRomCurve3(path.map((s) => new THREE.Vector3(...s[k])), false, 'centripetal');
    return { at: curve('at'), look: curve('look') };
  }, [path]);
  const exact = useMemo(capturing, []);
  const v = useMemo(() => ({ at: new THREE.Vector3(), look: new THREE.Vector3(), right: new THREE.Vector3() }), []);

  useEffect(() => {
    if (!parallax || !matchMedia('(hover: hover)').matches) return;
    const move = (e: PointerEvent) => pointer.current.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, [parallax]);
  useEffect(() => {
    // Portrait screens need a wider lens to keep the building in frame.
    const aspect = size.width / size.height;
    camera.fov = aspect < 1.2 ? Math.min(68, fov * (1 + (1.2 - aspect) * 0.75)) : fov;
    camera.near = 0.3; camera.far = 400;
    if (lift && aspect < 1) camera.setViewOffset(size.width, size.height, 0, size.height * lift, size.width, size.height); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [camera, size, fov, lift]);

  useFrame(({ clock }, delta) => {
    const e = eased.current, k = 1 - Math.exp(-Math.min(delta, 0.05) * 4.5); // Capped, so a slow frame never becomes a jump.
    e.p += (THREE.MathUtils.clamp(progress.current ?? 0, 0, 1) - e.p) * k;
    e.x += (pointer.current.x - e.x) * k * 0.6; e.y += (pointer.current.y - e.y) * k * 0.6;
    if (exact) { e.p = progress.current ?? 0; e.x = e.y = 0; }
    curves.at.getPoint(e.p, v.at); curves.look.getPoint(e.p, v.look);
    v.right.subVectors(v.look, v.at).cross(camera.up).normalize();
    v.at.addScaledVector(v.right, e.x * parallax + (exact ? 0 : Math.sin(clock.elapsedTime * 0.12) * drift));
    v.at.y = Math.max(0.6, v.at.y - e.y * parallax * 0.35);
    camera.position.copy(v.at); camera.lookAt(v.look);
  });
  return null;
}

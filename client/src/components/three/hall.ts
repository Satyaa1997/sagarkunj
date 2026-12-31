import * as THREE from 'three';
import { HALL_PICTURES } from '@/config/hall';
import { kit, type Pavilion } from './pavilion';

/** A conceptual gallery hall, in metres: 8 wide, 4.7 high, entered at z = 6 and closed by the end wall at z = -38. Reference photographs hang on its walls. */
const HALF = 4, TOP = 4.7, START = 7, END = -38, FIRST = -4, STEP = 4.7;
const zOf = (i: number) => (HALL_PICTURES[i]!.side ? FIRST - i * STEP : END);

/** Down the middle, turning a little towards each picture. */
export function hallWalk() {
  const keys: { p: number; at: [number, number, number]; look: [number, number, number] }[] = [{ p: 0, at: [0, 1.72, 5.6], look: [0, 1.95, -12] }, { p: 0.09, at: [0, 1.7, 3], look: [-0.5, 1.95, -9] }];
  HALL_PICTURES.forEach(({ side, p }, i) => { const z = zOf(i); keys.push(side ? { p, at: [-side * 1.15, 1.68, z + 4.3], look: [side * 2.9, 1.95, z - 2.6] } : { p: 1, at: [0, 1.7, z + 7.2], look: [0, 2.1, z] }); });
  return keys;
}

export function buildHall(): Pavilion {
  const { mats, parts, span, soft, rod, plant, add } = kit(), root = new THREE.Group();

  /* Shell */
  span('oak', -HALF, HALF, -0.1, 0.02, END, START);
  for (const s of [-1, 1]) {
    const x = s * HALF, side = (w: number) => [x, x + s * w] as const;
    span('wall', ...side(0.3), 0, TOP, END, START);
    span('black', x - s * 0.03, x, 0, 0.16, END, START); span('gold', x - s * 0.034, x, 0.16, 0.175, END, START);
    // A line of light washes the wall from a cove.
    span('black', x - s * 0.42, x - s * 0.38, TOP - 0.3, TOP - 0.1, END, START); span('line', x - s * 0.36, x - s * 0.32, TOP - 0.16, TOP - 0.13, END, START);
  }
  span('stone', -HALF, HALF, 0, TOP, END - 0.3, END); span('wall', -HALF, HALF, 0, TOP, START, START + 0.2);
  span('black', -HALF, HALF, TOP, TOP + 0.2, END, START);
  for (let x = -HALF + 0.5; x < HALF - 0.45; x += 0.2) span('slat', x, x + 0.11, TOP - 0.12, TOP, END, START);

  /* Timber fins between the pictures, with a thin light, like doorways one behind the other */
  for (let i = 0; i <= 7; i++) {
    const z = FIRST + STEP / 2 - i * STEP;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) span('slat', s * HALF, s * (HALF - 0.34), 0, TOP - 0.12, z - 0.27 + k * 0.17, z - 0.18 + k * 0.17);
      span('gold', s * HALF, s * (HALF - 0.36), 0, TOP - 0.12, z + 0.42, z + 0.45);
    }
    if (i % 2) span('line', -HALF + 0.9, HALF - 0.9, TOP - 0.15, TOP - 0.125, z - 0.02, z + 0.02);
  }

  /* Benches and plants */
  for (const z of [-11.05, -25.15]) { soft('leather', 0.72, 0.14, 2.3, 0.05, 0, 0.46, z); for (const q of [-0.85, 0.85]) { span('gold', -0.3, 0.3, 0.02, 0.05, z + q - 0.03, z + q + 0.03); for (const s of [-0.28, 0.28]) rod('gold', 0.018, 0.36, s, 0.03, z + q); } }
  for (const [x, z, seed] of [[3.25, 0.9, 3], [-3.25, 0.9, 8], [-3.1, END + 1, 5], [3.1, END + 1, 11]] as const) plant(x, z, 1.35, seed, 'nero');

  /* Pictures: gilt frame, pale mount, photograph, and a lamp above */
  const loader = new THREE.TextureLoader(), own: THREE.Material[] = []; let missing = HALL_PICTURES.length;
  HALL_PICTURES.forEach(({ photo, side, ratio }, i) => {
    const end = !side, h = end ? 2.75 : 2.15, w = h * ratio, y = end ? 2.25 : 2.05, z = zOf(i), wall = side * HALF;
    const slab = (m: 'gold' | 'white' | 'black', grow: number, a: number, b: number) => (end ? span(m, -w / 2 - grow, w / 2 + grow, y - h / 2 - grow, y + h / 2 + grow, z + a, z + b) : span(m, wall - side * a, wall - side * b, y - h / 2 - grow, y + h / 2 + grow, z - w / 2 - grow, z + w / 2 + grow));
    slab('gold', 0.11, 0, 0.06); slab('black', 0.075, 0.06, 0.066);
    const map = loader.load(`/images/photos/${photo}.webp`, () => { missing--; }); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.75, envMapIntensity: 0, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.32, color: end ? '#d8d8d8' : '#fff' }); own.push(m);
    const print = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); print.receiveShadow = true;
    if (end) print.position.set(0, y, z + 0.075); else { print.position.set(wall - side * 0.075, y, z); print.rotation.y = -side * Math.PI / 2; }
    root.add(print);
    const top = y + h / 2 + 0.3;
    if (end) { span('gold', -0.9, 0.9, top, top + 0.05, z + 0.24, z + 0.3); span('lamp', -0.85, 0.85, top - 0.012, top, z + 0.245, z + 0.295); }
    else { span('gold', wall - side * 0.24, wall - side * 0.3, top, top + 0.05, z - 0.6, z + 0.6); span('lamp', wall - side * 0.245, wall - side * 0.295, top - 0.012, top, z - 0.57, z + 0.57); span('gold', wall, wall - side * 0.27, top + 0.01, top + 0.03, z - 0.02, z + 0.02); }
  });
  add(parts, root);
  const doors: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  return {
    root, materials: mats, doors, ready: () => missing === 0,
    dispose: () => { root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const m of [...Object.values(mats), ...own] as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); } },
  };
}

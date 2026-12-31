import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, foliage, treeGeometry } from './residence';
import * as tex from './textures';

/**
 * A conceptual office pavilion with a furnished interior, in metres. The front faces +Z, the ground is y = 0 and the walk leads in along x = -4:
 * lobby (z 0 to -8), studio (-8 to -20), boardroom (-20 to -33). It does not depict a real project.
 */
const L = -10, R = 2, W = 16, BACK = -34, TOP = 7.6, DOOR = -4;
const TILE: Record<string, number> = { panel: 3, stone: 2.4, timber: 1.6, slat: 1.6, tile: 2.4, oak: 2, plaster: 5, paving: 3.2, road: 5, lawn: 3.4, nero: 3, concrete: 3, wall: 4 };

function materials() {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ envMapIntensity: 0, ...o });
  const leaf = std({ map: tex.leaves(), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  leaf.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;'); };
  const glow = (color: string, power: number) => std({ color: '#000', emissive: color, emissiveIntensity: power });
  return {
    panel: std({ ...tex.concrete(512), color: '#dfe3e6', bumpScale: 0.5, roughness: 0.6 }),
    stone: std({ ...tex.travertine(1024), bumpScale: 1.4, roughness: 0.75 }),
    concrete: std({ ...tex.concrete(1024), color: '#a8a5a1', bumpScale: 0.8, roughness: 0.85 }),
    timber: std({ ...tex.timber(1024), color: '#fff0dc', bumpScale: 0.6, roughness: 0.55 }),
    slat: std({ map: tex.timber(1024).map, color: '#fff0dc', roughness: 0.5 }),
    steel: std({ color: '#1d2126', roughness: 0.45, metalness: 0.4, envMapIntensity: 0.5 }),
    black: std({ color: '#2a2d31', roughness: 0.5 }),
    screen: std({ color: '#07080a', roughness: 0.12, metalness: 0.6, envMapIntensity: 0.5 }),
    gold: std({ color: '#d2a862', metalness: 1, roughness: 0.27, envMapIntensity: 1.1 }),
    plaster: std({ color: '#cfc9c0', roughness: 0.95 }),
    ceiling: std({ ...tex.concrete(512), color: '#c4c1bd', bumpScale: 0.2, roughness: 0.9 }),
    leather: std({ color: '#26272a', roughness: 0.48 }),
    fabric: std({ color: '#b9ae9e', roughness: 1 }),
    navy: std({ color: '#14304e', roughness: 1 }),
    rug: std({ color: '#8d8a86', roughness: 1 }),
    white: std({ color: '#bdbab4', roughness: 0.35 }),
    soil: std({ color: '#3b3026', roughness: 1 }),
    core: std({ color: '#26331a', roughness: 1 }),
    blade: std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }),
    bark: std({ color: '#4b4139', roughness: 0.95 }),
    nero: std({ ...tex.nero(1024), bumpScale: 0, roughness: 0.15 }),
    lawn: std({ ...tex.lawn(1024), bumpScale: 0.9, roughness: 1 }),
    tile: std({ ...tex.marble(1024), color: '#cfcdca', bumpScale: 0.2, roughness: 0.2 }),
    oak: std({ ...tex.herringbone(1024), bumpScale: 0.3, roughness: 0.4 }),
    paving: std({ ...tex.paving(1024), color: '#a9a9ab', bumpScale: 1, roughness: 0.6 }),
    road: std({ ...tex.asphalt(1024), bumpScale: 0.7, roughness: 0.6 }),
    room: glow('#ffb265', 1.15), line: glow('#ffd7a0', 9), lamp: glow('#ffd9a8', 14), bulb: glow('#ffc98a', 5),
    wall: std({ ...tex.concrete(512), color: '#2b5684', bumpScale: 0.25, roughness: 0.9 }),
    glass: std({ color: '#0d1720', metalness: 1, roughness: 0.02, transparent: true, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide }),
    leaf,
  };
}
type Mats = ReturnType<typeof materials>;
export type Mat = keyof Mats;
export const FLOORS: Mat[] = ['tile', 'oak', 'paving', 'road'];

export interface Pavilion { /** False while pictures are still loading. */ ready?: () => boolean; root: THREE.Group; materials: Mats; doors: [THREE.Group, THREE.Group]; dispose: () => void }

/** The building tools: every shape goes into one merged mesh per material. */
export function kit() {
  const mats = materials(), parts = new Map<Mat, THREE.BufferGeometry[]>();
  let into = parts;
  const put = (mat: Mat, g: THREE.BufferGeometry) => {
    const flat = g.index ? g.toNonIndexed() : g; if (!into.has(mat)) into.set(mat, []);
    for (const k of Object.keys(flat.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) flat.deleteAttribute(k);
    into.get(mat)!.push(flat);
  };
  /** Width, height, depth, then the centre in x, the BASE in y, and the centre in z. */
  const b = (m: Mat, w: number, h: number, d: number, x: number, y: number, z: number) => put(m, box(w, h, d, x, y + h / 2, z, TILE[m]));
  /** From one corner to the other. */
  const span = (m: Mat, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => put(m, box(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, TILE[m]));
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0, tilt = 0) => { if (tilt) g.rotateX(tilt); if (turn) g.rotateY(turn); g.translate(x, y, z); return g; };
  const soft = (m: Mat, w: number, h: number, d: number, r: number, x: number, y: number, z: number, turn = 0, tilt = 0) => put(m, at(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), x, y, z, turn, tilt));
  const rod = (m: Mat, r: number, h: number, x: number, y: number, z: number, top = r, sides = 20) => put(m, at(new THREE.CylinderGeometry(top, r, h, sides), x, y + h / 2, z));
  /** Runs `make` around the origin, then turns and moves everything it made. */
  const group = (x: number, y: number, z: number, turn: number, make: () => void) => {
    const own = new Map<Mat, THREE.BufferGeometry[]>(), outer = into; into = own; make(); into = outer;
    for (const [m, list] of own) for (const g of list) put(m, at(g, x, y, z, turn));
  };

  const plant = (x: number, z: number, h: number, seed: number, pot: Mat = 'white', y = 0.02) => {
    rod(pot, 0.2, 0.46, x, y, z, 0.26, 28); rod('soil', 0.23, 0.02, x, y + 0.44, z);
    const r = tex.seeded(seed), pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [];
    // Arching fronds: a spine with leaflets on both sides.
    for (let f = 0; f < 15; f++) {
      const a = (f / 15) * 6.28 + r() * 0.5, reach = h * (0.32 + r() * 0.3), rise = h * (0.6 + r() * 0.45), dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-dir.z, 0, dir.x);
      const spine = (t: number) => new THREE.Vector3(x, y + 0.44 + rise * (1.5 * t - 0.72 * t * t), z).addScaledVector(dir, reach * t * t * 1.4 + 0.05 * t);
      for (let i = 2; i < 22; i++) for (const s of [-1, 1]) {
        const t = i / 22, p = spine(t), q = spine(Math.min(1, t + 0.05)), len = h * 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)), tip = p.clone().addScaledVector(side, s * len).lerp(q, 0.5).add(new THREE.Vector3(0, -len * 0.35, 0)), k = 0.55 + r() * 0.5;
        for (const v of [p, q, tip]) { pos.push(v.x, v.y, v.z); nor.push(dir.x * 0.4, 0.85, dir.z * 0.4); uv.push(0, 0); col.push(0.1 * k, 0.23 * k, 0.07 * k); }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [n, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(list, size));
    put('blade', g);
  };
  /** Swivel chair facing -z. */
  const chair = (x: number, z: number, turn: number, metal: Mat = 'gold', shell: Mat = 'leather') => group(x, 0.02, z, turn, () => {
    soft(shell, 0.54, 0.11, 0.52, 0.05, 0, 0.49, 0);
    const back = new RoundedBoxGeometry(0.56, 0.6, 0.09, 6, 0.04), p = back.attributes.position!;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i); p.setZ(i, p.getZ(i) - px * px * 0.9 + (py + 0.3) * 0.16); p.setX(i, px * (1 - Math.max(0, py) * 0.35)); }
    back.computeVertexNormals(); put(shell, at(back, 0, 0.82, 0.27));
    for (const s of [-1, 1]) { soft(shell, 0.06, 0.05, 0.38, 0.02, s * 0.3, 0.69, 0.03); soft(shell, 0.055, 0.22, 0.12, 0.02, s * 0.3, 0.58, 0.14); }
    rod(metal, 0.028, 0.32, 0, 0.13, 0);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; put(metal, at(new THREE.BoxGeometry(0.3, 0.03, 0.04), Math.cos(a) * 0.16, 0.12, -Math.sin(a) * 0.16, a)); put('black', at(new THREE.SphereGeometry(0.035, 10, 8), Math.cos(a) * 0.31, 0.04, -Math.sin(a) * 0.31)); }
  });
  const armchair = (x: number, z: number, turn: number, m: Mat, w = 0.86) => group(x, 0.02, z, turn, () => {
    soft(m, w, 0.26, 0.8, 0.08, 0, 0.32, 0); soft(m, w, 0.5, 0.2, 0.08, 0, 0.58, 0.36, 0, 0.12);
    for (const s of [-1, 1]) { soft(m, 0.16, 0.42, 0.84, 0.07, s * (w / 2), 0.4, 0.02); for (const q of [-0.3, 0.32]) rod('gold', 0.014, 0.2, s * (w / 2 - 0.06), 0, q); }
    const seats = Math.max(1, Math.round(w / 0.85)), sw = (w - 0.2) / seats;
    for (let i = 0; i < seats; i++) soft(m, sw - 0.02, 0.15, 0.62, 0.06, (i - (seats - 1) / 2) * sw, 0.49, -0.06);
  });
  const books = (x0: number, x1: number, y: number, z: number, seed: number, along: 'x' | 'z' = 'x') => {
    const r = tex.seeded(seed); const tones: Mat[] = ['white', 'navy', 'fabric', 'leather', 'gold', 'white', 'slat'];
    for (let x = x0; x < x1 - 0.05;) { const w = 0.025 + r() * 0.03, h = 0.2 + r() * 0.1, m = tones[Math.floor(r() * tones.length)]!; if (along === 'x') b(m, w, h, 0.19, x + w / 2, y, z); else b(m, 0.19, h, w, z, y, x + w / 2); x += w + 0.002; if (r() < 0.09) x += 0.12 + r() * 0.2; }
  };

  const add = (map: typeof parts, to: THREE.Object3D) => {
    for (const [m, list] of map) {
      const color = m === 'blade' || m === 'leaf';
      for (const g of list) if (color !== Boolean(g.attributes.color)) g.deleteAttribute('color');
      const mesh = new THREE.Mesh(mergeGeometries(list)!, mats[m]); list.forEach((g) => g.dispose()); mesh.name = m;
      mesh.castShadow = !['glass', 'line', 'lamp', 'bulb', 'lawn', 'road', 'paving', 'tile', 'oak'].includes(m); mesh.receiveShadow = m !== 'glass'; to.add(mesh);
    }
  };
  /** Runs `make` and returns what it built, apart from the rest. */
  const apart = (make: () => void) => { const own = new Map<Mat, THREE.BufferGeometry[]>(); into = own; make(); into = parts; return own; };
  return { mats, parts, put, b, span, at, soft, rod, group, plant, chair, armchair, books, add, apart };
}

export function buildPavilion(): Pavilion {
  const { mats, parts, put, b, span, at, soft, rod, plant, chair, armchair, books, add, apart } = kit();

  /* Site */
  span('lawn', -90, 90, -0.3, -0.02, -110, 70);
  span('paving', -17, 19, -0.2, 0.02, 0, 5.4); span('paving', DOOR - 3.2, DOOR + 3.2, -0.2, 0.02, 5.4, 13.4);
  span('paving', -90, 90, -0.2, 0.02, 13.4, 16); span('road', -90, 90, -0.2, 0, 16.3, 27); span('concrete', -90, 90, -0.2, 0.09, 16, 16.3); span('concrete', -90, 90, -0.2, 0.09, 27, 27.3);
  for (const x of [DOOR - 2.9, DOOR + 2.9]) for (let z = 6.6; z < 13; z += 2.1) { b('steel', 0.12, 0.62, 0.12, x, 0, z); b('line', 0.13, 0.05, 0.13, x, 0.5, z); }

  /* Shell: floors, walls and roof */
  span('tile', L, R, -0.1, 0.02, 0, -8.2); span('oak', L, R, -0.1, 0.02, -8.2, -20); span('tile', L, R, -0.1, 0.02, -20, BACK);
  span('steel', L - 3.4, R + 0.7, TOP + 0.22, TOP + 0.95, 3.6, -9.2); // the floating roof
  span('black', L - 3.2, R + 0.5, TOP + 0.16, TOP + 0.22, 3.4, -9);
  for (let x = L - 3.1; x < R + 0.45; x += 0.2) span('slat', x, x + 0.115, TOP, TOP + 0.16, 3.4, -9);
  span('steel', L - 0.15, R, TOP, TOP + 0.6, -9.2, BACK - 0.2);
  span('stone', R, R + 0.4, 0, TOP + 0.2, 0.25, -9.4);
  span('plaster', R, R + 0.3, 0, TOP, -9.4, BACK);
  span('panel', L - 0.2, R, 0, TOP, BACK, BACK - 0.3);
  span('panel', L, R, 3.62, TOP, -8.4, -8.15); // the upper floor seen from the lobby
  span('ceiling', L, R, 3.5, 3.62, -8.2, BACK);

  /* Curtain wall. The front is glass, with a sliding door at x = -4 */
  const pane = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => span('glass', x0, x1, y0, y1, z0, z1);
  const bay = (R - L) / 7;
  for (let i = 0; i <= 7; i++) { const x = L + bay * i; span('steel', x - 0.05, x + 0.05, 0, TOP, 0.1, -0.1); }
  for (const y of [0, 3.3, 5.45, TOP - 0.1]) { if (y) span('steel', L, R, y, y + 0.1, 0.09, -0.09); }
  const d0 = L + bay * 3, d1 = d0 + bay; // the middle bay holds the door
  pane(L, d0, 0, 3.3, 0.01, -0.01); pane(d1, R, 0, 3.3, 0.01, -0.01); pane(L, R, 3.4, TOP, 0.01, -0.01);
  span('steel', L, d0, 0, 0.08, 0.08, -0.08); span('steel', d1, R, 0, 0.08, 0.08, -0.08);
  for (let i = 0; i <= 4; i++) { const z = -2.05 * i; span('steel', L - 0.1, L + 0.1, 0, TOP, z + 0.05, z - 0.05); }
  for (const y of [0, 3.3, 5.45, TOP - 0.1]) span('steel', L - 0.09, L + 0.09, y, y + 0.1, 0, -8.2);
  pane(L - 0.01, L + 0.01, 0, TOP, 0, -8.2);
  // Golden portal
  for (const x of [d0 - 0.09, d1 + 0.09]) span('gold', x - 0.09, x + 0.09, 0, 3.36, 0.5, -0.3);
  span('gold', d0 - 0.18, d1 + 0.18, 3.3, 3.48, 0.5, -0.3); span('line', d0 + 0.1, d1 - 0.1, 3.285, 3.3, 0.3, 0.26);

  /* West side behind the lobby: full windows with deep frames below, a slatted upper floor */
  for (let z = -8.2; z > BACK + 0.5; z -= 2.15) { span('steel', L - 0.45, L + 0.06, 0, 3.62, z + 0.07, z - 0.07); }
  span('steel', L - 0.2, L + 0.06, 0, 0.22, -8.2, BACK); span('steel', L - 0.45, L + 0.06, 3.1, 3.62, -8.2, BACK);
  pane(L - 0.01, L + 0.01, 0.22, 3.1, -8.2, BACK);
  span('panel', L - 0.2, L, 3.62, 4.4, -8.2, BACK); span('panel', L - 0.2, L, 6.7, TOP, -8.2, BACK);
  span('room', L + 1.4, L + 1.5, 4.2, 6.9, -8.6, BACK); pane(L - 0.06, L - 0.04, 4.4, 6.7, -8.2, BACK);
  for (let z = -8.4; z > BACK; z -= 0.42) span('steel', L - 0.42, L - 0.1, 4.2, 6.9, z, z - 0.07);

  /* East wing: panels, tall window bays and fins */
  span('panel', R + 0.4, W, 6.5, TOP - 0.2, -1.4, -1.8); span('panel', R + 0.4, W, 0, 0.5, -1.4, -1.8); span('panel', R + 0.4, W, 3.2, 3.95, -1.4, -1.8);
  for (const x of [R + 0.4, 5.6, 8.8, 12, 15.2]) span('panel', x, x + 0.8, 0.5, 6.5, -1.4, -1.8);
  for (const [y0, y1] of [[0.5, 3.2], [3.95, 6.5]] as const) {
    pane(R + 0.4, W, y0, y1, -1.7, -1.72); span('room', R + 0.4, W, y0 - 0.4, y1 + 0.3, -5.2, -5.3); span('ceiling', R + 0.4, W, y1, y1 + 0.05, -1.8, -5.2);
    for (const x of [4.4, 7.6, 10.8, 14]) { span('steel', x - 0.04, x + 0.04, y0, y1, -1.62, -1.76); b('lamp', 1.3, 0.03, 0.08, x, y1 - 0.06, -3); b('black', 1.5, 0.05, 0.7, x, y0 + 0.35, -3.6); soft('leather', 0.6, 0.8, 0.12, 0.05, x, y0 + 0.65, -3.2); }
    span('steel', R + 0.4, W, y0, y0 + 0.07, -1.62, -1.76); span('steel', R + 0.4, W, y1 - 0.07, y1, -1.62, -1.76);
  }
  span('steel', R + 0.4, W + 0.5, TOP - 0.2, TOP + 0.25, -0.7, -16.4); span('panel', W, W + 0.3, 0, TOP - 0.2, -1.4, -16); span('panel', R, W, 0, TOP, -16, -16.3);
  for (let x = 12.05; x < 16.1; x += 0.36) span('steel', x, x + 0.1, 0.1, TOP - 0.2, -0.95, -1.4);

  /* Furniture */
  // Lobby: reception on the left, lounge on the right, rings of light overhead
  for (let x = L + 0.05; x < DOOR - 1.9; x += 0.13) span('slat', x, x + 0.07, 0, 3.5, -8.02, -8.12); // screen behind the desk
  span('black', L, DOOR - 1.9, 0, 3.5, -8.12, -8.2); span('line', L, DOOR - 1.9, 3.5, 3.53, -8, -8.03);
  for (let x = DOOR + 1.9; x < R; x += 0.13) span('slat', x, x + 0.07, 0, 3.5, -8.02, -8.12);
  span('black', DOOR + 1.9, R, 0, 3.5, -8.12, -8.2); span('line', DOOR + 1.9, R, 3.5, 3.53, -8, -8.03);
  for (const x of [DOOR - 1.9, DOOR + 1.9]) span('gold', x - 0.05, x + 0.05, 0, 3.5, -7.9, -8.3);
  span('gold', DOOR - 1.95, DOOR + 1.95, 3.42, 3.52, -7.9, -8.3);
  soft('nero', 3, 0.98, 0.7, 0.04, -7.9, 0.56, -6); span('gold', -9.4, -6.4, 0.02, 0.09, -5.66, -6.34); span('line', -9.36, -6.44, 0.075, 0.09, -5.63, -5.65); soft('white', 3.1, 0.05, 0.82, 0.02, -7.9, 1.08, -6);
  b('screen', 0.5, 0.3, 0.02, -8.4, 1.18, -6.1); rod('gold', 0.05, 0.22, -7, 1.1, -5.95, 0.07); plant(-9.4, -3.6, 1.7, 3, 'nero'); plant(-9.35, -1.1, 1.35, 8, 'nero');
  b('rug', 4.2, 0.015, 3.6, -0.55, 0.02, -4.4); armchair(0.95, -4.4, -Math.PI / 2, 'fabric', 2.5); armchair(-1.1, -6, Math.PI, 'navy'); armchair(-1.1, -2.7, 0, 'navy');
  rod('nero', 0.46, 0.05, -0.75, 0.38, -4.4, 0.46, 48); rod('gold', 0.05, 0.36, -0.75, 0.02, -4.4); rod('gold', 0.26, 0.02, -0.75, 0.02, -4.4, 0.26, 40); rod('gold', 0.05, 0.16, -0.7, 0.43, -4.3, 0.08); plant(1.35, -6.9, 2, 5, 'nero'); plant(1.4, -1.6, 1.6, 6, 'nero');
  span('gold', R - 0.05, R, 1.5, 3, -3.2, -5.6); span('nero', R - 0.07, R, 1.55, 2.95, -3.25, -5.55); span('line', R - 0.06, R, 3.06, 3.08, -3.2, -5.6);
  for (const [r, y, x, z] of [[1.7, 5.2, -4.3, -4.4], [1.15, 5.75, -3.7, -4], [0.72, 4.75, -4.5, -4.7]] as const) {
    put('gold', at(new THREE.TorusGeometry(r, 0.045, 14, 120), x, y, z, 0, Math.PI / 2)); put('line', at(new THREE.TorusGeometry(r - 0.035, 0.022, 10, 120), x, y - 0.03, z, 0, Math.PI / 2));
    for (let i = 0; i < 3; i++) rod('gold', 0.006, TOP - y, x + Math.cos(i * 2.09) * r, y, z + Math.sin(i * 2.09) * r, 0.006, 6);
  }

  // Studio: an aisle between slatted screens, with desks, track lights and shelves
  span('black', L, R, 3.3, 3.5, -8.4, -8.5); span('steel', DOOR - 3, DOOR + 3, 3.47, 3.5, -8.4, -19.9);
  for (const x of [DOOR - 1.1, DOOR + 1.1]) { span('black', x - 0.02, x + 0.02, 3.36, 3.4, -8.6, -19.6); for (let z = -9.4; z > -19.5; z -= 1.25) { rod('black', 0.045, 0.17, x, 3.18, z); rod('lamp', 0.036, 0.006, x, 3.174, z); } }
  for (const s of [-1, 1]) {
    for (let x = 0; x < 3; x += 0.115) { const c = DOOR + s * (3 + x); if (c > L && c < R) span('slat', c - 0.03, c + 0.03, 3.38, 3.5, -8.4, -19.9); }
    const edge = DOOR + s * 3; span('line', edge - 0.015, edge + 0.015, 3.42, 3.45, -8.5, -19.8);
    for (const z of [-9, -12.7, -16.4]) {
      const x0 = DOOR + s * 1.95, x1 = DOOR + s * 3.55;
      for (let i = 0; i < 13; i++) { const x = x0 + (x1 - x0) * (i / 12); span('slat', x - 0.028, x + 0.028, 0.06, 3.38, z + 0.05, z - 0.05); }
      span('black', x0 - 0.03 * s, x1, 0.02, 0.06, z + 0.06, z - 0.06); span('black', x0 - s * 0.06, x0 - s * 0.03, 0.02, 3.4, z + 0.06, z - 0.06); span('line', x0, x1, 3.36, 3.375, z + 0.07, z + 0.055);
      // Desk with a ribbed front, screen, lamp and chair
      const dz = z - 1.5, c = DOOR + s * 3.1;
      soft('timber', 2.3, 0.05, 1, 0.012, c, 0.76, dz); span('black', c - 1.1, c - 1.06, 0.02, 0.74, dz + 0.46, dz - 0.46); span('black', c + 1.06, c + 1.1, 0.02, 0.74, dz + 0.46, dz - 0.46);
      for (let i = 0; i < 22; i++) rod('fabric', 0.045, 0.5, c - 0.96 + i * 0.0915, 0.22, dz + 0.42, 0.045, 10);
      soft('screen', 0.68, 0.4, 0.025, 0.01, c + s * 0.25, 1.14, dz + 0.12); rod('steel', 0.015, 0.2, c + s * 0.25, 0.79, dz + 0.14); b('steel', 0.22, 0.012, 0.16, c + s * 0.25, 0.785, dz + 0.14); b('black', 0.42, 0.015, 0.13, c + s * 0.25, 0.785, dz - 0.2);
      rod('gold', 0.07, 0.015, c - s * 0.75, 0.785, dz + 0.2); rod('gold', 0.009, 0.46, c - s * 0.75, 0.79, dz + 0.2, 0.009, 8); put('gold', at(new THREE.ConeGeometry(0.085, 0.12, 24, 1, true), c - s * 0.68, 1.25, dz + 0.16)); put('bulb', at(new THREE.SphereGeometry(0.035, 14, 10), c - s * 0.68, 1.21, dz + 0.16));
      chair(c + s * 0.1, dz - 0.75, Math.PI + s * 0.35); books(c + s * 0.6 - 0.12, c + s * 0.6 + 0.22, 0.785, dz + 0.28, 40 + z * -3 + s);
    }
    plant(DOOR + s * 1.72, -19.2, 1.75, 30 + s, 'nero');
  }
  // Shelves against the wall
  for (let z = -9; z > -19.5; z -= 1.75) span('timber', R - 0.4, R, 0.02, 3.4, z + 0.02, z - 0.02);
  for (const y of [0.05, 0.62, 1.12, 1.62, 2.12, 2.62]) { span('timber', R - 0.4, R, y, y + 0.04, -9, -19.5); if (y > 0.5) { span('line', R - 0.06, R - 0.045, y - 0.015, y, -9, -19.5); for (let i = 0; i < 6; i++) if ((i + y * 10) % 4 > 0.8) books(-10.6 - i * 1.75, -9.15 - i * 1.75, y + 0.04, R - 0.2, Math.round(y * 100) + i, 'z'); } }
  span('plaster', L, DOOR - 1.6, 0, 3.5, -19.95, -20.1); span('plaster', DOOR + 1.6, R, 0, 3.5, -19.95, -20.1); // wall to the boardroom, with a wide opening
  for (const x of [DOOR - 1.6, DOOR + 1.6]) span('gold', x - 0.05, x + 0.05, 0, 3.3, -19.85, -20.2); span('gold', DOOR - 1.65, DOOR + 1.65, 3.24, 3.5, -19.85, -20.2);

  // Boardroom: long white table, black and gold chairs, light lines in the ceiling
  const C = -5, east = 0.4;
  span('nero', east, east + 0.1, 0, 3.5, -22.6, -33); for (let z = -20.2; z > -22.6; z -= 0.12) span('slat', east - 0.06, east + 0.02, 0, 3.5, z, z - 0.07);
  span('black', east + 0.02, east + 0.1, 0, 3.5, -20.1, -22.6); span('line', east - 0.05, east - 0.02, 0.05, 3.42, -22.62, -22.65);
  for (const y of [0.95, 1.6, 2.25]) { span('gold', east - 0.32, east, y, y + 0.025, -25, -31); span('line', east - 0.03, east - 0.01, y - 0.02, y, -25, -31); }
  books(-27, -25.4, 0.975, east - 0.15, 71, 'z'); books(-30.6, -29.4, 1.625, east - 0.15, 72, 'z'); put('white', at(new THREE.SphereGeometry(0.13, 28, 20), east - 0.16, 1.755, -26.2)); rod('gold', 0.06, 0.26, east - 0.16, 0.975, -28.4, 0.1); put('gold', at(new THREE.SphereGeometry(0.11, 28, 20), east - 0.16, 2.385, -28.2));
  span('panel', L, east, 0, 3.5, -33, -33.2); rod('concrete', 0.85, 3.5, C, 0, -32.6, 0.85, 64);
  for (const x of [-7.6, -2.4]) { span('black', x - 1.4, x + 1.4, 0, 3.5, -32.95, -33); span('line', x - 1.42, x - 1.4, 0, 3.5, -32.93, -32.96); span('line', x + 1.4, x + 1.42, 0, 3.5, -32.93, -32.96); }
  for (const s of [-1, 1]) {
    span('black', C + s * 1.2, C + s * 2, 3.44, 3.5, -20.8, -32); span('timber', C + s * 2, C + s * 2.35, 3.42, 3.5, -20.8, -32); span('line', C + s * 2.38, C + s * 2.42, 3.47, 3.49, -20.8, -32);
    for (let z = -22; z > -32; z -= 2) { rod('gold', 0.06, 0.012, C + s * 1.6, 3.43, z); rod('lamp', 0.045, 0.006, C + s * 1.6, 3.426, z); }
    plant(C + s * 2.3, -31.9, 2.1, 50 + s, 'nero');
    for (let i = 0; i < 5; i++) { const z = -24.3 - i * 1.2; chair(C + s * 1.32, z, s * (Math.PI / 2) + (i % 2 ? 0.06 : -0.05)); b('leather', 0.24, 0.012, 0.32, C + s * 0.62, 0.79, z); b('white', 0.2, 0.004, 0.28, C + s * 0.6, 0.802, z); }
  }
  chair(C, -23, 0); chair(C, -30.6, Math.PI);
  soft('white', 1.9, 0.055, 6.6, 0.02, C, 0.76, -26.7); for (const z of [-24.3, -29.1]) { span('gold', C - 0.6, C - 0.55, 0.02, 0.73, z + 0.4, z - 0.4); span('gold', C + 0.55, C + 0.6, 0.02, 0.73, z + 0.4, z - 0.4); span('gold', C - 0.6, C + 0.6, 0.02, 0.06, z + 0.4, z - 0.4); }
  b('nero', 0.4, 0.012, 3.6, C, 0.79, -26.7); plant(C, -26.7, 0.62, 77, 'nero', 0.45);
  for (let i = 0; i < 5; i++) { const x = C + (i - 2) * 0.32, y = 2.15 + ((i * 7) % 4) * 0.13, z = -26.7 + ((i % 2) - 0.5) * 0.9; rod('black', 0.006, 3.5 - y, x, y, z, 0.006, 6); rod('gold', 0.075, 0.22, x, y, z, 0.075); rod('bulb', 0.068, 0.05, x, y - 0.045, z); }

  /* Planting outside */
  const r = tex.seeded(9);
  const grass = (x0: number, x1: number, z0: number, z1: number, count: number, tall: number) => {
    const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [];
    for (let c = 0; c < count; c++) {
      const cx = x0 + r() * (x1 - x0), cz = z0 + r() * (z1 - z0), k = tall * (0.7 + r() * 0.5), warm = r();
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.283, out = (0.15 + r() * 0.55) * k, h = k * (0.65 + r() * 0.5), dx = Math.cos(a), dz = Math.sin(a), w = 0.009 + r() * 0.006, tone = 0.5 + r() * 0.6;
        const p = [[-dz * w, 0, dx * w], [dz * w, 0, -dx * w], [dx * out * 0.35 + dz * w, h * 0.7, dz * out * 0.35 - dx * w], [dx * out * 0.35 - dz * w, h * 0.7, dz * out * 0.35 + dx * w], [dx * out, h, dz * out]];
        for (const [t, up] of [[0, 0], [1, 0], [2, 0.7], [0, 0], [2, 0.7], [3, 0.7], [3, 0.7], [2, 0.7], [4, 1]] as const) { const v = p[t]!; pos.push(cx + v[0]!, v[1]!, cz + v[2]!); nor.push(dx * 0.35, 0.9, dz * 0.35); uv.push(0, 0); const g = tone * (0.35 + up * 0.65); col.push((0.17 + warm * 0.13) * g, 0.24 * g, 0.08 * g); }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [n, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(list, size));
    put('blade', g);
  };
  const bed = (x0: number, x1: number, z0: number, z1: number, count: number, tall: number) => { span('steel', x0 - 0.08, x1 + 0.08, 0, 0.3, z0 - 0.08, z0); span('steel', x0 - 0.08, x1 + 0.08, 0, 0.3, z1, z1 + 0.08); span('steel', x0 - 0.08, x0, 0, 0.3, z0, z1); span('steel', x1, x1 + 0.08, 0, 0.3, z0, z1); span('soil', x0, x1, 0, 0.26, z0, z1); grass(x0 + 0.15, x1 - 0.15, z0 + 0.15, z1 - 0.15, count, tall); };
  bed(-16, DOOR - 3.6, 5.6, 7, 70, 0.85); bed(DOOR + 3.6, 18, 5.6, 7, 110, 0.85); bed(-13.2, L - 0.9, -12, 1.4, 60, 0.75); bed(4, 11.6, -0.5, 0.6, 44, 0.65);
  const hedge = (w: number, h: number, d: number, x: number, z: number, seed: number) => {
    b('core', w * 0.96, h * 0.94, d * 0.94, x, 0, z);
    put('leaf', foliage(Math.round((w * h * 2 + d * h * 2 + w * d) * 170), 0.12, (q) => {
      const n = new THREE.Vector3(), p = new THREE.Vector3((q() - 0.5) * w, q() * h, (q() - 0.5) * d), side = q() * (w * h * 2 + d * h * 2 + w * d);
      if (side < w * h * 2) { n.z = q() < 0.5 ? -1 : 1; p.z = (n.z * d) / 2; } else if (side < w * h * 2 + d * h * 2) { n.x = q() < 0.5 ? -1 : 1; p.x = (n.x * w) / 2; } else { n.y = 1; p.y = h; }
      return { p: p.add(new THREE.Vector3(x, 0.05, z)), n: n.add(new THREE.Vector3(0, 0.3, 0)).normalize() };
    }, seed));
  };
  hedge(11, 0.7, 0.8, -13.4, 12.6, 4); hedge(17, 0.7, 0.8, 8.4, 12.6, 5); hedge(0.9, 1.1, 24, -17.4, -21, 6);

  const root = new THREE.Group();
  add(parts, root);
  const leaf = (side: 1 | -1) => {
    const g = new THREE.Group(), w = bay / 2;
    const own = apart(() => { span('glass', 0, side * w, 0.08, 3.2, -0.05, -0.07); for (const [a, c] of [[0, 0.05], [w - 0.05, w]] as const) span('steel', side * a, side * c, 0.03, 3.28, -0.02, -0.1);
    span('steel', 0, side * w, 0.03, 0.12, -0.02, -0.1); span('steel', 0, side * w, 3.2, 3.28, -0.02, -0.1); span('gold', side * 0.1, side * 0.13, 0.8, 2, 0.05, 0.02);
    }); add(own, g); g.position.x = DOOR; root.add(g); return g;
  };
  const doors: [THREE.Group, THREE.Group] = [leaf(-1), leaf(1)];

  /* Trees: [x, z, scale] */
  const near: [number, number, number][] = [[-31, 9, 1.1], [7.6, 9.8, 0.9], [12.6, 9.6, 1.05], [-22, 4, 1.2], [21, 6, 1.25], [-21, -12, 1.35], [-20.5, -24, 1.2], [22, -8, 1.4]], far: [number, number, number][] = [];
  for (let i = 0; i < 190; i++) { const a = r() * 6.283, d = 50 + r() * 36, x = Math.cos(a) * d - 2, z = Math.sin(a) * d - 8; if (z < 12 || z > 42) far.push([x, z, 1.4 + r() * 1.1]); }
  for (const [list, cards] of [[near, 1700], [far, 420]] as const) {
    const { crown, trunk } = treeGeometry(cards), m = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color();
    for (const [g, mat] of [[crown, mats.leaf], [trunk, mats.bark]] as const) {
      const mesh = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach(([x, z, s], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, -0.02, z), q, new THREE.Vector3(s, s, s))); if (mat === mats.leaf) mesh.setColorAt(i, tint.setRGB(0.86 + r() * 0.3, 0.88 + r() * 0.2, 0.8 + r() * 0.2)); });
      mesh.castShadow = list === near; mesh.receiveShadow = list === near; mesh.computeBoundingSphere(); root.add(mesh);
    }
  }
  return {
    root, materials: mats, doors,
    dispose: () => { root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); } },
  };
}

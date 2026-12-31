import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYERS, type Layer } from '@/config/models';
import * as tex from './textures';

/** A conceptual residence in metres. The front faces +Z and the ground is y = 0. It does not depict a real project. */
type Mat = 'stone' | 'concrete' | 'timber' | 'bronze' | 'glass' | 'interior' | 'lamp' | 'paving' | 'lawn' | 'water' | 'soil' | 'pipe' | 'leaf' | 'bark' | 'core';
export interface BuiltModel {
  root: THREE.Group;
  layers: Record<Layer, THREE.Group>;
  materials: Partial<Record<Mat, THREE.MeshStandardMaterial>>;
  dispose: () => void;
}
export interface BuildOptions { detail: 'high' | 'low'; surroundings?: boolean; lamps?: number; site?: 'full' | 'plate'; }

const TILE: Partial<Record<Mat, number>> = { stone: 2.4, concrete: 3, timber: 1.6, paving: 3.2, lawn: 3.4, water: 7 };

/** Box with texture coordinates in metres, so stone courses keep one scale on every wall. */
export function box(w: number, h: number, d: number, x: number, y: number, z: number, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, z);
  const p = g.attributes.position!, n = g.attributes.normal!, uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    uv.setXY(i, (ax > 0.5 ? p.getZ(i) : p.getX(i)) / tile, (ay > 0.5 ? p.getZ(i) : p.getY(i)) / tile);
  }
  return g;
}

/** Fluted column, after the pillar in the company logo. */
export function flutedColumn(radius: number, height: number, flutes = 16, steps = 4) {
  const shape = new THREE.Shape(), total = flutes * steps;
  for (let i = 0; i <= total; i++) {
    const a = (i / total) * Math.PI * 2, cut = Math.pow(Math.abs(Math.sin((i / steps) * Math.PI)), 0.8);
    const r = radius * (1 - cut * 0.085);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(r, 0);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Leaf cards whose normals point away from the crown's centre, which gives soft, volumetric shading. */
export function foliage(count: number, size: number, place: (r: () => number) => { p: THREE.Vector3; n: THREE.Vector3 }, seed: number) {
  const r = tex.seeded(seed), pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const { p, n } = place(r), s = size * (0.7 + r() * 0.6), shade = 0.62 + r() * 0.5;
    q.setFromEuler(e.set(r() * 6.3, r() * 6.3, r() * 6.3));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => {
      v.set(a! * s, b! * s, 0).applyQuaternion(q).add(p);
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((a! + 1) / 2, (b! + 1) / 2);
      col.push(shade * (1 + r() * 0.12), shade, shade * 0.86);
    });
    const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export function treeGeometry(cards: number) {
  const blobs = [[0, 5.2, 0, 1.9], [1.2, 4.6, 0.5, 1.35], [-1.15, 4.5, -0.3, 1.4], [0.2, 4.4, -1.2, 1.3], [-0.3, 4.3, 1.2, 1.25], [0.5, 6.3, -0.2, 1.2]] as const;
  const crown = foliage(cards, cards > 500 ? 0.34 : 0.52, (r) => {
    const b = blobs[Math.floor(r() * blobs.length)]!;
    const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    const p = d.clone().multiplyScalar(b[3] * (0.62 + r() * 0.42)); p.y *= 0.82;
    return { p: p.add(new THREE.Vector3(b[0], b[1], b[2])), n: d.add(new THREE.Vector3(0, 0.35, 0)).normalize() };
  }, 3);
  const limb = (h: number, r0: number, r1: number, x: number, z: number, lean: number, turn: number, y = 0) => {
    const g = new THREE.CylinderGeometry(r1, r0, h, 7, 1); g.translate(0, h / 2, 0); g.rotateZ(lean); g.rotateY(turn); g.translate(x, y, z); return g;
  };
  const trunk = mergeGeometries([
    limb(4.2, 0.15, 0.08, 0, 0, 0.03, 0), limb(2.4, 0.075, 0.03, 0, 0, 0.55, 0.4, 2.4), limb(2.4, 0.075, 0.03, 0, 0, 0.6, 2.5, 2.2), limb(2.3, 0.07, 0.03, 0, 0, 0.5, 4.4, 2.6),
  ])!;
  return { crown, trunk };
}

function createMaterials(size: number) {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const leaf = std({ map: tex.leaves(), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  // Keep the outward normals on both sides of a card.
  leaf.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;'); };
  return {
    stone: std({ ...tex.travertine(size), bumpScale: 1.4, roughness: 0.78 }),
    concrete: std({ ...tex.concrete(size / 2), bumpScale: 0.8, roughness: 0.86 }),
    timber: std({ ...tex.timber(size / 2), bumpScale: 1, roughness: 0.62 }),
    bronze: std({ color: '#6d553b', metalness: 0.88, roughness: 0.36 }),
    glass: std({ color: '#31475a', metalness: 0.55, roughness: 0.05, transparent: true, opacity: 0.44, envMapIntensity: 1.7, depthWrite: false }),
    interior: std({ color: '#c9b492', roughness: 0.9, emissive: '#ffbd73', emissiveIntensity: 0.1 }),
    lamp: std({ color: '#fff1da', emissive: '#ffca86', emissiveIntensity: 1 }),
    paving: std({ ...tex.paving(size), bumpScale: 1, roughness: 0.82 }),
    lawn: std({ ...tex.lawn(size), bumpScale: 0.9, roughness: 1 }),
    water: std({ color: '#24505b', metalness: 0.25, roughness: 0.06, bumpMap: tex.ripples(256), bumpScale: 0.7, envMapIntensity: 1.35 }),
    soil: std({ color: '#75634b', roughness: 1 }),
    pipe: std({ color: '#b27c58', metalness: 0.65, roughness: 0.4 }),
    leaf,
    bark: std({ color: '#4b4139', roughness: 0.95 }),
    core: std({ color: '#2b3819', roughness: 1 }),
  } satisfies Record<Mat, THREE.MeshStandardMaterial>;
}

export function buildResidence({ detail, surroundings = false, lamps = 0.5, site = 'full' }: BuildOptions): BuiltModel {
  const high = detail === 'high';
  const mats = createMaterials(high ? 512 : 256);
  const parts = new Map<string, THREE.BufferGeometry[]>();
  const put = (layer: Layer, mat: Mat, g: THREE.BufferGeometry) => {
    const key = `${layer}|${mat}`;
    if (!parts.has(key)) parts.set(key, []);
    const flat = g.index ? g.toNonIndexed() : g;
    parts.get(key)!.push(flat);
  };
  /** Width, height, depth, then the centre in x, the BASE in y, and the centre in z. */
  const b = (layer: Layer, mat: Mat, w: number, h: number, d: number, x: number, y: number, z: number) => put(layer, mat, box(w, h, d, x, y + h / 2, z, TILE[mat]));

  /* Foundation: footings, ground beams, plinth and entrance steps */
  for (const x of [-12, -6, 0, 6, 12]) for (const z of [-5, 0, 5]) b('foundation', 'concrete', 1.5, 0.5, 1.5, x, -0.9, z);
  for (const z of [-5, 0, 5]) b('foundation', 'concrete', 25, 0.4, 0.4, 0, -0.5, z);
  for (const x of [-12, -6, 0, 6, 12]) b('foundation', 'concrete', 0.4, 0.4, 10.4, x, -0.5, 0);
  b('foundation', 'stone', 28, 0.6, 14, 0, 0, 0);
  b('foundation', 'stone', 10.4, 0.6, 4.4, 0, 0, 9);
  for (let i = 0; i < 3; i++) b('foundation', 'stone', 8.4, 0.45 - i * 0.15, 0.42, 0, 0, 11.4 + i * 0.42);

  /* Infrastructure: service core, risers, ducts and drainage */
  b('infrastructure', 'concrete', 2.6, 11, 0.24, 0, 0.6, -4.9); b('infrastructure', 'concrete', 2.6, 11, 0.24, 0, 0.6, -2.3);
  b('infrastructure', 'concrete', 0.24, 11, 2.4, -1.2, 0.6, -3.6);
  const pipe = (r: number, l: number, axis: 'x' | 'y' | 'z', x: number, y: number, z: number) => {
    const g = new THREE.CylinderGeometry(r, r, l, 10); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); put('infrastructure', 'pipe', g);
  };
  for (const y of [3.95, 7.55]) {
    pipe(0.13, 23, 'x', 0, y, -1.6); pipe(0.08, 23, 'x', 0, y, -1.1); pipe(0.08, 23, 'x', 0, y, -2.05);
    for (const x of [-10.5, -7, 7, 10.5]) pipe(0.07, 6, 'z', x, y, 1);
  }
  for (const [x, z] of [[1.7, -4.4], [1.7, -3.6], [1.7, -2.8]] as const) pipe(0.1, 10.6, 'y', x, 5.9, z);

  /* Structure: columns, floor plates and roof slab */
  for (const x of [-12.6, -8.4, -4.4, 4.4, 8.4, 12.6]) for (const z of [-5.6, 0, 5.2]) b('structure', 'concrete', 0.36, 10.4, 0.36, x, 0.6, z);
  for (const y of [4.1, 7.7]) { b('structure', 'concrete', 9, 0.34, 12, -8.9, y, -0.2); b('structure', 'concrete', 9, 0.34, 12, 8.9, y, -0.2); b('structure', 'concrete', 8.8, 0.34, 6.4, 0, y, -3); }
  b('structure', 'concrete', 27, 0.36, 12.6, 0, 11, -0.2);
  for (let i = 0; i < 12; i++) b('structure', 'concrete', 2.2, 0.16, 0.32, 3, 0.6 + i * 0.3, 1.2 - i * 0.32);

  /* Facade: the entrance colonnade */
  const colH = 9.5, column = flutedColumn(0.44, colH, 18, high ? 5 : 3);
  for (const x of [-4.2, -1.75, 1.75, 4.2]) {
    const g = column.clone(); g.translate(x, 0.98, 9.9); put('facade', 'stone', g);
    b('facade', 'stone', 1.24, 0.2, 1.24, x, 0.6, 9.9); b('facade', 'stone', 1.06, 0.18, 1.06, x, 0.8, 9.9);
    b('facade', 'stone', 1.06, 0.2, 1.06, x, 10.48, 9.9); b('facade', 'stone', 1.3, 0.24, 1.3, x, 10.68, 9.9);
  }
  b('facade', 'stone', 11, 0.95, 6, 0, 10.92, 8.2); b('facade', 'stone', 11.6, 0.26, 6.6, 0, 11.87, 8.2); b('facade', 'timber', 10.2, 0.06, 5.2, 0, 10.88, 8.1);
  for (const x of [-3, 0, 3]) for (const z of [7, 9]) b('facade', 'lamp', 0.22, 0.04, 0.22, x, 10.85, z);
  // Recessed double-height entrance
  b('facade', 'stone', 1.7, 10.4, 0.5, -3.55, 0.6, 5.2); b('facade', 'stone', 1.7, 10.4, 0.5, 3.55, 0.6, 5.2);
  b('facade', 'glass', 5.4, 10.4, 0.06, 0, 0.6, 5.1);
  for (const x of [-2.7, -1.35, 0, 1.35, 2.7]) b('facade', 'bronze', 0.09, 10.4, 0.16, x, 0.6, 5.14);
  for (const y of [3.7, 7.2]) b('facade', 'bronze', 5.4, 0.12, 0.16, 0, y, 5.14);
  b('facade', 'timber', 2.5, 3.02, 0.12, 0, 0.64, 5.22);
  b('facade', 'bronze', 0.05, 1.5, 0.08, -0.16, 1.4, 5.34); b('facade', 'bronze', 0.05, 1.5, 0.08, 0.16, 1.4, 5.34);

  /* Facade: wings. The left is a stone volume with deep openings, the right a glazed base under a floating stone frame. */
  const glazing = (x0: number, x1: number, y: number, h: number, z: number, bays: number) => {
    const w = x1 - x0; b('facade', 'glass', w, h, 0.06, (x0 + x1) / 2, y, z);
    for (let i = 0; i <= bays; i++) b('facade', 'bronze', 0.07, h, 0.14, x0 + (w * i) / bays, y, z + 0.03);
    b('facade', 'bronze', w, 0.07, 0.14, (x0 + x1) / 2, y, z + 0.03); b('facade', 'bronze', w, 0.07, 0.14, (x0 + x1) / 2, y + h - 0.07, z + 0.03);
  };
  for (const [y, h] of [[0.6, 3.5], [4.44, 3.26], [8.04, 2.96]] as const) {
    b('facade', 'stone', 1.3, h, 0.6, -12.85, y, 5.6); b('facade', 'stone', 0.9, h, 0.6, -9, y, 5.6); b('facade', 'stone', 0.9, h, 0.6, -4.9, y, 5.6);
    glazing(-12.2, -9.45, y, h, 5.35, 2); glazing(-8.55, -5.35, y, h, 5.35, 3);
  }
  for (const y of [4.02, 7.62, 10.96]) b('facade', 'stone', 9.4, 0.5, 0.9, -8.85, y, 5.6);
  for (const y of [4.52, 8.12]) { b('facade', 'glass', 7, 0.95, 0.04, -8.8, y, 6.02); b('facade', 'bronze', 7, 0.05, 0.08, -8.8, y + 0.95, 6.02); }
  b('facade', 'stone', 0.4, 10.8, 12, -13.4, 0.6, -0.2);
  glazing(4.5, 13.2, 0.6, 3.5, 4.4, 6);
  b('facade', 'stone', 9.8, 0.5, 4.2, 9, 4.02, 6); b('facade', 'stone', 9.8, 0.55, 4.2, 9, 10.95, 6);
  b('facade', 'stone', 0.5, 6.5, 4.2, 4.35, 4.5, 6); b('facade', 'stone', 0.5, 6.5, 4.2, 13.65, 4.5, 6);
  b('facade', 'timber', 8.8, 0.05, 3.6, 9, 3.97, 6);
  glazing(4.6, 13.4, 4.52, 6.43, 6.1, 6); b('facade', 'stone', 8.8, 0.44, 0.4, 9, 7.58, 6.2);
  for (let i = 0; i < 15; i++) b('facade', 'timber', 0.09, 6.43, 0.34, 9.5 + i * 0.27, 4.52, 7.5);
  for (const x of [6, 9, 12]) b('facade', 'lamp', 0.2, 0.04, 0.2, x, 3.93, 6);
  b('facade', 'stone', 0.4, 10.8, 12, 13.4, 0.6, -2.2);
  b('facade', 'stone', 27, 10.8, 0.4, 0, 0.6, -6.3);
  b('facade', 'stone', 27.4, 0.5, 12.9, 0, 11.36, -0.3); b('facade', 'concrete', 6, 1.5, 4, 0, 11.86, -3.4);
  // Rooms behind the glass
  for (const y of [0.62, 4.46, 8.06]) { b('facade', 'interior', 8.6, 3, 0.1, -8.9, y, 0.6); b('facade', 'interior', 8.6, 3, 0.1, 8.9, y, 0.6); }
  for (const y of [3.86, 7.46, 10.8]) for (const x of [-11, -7, 6.4, 9, 11.6]) b('facade', 'lamp', 1.5, 0.04, 0.09, x, y, 3.4);
  b('facade', 'interior', 8, 10, 0.1, 0, 0.62, 0.4);

  /* Landscape */
  if (site === 'full') b('landscape', 'lawn', 260, 0.3, 260, 0, -0.32, 0);
  else { b('landscape', 'soil', 40, 0.5, 34, 0, -0.62, 3); b('landscape', 'lawn', 40, 0.12, 34, 0, -0.12, 3); }
  const pathEnd = site === 'full' ? 46 : 20;
  for (let z = 13.4; z < pathEnd; z += 1.7) b('landscape', 'paving', 5.2, 0.09, 1.58, 0, -0.03, z);
  b('landscape', 'paving', 28, 0.08, 2.2, 0, -0.03, 8.2);
  b('landscape', 'stone', 10.6, 0.34, 5.6, 9.6, -0.1, 14.6); b('landscape', 'water', 9.8, 0.02, 4.8, 9.6, 0.235, 14.6);
  const hedge = (w: number, h: number, d: number, x: number, z: number, seed: number) => {
    b('landscape', 'soil', w + 0.2, 0.05, d + 0.2, x, 0, z); b('landscape', 'core', w * 0.94, h * 0.95, d * 0.97, x, 0.02, z);
    const density = high ? 58 : 18, cards = foliage(Math.round((w * h * 2 + d * h * 2 + w * d) * density), high ? 0.12 : 0.2, (r) => {
      const n = new THREE.Vector3(), p = new THREE.Vector3((r() - 0.5) * w, r() * h, (r() - 0.5) * d), side = r() * (w * h * 2 + d * h * 2 + w * d);
      if (side < w * h * 2) { n.z = r() < 0.5 ? -1 : 1; p.z = (n.z * d) / 2; } else if (side < w * h * 2 + d * h * 2) { n.x = r() < 0.5 ? -1 : 1; p.x = (n.x * w) / 2; } else { n.y = 1; p.y = h; }
      return { p: p.add(new THREE.Vector3(x, 0.06, z)), n: n.add(new THREE.Vector3(0, 0.3, 0)).normalize() };
    }, seed);
    put('landscape', 'leaf', cards);
  };
  const hedgeEnd = site === 'full' ? 30 : 19;
  for (let z = 14.6, s = 20; z < hedgeEnd; z += 5.2, s++) { hedge(0.9, 0.8, 4.2, -3.6, z, s); if (z > 19 || site === 'plate') hedge(0.9, 0.8, 4.2, 3.6, z, s + 40); }
  hedge(7.4, 0.75, 0.9, -9.4, 7.4, 90);

  const root = new THREE.Group();
  const layers = Object.fromEntries(LAYERS.map((l) => { const g = new THREE.Group(); g.name = l; root.add(g); return [l, g]; })) as Record<Layer, THREE.Group>;
  for (const [key, list] of parts) {
    const [layer, mat] = key.split('|') as [Layer, Mat];
    const mesh = new THREE.Mesh(mergeGeometries(list)!, mats[mat]);
    list.forEach((g) => g.dispose());
    mesh.name = mat;
    mesh.castShadow = !['glass', 'lawn', 'water', 'lamp', 'interior'].includes(mat);
    mesh.receiveShadow = mat !== 'glass' && mat !== 'lamp';
    layers[layer].add(mesh);
  }
  column.dispose();

  /* Trees: [x, z, scale] */
  const near: [number, number, number][] = site === 'full'
    ? [[-16.6, 9, 1.3], [-15.2, 17.5, 1.15], [-14.6, 26, 1.3], [-15.5, 35, 1.25], [17.8, 8, 1.35], [18.2, 16.5, 1.2], [15.6, 24.5, 1.25], [16.4, 33, 1.3], [-10.6, 12.6, 0.62]]
    : [[-7.2, 15.5, 0.85], [-12.6, 13, 1], [-17, 5, 1.1], [17, 4, 1.05], [17, -8, 1], [-17, -8, 1.1], [-6.4, 18.4, 0.7]];
  const far: [number, number, number][] = [];
  if (surroundings) {
    const r = tex.seeded(77);
    for (let i = 0; i < (high ? 110 : 44); i++) {
      const a = Math.PI * (0.92 + r() * 1.16), d = 30 + r() * 52, x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d + 6;
      if (Math.abs(x) > 19 || z < -13) far.push([x, z, 1.1 + r() * 0.9]);
    }
  }
  const plant = (list: [number, number, number][], cards: number) => {
    if (!list.length) return;
    const { crown, trunk } = treeGeometry(cards), r = tex.seeded(list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color();
    for (const [g, mat] of [[crown, mats.leaf], [trunk, mats.bark]] as const) {
      const mesh = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach(([x, z, s], i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4);
        mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s * (0.92 + ((i * 37) % 10) / 45), s)));
        if (mat === mats.leaf) mesh.setColorAt(i, tint.setRGB(0.86 + r() * 0.3, 0.88 + r() * 0.2, 0.8 + r() * 0.2));
      });
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'tree'; mesh.computeBoundingSphere();
      layers.landscape.add(mesh);
    }
  };
  plant(near, high ? 1500 : 420);
  plant(far, high ? 300 : 130);

  if (surroundings) {
    // Neighbouring homes, simplified because they are only seen from afar.
    const pieces: Record<'stone' | 'glass' | 'timber', THREE.BufferGeometry[]> = { stone: [], glass: [], timber: [] };
    for (const [x, z, k] of [[-37, -13, 1], [37, -15, -1], [-34, -42, -1], [35, -46, 1]] as const) {
      const add = (m: keyof typeof pieces, w: number, h: number, d: number, dx: number, y: number, dz: number) => pieces[m].push(box(w, h, d, x + dx * k, y + h / 2, z + dz, TILE[m]));
      add('stone', 15, 0.5, 11, 0, 0, 0); add('glass', 14, 3.2, 9.4, 0, 0.5, 0); add('stone', 5, 7, 10, -5, 0.5, 0.2);
      add('stone', 15.6, 0.5, 11, 0, 3.7, 0); add('glass', 9.4, 3, 8.6, 2.4, 4.2, 0); add('stone', 11, 0.5, 10.4, 2.4, 7.2, 0.4); add('timber', 2.6, 3, 0.3, 5.4, 4.2, 4.5);
    }
    for (const m of ['stone', 'glass', 'timber'] as const) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces[m])!, mats[m]); pieces[m].forEach((g) => g.dispose());
      mesh.castShadow = false; mesh.receiveShadow = false; layers.landscape.add(mesh);
    }
  }
  mats.lamp.emissiveIntensity = lamps * 1.6;
  mats.interior.emissiveIntensity = lamps > 1 ? lamps * 0.17 : lamps * 0.2;
  // After sunset the rooms outshine the reflections.
  if (lamps > 1) { mats.interior.emissive.set('#ff9440'); mats.interior.color.set('#a87f52'); mats.glass.opacity = 0.2; mats.glass.envMapIntensity = 0.8; }

  return {
    root, layers, materials: mats,
    dispose: () => {
      root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); });
      for (const m of Object.values(mats)) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); }
    },
  };
}

import * as THREE from 'three';

/** Small seeded generator, so every visit draws the same building. */
export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Value noise that repeats every `period` cells, so textures tile without seams. */
function noise(seed: number) {
  const r = seeded(seed);
  const grid = Float32Array.from({ length: 65536 }, r);
  const s = (t: number) => t * t * (3 - 2 * t);
  const at = (x: number, y: number, px: number, py: number) => grid[((((y % py) + py) % py) * 251 + (((x % px) + px) % px)) & 65535]!;
  const one = (x: number, y: number, px: number, py: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), v = s(y - yi);
    const a = at(xi, yi, px, py), b = at(xi + 1, yi, px, py), c = at(xi, yi + 1, px, py), d = at(xi + 1, yi + 1, px, py);
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
  };
  return (u: number, v: number, fx: number, fy: number, octaves = 4) => {
    let sum = 0, amp = 0.5, total = 0;
    for (let o = 0; o < octaves; o++) { sum += one(u * fx, v * fy, fx, fy) * amp; total += amp; amp *= 0.5; fx *= 2; fy *= 2; }
    return sum / total;
  };
}

type Shade = (u: number, v: number) => [number, number, number, number];
/** `shade` returns r, g, b and height (0 to 1). The height becomes the bump map. */
function paint(size: number, shade: Shade) {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const color = make(), bump = make();
  const cc = color.getContext('2d')!, bc = bump.getContext('2d')!;
  const ci = cc.createImageData(size, size), bi = bc.createImageData(size, size);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
    const [r, g, b, h] = shade(x / size, y / size);
    ci.data[i] = r; ci.data[i + 1] = g; ci.data[i + 2] = b; ci.data[i + 3] = 255;
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = h * 255; bi.data[i + 3] = 255;
  }
  cc.putImageData(ci, 0, 0); bc.putImageData(bi, 0, 0);
  return { color, bump };
}

/** Painting a surface takes far longer than uploading it, so each one is painted once and shared by all scenes. */
function surface(draw: (size: number) => ReturnType<typeof paint>) {
  const painted = new Map<number, ReturnType<typeof paint>>();
  const wrap = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (size: number) => {
    // A larger one that already exists serves smaller requests too.
    let p = painted.get(size) ?? [...painted].find(([s]) => s > size)?.[1]; if (!p) painted.set(size, (p = draw(size)));
    return { map: wrap(p.color, true), bumpMap: wrap(p.bump, false) };
  };
}

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t) as [number, number, number];
const joint = (t: number, n: number, w: number) => { const f = (t * n) % 1; return f < w || f > 1 - w ? 1 : 0; };

/** One tile covers 2.4 m. */
export const travertine = surface((size) => {
  const n = noise(7), m = noise(19);
  return paint(size, (u, v) => {
    const band = n(u + n(u, v, 3, 6, 2) * 0.05, v, 2, 26, 4), cloud = m(u, v, 4, 4, 3);
    const pit = m(u, v, 22, 80, 2) > 0.76 ? 1 : 0;
    const j = Math.max(joint(v, 3, 0.006), joint(u + (Math.floor(v * 3) % 2) * 0.5, 1, 0.002));
    const c = mix(mix([226, 214, 194], [246, 239, 226], band), [214, 199, 174], cloud * 0.35);
    const k = 1 - pit * 0.13 - j * 0.34;
    return [c[0] * k, c[1] * k, c[2] * k, 0.75 + band * 0.12 - pit * 0.35 - j * 0.7];
  });
});
export const concrete = surface((size) => {
  const n = noise(3), m = noise(31);
  return paint(size, (u, v) => {
    const c = 168 + n(u, v, 4, 4, 5) * 42 - 18 + (m(u, v, 90, 90, 1) - 0.5) * 10, j = Math.max(joint(u, 1, 0.003), joint(v, 1, 0.003));
    const k = 1 - j * 0.3;
    return [c * k, (c - 3) * k, (c - 9) * k, 0.6 + n(u, v, 30, 30, 2) * 0.2 - j * 0.6];
  });
});
export const timber = surface((size) => {
  const n = noise(11), m = noise(5);
  return paint(size, (u, v) => {
    const board = Math.floor(u * 8), tone = (Math.sin(board * 91.7) + 1) / 2, grain = n(u, v + board * 0.37, 90, 4, 3), j = joint(u, 8, 0.035);
    const c = mix(mix([98, 74, 52], [142, 111, 80], grain), [80, 60, 43], tone * 0.4 + m(u, v, 5, 5, 2) * 0.15), k = 1 - j * 0.65;
    return [c[0] * k, c[1] * k, c[2] * k, 0.6 + grain * 0.2 - j * 0.6];
  });
});
export const paving = surface((size) => {
  const n = noise(23), m = noise(41);
  return paint(size, (u, v) => {
    const row = Math.floor(v * 3), col = Math.floor((u + (row % 2) * 0.25) * 2);
    const tone = (Math.sin(row * 12.9 + col * 78.2) + 1) / 2, j = Math.max(joint(v, 3, 0.012), joint(u + (row % 2) * 0.25, 2, 0.008));
    const c = 186 + tone * 16 + (n(u, v, 8, 8, 5) - 0.5) * 34 + (m(u, v, 120, 120, 1) - 0.5) * 10, k = 1 - j * 0.45;
    return [c * k, (c - 7) * k, (c - 20) * k, 0.7 + n(u, v, 40, 40, 2) * 0.15 - j * 0.6];
  });
});
export const lawn = surface((size) => {
  const n = noise(13), m = noise(47);
  return paint(size, (u, v) => {
    const blade = m(u, v, 210, 180, 1) * 0.6 + n(u, v, 60, 60, 2) * 0.4, patch = n(u, v, 5, 5, 4);
    const c = mix(mix([58, 74, 36], [98, 114, 58], blade), [116, 118, 70], patch * 0.3);
    return [...c, blade] as [number, number, number, number];
  });
});
export const ripples = (size: number) => {
  const n = noise(17);
  const t = new THREE.CanvasTexture(paint(size, (u, v) => { const h = n(u, v, 9, 14, 4); return [128, 128, 128, h]; }).bump);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
};

/** A sprig of leaves with a transparent background, used on every foliage card. */
export function leaves() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!, r = seeded(5);
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 96, s = 13 + r() * 13;
    g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(r() * 7);
    const l = 0.72 + r() * 0.5;
    g.fillStyle = `rgb(${104 * l},${128 * l},${66 * l})`;
    g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.62, 0, 0, s); g.quadraticCurveTo(-s * 0.62, 0, 0, -s); g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export type Mood = 'morning' | 'dusk' | 'evening' | 'studio';
export const MOODS: Record<Mood, { zenith: number[]; horizon: number[]; low: number[]; sunGlow: number[]; cloud: number[]; clouds: number; sun: [number, number, number]; sunColor: string; sunPower: number; env: number; fog: string; lamps: number; exposure: number }> = {
  morning: { zenith: [74, 116, 164], horizon: [238, 216, 186], low: [158, 150, 128], sunGlow: [255, 226, 170], cloud: [255, 243, 226], clouds: 0.75, sun: [-30, 21, 30], sunColor: '#ffe0b0', sunPower: 4.2, env: 0.72, fog: '#e3d6c0', lamps: 0.5, exposure: 0.92 },
  dusk: { zenith: [14, 32, 60], horizon: [206, 142, 98], low: [30, 38, 52], sunGlow: [255, 178, 104], cloud: [172, 112, 96], clouds: 0.6, sun: [-34, 9, 14], sunColor: '#ffb070', sunPower: 1.5, env: 0.62, fog: '#6d5a5c', lamps: 3.4, exposure: 1.05 },
  evening: { zenith: [34, 78, 138], horizon: [255, 198, 122], low: [70, 78, 84], sunGlow: [255, 214, 150], cloud: [248, 178, 132], clouds: 0.75, sun: [-34, 7, 16], sunColor: '#ffc890', sunPower: 1.5, env: 0.8, fog: '#b09a88', lamps: 3, exposure: 1 },
  studio: { zenith: [226, 228, 230], horizon: [250, 246, 238], low: [196, 190, 178], sunGlow: [255, 246, 226], cloud: [255, 255, 255], clouds: 0, sun: [-24, 32, 26], sunColor: '#fff0d8', sunPower: 3.2, env: 0.7, fog: '#f6f3ec', lamps: 0.3, exposure: 0.95 },
};

/** Equirectangular sky, used both as the backdrop and as the light source for reflections. */
const skies = new Map<string, HTMLCanvasElement>();
export function sky(mood: Mood, width: number) {
  const key = `${mood} ${width}`; let c = skies.get(key);
  if (!c) { c = paintSky(mood, width); skies.set(key, c); }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function paintSky(mood: Mood, width: number): HTMLCanvasElement {
  const m = MOODS[mood], h = width / 2, c = document.createElement('canvas'); c.width = width; c.height = h;
  const g = c.getContext('2d')!, img = g.createImageData(width, h), n = noise(29);
  const sun = new THREE.Vector3(...m.sun).normalize();
  for (let y = 0, i = 0; y < h; y++) {
    const el = (0.5 - (y + 0.5) / h) * Math.PI, sy = Math.sin(el), cy = Math.cos(el);
    for (let x = 0; x < width; x++, i += 4) {
      const az = ((x + 0.5) / width - 0.5) * Math.PI * 2, dx = Math.cos(az) * cy, dz = Math.sin(az) * cy;
      const up = Math.max(0, sy);
      let p = sy >= 0 ? mix(m.horizon, m.zenith, Math.pow(up, 0.52)) : mix(m.horizon, m.low, Math.min(1, -sy * 7));
      const d = Math.max(0, dx * sun.x + sy * sun.y + dz * sun.z);
      if (m.clouds && sy > 0.015) {
        const k = 0.35 / (sy + 0.16), cu = dx * k * 0.5 + 5, cv = dz * k * 0.5 + 5;
        const dens = Math.min(1, Math.max(0, (n(cu, cv, 5, 9, 6) - 0.5) * 4.2)) * m.clouds * Math.min(1, sy * 6);
        p = mix(p, m.cloud, dens * (0.55 + d * 0.45));
      }
      p = mix(p, m.sunGlow, Math.min(1, Math.pow(d, 7) * 0.42 + Math.pow(d, 180) * 0.8));
      img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2]; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Polished stone tiles, 1.2 m each; one texture covers 2.4 m. */
export const marble = surface((size) => {
  const n = noise(61), m = noise(67);
  return paint(size, (u, v) => {
    const w = n(u, v, 3, 3, 4), vein = Math.pow(1 - Math.min(1, Math.abs(m(u + w * 0.3, v + w * 0.22, 3, 3, 5) - 0.5) * 9), 3), j = Math.max(joint(u, 2, 0.0025), joint(v, 2, 0.0025));
    const c = mix(mix([172, 170, 167], [204, 202, 198], w), [138, 135, 132], vein * 0.55), k = 1 - j * 0.4;
    return [c[0] * k, c[1] * k, c[2] * k, 0.8 - j * 0.5];
  });
});
/** Black stone with gold and white veins. */
export const nero = surface((size) => {
  const n = noise(71), m = noise(73);
  return paint(size, (u, v) => {
    const w = n(u, v, 3, 3, 4), line = (f: number, s: number, p: number) => Math.pow(1 - Math.min(1, Math.abs(m(u + w * s, v - w * s, f, f, 4) - 0.5) * 16), p);
    return [...mix(mix([22, 23, 26], [40, 41, 45], w), [196, 170, 128], Math.min(1, line(2, 0.4, 5) * 0.75 + line(4, 0.2, 9) * 0.3)), 0.8] as [number, number, number, number];
  });
});
/** Herringbone oak. Sixteen plank widths make one repeat. */
export const herringbone = surface((size) => {
  const g = noise(83), n = 6, cells = n * 2;
  return paint(size, (u, v) => {
    const x = u * cells, y = v * cells, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, k = (((ix - iy) % cells) + cells) % cells;
    const flat = k < n, q = k - n, id = flat ? ((ix - k + cells) % cells) * 13 + iy : 401 + ix * 17 + ((iy + q) % cells);
    const along = flat ? (k + fx) / n : (n - 1 - q + fy) / n, across = flat ? fy : fx, tone = (Math.sin(id * 91.7) + 1) / 2;
    const grain = g((along + tone) % 1, (across * 0.12 + tone * 3.1) % 1, 5, 90, 3), edge = across < 0.03 || across > 0.97 || along < 0.006 || along > 0.994 ? 1 : 0;
    const c = mix(mix([134, 92, 56], [186, 138, 92], grain), [112, 76, 46], tone * 0.5), d = 1 - edge * 0.5;
    return [c[0] * d, c[1] * d, c[2] * d, 0.75 + grain * 0.1 - edge * 0.5];
  });
});
export const asphalt = surface((size) => {
  const n = noise(89), m = noise(97);
  return paint(size, (u, v) => { const c = 46 + n(u, v, 5, 5, 4) * 22 + (m(u, v, 200, 200, 1) - 0.5) * 26; return [c, c, c * 1.04, m(u, v, 160, 160, 1)]; });
});

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { Shot } from './CameraController';
import { buildHall, hallWalk } from './hall';
import { buildPavilion, FLOORS, type Pavilion } from './pavilion';
import type { SceneProps } from './SceneFrame';
import { sky } from './textures';

/** From the street to the entrance, through lobby and studio, and into the boardroom. */
type Key = Shot & { p: number };
const WALK: Key[] = [
  { p: 0, at: [-17.6, 1.9, 23.6], look: [-8.4, 4.4, -3] }, { p: 0.12, at: [-14.8, 1.85, 19], look: [-6.6, 4.2, -3] }, { p: 0.25, at: [-9.6, 1.8, 14], look: [-4, 3.6, -4] }, { p: 0.36, at: [-4.9, 1.75, 8.6], look: [-4, 3, -7] },
  { p: 0.46, at: [-4, 1.7, 2.6], look: [-4, 2.5, -10] }, { p: 0.55, at: [-3.9, 1.7, -1.3], look: [-4.2, 2.6, -11] }, { p: 0.64, at: [-4, 1.65, -5.6], look: [-4, 1.95, -17] }, { p: 0.74, at: [-4, 1.62, -11], look: [-4, 1.7, -24] },
  { p: 0.85, at: [-4.1, 1.62, -16.6], look: [-4.6, 1.6, -28] }, { p: 1, at: [-3.7, 1.72, -20.9], look: [-5.3, 1.42, -29] },
];
/** Smooth interpolation through keys at uneven distances. */
function track(WALK: Key[], pick: (s: Key) => [number, number, number]) {
  const n = WALK.length, slope = (i: number, k: number) => { const a = WALK[Math.max(0, i - 1)]!, b = WALK[Math.min(n - 1, i + 1)]!; return i === 0 || i === n - 1 ? 0 : (pick(b)[k]! - pick(a)[k]!) / (b.p - a.p); };
  return (p: number, out: THREE.Vector3) => {
    let i = 0; while (i < n - 2 && p > WALK[i + 1]!.p) i++;
    const a = WALK[i]!, b = WALK[i + 1]!, h = b.p - a.p, t = (p - a.p) / h, t2 = t * t, t3 = t2 * t;
    const v = [0, 1, 2].map((k) => (2 * t3 - 3 * t2 + 1) * pick(a)[k]! + (t3 - 2 * t2 + t) * h * slope(i, k) + (3 * t2 - 2 * t3) * pick(b)[k]! + (t3 - t2) * h * slope(i + 1, k));
    return out.set(v[0]!, v[1]!, v[2]!);
  };
}
/** A narrow screen centres the building at the start; a wide one leaves room for the words on the left. */
const centre = (p: number, out: THREE.Vector3) => { out.x += 4.5 * (1 - THREE.MathUtils.smoothstep(p, 0, 0.28)); };

const halton = (i: number, base: number) => { let f = 1, r = 0; for (let n = i + 1; n > 0; n = Math.floor(n / base)) { f /= base; r += f * (n % base); } return r; };
/** Lit rooms: x from, x to, z from, z to, height of the lamps, power, and the z up to which their floor sends light back. */
type Room = readonly [number, number, number, number, number, number, number];
interface Place { build: () => Pavilion; walk: Key[]; rooms: readonly Room[]; /** From and to in z: where the camera is close to each room. */ close: [number, number][]; probe: [number, number, number]; upright: (p: number, look: THREE.Vector3) => void }

const PAVILION: Place = {
  build: buildPavilion, walk: WALK, probe: [-4, 1.8, -5], upright: centre,
  rooms: [[-8.2, 0.2, -6.4, -1.4, 7.2, 440, 3], [-8, 0, -18.8, -9.4, 3.1, 260, -9.4], [-8.2, -1.2, -31, -21.6, 3.2, 270, -21.6]], close: [[-8, 40], [-20, 2], [-40, -14]],
};
const HALL: Place = {
  build: buildHall, walk: hallWalk(), probe: [0, 1.8, -8], upright: (_p, look) => { look.x *= 1.75; look.y += 0.1; },
  rooms: [[-2.4, 2.4, -11, 3, 4.3, 330, 3], [-2.4, 2.4, -25, -11, 4.3, 330, -11], [-2.4, 2.4, -35.6, -25, 4.3, 320, -25]], close: [[-10, 40], [-24, 4], [-60, -10]],
};

const SAMPLES = Number(new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('samples') ?? 64), PER_FRAME = 4;

/**
 * Renders each picture as the average of many, every one with the lamps, the sky light and the lens moved a little. Together they give soft shadows,
 * light that bounces off the floors, blurred reflections and clean edges. Far too slow for visitors, who see the finished pictures: see scripts/sequences.mjs.
 */
export const Arrival = (props: SceneProps) => <Render {...props} place={PAVILION} />;
export const Hall = (props: SceneProps) => <Render {...props} place={HALL} />;

function Render({ progress, place }: SceneProps & { place: Place }) {
  const { gl, scene, camera: base, size } = useThree(), camera = base as THREE.PerspectiveCamera;
  const model = useMemo(() => place.build(), [place]), position = useMemo(() => track(place.walk, (s) => s.at), [place]), target = useMemo(() => track(place.walk, (s) => s.look), [place]);
  const state = useRef({ p: -1, n: 0, look: new THREE.Vector3() });
  const rig = useMemo(() => {
    const spot = (map: number) => { const l = new THREE.SpotLight('#fff', 1, 0, 1.36, 1, 2); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.camera.near = 0.08; l.shadow.camera.far = 60; l.shadow.normalBias = 0.03; l.shadow.bias = -0.0008; return l; };
    const dome = new THREE.DirectionalLight('#fff', 1); dome.castShadow = true; dome.shadow.mapSize.set(2048, 2048); dome.shadow.normalBias = 0.05; dome.shadow.bias = -0.0004;
    Object.assign(dome.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 130 });
    const lamp = spot(1024), bounce = spot(512), fill = new THREE.HemisphereLight('#8fa3bd', '#8a7460', 0.55);
    const target = (w: number, h: number, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
    const one = target(1, 1), sum = target(1, 1, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), mirror = target(1, 1);
    const eye = new THREE.PerspectiveCamera(), matrix = { value: new THREE.Matrix4() }, reflection = { value: mirror.texture }, seed = { value: 0 };
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const addTo = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture }, w: { value: 1 / SAMPLES } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(14.0)) * w, 1.0); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false }));
    const show = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: sum.texture }, toneMappingExposure: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      // A little glow around the lamps, then the same film curve the other scenes use.
      fragmentShader: `uniform sampler2D t; varying vec2 vUv;
        vec3 glow(float l){ vec2 e = exp2(l) / vec2(textureSize(t, 0)); vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += textureLod(t, vUv + vec2(x, y) * e * 0.8, l).rgb * (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25); return c; }
        void main(){ vec3 c = texture2D(t, vUv).rgb * 0.93 + glow(2.0) * 0.025 + glow(4.0) * 0.025 + glow(6.0) * 0.02; gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }));
    return { dome, lamp, bounce, fill, one, sum, mirror, eye, matrix, reflection, seed, addTo, show };
  }, []);

  useEffect(() => {
    const { dome, lamp, bounce, fill } = rig, lights = [dome, lamp, bounce];
    scene.add(model.root, fill, ...lights, ...lights.map((l) => l.target));
    // Floors carry a real reflection of the scene, stronger at a flat angle and blurred by their roughness.
    const finish: Record<string, [number, number]> = { tile: [0.09, 0.006], oak: [0.05, 0.022], paving: [0.04, 0.03], road: [0.07, 0.024] };
    for (const name of FLOORS) {
      const m = model.materials[name], [f0, blur] = finish[name]!;
      m.onBeforeCompile = (s) => {
        s.uniforms.mirrorMap = rig.reflection; s.uniforms.mirrorMatrix = rig.matrix; s.uniforms.mirrorSeed = rig.seed;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mirrorMatrix; varying vec4 vMirror;').replace('#include <project_vertex>', '#include <project_vertex>\nvMirror = mirrorMatrix * modelMatrix * vec4(position, 1.0);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mirrorMap; uniform float mirrorSeed; varying vec4 vMirror;').replace('#include <opaque_fragment>', `
          { vec2 q = fract(sin(vec2(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)), dot(gl_FragCoord.xy, vec2(39.346, 11.135))) + mirrorSeed * vec2(1.618, 2.414)) * 43758.5453);
            float r = sqrt(q.x) * ${blur.toFixed(4)}, a = q.y * 6.2832; vec2 at = vMirror.xy / vMirror.w + vec2(cos(a) * 0.45, sin(a) * 1.6) * r + (normal.xy - vNormal.xy) * 0.03;
            float f = ${f0.toFixed(3)} + ${(1 - f0).toFixed(3)} * pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 5.0) * ${name === 'tile' || name === 'road' ? '0.8' : '0.55'};
            outgoingLight = mix(outgoingLight, min(texture2D(mirrorMap, at).rgb, vec3(10.0)), f); }
          #include <opaque_fragment>`);
      };
      m.needsUpdate = true;
    }
    model.materials.glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight -= reflectedLight.directSpecular; diffuseColor.a = 0.05 + 0.75 * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);\n#include <opaque_fragment>'); };
    const texture = sky('evening', 2048), pmrem = new THREE.PMREMGenerator(gl), outside = pmrem.fromEquirectangular(texture);
    scene.background = texture; scene.backgroundIntensity = 1; scene.environment = null; model.materials.glass.envMap = outside.texture;
    // Metals indoors reflect the room itself.
    const [px, py, pz] = place.probe; rig.lamp.position.set(px, 4.4, pz + 1); rig.lamp.target.position.set(px, 0, pz + 1); rig.lamp.intensity = 700;
    const cube = new THREE.CubeCamera(0.1, 200, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType })); cube.position.set(px, py, pz); scene.add(cube); cube.update(gl, scene); scene.remove(cube);
    const inside = pmrem.fromCubemap(cube.renderTarget.texture);
    for (const m of [model.materials.gold, model.materials.steel, model.materials.screen]) { m.envMap = inside.texture; m.needsUpdate = true; }
    gl.toneMappingExposure = 1; gl.shadowMap.autoUpdate = false;
    return () => {
      scene.remove(model.root, fill, ...lights, ...lights.map((l) => l.target)); scene.background = null; gl.shadowMap.autoUpdate = true;
      model.dispose(); outside.dispose(); inside.dispose(); texture.dispose(); pmrem.dispose(); cube.renderTarget.dispose(); rig.one.dispose(); rig.sum.dispose(); rig.mirror.dispose(); rig.addTo.dispose(); rig.show.dispose();
    };
  }, [gl, scene, model, rig, place]);

  useFrame(() => {
    if (model.ready && !model.ready()) return;
    const s = state.current, w = size.width * gl.getPixelRatio(), h = size.height * gl.getPixelRatio(), p = THREE.MathUtils.clamp(progress.current ?? 0, 0, 1);
    if (rig.one.width !== w || rig.one.height !== h) { rig.one.setSize(w, h); rig.sum.setSize(w, h); rig.mirror.setSize(w >> 1, h >> 1); s.p = -1; }
    if (p !== s.p) {
      s.p = p; s.n = 0; const aspect = w / h;
      camera.fov = aspect < 1 ? 64 : 46; camera.near = 0.15; camera.far = 220; position(p, camera.position); target(p, s.look); if (aspect < 1) place.upright(p, s.look); camera.lookAt(s.look);
      const open = THREE.MathUtils.smoothstep(p, 0.33, 0.45) * 0.8; model.doors[0].position.x = -4 - open; model.doors[1].position.x = -4 + open;
      gl.setRenderTarget(rig.sum); gl.setClearColor(0, 1); gl.clear();
    }
    const z = camera.position.z, near = (a: number, b: number) => THREE.MathUtils.smoothstep(z, a - 4, a + 2) * (1 - THREE.MathUtils.smoothstep(z, b, b + 6));
    // Rooms close to the camera get most of the samples; the weights keep their brightness the same.
    const share = place.close.map(([a, b]) => 0.12 + near(a, b)), ROOMS = place.rooms, total = share[0]! + share[1]! + share[2]!;
    for (let k = 0; k < PER_FRAME && s.n < SAMPLES; k++, s.n++) {
      const i = s.n, H = (b: number) => halton(i, b);
      // The lens moves by less than a pixel, which smooths edges.
      camera.setViewOffset(w, h, H(2) - 0.5, H(3) - 0.5 + (w < h ? h * 0.09 : 0), w, h); camera.updateMatrixWorld();
      // One direction of the evening sky. The west is warm and brighter.
      const up = Math.max(0.06, H(5)), turn = H(7) * Math.PI * 2, flat = Math.sqrt(1 - up * up), dir = new THREE.Vector3(Math.cos(turn) * flat, up, Math.sin(turn) * flat), west = Math.pow(Math.max(0, dir.dot(new THREE.Vector3(-0.86, 0.2, 0.46))), 3);
      rig.dome.position.copy(dir).multiplyScalar(60).add(rig.dome.target.position.set(-3, 0, -6)); rig.dome.color.setRGB(0.62 + west * 5, 0.74 + west * 3.3, 0.98 + west * 1.8); rig.dome.intensity = 3.4;
      const pickRoom = (v: number) => { let q = v * total; for (let r = 0; r < 3; r++) { if (q < share[r]!) return r; q -= share[r]!; } return 2; };
      const r1 = pickRoom((i + 0.5) / SAMPLES), [x0, x1, z0, z1, y, power] = ROOMS[r1]!, scale = total / share[r1]!;
      const lx = x0 + (x1 - x0) * H(11), lz = z0 + (z1 - z0) * H(13);
      rig.lamp.position.set(lx, y, lz); rig.lamp.target.position.set(lx, 0, lz + 0.01); rig.lamp.color.set('#ffe3c4'); rig.lamp.intensity = power * scale;
      // Light that the floor sends back up, also under the roof in front of the glass.
      const r2 = pickRoom((((i * 0.618) % 1) + 1) % 1), [a0, a1, c0, , , strength, c1] = ROOMS[r2]!, bx = a0 + (a1 - a0) * H(17), bz = c1 + (c0 - c1) * H(19);
      rig.bounce.position.set(bx, 0.06, bz); rig.bounce.target.position.set(bx, 5, bz + 0.01); rig.bounce.color.set('#ffdcb8'); rig.bounce.intensity = strength * 0.42 * (total / share[r2]!);
      for (const l of [rig.dome, rig.lamp, rig.bounce]) { l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
      gl.shadowMap.needsUpdate = true; rig.seed.value = i;

      // The same view from below the floor.
      const { eye } = rig, flipped = (v: THREE.Vector3) => v.set(v.x, 0.04 - v.y, v.z);
      eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse); eye.position.copy(camera.position); flipped(eye.position);
      eye.up.set(0, 1, 0); eye.lookAt(flipped(s.look.clone())); eye.updateMatrixWorld();
      // Seen from below, up and down change places in the picture.
      rig.matrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      const floors = model.root.children.filter((o) => (FLOORS as string[]).includes(o.name) || o.name === 'lawn'); floors.forEach((o) => { o.visible = false; });
      gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.021)]; gl.setRenderTarget(rig.mirror); gl.clear(); gl.render(scene, eye); gl.clippingPlanes = [];
      floors.forEach((o) => { o.visible = true; });
      gl.setRenderTarget(rig.one); gl.clear(); gl.render(scene, camera);
      const auto = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(rig.sum); rig.addTo.render(gl); gl.autoClear = auto;
    }
    gl.setRenderTarget(null); rig.show.render(gl);
    (window as Window & { __settled?: number }).__settled = s.n >= SAMPLES ? p : -1;
  }, 1);
  return null;
}

// Zyeta's own part of the city: a pavilion in the park that grows one stage with every passenger, in the order
// of a real Zyeta project, and four billboards with photographs of the other real offices.
import * as THREE from 'three';
import { U, COMMON, PROP_V, PROP_F, DEPTH_F } from './shaders.js';
import { tex } from './load.js';

export const SITE = { x: -10.2, z: 31.6, turn: Math.PI / 2, ring: [0, 31.6], gate: [-3.4, 27.2], stand: [-6.3, 28.6] };
/** where the boards stand, which way they face, and where you slow down to look. Each one ends a closed street. */
export const BOARDS = [['linkedin-bengaluru', 57.3, 0, -Math.PI / 2, 49, 0], ['seven-eleven-phase-2', -64.5, 0, Math.PI / 2, -54.5, 0], ['iff-hyderabad', -64.5, 45, Math.PI / 2, -54, 45], ['tdcx-hyderabad', 57.3, -55, -Math.PI / 2, 48.5, -55]];
export const inSite = ([x, , z]) => x > -14.6 && x < -5.4 && z > 27.2 && z < 36;

const PIC_V = 'varying vec2 vQ; varying vec3 vP, vN; void main(){ vQ = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const PIC_F = `${COMMON} varying vec2 vQ; varying vec3 vP, vN; uniform sampler2D uPic; void main(){ float w = awake(vP.xz), dark = DARK(w); vec3 c = pow(texture2D(uPic, vQ).rgb, vec3(2.2)); vec3 l = mix(vec3(.42, .47, .66) * uDim, uAmbHi * .95 + uSunC * max(dot(vN, uSun), 0.) * .22, w); float lamps = 0.; for (int i = 0; i < 3; i++) lamps += smoothstep(.62, .0, distance(vQ * vec2(1.8, 1.), vec2(.35 + float(i) * .55, 1.02))); l += vec3(1., .84, .58) * dark * (.62 + lamps * .9); gl_FragColor = vec4(tone(air(c * l, vP, w)), 1.); }`;
const PRE = 3;                                                              // the first stages are cleared away once there are walls

export function buildSite(scene, G, stage) {
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: PROP_F, side: THREE.DoubleSide }), dep = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const M = new THREE.Matrix4(), S = new THREE.Matrix4(), base = new THREE.Matrix4().makeRotationY(SITE.turn).setPosition(SITE.x, .13, SITE.z), at = new THREE.Vector3(SITE.x, 1.5, SITE.z);
  const want = (i, n) => (i < n && !(i < 2 && n > PRE) ? 1 : 0);
  const pieces = [1, 2, 3, 4, 5, 6, 7].map((n, i) => { const m = new THREE.InstancedMesh(G[`s${n}`].geometry, mat, 1); m.frustumCulled = false; m.userData.depth = dep; m.layers.enable(1); scene.add(m); return { m, k: want(i, stage), was: -1 }; });
  const stands = new THREE.InstancedMesh(G.board.geometry, mat, BOARDS.length); stands.frustumCulled = false; stands.matrixAutoUpdate = false; scene.add(stands);
  const boards = BOARDS.map(([slug, x, z, turn, sx, sz], i) => { const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z); stands.setMatrixAt(i, m); return { slug, x, z, sx, sz, m, asked: false }; });
  const s = { stage, moving: 0, boards, meshes: pieces.map((p) => p.m),
    /** pieces rise out of the ground with a small overshoot; what is no longer needed sinks */
    step(dt, cam, focus) {
      const far = cam.distanceTo(at) > 105; s.moving = 0; U.uSite.value.w += ((s.stage > PRE ? 1 : 0) - U.uSite.value.w) * Math.min(1, dt * .8);
      pieces.forEach((p, i) => { const w = want(i, s.stage); if (p.k !== w) { p.k = w ? Math.min(1, p.k + dt * .55) : Math.max(0, p.k - dt * 1.7); s.moving = Math.max(s.moving, 1 - p.k); } if (p.k !== p.was) { p.was = p.k; const t = p.k - 1, e = 1 + 2.2 * t ** 3 + 1.2 * t ** 2; p.m.setMatrixAt(0, M.copy(base).multiply(S.makeScale(1, Math.max(.002, w ? e : p.k), 1))); p.m.instanceMatrix.needsUpdate = true; } p.m.visible = p.k > 0 && !far; });
      for (const b of boards) if (!b.asked && Math.hypot(b.x - focus.x, b.z - focus.z) < 80) { b.asked = true; tex(`assets/board-${b.slug}.webp`, { flip: true, aniso: 8 }).then((t) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.78), new THREE.ShaderMaterial({ uniforms: { ...U, uPic: { value: t } }, vertexShader: PIC_V, fragmentShader: PIC_F })); q.applyMatrix4(b.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 3.25, .04))); scene.add(q); }).catch(() => {}); }
    },
    /** the board you have slowed down in front of and are looking at */
    near(p, f) { return boards.find((b) => { const x = b.x - p.x, z = b.z - p.z, d = Math.hypot(x, z); return Math.hypot(b.sx - p.x, b.sz - p.z) < 8 && (f.x * x + f.z * z) / d > .5; }) || null; } };
  return s;
}

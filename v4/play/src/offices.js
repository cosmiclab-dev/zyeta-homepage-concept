// Four real offices at the ends of the streets. Each has its own file, fetched when you come near, and its own light:
// rooms are lit from inside, day and night.
import * as THREE from 'three';
import { U, PROP_V, PROP_F, DEPTH_F } from './shaders.js';
import { parts, splitGlass } from './load.js';

/** id, file, the middle of the open front (x, z) and which way it faces (turn 0 looks along +z) */
export const ROOMS = [
  { id: 'linkedin-bengaluru', file: 'linkedin', x: 54.7, z: 0, turn: -Math.PI / 2 },
  { id: 'tdcx-hyderabad', file: 'tdcx', x: 54.7, z: -55, turn: -Math.PI / 2 },
  { id: 'seven-eleven-phase-2', file: 'seven2', x: -62.9, z: 0, turn: Math.PI / 2 },
  { id: 'iff-hyderabad', file: 'iff', x: -62.9, z: 45, turn: Math.PI / 2 },
];
/** what the closed ends of the streets had before: their hoardings, barriers and bumps make way for the rooms */
export const inRoom = (x, z, pad = 0) => ROOMS.some((r) => Math.abs(z - r.z) < 5.4 + pad && (r.x > 0 ? x > r.x - .4 - pad && x < r.x + 10.4 : x < r.x + .4 + pad && x > r.x - 10.4));

const ROOM = (f) => f.replace('vec4 pr = texture2D(uProbe, (at - uProbeBox.xy) / uProbeBox.zw);', 'vec4 pr = vec4(0., .62, 0., 0.); ao = mix(.46, 1., ao);').replace('vec3 dc = col', 'amb += uGlow * (.62 + .38 * N.y * .5 + .16 * max(dot(N, normalize(vec3(.4, .5, .3))), 0.)); vec3 dc = col');
export const ROOM_F = `uniform vec3 uGlow;\n${ROOM(PROP_F)}`;
/** the painted wall: bricks are bare until calls have been answered */
const MURAL_F = ROOM_F.replace('lit(vC.rgb,', 'lit(mix(vec3(.27, .105, .05) * (.8 + .4 * fract(vM.y * 37.)), vC.rgb, smoothstep(uDone + .012, uDone - .012, vM.y)),').replace('uniform vec3 uGlow;', 'uniform vec3 uGlow; uniform float uDone;');

export function roomMat(glow, extra) { return new THREE.ShaderMaterial({ uniforms: { ...U, uGlow: glow, ...(extra || {}) }, vertexShader: PROP_V, fragmentShader: extra?.uDone ? MURAL_F : ROOM_F, side: THREE.DoubleSide }); }

/** clear glass: seen at its edges, with its printed marks solid */
export function glassMat(glow) { const m = roomMat(glow); m.fragmentShader = m.fragmentShader.replace(/\}\s*$/, ' if (abs(vM.x - 4.) < .5) gl_FragColor = vec4(mix(vec3(.93, .98, 1.), gl_FragColor.rgb, .25), .10 + .75 * pow(1. - abs(dot(N, V)), 2.2)); }'); m.transparent = true; m.depthWrite = false; return m; }

export function buildOffices(scene, base) {
  const dep = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide }); void dep;
  const fr = new THREE.Frustum(), fm = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 7.6);
  const LIGHT = { linkedin: [1.02, .92, .78], tdcx: [.82, .72, .62], seven2: [.74, .68, .62], iff: [1.12, 1.06, .96] };
  const O = { rooms: ROOMS.map((r) => ({ ...r, g: null, asked: false, meshes: {}, glow: { value: new THREE.Vector3(...LIGHT[r.file]) }, m: new THREE.Matrix4().makeRotationY(r.turn).setPosition(r.x, 0, r.z) })), goods: null, onReady: null,
    get(id) { return O.rooms.find((r) => r.id === id); },
    /** a copy of a named part in the room, at a place inside it */
    put(r, geo, mat, x = 0, y = 0, z = 0, turn = 0) { const im = new THREE.InstancedMesh(geo, mat, 1); im.setMatrixAt(0, new THREE.Matrix4()); im.frustumCulled = false; const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = turn; h.add(im); r.root.add(h); return h; },
    load(r) { if (r.asked) return r.asked; return (r.asked = parts(`${base}office_${r.file}.glb`).then((p) => { r.root = new THREE.Group(); r.root.applyMatrix4(r.m); scene.add(r.root); r.parts = p; r.mat = roomMat(r.glow); r.main = O.put(r, p[r.file].geometry, r.mat); r.inv = r.m.clone().invert(); if (r.file === 'seven2') { r.car = O.put(r, p.mustang.geometry, r.mat, -.2, .12, -4.6, -.42); r.wheels = [[-.70, -1.12], [.70, -1.12], [-.70, 1.14], [.70, 1.14]].map(([x, z]) => { const w = O.put(r, p.wheel.geometry, r.mat); r.car.add(w); w.position.set(x, .30, -z); return w; }); } if (r.file === 'tdcx') { r.done = { value: 1.1 }; r.mural = O.put(r, p.mural.geometry, roomMat(r.glow, { uDone: r.done })); } if (r.file === 'iff') { const [solid, glass] = splitGlass(p.flask.geometry, 4); O.put(r, solid, r.mat, -.15, .56, -3.1); r.flask = O.put(r, glass, glassMat(r.glow), -.15, .56, -3.1); r.flask.children[0].renderOrder = 5; } r.ready = true; O.onReady && O.onReady(r); return r; }).catch((e) => { r.asked = null; console.warn(e); })); },
    step(focus, cam) { fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(fm); for (const r of O.rooms) { const d = Math.hypot(r.x - focus.x, r.z - focus.z); if (d < 95 && !r.asked) O.load(r); if (r.root) { ball.center.copy(r.root.position).setY(2.5); ball.center.x += Math.sin(r.turn) * -4.2; r.root.visible = cam.position.distanceTo(r.root.position) < 82 && fr.intersectsSphere(ball); } } },
    world(r, x, y, z, o = new THREE.Vector3()) { return o.set(x, y, z).applyMatrix4(r.m); } };
  return O;
}

// The slide in the first 7-Eleven office, as a thing that carries other things: its path, and the three ring swings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U, PROP_V, PROP_F, DEPTH_F } from './shaders.js';
import { roomMat } from './offices.js';

const V = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const paint = (g, col, id, extra = 0) => { const c0 = new THREE.Color(col), n = g.attributes.position.count, c = new Float32Array(n * 4), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c.set([c0.r, c0.g, c0.b, .95], i * 4); m.set([(id + .5) / 32, extra, 0], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('_mat', new THREE.BufferAttribute(m, 3)); g.deleteAttribute('uv'); return g; };

export function buildSlide(w) {
  const D = w.data, path = D.slide.map((p) => new V(...p)), len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1])); const L = len[len.length - 1];
  const rings = D.rings.map((r) => new V(...r)), [ox, oy, oz] = D.office, TOPY = oy + 5.75;
  const mk = (col, glow) => rings.map((r) => { const drop = TOPY - r.y; return mergeGeometries([paint(new THREE.TorusGeometry(.70, .135, 14, 40).rotateY(Math.PI / 2).translate(0, -drop, 0).toNonIndexed(), col, glow ? 7 : 5, glow ? .55 : 0), paint(new THREE.CylinderGeometry(.012, .012, drop - .8, 6).translate(0, -(drop - .8) / 2, 0).toNonIndexed(), '#C9CCCE', 3)]); });
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: PROP_F, side: THREE.DoubleSide }), dep = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const lamp = roomMat({ value: new V(.85, .78, .72) });      // the rings hang under the office's own lights
  const dull = mk('#E9A48C', 0), lit = mk('#FFB08A', 1), I = new THREE.Matrix4(), mesh = dull.map((g, i) => { const m = new THREE.InstancedMesh(g, lamp, 1); m.setMatrixAt(0, I); m.position.set(rings[i].x, TOPY, rings[i].z); m.frustumCulled = false; m.userData.depth = dep; m.layers.enable(1); w.scene.add(m); return m; }), glow = [0, 0, 0];
  const swing = rings.map((_, i) => ({ a: .05 * (i + 1), v: 0, ride: 0 }));
  return { L, rings, mat, dep, local: (x, y, z, o = new V()) => o.set(ox + x, oy + z, oz - y),
    /** a place on the slide, s metres from the top, and the way it runs there */
    at(s, out, tan) { s = clamp(s, 0, L - .001); let i = 0; while (len[i + 1] < s) i++; const k = (s - len[i]) / (len[i + 1] - len[i]); out.lerpVectors(path[i], path[i + 1], k); tan && tan.subVectors(path[Math.min(path.length - 1, i + 2)], path[Math.max(0, i - 1)]).normalize(); return out; },
    /** where a ring's middle is now, or will be in t seconds */
    ringPos(i, t = 0) { const q = swing[i], o = 2.49, a = t ? q.a * Math.cos(o * t) + q.v / o * Math.sin(o * t) : q.a, d = TOPY - rings[i].y; return new V(rings[i].x + Math.sin(a) * d, TOPY - Math.cos(a) * d, rings[i].z); },
    /** somebody is swinging on this one, this far each way */
    ride(i, far) { swing[i].ride = far; }, nudge(i, k = .5) { swing[i].v += k; glow[i] = .7; mesh[i].geometry = lit[i]; },
    step(dt, now) { swing.forEach((q, i) => { q.v += (-q.a * 6.2 - q.v * (q.ride ? .22 : .7)) * dt + Math.sin(now * 1.1 + i * 2) * .0016; if (q.ride) { const e = Math.hypot(q.a, q.v / 2.49); if (e < q.ride) q.v += (Math.sign(q.v) || 1) * dt * .9; } q.a += q.v * dt; mesh[i].rotation.z = q.a; if (glow[i] > 0 && (glow[i] -= dt) <= 0) mesh[i].geometry = dull[i]; }); } };
}

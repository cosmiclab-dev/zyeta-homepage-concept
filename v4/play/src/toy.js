// The slide. Hold to lie back and go faster, let go to sit up. Speed decides which of the three ring swings you fly through.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U, PROP_V, PROP_F, DEPTH_F } from './shaders.js';
import { POSE, mixPose } from './people.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), V = THREE.Vector3, mix = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const paint = (g, col, id, extra = 0) => { const c0 = new THREE.Color(col), n = g.attributes.position.count, c = new Float32Array(n * 4), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c.set([c0.r, c0.g, c0.b, .95], i * 4); m.set([(id + .5) / 32, extra, 0], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('_mat', new THREE.BufferAttribute(m, 3)); g.deleteAttribute('uv'); return g; };

export function buildSlide(w) {
  const D = w.data, path = D.slide.map((p) => new V(...p)), len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1])); const L = len[len.length - 1];
  const at = (s, out, tan) => { s = clamp(s, 0, L - .001); let i = 0; while (len[i + 1] < s) i++; const k = (s - len[i]) / (len[i + 1] - len[i]); out.lerpVectors(path[i], path[i + 1], k); tan && tan.subVectors(path[Math.min(path.length - 1, i + 2)], path[Math.max(0, i - 1)]).normalize(); return out; };
  const [ox, oy, oz] = D.office, local = (x, y, z, o = new V()) => o.set(ox + x, oy + z, oz - y), rings = D.rings.map((r) => new V(...r)), TOPY = oy + 5.75;
  // three hanging rings, as in the real room. Each swings on its cable.
  const mk = (col, glow) => rings.map((r) => { const drop = TOPY - r.y, g = mergeGeometries([paint(new THREE.TorusGeometry(.70, .135, 14, 40).rotateY(Math.PI / 2).translate(0, -drop, 0).toNonIndexed(), col, glow ? 7 : 5, glow ? .55 : 0), paint(new THREE.CylinderGeometry(.012, .012, drop - .8, 6).translate(0, -(drop - .8) / 2, 0).toNonIndexed(), '#C9CCCE', 3)]); return g; });
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: PROP_F, side: THREE.DoubleSide }), dep = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const dull = mk('#E9A48C', 0), lit = mk('#FFB08A', 1), I = new THREE.Matrix4(), mesh = dull.map((g, i) => { const m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, I); m.position.set(rings[i].x, TOPY, rings[i].z); m.frustumCulled = false; m.userData.depth = dep; m.layers.enable(1); w.scene.add(m); return m; });
  const swing = rings.map((_, i) => ({ a: .05 * (i + 1), v: 0 }));

  const p = new V(), t = new V(), up = new V(), side = new V(), B = new THREE.Matrix4(), T = new THREE.Matrix4(), vel = new V(), pos = new V();
  const s = { mode: 'off', got: [0, 0, 0], goes: 0, hold: false, tuck: 0, u: 0, s: 0, t: 0, best: 0, prevX: 0, ev: [] };
  const stand = (x, y, z, h) => T.makeRotationY(h).setPosition(x, y, z).clone();
  const CLIMB = [local(-10.3, 7.2, 0), local(-10.2, 9.5, 0), local(-9.7, 9.5, .22), local(-6.5, 9.5, 3.36), local(-5.85, 9.7, 3.38)];
  s.rings = mesh; s.camera = (port) => {
    const f = s.mode === 'climb' ? 0 : s.mode === 'ride' ? sm(s.s / L) * .5 : s.mode === 'fly' || s.mode === 'land' ? 1 : .15;
    const q = s.where(), lx = clamp(q.x - ox, -9.8, 9), ly = clamp(q.y - oy, 0, 4), fl = f === 1 ? 1 : 0, eye = port ? local(-.6 + fl * 4.0, 1.6 - fl * 3.0, 2.6) : local(-.2 + fl * 5.0, 2.5 - fl * 2.6, 2.5 - fl * .4), look = local(mix(lx, -2.4, .30) + fl * 1.4, 8.0, mix(ly, 1.5, .35) + .25); return { eye, look, fov: port ? 66 : 54 };
  };
  s.enter = (hip) => { s.hip = hip; s.mode = 'climb'; s.t = 0; s.got = [0, 0, 0]; s.goes = 0; s.hold = false; mesh.forEach((m, i) => { m.geometry = dull[i]; }); };
  s.again = () => { s.mode = 'climb'; s.t = .5; s.hold = false; };
  s.leave = () => { s.mode = 'off'; };
  s.press = (on) => { s.hold = on; if (on && s.mode === 'top') { s.mode = 'ride'; s.s = .35; s.u = 1.4; s.ev.push('go'); } };
  /** returns { m: matrix, pose } for whoever is on the slide */
  s.step = (dt, now) => {
    swing.forEach((q, i) => { q.v += (-q.a * 6.2 - q.v * .22) * dt + Math.sin(now * 1.1 + i * 2) * .0016; q.a += q.v * dt; mesh[i].rotation.z = q.a; });
    if (s.mode === 'off') return null; s.t += dt; s.tuck += ((s.hold ? 1 : 0) - s.tuck) * Math.min(1, dt * 7);
    if (s.mode === 'climb') { const d = [1.1, .4, 2.0, .6], sum = d.reduce((a, b) => a + b); let k = s.t, i = 0; while (i < 3 && k > d[i]) { k -= d[i]; i++; } if (s.t >= sum) { s.mode = 'top'; s.t = 0; s.ev.push('top'); } const a = CLIMB[i], b = CLIMB[i + 1]; p.lerpVectors(a, b, clamp(k / d[i])); if (i === 2) p.y += Math.abs(Math.sin(s.t * 9)) * .05; const h = Math.atan2(b.x - a.x, b.z - a.z); return { m: stand(p.x, p.y, p.z, h), pose: POSE.walk(s.t * 9.5, i === 2 ? 1.15 : .9) }; }
    if (s.mode === 'top') { at(.35, p); const k = sm(s.t * 1.6); return { m: stand(p.x, p.y + .15 - s.hip, p.z, Math.atan2(0, 1) + 0).multiply(new THREE.Matrix4().makeTranslation(0, (1 - k) * .5, 0)), pose: mixPose(POSE.stand(now), { ...POSE.slide(s.tuck * .3, now), 4: [-.3, 0, 2.3 + Math.sin(now * 8) * .25], 5: [-.3, 0, 0] }, k) }; }
    if (s.mode === 'ride') {
      at(s.s, p, t); const g = 17.6, mu = .135 - .115 * s.tuck, dr = .030 - .026 * s.tuck; s.u += (-t.y * g - mu * g - dr * s.u * s.u) * dt; s.u = Math.max(1.0, s.u); s.s += s.u * dt;
      if (s.s >= L - .02) { at(L - .01, p, t); vel.copy(t).multiplyScalar(s.u); pos.copy(p).y += .30; s.prevX = pos.x; s.mode = 'fly'; s.t = 0; s.ev.push('fly'); s.top = s.u; }
      side.crossVectors(new V(0, 1, 0), t).normalize(); const bend = clamp((s.s - 1.2) / 1.5) * clamp((L - 2.6 - s.s) / 1.2) * clamp(s.u / 9) * .55; up.crossVectors(t, side).applyAxisAngle(t, bend); side.crossVectors(up, t).normalize(); B.makeBasis(side, up, t); p.addScaledVector(up, .15); return { m: B.setPosition(p).multiply(T.makeTranslation(0, -s.hip, 0)).clone(), pose: POSE.slide(s.tuck, now) };
    }
    if (s.mode === 'fly') {
      const x0 = pos.x; vel.y -= 5.3 * dt; pos.addScaledVector(vel, dt);
      rings.forEach((r, i) => { if (x0 < r.x && pos.x >= r.x) { const d = Math.hypot(pos.y + .12 - r.y, pos.z - r.z); if (d < .66) { swing[i].v += .5; if (!s.got[i]) { s.got[i] = 1; mesh[i].geometry = lit[i]; } s.ev.push(`ring${i}`); } else if (pos.y < r.y) { swing[i].v += .9; s.ev.push('brush'); } } });
      if (pos.y < oy + .20) { pos.y = oy + .20; s.mode = 'land'; s.t = 0; s.goes++; s.ev.push('land'); s.sp = vel.x; }
      const pitch = Math.atan2(vel.y, vel.x); B.makeRotationY(Math.PI / 2).multiply(T.makeRotationX(-pitch * .7 - .1)); return { m: B.setPosition(pos).multiply(T.makeTranslation(0, -s.hip, 0)).clone(), pose: POSE.fly(now) };
    }
    // land: skid along on the seat, then up and cheering
    s.sp = Math.max(0, s.sp - 9 * dt); pos.x = Math.min(local(9.6, 0, 0, p).x, pos.x + s.sp * dt); const k = sm((s.t - .75) / .5); if (s.t > 1.35 && !s.done) { s.done = 1; s.ev.push('done'); } if (s.t < 1) s.done = 0;
    return { m: stand(pos.x, oy + (1 - k) * (.16 - s.hip), pos.z, Math.PI / 2 - k * 1.35), pose: mixPose(POSE.slide(.15, now), POSE.cheer(now), k) };
  };
  s.won = () => s.got.every(Boolean) || s.goes >= 3; s.where = () => (s.mode === 'fly' || s.mode === 'land' ? pos : p);
  return s;
}

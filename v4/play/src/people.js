// People and animals. Each kind is one instanced mesh; a pose is ten small matrices written to a texture.
import * as THREE from 'three';
import { U, CROWD_V, PROP_F, DEPTH_F } from './shaders.js';

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const SKINS = ['#7A4A32', '#96603F', '#B07A54', '#633A28', '#A56C48'], HAIRS = ['#15100E', '#1B1412', '#221815'];
const TOPS = ['#E9E3D6', '#2F5D8A', '#C5452F', '#D99A2B', '#3C7A5C', '#7C3F63', '#8FA9B8', '#E07B54', '#454C5E'], LOWS = ['#2B3040', '#4A4038', '#6B6458', '#28405C', '#8A7B66'], ACCS = ['#3A2A22', '#1E1E22', '#E8B23A', '#D9739F', '#2F7A6B', '#F1EBDD'];
export const [PEL, HEAD, UAL, LAL, UAR, LAR, THL, SHL, THR, SHR] = Array.from({ length: 10 }, (_, i) => i);

export function crowd(geo, joints, max, like) {
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.instanceCount = 0;
  const data = new Float32Array(30 * max * 4), tex = new THREE.DataTexture(data, 30, max, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const rows = new THREE.InstancedBufferAttribute(Float32Array.from({ length: max }, (_, i) => i), 1); g.setAttribute('iRow', rows);
  const wear = like ? like.wear : [], cols = {}; for (const n of ['iTop', 'iLow', 'iSkin', 'iHair', 'iAcc']) { cols[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute(n, cols[n]); }
  const uni = { ...U, uBones: { value: tex }, uRows: { value: max } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: CROWD_V, fragmentShader: PROP_F, side: THREE.DoubleSide })); mesh.frustumCulled = false;
  mesh.userData.depth = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: CROWD_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide }); mesh.layers.enable(1);
  const J = joints.map((j) => ({ p: j[0], v: new THREE.Vector3(j[1], j[2], j[3]) })), M = Array.from({ length: 10 }, () => new THREE.Matrix4()), t = new THREE.Matrix4(), e = new THREE.Euler();
  const root = new THREE.Matrix4(), last = new Int16Array(max).fill(-1); let n = 0;
  return {
    mesh, joints: J, max, wear, forget() { last.fill(-1); },
    dress(i, o = {}) { const pick = (a, k) => lin(a[Math.floor(Math.abs(Math.sin(i * 12.9898 + k * 78.233)) * 43758.5) % a.length]); const s = { iTop: o.top ? lin(o.top) : pick(TOPS, 0), iLow: o.low ? lin(o.low) : pick(LOWS, 1), iSkin: o.skin ? lin(o.skin) : pick(SKINS, 2), iHair: o.hair ? lin(o.hair) : pick(HAIRS, 3), iAcc: o.acc ? lin(o.acc) : pick(ACCS, 4) }; wear[i] = s; last.fill(-1); },
    begin() { n = 0; mesh.userData.near = 0; },
    /** m: where the figure stands; pose: { bone: [x, y, z] turns, y: hip lift } */
    put(id, m, pose, near = true) {
      if (n >= max) return; if (last[n] !== id) { last[n] = id; const s = wear[id]; for (const k in s) { cols[k].setXYZ(n, ...s[k]); cols[k].needsUpdate = true; } }          // clothes follow the person, not the slot
      root.copy(m); const row = n * 120;
      for (let b = 0; b < 10; b++) {
        const j = J[b], a = pose[b], P = b ? M[j.p] : root; M[b].copy(P);
        if (b === 0) { M[0].multiply(t.makeTranslation(pose.x || 0, pose.y || 0, pose.z || 0)); }
        if (a) { M[b].multiply(t.makeTranslation(j.v.x, j.v.y, j.v.z)).multiply(t.makeRotationFromEuler(e.set(a[0], a[1] || 0, a[2] || 0, 'YXZ'))).multiply(t.makeTranslation(-j.v.x, -j.v.y, -j.v.z)); }
        const s = M[b].elements, o = row + b * 12;
        data[o] = s[0]; data[o + 1] = s[4]; data[o + 2] = s[8]; data[o + 3] = s[12]; data[o + 4] = s[1]; data[o + 5] = s[5]; data[o + 6] = s[9]; data[o + 7] = s[13]; data[o + 8] = s[2]; data[o + 9] = s[6]; data[o + 10] = s[10]; data[o + 11] = s[14];
      }
      n++; if (near) mesh.userData.near = n;                        // whoever is close to the auto is put first, and only they cast moving shadows
    },
    end() { g.instanceCount = n; mesh.visible = n > 0; tex.needsUpdate = true; },
  };
}

// poses. Forward is +Z; a positive x turn swings a limb back, and folds a knee when used on a shin.
export const POSE = {
  walk(p, k = 1) { const s = Math.sin(p), c = Math.cos(p); return { y: -Math.abs(s) * .022 * k, 0: [0, s * .05 * k, 0], 1: [0, -s * .05 * k, 0], 6: [-s * .52 * k, 0, 0], 7: [Math.max(0, c * .9 + .15) * k, 0, 0], 8: [s * .52 * k, 0, 0], 9: [Math.max(0, -c * .9 + .15) * k, 0, 0], 2: [s * .42 * k, 0, -.06], 3: [-.28 * k, 0, 0], 4: [-s * .42 * k, 0, .06], 5: [-.28 * k, 0, 0] }; },
  stand(t, id = 0) { const b = Math.sin(t * 1.3 + id); return { y: b * .004, 0: [.01, Math.sin(t * .4 + id) * .06, Math.sin(t * .5 + id * 2) * .015], 1: [Math.sin(t * .7 + id) * .06, Math.sin(t * .33 + id * 3) * .45, 0], 2: [b * .03, 0, -.08], 3: [-.18, 0, 0], 4: [-b * .03, 0, .08], 5: [-.18, 0, 0] }; },
  wave(t) { const p = POSE.stand(t); p[4] = [-.25, 0, 2.55 + Math.sin(t * 1.7) * .08]; p[5] = [-.2, 0, -.15 + Math.sin(t * 9) * .42]; p[1] = [-.08, 0, Math.sin(t * 4.5) * .06]; p.y += Math.max(0, Math.sin(t * 4.5)) * .018; return p; },
  sit(t = 0, id = 0) { return { 0: [-.05, 0, 0], 1: [.02 + Math.sin(t * .8 + id) * .05, Math.sin(t * .4 + id * 2) * .35, 0], 6: [-1.48, .06, 0], 7: [1.42, 0, 0], 8: [-1.48, -.06, 0], 9: [1.42, 0, 0], 2: [-.62, 0, -.05], 3: [-.75, 0, 0], 4: [-.62, 0, .05], 5: [-.75, 0, 0] }; },
  drive(steer) { return { 0: [.08, 0, 0], 1: [-.04, steer * .5, 0], 6: [-1.36, .10, 0], 7: [1.15, 0, 0], 8: [-1.36, -.10, 0], 9: [1.15, 0, 0], 2: [-.98 - steer * .16, .1, -.05], 3: [-.42 + steer * .2, 0, 0], 4: [-.98 + steer * .16, -.1, .05], 5: [-.42 - steer * .2, 0, 0] }; },
  cheer(t) { const h = Math.abs(Math.sin(t * 6)); return { y: h * .12, 0: [-.06, Math.sin(t * 3) * .12, 0], 1: [-.22, 0, 0], 2: [-.1, 0, -2.6 - h * .2], 3: [-.25, 0, .2], 4: [-.1, 0, 2.6 + h * .2], 5: [-.25, 0, -.2], 6: [-.25 * h, 0, 0], 7: [.5 * h, 0, 0], 8: [-.25 * h, 0, 0], 9: [.5 * h, 0, 0] }; },
  jump(k) { return { y: k * .16, 0: [-.12, 0, 0], 1: [-.1, 0, 0], 2: [-.5, 0, -1.3], 3: [-.8, 0, 0], 4: [-.5, 0, 1.3], 5: [-.8, 0, 0], 6: [-.5 * k, 0, 0], 7: [.9 * k, 0, 0], 8: [-.2 * k, 0, 0], 9: [.6 * k, 0, 0] }; },
  /** on the slide: tuck 0 sits up with arms out, tuck 1 lies back */
  slide(tuck, t = 0) { const a = 1 - tuck; return { 0: [-.12 - tuck * .95, 0, 0], 1: [.05 + tuck * .72, 0, 0], 6: [-1.42 + tuck * .80, .10, 0], 7: [.30, 0, 0], 8: [-1.42 + tuck * .80, -.10, 0], 9: [.30, 0, 0], 2: [-.5 * a + tuck * .15, 0, -1.15 * a - .18 + Math.sin(t * 14) * .07 * a], 3: [-.3, 0, 0], 4: [-.5 * a + tuck * .15, 0, 1.15 * a + .18 - Math.sin(t * 14) * .07 * a], 5: [-.3, 0, 0] }; },
  fly(t) { return { 0: [-.35, 0, Math.sin(t * 5) * .08], 1: [.1, 0, 0], 2: [-.3, 0, -1.9 + Math.sin(t * 16) * .2], 3: [-.2, 0, 0], 4: [-.3, 0, 1.9 - Math.sin(t * 16) * .2], 5: [-.2, 0, 0], 6: [-1.05, .1, 0], 7: [.35, 0, 0], 8: [-1.15, -.1, 0], 9: [.45, 0, 0] }; },
};
export const BEAST = {
  stand(t, id = 0) { return { 1: [Math.sin(t * .6 + id) * .12, Math.sin(t * .37 + id * 2) * .5, 0], y: Math.sin(t * 1.5 + id) * .004 }; },
  walk(p, k = 1) { const s = Math.sin(p) * k, c = Math.cos(p) * k; return { y: Math.abs(s) * .012, 1: [s * .06, 0, 0], 2: [-s * .5, 0, 0], 3: [Math.max(0, c) * .8, 0, 0], 4: [s * .5, 0, 0], 5: [Math.max(0, -c) * .8, 0, 0], 6: [s * .5, 0, 0], 7: [-Math.max(0, -c) * .6, 0, 0], 8: [-s * .5, 0, 0], 9: [-Math.max(0, c) * .6, 0, 0] }; },
};
/** blend two poses */
export function mixPose(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const n of ['x', 'y', 'z']) o[n] = (a[n] || 0) * (1 - k) + (b[n] || 0) * k; for (let i = 0; i < 10; i++) { const p = a[i], q = b[i]; if (p || q) o[i] = [0, 1, 2].map((j) => ((p && p[j]) || 0) * (1 - k) + ((q && q[j]) || 0) * k); } return o; }

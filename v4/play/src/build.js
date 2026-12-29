// Zyeta's own part of the city: a pavilion in the park that grows one stage with every passenger, in the order
// of a real Zyeta project.
import * as THREE from 'three';
import { U, PROP_V, PROP_F, DEPTH_F } from './shaders.js';

export const SITE = { x: -10.2, z: 31.6, turn: Math.PI / 2, ring: [0, 31.6], gate: [-3.4, 27.2], stand: [-6.3, 28.6] };
export const inSite = ([x, , z]) => x > -14.6 && x < -5.4 && z > 27.2 && z < 36;

const PRE = 3;                                                              // the first stages are cleared away once there are walls

export function buildSite(scene, G, stage) {
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: PROP_F, side: THREE.DoubleSide }), dep = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const M = new THREE.Matrix4(), S = new THREE.Matrix4(), base = new THREE.Matrix4().makeRotationY(SITE.turn).setPosition(SITE.x, .13, SITE.z), at = new THREE.Vector3(SITE.x, 1.5, SITE.z);
  const want = (i, n) => (i < n && !(i < 2 && n > PRE) ? 1 : 0);
  const pieces = [1, 2, 3, 4, 5, 6, 7].map((n, i) => { const m = new THREE.InstancedMesh(G[`s${n}`].geometry, mat, 1); m.frustumCulled = false; m.userData.depth = dep; m.layers.enable(1); scene.add(m); return { m, k: want(i, stage), was: -1 }; });
  const s = { stage, moving: 0, meshes: pieces.map((p) => p.m),
    /** pieces rise out of the ground with a small overshoot; what is no longer needed sinks */
    step(dt, cam) {
      const far = cam.distanceTo(at) > 105; s.moving = 0; U.uSite.value.w += ((s.stage > PRE ? 1 : 0) - U.uSite.value.w) * Math.min(1, dt * .8);
      pieces.forEach((p, i) => { const w = want(i, s.stage); if (p.k !== w) { p.k = w ? Math.min(1, p.k + dt * .55) : Math.max(0, p.k - dt * 1.7); s.moving = Math.max(s.moving, 1 - p.k); } if (p.k !== p.was) { p.was = p.k; const t = p.k - 1, e = 1 + 2.2 * t ** 3 + 1.2 * t ** 2; p.m.setMatrixAt(0, M.copy(base).multiply(S.makeScale(1, Math.max(.002, w ? e : p.k), 1))); p.m.instanceMatrix.needsUpdate = true; } p.m.visible = p.k > 0 && !far; });
    },
  };
  return s;
}

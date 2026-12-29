// The two owners' cars as you see them. Same handles as the auto in auto.js, so the game treats them alike.
import * as THREE from 'three';
import { U, DYN_V, DYN_F, DYN_GLASS_F, DEPTH_F, MAT } from './shaders.js';
import { parts, splitGlass } from './load.js';
import { OWNERS } from './owners.js';
import { SPECS } from './drive.js';

const lin = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); }, FRAG = DYN_F.replace(/float ao = texture2D\(uAO, vUv\)\.r; ao = mix\(\.12, 1\., ao\);/, 'float ao = mix(.25, 1., vC.a);');
const files = {};
/** one car, ready to be placed. Files are fetched the first time one is needed */
export async function buildMotor(id, base) {
  const o = OWNERS[id], spec = SPECS[id], p = await (files[id] ||= parts(`${base}${o.file}.glb`)), uni = { ...U, uAO: { value: null }, uPaint: { value: lin(o.paint) }, uPaint0: { value: lin('#12804A') }, uCanvas: { value: lin('#F2B51D') }, uCanvas0: { value: lin('#F2B51D') } };
  const solid = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: FRAG, side: THREE.DoubleSide }), glass = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: DYN_GLASS_F, side: THREE.DoubleSide, transparent: true, depthWrite: false }), depth = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const mesh = (g) => { const m = new THREE.Mesh(g, solid); m.userData.depth = depth; m.layers.enable(1); return m; }, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const [bs, bg] = splitGlass(p.body.geometry, MAT.GLASS); body.add(mesh(bs)); if (bg) { const g = new THREE.Mesh(bg, glass); g.renderOrder = 5; body.add(g); }
  const wheels = spec.wheels.map(([x, z, turns]) => { const hub = new THREE.Group(), spin = new THREE.Group(), m = mesh(p.wheel.geometry); hub.position.set(x, spec.R, z); if (x < 0) m.rotation.y = Math.PI; spin.add(m); hub.add(spin); body.add(hub); return { hub, spin, turns }; });
  return { root, body, wheels, uni, id, pose(a, drops, roll) { wheels.forEach((w, i) => { w.hub.position.y = spec.R + drops[i]; w.hub.rotation.y = w.turns ? a : 0; w.spin.rotation.x = roll[i]; }); }, paint() { /* the owner's colour stays */ } };
}

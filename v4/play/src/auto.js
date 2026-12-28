// The auto-rickshaw you see: body, steering parts and three wheels. Physics lives in drive.js.
import * as THREE from 'three';
import { U, DYN_V, DYN_F, DYN_GLASS_F, DEPTH_F, MAT } from './shaders.js';
import { splitGlass } from './load.js';

export const PAINTS = { green: ['#12804A', '#F2B51D'], black: ['#1B1C20', '#F2B51D'], blue: ['#1F5FA8', '#F4EEE0'], red: ['#B5271E', '#F2B51D'], marigold: ['#E98A12', '#2B2A33'] };
const lin = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };

export function buildAuto(parts, ao, paint = 'green', shadowShape = null) {
  const uni = { ...U, uAO: { value: ao }, uPaint: { value: lin(PAINTS[paint][0]) }, uCanvas: { value: lin(PAINTS[paint][1]) }, uPaint0: { value: lin('#12804A') }, uCanvas0: { value: lin('#F2B51D') } };
  const solid = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: DYN_F, side: THREE.DoubleSide });
  const glass = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: DYN_GLASS_F, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const depth = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const mesh = (g, m = solid) => { const x = new THREE.Mesh(g, m); if (m === solid && !shadowShape) { x.userData.depth = depth; x.layers.enable(1); } return x; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  if (shadowShape) { const s = new THREE.Mesh(shadowShape, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: DYN_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide })); s.userData.depth = s.material; s.layers.set(1); body.add(s); }      // seen only by the sun
  const [bodySolid, bodyGlass] = splitGlass(parts.body.geometry, MAT.GLASS);
  body.add(mesh(bodySolid)); if (bodyGlass) { const g = mesh(bodyGlass, glass); g.renderOrder = 5; body.add(g); }
  // steering turns about the front axle, tilted back like the real steering head
  const steer = new THREE.Group(); steer.position.set(0, 0, 1); steer.add(mesh(parts.fork.geometry)); body.add(steer);
  const bars = new THREE.Group(); bars.position.copy(parts.bars.position); bars.add(mesh(parts.bars.geometry)); body.add(bars);
  const wheels = [[0, 1, 'wheel_front'], [-.565, -1, 'wheel_rear'], [.565, -1, 'wheel_rear']].map(([x, z, n]) => {
    const hub = new THREE.Group(), spin = new THREE.Group(); hub.position.set(x, .21, z); hub.add(spin);
    const m = mesh(parts[n].geometry); if (x < 0) m.rotation.y = Math.PI; spin.add(m); body.add(hub); return { hub, spin, x, z };
  });
  return {
    root, body, steer, bars, wheels, uni,
    /** a: steering angle, drops: how far each wheel hangs below rest, roll: wheel turn in radians */
    pose(a, drops, roll) {
      steer.rotation.y = a; bars.rotation.y = a * .8; steer.position.y = drops[0];
      wheels.forEach((w, i) => { w.hub.position.y = .21 + drops[i]; w.spin.rotation.x = roll[i]; if (!i) w.hub.rotation.y = a; });
    },
    paint(k) { uni.uPaint.value.copy(lin(PAINTS[k][0])); uni.uCanvas.value.copy(lin(PAINTS[k][1])); },
  };
}

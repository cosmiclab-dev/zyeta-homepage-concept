// The auto as a physical thing: one body, three sprung wheels. Rapier moves the body and answers the ray casts;
// springs, tyres and the balance that keeps it from rolling over are worked out here.
import * as THREE from 'three';
import { ROOMS } from './offices.js';

export const STEP = 1 / 60;
const V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MASS = 420, R = .21, REST = .20, TOP = 12.5;                         // kilograms, wheel radius, spring travel, metres a second
const MOUNT = [[0, 1.0], [-.565, -1.0], [.565, -1.0]];                     // front, right, left as (x, z)
const K = 24000, C = 1900;                                                 // spring and damper, per wheel

export function buildPhysics(RAPIER, city) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = STEP;
  const CD = RAPIER.ColliderDesc, q = new THREE.Quaternion(), up = new V(0, 1, 0);
  const ground = world.createCollider(CD.cuboid(140, 1, 140).setTranslation(0, -1, 0).setFriction(.8));
  const free = [...(city.place?.scooter || []), ...(city.place?.drum || [])], moves = (x, z) => free.some((a) => Math.hypot(a[0] - x, a[2] - z) < .05);      // these have bodies of their own
  for (const [x, y, z, hx, hy, hz, t] of city.col.boxes) { if (moves(x, z)) continue; q.setFromAxisAngle(up, t); world.createCollider(CD.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(q).setFriction(.25)); }
  for (const [x, y, z, r, h] of city.col.cyls) if (!moves(x, z)) world.createCollider(CD.cylinder(h, r).setTranslation(x, y, z).setFriction(.25));
  for (const r of ROOMS) world.createCollider(CD.cuboid(4.7, 2.4, 4.15).setTranslation(r.x + Math.sin(r.turn) * -4.2, 2.4, r.z + Math.cos(r.turn) * -4.2).setRotation(q.setFromAxisAngle(up, r.turn)).setFriction(.25));
  for (const m of city.col.meshes) world.createCollider(CD.trimesh(new Float32Array(m.v), new Uint32Array(m.i)).setFriction(.7));
  return { world, ground };
}

export function buildCar(RAPIER, world, start) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x, .16, start.z).setRotation(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), start.h)).setCcdEnabled(true).setAdditionalMassProperties(MASS, { x: 0, y: .50, z: -.05 }, { x: 250, y: 215, z: 105 }, { x: 0, y: 0, z: 0, w: 1 }));
  const CD = RAPIER.ColliderDesc, parts = [CD.roundCuboid(.52, .30, .90, .08).setTranslation(0, .66, -.10), CD.roundCuboid(.32, .18, .26, .08).setTranslation(0, .52, .98), CD.roundCuboid(.50, .30, .70, .08).setTranslation(0, 1.30, -.10)];
  for (const p of parts) world.createCollider(p.setMass(0).setFriction(.12).setRestitution(.12).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(1800), body);
  const s = { body, wheels: MOUNT.map(([x, z]) => ({ x, z, len: REST, comp: 0, load: 0, on: false, spin: 0, slip: 0, side: 0, at: new V() })), steer: 0, speed: 0, side: 0, air: 0, stuck: 0, tilt: 0, landed: 0, input: { go: 0, turn: 0, brake: false }, skid: 0 };
  const p = new V(), r = new THREE.Quaternion(), vel = new V(), ang = new V(), fwd = new V(), right = new V(), up = new V(), a = new V(), b = new V(), f = new V(), n = new V(), ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  const prev = { p: new V(start.x, .16, start.z), r: new THREE.Quaternion() }, cur = { p: new V(start.x, .16, start.z), r: new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), start.h) }; prev.r.copy(cur.r);
  s.read = () => { p.copy(body.translation()); r.copy(body.rotation()); vel.copy(body.linvel()); ang.copy(body.angvel()); right.set(1, 0, 0).applyQuaternion(r); up.set(0, 1, 0).applyQuaternion(r); fwd.set(0, 0, 1).applyQuaternion(r); };

  /** one physics step, before world.step() */
  s.before = () => {
    s.read(); body.resetForces(true); body.resetTorques(true);
    const { go, turn, brake } = s.input; s.speed = vel.dot(fwd); s.side = vel.dot(right); const v = Math.abs(s.speed);
    // steering eases off as speed rises, and moves at a hand's pace
    const max = .62 / (1 + v * v * .010), want = clamp(turn, -1, 1) * max; s.steer += clamp(want - s.steer, -3.4 * STEP, 3.4 * STEP);
    let on = 0;
    s.wheels.forEach((w, i) => {
      a.set(w.x, .50, w.z).applyQuaternion(r).add(p); ray.origin = a; b.copy(up).negate(); ray.dir = b;
      const hit = world.castRayAndGetNormal(ray, .1565 + REST + R, true, undefined, undefined, undefined, body), was = w.comp;
      if (!hit) { w.on = false; w.comp += (0 - w.comp) * .3; w.load = 0; w.len = REST; w.spin += s.speed / R * STEP; w.slip *= .8; return; }
      on++; w.on = true; const drop = hit.timeOfImpact - R - .1565; w.len = clamp(drop, -.02, REST); w.comp = REST - w.len; n.copy(hit.normal); w.at.copy(a).addScaledVector(b, hit.timeOfImpact);
      const rate = (w.comp - was) / STEP; w.load = clamp(w.comp * K * .86 + rate * C, 0, 9000); body.addForceAtPoint(f.copy(n).multiplyScalar(w.load), a, true);
      // tyre: grip along and across the wheel
      const dir = f.copy(fwd); if (i === 0) dir.applyAxisAngle(up, s.steer); dir.addScaledVector(n, -dir.dot(n)).normalize(); const across = new V().crossVectors(n, dir);
      const pv = new V().crossVectors(ang, new V().copy(w.at).sub(p)).add(vel), along = pv.dot(dir), sideV = pv.dot(across);
      const hold = (brake && i ? .62 : 1.12) * w.load, fy = clamp(-sideV * MASS / 3 / STEP * .24, -hold, hold); w.side = Math.abs(sideV); w.slip = Math.abs(sideV) > 1.25 || (brake && v > 2.5 && i) ? Math.min(1, Math.abs(sideV) * .3 + (brake ? .45 : 0)) : 0;
      let fx = 0; if (i) { const lim = go > 0 ? TOP : 3.6, k = 1 - Math.min(1, Math.abs(s.speed) / lim); if (go) fx = (go * s.speed < -.5 ? go * 2100 : go * 1280 * Math.sqrt(Math.max(0, k)) * (go > 0 ? 1 : .8)); if (brake) fx = -clamp(s.speed * 900, -1500, 1500); }
      if (!go && !brake) fx -= clamp(along * 95, -190, 190); fx -= along * 7;
      if (v < .35 && !go) fx = -clamp(along * MASS / 3 / STEP * .3, -900, 900);
      // side force acts near the axle height, so it leans the body without tipping it
      a.copy(w.at).addScaledVector(up, .22 - (i ? 0 : .04)); body.addForceAtPoint(across.multiplyScalar(fy), a, true); body.addForceAtPoint(dir.multiplyScalar(fx), a, true);
      w.spin += (brake && i && v > 1 ? along * .15 : along) / R * STEP;
    });
    // balance: free to lift a wheel, then met by a growing push back
    const roll = Math.asin(clamp(right.y, -1, 1)), pitch = Math.asin(clamp(fwd.y, -1, 1)), rr = ang.dot(fwd), pr = ang.dot(right), over = Math.max(0, Math.abs(roll) - .20) * Math.sign(roll); s.tilt = roll;
    f.copy(fwd).multiplyScalar(-(over * 9500 + rr * (Math.abs(roll) > .16 ? 520 : 130))); body.addTorque(f, true);
    const nose = Math.max(0, Math.abs(pitch) - .30) * Math.sign(pitch); f.copy(right).multiplyScalar(nose * 8000 - pr * (on ? 160 : 260)); body.addTorque(f, true);
    if (up.y < .55) { f.crossVectors(up, new V(0, 1, 0)).multiplyScalar(4200); body.addTorque(f, true); }
    body.addForce(f.copy(vel).multiplyScalar(-1.6 * vel.length()), true); body.addTorque(f.set(0, -ang.y * 120, 0), true);
    if (!on) s.air += STEP; else { if (s.air > .22) s.landed = Math.min(1, s.air * 1.6); s.air = 0; }
    s.stuck = go && v < .35 ? s.stuck + STEP : Math.max(0, s.stuck - STEP * 2); if (p.y < -3) s.stuck = 9;
  };
  s.after = () => { prev.p.copy(cur.p); prev.r.copy(cur.r); cur.p.copy(body.translation()); cur.r.copy(body.rotation()); };
  /** where to draw it, between two steps */
  s.at = (k, op, or) => { op.lerpVectors(prev.p, cur.p, k); or.slerpQuaternions(prev.r, cur.r, k); };
  s.place = (x, z, h, y = .16) => { const t = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), h); body.setTranslation({ x, y, z }, true); body.setRotation(t, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); cur.p.set(x, y, z); cur.r.copy(t); prev.p.copy(cur.p); prev.r.copy(t); s.stuck = 0; s.steer = 0; };
  s.fwd = fwd; s.up = up; s.pos = p; s.vel = vel;
  return s;
}

// The auto as a physical thing: one body on sprung wheels. Rapier moves the body and answers the ray casts;
// springs, tyres and the balance that keeps it from rolling over are worked out here.
import * as THREE from 'three';
import { ROOMS } from './offices.js';

export const STEP = 1 / 60;
const V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), G = 9.81;
const FREE = .20, LOW = .1335;                                            // spring length hanging free, and standing on the road
/** What each vehicle is. Weight and turning circle follow the real three-wheeler: about 400 kg empty, two people aboard,
 *  2 m between the axles, a turning circle under 6 m, about 7.5 kW, drum brakes. Lengths in metres, forces in newtons. */
export const SPECS = { auto: { mass: 540, com: [0, .50, -.22], inertia: [330, 290, 135], R: .21, base: 2, lock: .76, lean: 5.6, wheels: [[0, 1, 1, 0], [-.565, -1, 0, 1], [.565, -1, 0, 1]],      // x, z, steers, drives
  pull: 1900, power: 7500, back: 3.6, stop: 3000, front: .38, grip: .98, soft: .30, firm: .52, drag: 1.6, roll: 7,
  ends: [[.62, .66], [-.66, .72]],                                           // seen from above: two round ends, as (along, radius), for bumping into others
  shell: [[.52, .30, .90, 0, .66, -.10], [.32, .18, .26, 0, .52, .98], [.50, .30, .70, 0, 1.30, -.10]], seat: [0, .735, .19], rear: [.12, .80, -.60], door: 1.05, lamp: [.86, .98], eye: [0, 0], tag: 2.35 },
  /* Two cars with published sizes and weights, a driver aboard. Their power is real; their top speed is held to what these streets can take,
     and the wheels turn a little further than on the real cars, or no corner here could be driven */
  x3: { mass: 2005, com: [0, .62, .08], inertia: [3300, 3500, 820], R: .370, base: 2.865, lock: .60, lean: 6.4, wheels: [[-.815, 1.4325, 1, 1], [.815, 1.4325, 1, 1], [-.815, -1.4325, 0, 1], [.815, -1.4325, 0, 1]],
    pull: 8600, power: 155000, top: 16.5, back: 4.2, stop: 17500, front: .60, grip: 1.0, soft: .34, firm: .60, drag: .75, roll: 14, ends: [[1.42, .90], [0, .92], [-1.50, .90]],
    shell: [[.82, .26, 2.22, 0, .72, -.05], [.62, .24, 1.20, 0, 1.30, -.45]], seat: [-.38, .735, .02], rear: [.40, .735, -.92], door: 1.42, lamp: [.82, 2.2], eye: [2.0, .40], tag: 2.3, who: 'man' },
  models: { mass: 2240, com: [0, .46, -.02], inertia: [3700, 3900, 840], R: .352, base: 2.960, lock: .62, lean: 7.4, wheels: [[-.845, 1.48, 1, 1], [.845, 1.48, 1, 1], [-.850, -1.48, 0, 1], [.850, -1.48, 0, 1]],
    pull: 15000, power: 400000, top: 19, back: 4.2, stop: 19500, front: .55, grip: 1.05, soft: .40, firm: .68, drag: .55, roll: 14, ends: [[1.50, .90], [0, .94], [-1.58, .90]],
    shell: [[.84, .22, 2.32, 0, .60, -.05], [.58, .18, 1.10, 0, 1.12, -.25]], seat: [-.38, .52, .04], rear: [.40, .52, -.88], door: 1.42, lamp: [.62, 2.3], eye: [2.1, .10], tag: 2.1, who: 'woman' } };

/** the driven vehicle and other vehicles meet through bump(), not through the solver, so neither is a wall to the other */
const MINE = (1 << 16) | 0xfffd; export const THEIRS = (2 << 16) | 0xfffe;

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

/** another vehicle on the road being pushed: k holds how far it is off its line. It slides, its tyres stop it, and it eases back once it drives on */
export const shoved = () => ({ x: 0, z: 0, h: 0, vx: 0, vz: 0, vh: 0 });
export function shove(k, push, pace) {
  if (push) { k.vx += push.x / 520 * STEP; k.vz += push.z / 520 * STEP; k.vh = clamp(k.vh + push.turn / 300 * STEP, -2.5, 2.5); }
  const v = Math.hypot(k.vx, k.vz), q = v > 5 * STEP ? 1 - 5 * STEP / v : 0; k.vx *= q; k.vz *= q; k.vh *= 1 - 4 * STEP; k.x += k.vx * STEP; k.z += k.vz * STEP; k.h += k.vh * STEP;
  const home = Math.exp(-STEP * .9 * Math.min(1, pace / 2)); k.x *= home; k.z *= home; k.h *= home;
}

export function buildCar(RAPIER, world, start, spec = SPECS.auto) {
  const { mass: MASS, R, base } = spec, I = spec.inertia, big = MASS / 540, UPPER = R + LOW + .1565;      // where the springs are held
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x, start.y ?? 0, start.z).setRotation(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), start.h)).setCcdEnabled(true).setCanSleep(false).setAdditionalMassProperties(MASS, { x: spec.com[0], y: spec.com[1], z: spec.com[2] }, { x: I[0], y: I[1], z: I[2] }, { x: 0, y: 0, z: 0, w: 1 }));
  const CD = RAPIER.ColliderDesc; for (const [hx, hy, hz, x, y, z] of spec.shell) world.createCollider(CD.roundCuboid(hx, hy, hz, .08).setTranslation(x, y, z).setMass(0).setFriction(.12).setRestitution(.12).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(1800 * big).setCollisionGroups(MINE), body);
  // every spring carries its own share of the weight at the same squash, so the vehicle stands level
  const nose = spec.wheels.filter((w) => w[1] > 0), tail = spec.wheels.filter((w) => w[1] <= 0), z0 = nose[0][1], z1 = tail[0][1], onNose = (spec.com[2] - z1) / (z0 - z1), driven = spec.wheels.filter((w) => w[3]).length;
  const wheels = spec.wheels.map(([x, z, turns, drives]) => { const bears = MASS * (z > 0 ? onNose / nose.length : (1 - onNose) / tail.length), k = bears * G / (FREE - LOW), c = 2 * Math.sqrt(k * bears); return { x, z, turns, drives, bears, k, squash: c * spec.soft, spring: c * spec.firm, stop: spec.stop * (z > 0 ? spec.front / nose.length : (1 - spec.front) / tail.length), len: LOW, comp: FREE - LOW, load: 0, stickX: 0, stickY: 0, on: false, spin: 0, slip: 0, side: 0, at: new V() }; });
  const s = { body, spec, wheels, steer: 0, pedal: 0, press: 0, grip: 1, speed: 0, side: 0, air: 0, stuck: 0, tilt: 0, landed: 0, input: { go: 0, turn: 0, brake: false } };
  const p = new V(), r = new THREE.Quaternion(), vel = new V(), ang = new V(), fwd = new V(), right = new V(), up = new V(), a = new V(), b = new V(), f = new V(), n = new V(), dir = new V(), across = new V(), pv = new V(), arm = new V(), Y = new V(0, 1, 0), ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  // a wheel is round: feel the ground along its length, so it rolls up a kerb instead of jumping on to it
  const FEEL = [0, .5, -.5, .85, -.85].map((k) => [k * R, Math.sqrt(1 - k * k) * R]);
  const prev = { p: new V(start.x, start.y ?? 0, start.z), r: new THREE.Quaternion() }, cur = { p: prev.p.clone(), r: new THREE.Quaternion().setFromAxisAngle(Y, start.h) }; prev.r.copy(cur.r);
  s.read = () => { p.copy(body.translation()); r.copy(body.rotation()); vel.copy(body.linvel()); ang.copy(body.angvel()); right.set(1, 0, 0).applyQuaternion(r); up.set(0, 1, 0).applyQuaternion(r); fwd.set(0, 0, 1).applyQuaternion(r); };

  /** one physics step, before world.step() */
  s.before = () => {
    s.read(); body.resetForces(true); body.resetTorques(true);
    const { go, turn, brake } = s.input; s.speed = vel.dot(fwd); s.side = vel.dot(right); const v = Math.abs(s.speed), against = go * s.speed < -.4;
    // a foot takes a moment to press a pedal
    s.pedal += clamp((against ? 0 : go) - s.pedal, -9 * STEP, 5 * STEP); s.press += clamp((brake || against ? 1 : 0) - s.press, -10 * STEP, 6 * STEP);
    // the bars reach full lock when slow; faster, only as far as the vehicle can lean. The hands move, then ease in
    const max = Math.min(spec.lock, Math.atan(base * spec.lean / Math.max(.01, v * v))), want = clamp(turn, -1, 1) * max, pace = Math.max(.8, max * 3.4) * STEP; s.steer += clamp((want - s.steer) * .22, -pace, pace);
    let on = 0;
    for (const w of wheels) {
      const angle = w.turns ? s.steer : 0; a.set(w.x, UPPER, w.z).applyQuaternion(r).add(p); b.copy(up).negate(); ray.dir = b; dir.copy(fwd); if (angle) dir.applyAxisAngle(up, angle);
      let drop = 9, toi = 0; for (const [d, h] of FEEL) { ray.origin = pv.copy(a).addScaledVector(dir, d); const hit = world.castRayAndGetNormal(ray, .1565 + FREE + R, true, undefined, MINE, undefined, body); if (hit && hit.normal.y > .3) { const q = hit.timeOfImpact - h - .1565; if (q < drop) { drop = q; toi = hit.timeOfImpact; n.copy(hit.normal); w.at.copy(pv).addScaledVector(b, toi); } } }
      if (drop > FREE) { w.on = false; w.load = w.stickX = w.stickY = 0; w.len = Math.min(FREE, w.len + 1.6 * STEP); w.comp = FREE - w.len; w.spin += (w.drives && s.pedal ? s.speed + s.pedal * 4 : s.speed) / R * STEP; w.slip *= .8; continue; }
      on++; w.on = true; const was = w.comp; w.len = Math.max(.004, drop); w.comp = FREE - Math.max(-.03, drop); const rate = clamp((w.comp - was) / STEP, -1.6, 1.6), end = Math.max(0, w.comp - .15);
      // spring, damper, and a rubber stop at the end of the travel
      w.load = clamp(w.comp * w.k + rate * (rate > 0 ? w.squash : w.spring) + end * w.k * 5, 0, w.bears * G * 6); body.addForceAtPoint(f.copy(n).multiplyScalar(w.load), a, true);
      // the tyre: what it can hold depends on the weight on it, and is shared between turning, pulling and stopping
      dir.addScaledVector(n, -dir.dot(n)).normalize(); across.crossVectors(n, dir); pv.crossVectors(ang, arm.copy(w.at).sub(p)).add(vel);
      const along = pv.dot(dir), slide = pv.dot(across), hold = spec.grip * s.grip * w.load, still = w.bears / STEP;
      let fx = -along * spec.roll; if (w.drives && s.pedal) { const back = s.pedal < 0 ? Math.max(0, 1 - v / spec.back) : 1; fx += s.pedal * Math.min(spec.pull, spec.power / Math.max(.1, v)) * back * (spec.top && s.pedal > 0 ? clamp((spec.top - v) * .6, 0, 1) : 1) / driven; }
      const rub = s.press * w.stop + (go || brake ? 0 : v < .4 ? w.bears * 4 : w.bears * .85); if (rub) fx += clamp(-along * still * .4, -rub, rub);
      let fy = -slide * still * .24;
      // standing: the tyre holds its place on a slope, instead of creeping down it
      const parked = !go && v < .3 && Math.abs(slide) < .3; w.stickX = parked ? clamp(w.stickX - along * still * .1, -rub, rub) : 0; w.stickY = parked ? clamp(w.stickY - slide * still * .1, -hold, hold) : 0; fx += w.stickX; fy += w.stickY; const all = Math.hypot(fx, fy), k = all > hold ? hold / all : 1; fx *= k; fy *= k;
      w.side = Math.abs(slide); const lost = k < .96 ? 1 - k : 0; w.slip = v > 1.5 && (lost > .1 || w.side > 1.1) ? Math.min(1, lost + w.side * .25) : w.slip * .7;
      // forces act where the tyre meets the road, so the body leans in a bend and dips when braking
      a.copy(w.at).addScaledVector(up, .04); body.addForceAtPoint(across.multiplyScalar(fy), a, true); body.addForceAtPoint(dir.multiplyScalar(fx), w.at, true);
      w.spin += (s.press > .8 && lost > .1 ? along * .3 : along) / R * STEP;
    }
    // balance: free to lift a wheel, then met by a growing push back
    const roll = Math.asin(clamp(right.y, -1, 1)), pitch = Math.asin(clamp(fwd.y, -1, 1)), rr = ang.dot(fwd), pr = ang.dot(right), over = Math.max(0, Math.abs(roll) - .20) * Math.sign(roll); s.tilt = roll;
    f.copy(fwd).multiplyScalar(-(over * 12000 + rr * (Math.abs(roll) > .16 ? 660 : 150)) * big); body.addTorque(f, true);
    const dive = Math.max(0, Math.abs(pitch) - .30) * Math.sign(pitch); f.copy(right).multiplyScalar((dive * 10000 - pr * (on ? 120 : 330)) * big); body.addTorque(f, true);
    if (up.y < .55) { f.crossVectors(up, Y).multiplyScalar(5400 * big); body.addTorque(f, true); }
    body.addForce(f.copy(vel).multiplyScalar(-spec.drag * vel.length()), true); body.addTorque(f.set(0, -ang.y * 90 * big, 0), true);
    if (!on) s.air += STEP; else { if (s.air > .22) s.landed = Math.min(1, s.air * 1.6); s.air = 0; }
    s.stuck = (go && vel.length() < .35) || up.y < .4 ? s.stuck + STEP : Math.max(0, s.stuck - STEP * 2); if (p.y < -3) s.stuck = 9;
  };
  s.after = () => { prev.p.copy(cur.p); prev.r.copy(cur.r); cur.p.copy(body.translation()); cur.r.copy(body.rotation()); };
  /** where to draw it, between two steps */
  s.at = (k, op, or) => { op.lerpVectors(prev.p, cur.p, k); or.slerpQuaternions(prev.r, cur.r, k); };
  s.place = (x, z, h, y = .02) => { const t = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), h); body.setTranslation({ x, y, z }, true); body.setRotation(t, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); cur.p.set(x, y, z); cur.r.copy(t); prev.p.copy(cur.p); prev.r.copy(t); s.stuck = s.steer = s.pedal = s.press = 0; for (const w of wheels) { w.len = LOW; w.comp = FREE - LOW; w.stickX = w.stickY = 0; } };
  /** one step of pushing against another vehicle o { x, z, h, vx, vz, ends }. Returns the push as { x, z, turn, hard }, to be given back to the other, or null */
  s.bump = (o) => {
    const dx = p.x - o.x, dz = p.z - o.z; if (dx * dx + dz * dz > 60 || Math.abs(p.y - (o.y || 0)) > 1.4) return null; const sx = Math.sin(o.h), cz = Math.cos(o.h); let X = 0, Z = 0, T = 0, hard = 0;
    for (const [m, q] of spec.ends) for (const [k, u] of o.ends || spec.ends) {
      const ax = p.x + fwd.x * m, az = p.z + fwd.z * m, bx = o.x + sx * k, bz = o.z + cz * k; let ex = ax - bx, ez = az - bz, d = Math.hypot(ex, ez); const deep = q + u - d; if (deep <= 0) continue; if (d < .02) { ex = fwd.z; ez = -fwd.x; d = 1; } ex /= d; ez /= d;
      const near = -((vel.x - o.vx) * ex + (vel.z - o.vz) * ez), F = clamp((deep * 58000 + Math.max(near, -2) * 7500) * (1 + (big - 1) * .4) * Math.min(1, deep * 12), 0, 26000 * big); hard = Math.max(hard, near); if (!F) continue;
      const at = { x: ax - ex * q, y: p.y + spec.com[1] - .06, z: az - ez * q }; body.applyImpulseAtPoint({ x: ex * F * STEP, y: 0, z: ez * F * STEP }, at, true); X -= ex * F; Z -= ez * F; T += (at.x - o.x) * ez * F - (at.z - o.z) * ex * F;
    }
    return X || Z ? { x: X, z: Z, turn: T, hard } : null;
  };
  s.fwd = fwd; s.up = up; s.pos = p; s.vel = vel;
  return s;
}

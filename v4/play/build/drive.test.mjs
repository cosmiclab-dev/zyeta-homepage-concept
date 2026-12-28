// Drives the auto with no pictures and checks how it behaves.  usage: node drive.test.mjs   (after bundling with esbuild)
import RAPIER from '@dimforge/rapier3d-compat'; import fs from 'node:fs'; import { buildPhysics, buildCar } from '../src/drive.js';
await RAPIER.init(); const city = JSON.parse(fs.readFileSync(process.argv[2])); let bad = 0;
const run = (name, start, secs, input, check, flat) => { const { world } = buildPhysics(RAPIER, flat ? { col: { boxes: [], cyls: [], meshes: [] } } : city), ev = new RAPIER.EventQueue(true), c = buildCar(RAPIER, world, start), log = { maxRoll: 0, maxV: 0, maxY: 0, minUp: 1, lift: 0, yaw: 0, hits: 0, air: 0 }; for (let i = 0; i < secs * 60; i++) { Object.assign(c.input, { go: 0, turn: 0, brake: false }, input(i / 60, c)); c.before(); world.step(ev); ev.drainContactForceEvents(() => { log.hits++; }); c.after(); c.read(); log.maxRoll = Math.max(log.maxRoll, Math.abs(c.tilt)); log.maxV = Math.max(log.maxV, c.speed); log.maxY = Math.max(log.maxY, c.pos.y); log.minUp = Math.min(log.minUp, c.up.y); if (c.wheels.filter((w) => w.on).length === 2) log.lift += 1 / 60; log.air = Math.max(log.air, c.air); } log.end = [c.pos.x, c.pos.y, c.pos.z].map((v) => +v.toFixed(2)); log.v = +c.speed.toFixed(2); log.steer = c.steer; const ok = check(log, c); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, JSON.stringify(log, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))); world.free(); };
const S = { x: 0, z: 0, h: 0 };
run('rests level', S, 3, () => ({}), (l) => Math.abs(l.end[1]) < .03 && l.minUp > .998 && Math.abs(l.end[2]) < .2, 1);
run('reaches 40 km/h', S, 9, () => ({ go: 1 }), (l) => l.v > 10.8 && l.v < 13 && Math.abs(l.end[0]) < .5, 1);
run('brakes from 40 in 14 m', S, 14, (t) => (t < 9 ? { go: 1 } : { brake: true }), (l) => Math.abs(l.v) < .1, 1);
run('full lock at speed lifts a wheel but stays up', S, 9, (t) => ({ go: 1, turn: t > 5 ? 1 : 0 }), (l) => l.maxRoll > .10 && l.maxRoll < .62 && l.minUp > .7 && l.lift > .05, 1);
run('flick left and right', S, 10, (t) => ({ go: 1, turn: t > 4 ? Math.sign(Math.sin(t * 3)) : 0 }), (l) => l.minUp > .7, 1);
run('slow full lock turns inside 5 m', S, 6, () => ({ go: .45, turn: 1 }), (l) => l.minUp > .95, 1);
run('ramp jump lands upright', { x: -20, z: 41, h: Math.PI }, 5, (t) => ({ go: t < 2.6 ? 1 : 0 }), (l) => l.maxY > .5 && l.air > .15 && l.minUp > .75);
run('speed breaker', { x: -44, z: 1.8, h: Math.PI / 2 }, 4, () => ({ go: 1 }), (l) => l.minUp > .9);
run('kerb', { x: -44, z: 0, h: Math.PI }, 3, () => ({ go: .7 }), (l) => l.minUp > .8);
run('head-on into a wall', { x: 18, z: 0, h: Math.PI }, 4, () => ({ go: 1 }), (l) => l.minUp > .75);
run('reverse', S, 4, () => ({ go: -1 }), (l) => l.v < -2 && l.v > -4.5, 1);
process.exit(bad ? 1 : 0);

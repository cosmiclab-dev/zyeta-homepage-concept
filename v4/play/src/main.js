// The game: a passenger waits, you drive, she plays, the city wakes.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildWorld, rng } from './world.js';
import { buildPhysics, buildCar, STEP } from './drive.js';
import { buildSlide } from './toy.js';
import { buildSound } from './sound.js';
import { POSE, BEAST, mixPose } from './people.js';
import { PAINTS } from './auto.js';
import { U } from './shaders.js';
import { bytes } from './load.js';
import { SITE } from './build.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V = THREE.Vector3;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, COARSE = matchMedia('(pointer: coarse)').matches, KEY = 'zyeta-v4-play';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, saved = load(), save = (o) => { Object.assign(saved, o); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private window */ } };
const sound = buildSound(); if (saved.quiet) sound.mute(true);

const ui = { task: $('#task'), taskT: $('#task span'), pips: $('#pips'), card: $('#card'), peek: $('#peek'), say: $('#say'), hint: $('#hint'), start: $('#start'), bar: $('#start i'), label: $('#start b'), stick: $('#stick'), toy: $('#toy'), status: $('#status') };
let game = null, loading = null;
const begin = () => (loading ||= create().then((g) => { game = g; return g; }));

function show(el, on) { el.classList.toggle('on', on); el.setAttribute('aria-hidden', String(!on)); if ('inert' in el) el.inert = !on; }
let taskNow = ''; const task = (t) => { if (t === taskNow) return; taskNow = t; if (t) ui.taskT.textContent = t; show(ui.task, !!t); };
let hintT = 0; const hint = (t, secs = 0) => { clearTimeout(hintT); if (t) ui.hint.textContent = t; show(ui.hint, !!t); if (t && secs) hintT = setTimeout(() => show(ui.hint, false), secs * 1000); };

async function create() {
  const low = COARSE || innerWidth < 800; const cv = $('#gl');
  const [w] = await Promise.all([buildWorld(cv, { base: 'assets/', low, look: saved.sky || 'live', built: saved.built || 0, onProgress: (k) => { ui.bar.style.transform = `scaleX(${.08 + k * .92})`; } }), bytes('js/rapier.wasm.gz').then((b) => { globalThis.__rapierWasm = b; return RAPIER.init(); })]);
  const D = w.data, { world } = buildPhysics(RAPIER, D), Q = new THREE.Quaternion(), Y = new V(0, 1, 0), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), t1 = new V(), t2 = new V(), t3 = new V();
  const car = buildCar(RAPIER, world, { x: -47, z: 43.1, h: Math.PI / 2 }), ev = new RAPIER.EventQueue(true), toy = buildSlide(w), R = rng(91);
  const office = new V(...D.office), HIP = {}; for (const k in w.people) HIP[k] = w.people[k].joints[0].v.y;
  if (saved.paint && PAINTS[saved.paint]) w.auto.paint(saved.paint);

  const showWx = () => { $$('[data-wx]').forEach((x) => { x.textContent = w.wx.choice === 'live' ? `Bengaluru now: ${w.wx.label}` : `${w.wx.label}, chosen by you`; x.hidden = false; }); }; showWx(); setInterval(() => { if (!document.hidden && w.wx.choice === 'live') w.setWeather('live').then(showWx); }, 6e5);

  /* loose things get bodies of their own */
  const loose = []; const shapes = { ball: () => RAPIER.ColliderDesc.ball(.23).setMass(1.1), crate: () => RAPIER.ColliderDesc.cuboid(.31, .20, .24).setTranslation(0, .20, 0).setMass(9), cone: () => RAPIER.ColliderDesc.cone(.28, .17).setTranslation(0, .28, 0).setMass(3), basket: () => RAPIER.ColliderDesc.cylinder(.13, .31).setTranslation(0, .14, 0).setMass(5), scooter: () => RAPIER.ColliderDesc.convexHull(new Float32Array([-.075, .02, -.7, .075, .02, -.7, -.075, .02, .7, .075, .02, .7, -.2, .55, -.6, .2, .55, -.6, -.2, .55, .85, .2, .55, .85, -.12, .95, -.55, .12, .95, -.55])).setMassProperties(48, { x: 0, y: .58, z: 0 }, { x: 14, y: 13, z: 3.2 }, { x: 0, y: 0, z: 0, w: 1 }), stool: () => RAPIER.ColliderDesc.cuboid(.16, .22, .16).setTranslation(0, .22, 0).setMass(2.4), drum: () => RAPIER.ColliderDesc.cylinder(.44, .29).setTranslation(0, .44, 0).setMass(16), barricade: () => RAPIER.ColliderDesc.cuboid(1.0, .52, .16).setTranslation(0, .53, 0).setMass(20) };
  for (const n in w.loose) if (n !== 'barricade') (D.place[`_${n}`] || D.place[n]).forEach((a, i) => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(a[0], a[1] + .01, a[2]).setRotation(Q.setFromAxisAngle(Y, a[3])).setLinearDamping(.35).setAngularDamping(n === 'drum' || n === 'ball' ? .3 : .8)); world.createCollider(shapes[n]().setFriction(n === 'scooter' ? .95 : .6).setRestitution(n === 'ball' ? .72 : .2), b); b.sleep(); loose.push({ n, i, b, hit: 0, was: true }); });

  /* the first passenger, the ring she waits by, and where she is going */
  const AT = { 'linkedin-bengaluru': [47.5, -1.7, Math.PI / 2], 'seven-eleven-phase-2': [-54, -1.2, -Math.PI / 2], 'iff-hyderabad': [-53.5, 44.4, -Math.PI / 2], 'tdcx-hyderabad': [48, -55.6, Math.PI / 2], site: [0, 22, 0], 'seven-eleven-bengaluru': [-5, 1.7, -Math.PI / 2] }, at = new URLSearchParams(location.search).get('at'); if (AT[at]) car.place(...AT[at]);      // a link from a page can start you at its stop
  const G = { mode: 'title', stage: saved.woke ? 'free' : 'wait', t: 0, now: 0, ride: 0, wake: saved.woke ? 400 : 0, waking: false, aboard: saved.woke ? 0 : 0, said: {}, honk: -9, spill: 0 };
  const PICK = { x: 21.5, z: 42.7, r: 3.0 }, WAIT = new V(22.6, .13, 40.45), DROP = { x: -5, z: 0, r: 3.9 }, DOOR = new V(-9, .13, -9.2);
  const ajji = { p: WAIT.clone(), h: 0, walk: 0, on: !saved.woke, k: 1, mood: 'wave' };
  const AJJI = { top: '#7A2F5B', low: '#C5407A', acc: '#E8B23A', skin: '#96603F', hair: '#C9C6C2' }; w.people.ajji.dress(0, AJJI); w.people.man.dress(0, { top: '#B89A5E', low: '#6B5F48', hair: '#15100E', acc: '#2A2420' });
  U.uWakeC.value.set(office.x, office.z); U.uWakeR.value = G.wake;

  /* once awake, others wait around the quarter: [ring x, z, standing x, z, name] */
  const SPOTS = [[16.6, 43.2, 14.9, 40.5, 'the chai stall'], [-20, 1.7, -17.6, 5.0, 'the park gate'], [-44.5, -1.7, -44.5, -5.3, 'the bookshop'], [41.4, -14, 38.2, -14, 'the metro bridge'], [8, -52.6, 8, -49.7, 'the north street'], [-57.2, -20, -60.2, -20, 'the west side'], [-5, -1.7, -5, -5.4, 'the office with the slide']], TUNES = ['', 'a rising horn', 'a marching horn', 'a cheeky horn'];
  /* seven passengers, one for each stage of a Zyeta project. Each is driven to the site in the park, and their stage goes up. */
  const STAGES = JSON.parse($('#facts').textContent).stages, FACTS = JSON.parse($('#facts').textContent).numbers, WHERE = [0, 3, 1, 4, 2, 5, 6], AT_SITE = [...SITE.ring, ...SITE.stand, 'the site in the park'];
  let trips = saved.trips || 0, built = saved.built || 0, tune = saved.tune || 0, body = null; const trip = { from: null, to: null, kind: 'woman', next: 4, step: -1 };
  const pips = () => { ui.pips.hidden = !saved.woke; $$('i', ui.pips).forEach((x, i) => x.classList.toggle('on', i < built)); ui.pips.setAttribute('aria-label', `${built} of ${STAGES.length} stages built`); }; pips();
  const solid = () => { if (built < 2 || body) return; body = world.createCollider(RAPIER.ColliderDesc.cuboid(2.9, 1.6, 3.6).setTranslation(SITE.x, 1.73, SITE.z).setFriction(.25)); }; solid();
  const newTrip = () => { const step = built < STAGES.length ? built : -1; let f, t; if (step >= 0) { f = SPOTS[WHERE[step]]; if (Math.hypot(f[0] - car.pos.x, f[1] - car.pos.z) < 12) f = SPOTS[WHERE[(step + 2) % 7]]; t = AT_SITE; } else { const far = SPOTS.filter((q) => Math.hypot(q[0] - car.pos.x, q[1] - car.pos.z) > 22 && q !== trip.to); f = far[Math.floor(Math.random() * far.length)]; const o = SPOTS.filter((q) => Math.hypot(q[0] - f[0], q[1] - f[1]) > 40); t = o[Math.floor(Math.random() * o.length)]; }
    Object.assign(trip, { from: f, to: t, step, kind: trips % 2 ? 'man' : 'woman' }); pax.kind = trip.kind; pax.id = w.people[trip.kind].max - 1; w.people[pax.kind].dress(pax.id, { top: ['#D99A2B', '#C5452F', '#2F7A6B', '#2F5D8A'][trips % 4] }); Object.assign(ajji, { on: true, mood: 'wave', walk: 0 }); ajji.p.set(f[2], .13, f[3]); PICK.x = f[0]; PICK.z = f[1]; WAIT.copy(ajji.p); DROP.x = t[0]; DROP.z = t[1]; DROP.r = step >= 0 ? 2.7 : 3.9; stage('wait'); };
  /** the short card that says what was just built */
  let cardT = 0; const card = (kind, title, text, secs = 9) => { $('small', ui.card).textContent = kind; $('strong', ui.card).textContent = title; $('p', ui.card).textContent = text; show(ui.card, true); clearTimeout(cardT); cardT = setTimeout(() => show(ui.card, false), secs * 1000); };
  const pax = { kind: 'ajji', id: 0 };

  /* people on the pavements */
  const LINES = [['x', -48, 36, -7.3, -1], ['x', 5, 37, 6.9, 1], ['x', -47, 35, -48.4, 1], ['x', 6, 36, 37.7, -1], ['z', 6, 38, 53.5, 1], ['z', -47, -7, 53.5, 1], ['z', -46, -8, -61.3, -1], ['x', -46, -7, 23, 0], ['z', 9, 37, -20.6, 0]];
  const walkers = []; const nW = w.people.man.max - 2; for (let i = 0; i < nW * 2; i++) { const L = LINES[i % LINES.length], u = mix(L[1], L[2], R()); walkers.push({ kind: i % 2 ? 'man' : 'woman', id: 1 + (i >> 1), ax: L[0], a: L[1], b: L[2], c: L[3] + (R() - .5) * .9, out: L[4], u, d: R() < .5 ? 1 : -1, v: .95 + R() * .5, ph: R() * 6, early: i % 7 === 0, show: 0, hop: 0, side: 0, sideV: 0, pause: 0 }); }
  walkers.forEach((p) => w.people[p.kind].dress(p.id));
  const crowdAt = [[-9.4, 1.2, 6.2, 'woman', 21], [7.9, 1.1, 9.4, 'man', 22], [8.9, .6, 8.6, 'woman', 23], [-8.9, 2.6, 5.2, 'man', 24]].filter((q) => q[4] < w.people[q[3]].max).map(([x, h, y, kind, id]) => ({ kind, id, p: new V(office.x + x, office.y, office.z - y), h: Math.atan2(-6 - x, -(7 - y)) }));
  crowdAt.forEach((p) => w.people[p.kind].dress(p.id));

  /* animals */
  w.people.dog.dress(0, { top: '#B98752', acc: '#7A5230' }); w.people.cow.dress(0, { top: '#D9CDB8', acc: '#8C7763', hair: '#2A211B' });
  const dog = { p: new V(12.5, .13, 40.2), h: 1.2, ph: 0, v: 0, home: new V(12.5, .13, 40.2), bark: 0 }, cow = { p: new V(23, 0, 1.5), h: 1.9, look: 0, moo: 0 };
  world.createCollider(RAPIER.ColliderDesc.roundCuboid(.28, .55, .82, .1).setTranslation(cow.p.x, .72, cow.p.z).setRotation(Q.setFromAxisAngle(Y, cow.h)).setFriction(.2));
  const birds = []; { const c = [[-14, -9.6], [-22, 24], [-55, -6], [6, -10.4]]; for (let i = 0; i < w.people.pigeon.max; i++) { const q = c[i % c.length]; birds.push({ x: q[0] + (R() - .5) * 4.5, z: q[1] + (R() - .5) * 3.2, y: q[0] === -55 ? 0 : .13, h: R() * 6, t: -1, a: R() * 6.28, id: R() * 9, delay: 0 }); w.people.pigeon.dress(i, { top: ['#8B90A0', '#A3A7B4', '#6F7484'][i % 3], low: '#5E6374', acc: ['#4F5C6B', '#46635C', '#5A4F6E'][i % 3] }); } }

  /* other autos, keeping left round the block */
  const loop = (() => { const c = 3.6, a = [[-52.8, -52.8], [-52.8, -1.7], [41.2, -1.7], [41.2, -52.8]], out = []; for (let i = 0; i < 4; i++) { const p = a[i], q = a[(i + 1) % 4], o = a[(i + 3) % 4], d1 = new THREE.Vector2(p[0] - o[0], p[1] - o[1]).normalize(), d2 = new THREE.Vector2(q[0] - p[0], q[1] - p[1]).normalize(); for (let j = 0; j <= 6; j++) { const t = j / 6, s = new THREE.Vector2(...p); out.push([s.x - d1.x * c * (1 - t) ** 2 + d2.x * c * t * t, s.y - d1.y * c * (1 - t) ** 2 + d2.y * c * t * t]); } } const L = [0]; out.push(out[0]); for (let i = 1; i < out.length; i++) L.push(L[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1])); const T = L[L.length - 1]; return { T, at(s) { s = ((s % T) + T) % T; let i = 0; while (L[i + 1] < s) i++; const k = (s - L[i]) / (L[i + 1] - L[i] || 1), a1 = out[i], b1 = out[i + 1]; return { x: mix(a1[0], b1[0], k), z: mix(a1[1], b1[1], k), h: Math.atan2(b1[0] - a1[0], b1[1] - a1[1]) }; } }; })();
  const traffic = Array.from({ length: w.nT }, (_, i) => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -9, 0)); world.createCollider(RAPIER.ColliderDesc.roundCuboid(.5, .7, 1.1, .1).setTranslation(0, .9, 0).setFriction(.2), b); return { b, s: 40 + i * loop.T / w.nT, v: 0, side: 0, h: 0, wait: 0 }; });

  /* ---------------------------------------------------------------- hands */
  const key = {}, KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'dn', KeyS: 'dn', ArrowLeft: 'lf', KeyA: 'lf', ArrowRight: 'rt', KeyD: 'rt', Space: 'br' }, driving = () => G.mode === 'drive', busy = () => !!$('dialog[open]');
  const clear = () => { for (const k in key) key[k] = 0; drag.on = false; show(ui.stick, false); toy.press(false); };
  addEventListener('keydown', (e) => { if (G.mode === 'title' || busy() || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'Escape') { e.preventDefault(); openMenu(); return; } if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest('button, a')) return; if (G.mode === 'toy') { if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) toy.press(true); } return; } if (e.code === 'KeyH' && !e.repeat) honk(); if (e.code === 'Enter' && api.near) { e.preventDefault(); ui.peek.click(); } if (KEYS[e.code]) { key[KEYS[e.code]] = 1; e.preventDefault(); } });
  addEventListener('keyup', (e) => { if (KEYS[e.code]) key[KEYS[e.code]] = 0; if (G.mode === 'toy' && ['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)) toy.press(false); }); addEventListener('blur', () => clear());
  const drag = { on: false, id: 0, x0: 0, y0: 0, x: 0, y: 0 }; const RAD = 62;
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; if (G.mode === 'toy') { drag.id = e.pointerId; cv.setPointerCapture(e.pointerId); toy.press(true); return; } if (G.mode === 'photo') { drag.on = true; drag.id = e.pointerId; drag.x0 = e.clientX; drag.y0 = e.clientY; cv.setPointerCapture(e.pointerId); return; } if (!driving() || drag.on) return; Object.assign(drag, { on: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }); cv.setPointerCapture(e.pointerId); ui.stick.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; ui.stick.firstElementChild.style.transform = ''; show(ui.stick, true); });
  cv.addEventListener('pointermove', (e) => { if (!drag.on || e.pointerId !== drag.id) return; let x = e.clientX - drag.x0, y = e.clientY - drag.y0; if (G.mode === 'photo') { G.ph -= x * .006; G.pv = clamp(G.pv + y * .004, .06, 1.2); drag.x0 = e.clientX; drag.y0 = e.clientY; return; } const d = Math.hypot(x, y); if (d > RAD) { const k = 1 - RAD / d; if (d > RAD * 1.5) { drag.x0 += x * k * .5; drag.y0 += y * k * .5; } x *= RAD / d; y *= RAD / d; } drag.x = x / RAD; drag.y = y / RAD; ui.stick.style.transform = `translate(${drag.x0}px, ${drag.y0}px)`; ui.stick.firstElementChild.style.transform = `translate(${x}px, ${y}px)`; });
  const up = (e) => { if (e.pointerId !== drag.id) return; drag.on = false; drag.x = drag.y = 0; show(ui.stick, false); toy.press(false); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const hold = $('#hold'); hold.addEventListener('pointerdown', (e) => { e.preventDefault(); hold.setPointerCapture(e.pointerId); toy.press(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) hold.addEventListener(n, () => toy.press(false)); hold.addEventListener('keydown', (e) => { if (/Space|Enter/.test(e.code)) { e.preventDefault(); if (!e.repeat) toy.press(true); } }); hold.addEventListener('keyup', () => toy.press(false)); hold.addEventListener('contextmenu', (e) => e.preventDefault());

  const say = (id, text, secs = 3.2) => { if (G.said[id] && G.now - G.said[id] < 40) return; if (G.sayUntil > G.now) return; G.said[id] = G.now; G.sayUntil = G.now + secs; ui.say.textContent = text; show(ui.say, true); sound.pop(); };
  function honk() {
    if (!driving() || G.now - G.honk < .35) return; sound.start(); sound.horn(tune); G.honk = G.now; const p = car.pos;
    birds.forEach((b) => { if (b.t < 0 && Math.hypot(b.x - p.x, b.z - p.z) < 26) { b.t = 0; b.delay = Math.random() * .3; } }); walkers.forEach((q) => { if (q.show > .5 && Math.hypot(q.x - p.x, q.z - p.z) < 9) { q.hop = 1; q.pause = 1.6; } });
    if (cow.p.distanceTo(p) < 12) { cow.look = 3; cow.moo++; setTimeout(() => sound.moo(), 500); if (G.stage === 'ride') say('cow', 'She was here first.'); } if (dog.p.distanceTo(p) < 16) { dog.bark = G.now + .5; setTimeout(() => sound.bark(), 420); } traffic.forEach((t) => { if (Math.hypot(t.x - p.x, t.z - p.z) < 14) t.shy = 3; });
  }
  $('#horn').addEventListener('click', honk);

  /* ---------------------------------------------------------------- cameras */
  const eye = new V(-52, 2, 48), look = new V(-47, 1, 43), camEye = new V(), camLook = new V(); let fov = 50, camH = Math.PI / 2, cut = true, kick = 0; const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  const carV = new V(), carQ = new THREE.Quaternion(), port = () => w.size[0] / w.size[1] < .8;
  function camera(dt) {
    const P = port(), sp = Math.abs(car.speed); let want = 58, soft = 5, blocked = true; const f = t1.set(0, 0, 1).applyQuaternion(carQ), yaw = Math.atan2(f.x, f.z);
    if (G.mode === 'title') { const a = Math.PI / 2 + 2.62 + (CALM ? 0 : Math.sin(G.now * .16) * .16); eye.set(carV.x + Math.sin(a) * (P ? 5.6 : 4.5), P ? 1.35 : 1.12, carV.z + Math.cos(a) * (P ? 5.6 : 4.5)); look.set(carV.x + (P ? 1.4 : 3.1), P ? 2.0 : 1.32, carV.z + (P ? 0 : -.8)); want = P ? 62 : 46; soft = 9; blocked = false; }
    else if (G.mode === 'toy') { const c = toy.camera(P); eye.copy(c.eye); look.copy(c.look); want = c.fov; soft = 2.6; blocked = false; }
    else if (G.mode === 'wake') { const k = sm(G.t / 7.5); eye.set(office.x + mix(9, 20, k), mix(4, 15, k), office.z + mix(16, 31, k)); look.set(office.x - mix(0, 9, k), mix(4.2, 2.6, k), office.z + mix(0, 4, k)); want = P ? 72 : 56; soft = 2; blocked = false; }
    else if (G.mode === 'photo') { eye.set(carV.x + Math.sin(G.ph) * Math.cos(G.pv) * (P ? 7.5 : 5.6), .5 + Math.sin(G.pv) * 5.6, carV.z + Math.cos(G.ph) * Math.cos(G.pv) * (P ? 7.5 : 5.6)); look.set(carV.x, 1.1, carV.z); want = P ? 56 : 44; soft = 12; }
    else {
      soft = 13; const back = car.speed < -1 && key.dn; camH += wrap(yaw - camH) * Math.min(1, dt * (sp > .6 ? 2.9 : .9)); if (back) want += 2; const d = (P ? 6.6 : 4.9) + sp * .10, hgt = (P ? 3.3 : 2.25) + sp * .035; eye.set(carV.x - Math.sin(camH) * d, carV.y + hgt, carV.z - Math.cos(camH) * d); const lead = 2.4 + sp * .42; look.set(carV.x + f.x * lead, carV.y + (P ? .9 : 1.25), carV.z + f.z * lead); want = (P ? 66 : 56) + (CALM ? 0 : sp * .75);
      const near = G.kerb || 0; if (near > 0) { const tgt = G.kerbAt; t2.set(tgt.x, 1.15, tgt.z); t3.set(carV.x, 0, carV.z).sub(t2).setY(0).normalize(); const s = t1.set(t3.z, 0, -t3.x); eye.lerp(new V(tgt.x + t3.x * (P ? 5.2 : 4.4) + s.x * 3.4, P ? 2.1 : 1.65, tgt.z + t3.z * (P ? 5.2 : 4.4) + s.z * 3.4), near); look.lerp(t2.lerp(new V(carV.x, 1.0, carV.z), .32), near); want = mix(want, P ? 54 : 42, near); }
      G.site = (G.site || 0) + ((G.stage === 'off' && trip.step >= 0 ? 1 : 0) - (G.site || 0)) * Math.min(1, dt * 1.9); if (G.site > .004) { const q = sm(G.site), a = CALM ? 0 : Math.min(8, G.st) * .16; eye.lerp(new V(P ? 2.0 : 1.7, P ? 6.4 : 4.7, (P ? 43.4 : 40.6) - a), q); look.lerp(new V(SITE.x + 1.2, 1.3, SITE.z), q); want = mix(want, P ? 60 : 46, q); soft = 7; if (q > .3) blocked = false; }
    }
    if (blocked) { t1.set(carV.x, carV.y + 1.5, carV.z); t2.copy(eye).sub(t1); const L = t2.length(); t2.divideScalar(L); ray.origin = t1; ray.dir = t2; const hit = world.castRay(ray, L + .3, true, undefined, undefined, undefined, car.body); if (hit && hit.timeOfImpact < L + .3) eye.copy(t1).addScaledVector(t2, Math.max(1.4, hit.timeOfImpact - .35)); eye.y = Math.max(.45, eye.y); }
    const k = cut ? 1 : 1 - Math.exp(-dt * soft); cut = false; camEye.lerp(eye, k); camLook.lerp(look, cut ? 1 : 1 - Math.exp(-dt * soft * 1.25)); fov += (want - fov) * k; kick *= Math.exp(-dt * 7);
    w.cam.position.copy(camEye); if (!CALM && kick > .002) w.cam.position.y += Math.sin(G.now * 48) * kick * .05; w.cam.fov = fov; w.cam.updateProjectionMatrix(); w.cam.lookAt(camLook);
  }

  /* ---------------------------------------------------------------- the story */
  const go = (mode) => { G.mode = mode; G.t = 0; root.dataset.mode = mode; clear(); if (mode !== 'drive') { sound.silence(); } }; const stage = (s) => { G.stage = s; G.st = 0; };
  const HOW = COARSE ? 'Press anywhere and push towards where you want to go.' : 'Drive with the arrow keys, or press and drag. H is the horn.';
  const tell = () => task({ wait: trip.step >= 0 ? `Next stage: ${STAGES[trip.step][0]}. Pick them up at ${trip.from[4]}.` : trip.from ? `Someone is waiting at ${trip.from[4]}.` : 'Someone is waving by the chai stall. Pull up beside her.', board: '', ride: trip.to ? `Take them to ${trip.to[4]}. Follow the arrow.` : 'Take her to the office with the slide. Follow the arrow.', off: '', free: built < STAGES.length ? 'Zyeta is building an office in the park. Someone will need a lift.' : 'The office in the park is open. Drive wherever you like.' }[G.stage] ?? '');
  const api = {
    w, car, G, toy, get mode() { return G.mode; },
    play() { sound.start(); sound.pause(false); root.classList.add('playing'); if (G.mode === 'title') { if (at === 'seven-eleven-bengaluru' && !G.been) { G.been = 1; api.toOffice(); } else { go('drive'); tell(); hint(HOW, 9); if (AT[at]) { camH = AT[at][2]; cut = true; } } } cv.focus({ preventScroll: true }); },
    leave() { root.classList.remove('playing'); clear(); sound.pause(true); if (G.mode === 'drive') { G.mode = 'title'; root.dataset.mode = 'title'; task(''); hint(''); } },
    reset() { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } location.reload(); },
    photo(on) { if (on) { G.ph = Math.atan2(camEye.x - carV.x, camEye.z - carV.z); G.pv = .28; go('photo'); } else go('drive'); },
    snap() { w.render(carV); return new Promise((r) => cv.toBlob(r, 'image/png')); },
    async sky(k) { await w.setWeather(k); save({ sky: k }); showWx(); },
    paint(k) { w.auto.paint(k); save({ paint: k }); }, get built() { return built; }, set built(n) { built = n; w.site.stage = n; pips(); solid(); }, near: null, again() { toy.again(); $('#after').hidden = true; hint(COARSE ? 'Hold to lie back. Let go to sit up.' : 'Hold Space to lie back. Let go to sit up.'); },
    toOffice() { trip.to = trip.from = null; trip.step = -1; DROP.x = -5; DROP.z = 0; DROP.r = 3.9; pax.kind = 'ajji'; pax.id = 0; G.aboard = 0; stage('off'); enterToy(); }, newTrip, trip, wake,
  };
  function enterToy() { go('toy'); toy.enter(HIP.ajji); ajji.on = false; $('#after').hidden = true; show(ui.toy, true); task('Send her down the slide. Reach all three rings.'); hint(''); sound.whoosh(); }
  function wake() { show(ui.toy, false); show(ui.say, false); toy.leave(); stage('free'); ajji.on = false; save({ woke: 1, slide: 1 }); pips(); task(''); hint(''); go('wake'); G.waking = true; G.wt = 0; G.wake = 1; sound.fanfare(); car.place(-5, 1.7, -Math.PI / 2); camEye.set(office.x + 9, 4, office.z + 16); }

  function toyEvents() {
    for (const e of toy.ev.splice(0)) {
      const p = toy.where();
      if (e === 'top') hint(COARSE ? 'Press and hold to go. Holding lies her back, so she goes faster.' : 'Hold Space, or press and hold, to go. Holding lies her back, so she goes faster.');
      if (e === 'go') { hint(''); sound.whoosh(1.6, .16); } if (e === 'fly') sound.whoosh(.5, .22);
      if (e.startsWith('ring')) { const i = +e[4]; sound.ding(i); if (!CALM) kick = .5; for (let k = 0; k < 16; k++) w.puff('petal', p.x, p.y + .2, p.z, 1 + Math.random() * 3, (Math.random() - .2) * 3, (Math.random() - .5) * 4, k % 2 ? '#F28A0F' : '#F8B81C'); $$('#rings i').forEach((x, k) => x.classList.toggle('on', !!toy.got[k])); }
      if (e === 'brush') sound.knock(); if (e === 'land') { sound.bump(.5); for (let k = 0; k < 6; k++) w.puff('dust', p.x, .3, p.z, 1 + Math.random() * 2, .3, (Math.random() - .5) * 2, '#77777C'); }
      if (e === 'done') { const n = toy.got.reduce((a, b) => a + b, 0), won = toy.won(); ui.status.textContent = `${n} of 3 rings.`; $('#after').hidden = false; $('#next').hidden = !won; $('#after p').textContent = n === 3 ? 'All three. She would like to go again, and so would the queue.' : won ? `${n} of 3 rings, and she is delighted.` : n ? `${n} of 3 rings. Hold for longer to fly further.` : 'So close. Hold for longer to fly further.'; $('#again').focus({ preventScroll: true }); if (won) { sound.fanfare(); for (let k = 0; k < 40; k++) w.puff('confetti', p.x + (Math.random() - .5), p.y + 1.2, p.z, (Math.random() - .5) * 5, 2 + Math.random() * 3.5, (Math.random() - .5) * 5, ['#E8412F', '#FFB21A', '#1E9E5A', '#2E6FD8', '#FFF4DC'][k % 5]); } }
    }
  }

  function story(dt) {
    G.st = (G.st || 0) + dt; const sp = Math.abs(car.speed), p = car.pos; G.kerb = G.kerb || 0; let k = 0;
    if (G.stage === 'wait' && G.mode !== 'title') { const d = Math.hypot(p.x - PICK.x, p.z - PICK.z); if (d < 9) { G.kerbAt = WAIT; k = sm((9 - d) / 6) * sm(1.4 - sp / 5); } if (d < PICK.r + .4 && sp < 1.6) { stage('board'); task(''); hint(''); sound.ding(1); trip.to ? (G.said = {}, say('hi', trip.step >= 0 ? STAGES[trip.step][2] : FACTS[trips % FACTS.length], 5)) : say('hi', 'Is it true? There is a slide in an office?', 4.2); } }
    else if (G.stage === 'board') {
      G.kerbAt = WAIT; k = 1; car.input.go = 0; const R3 = t1.set(1, 0, 0).applyQuaternion(carQ), f = t2.set(0, 0, 1).applyQuaternion(carQ), s = Math.sign((ajji.p.x - carV.x) * R3.x + (ajji.p.z - carV.z) * R3.z) || 1; if (!G.side) G.side = s; const door = t3.copy(carV).addScaledVector(R3, G.side * 1.05).addScaledVector(f, -.28); door.y = ajji.p.y; const d = Math.hypot(door.x - ajji.p.x, door.z - ajji.p.z);
      if (G.st > .6 && !G.hop) { if (d > .12) { ajji.h += wrap(Math.atan2(door.x - ajji.p.x, door.z - ajji.p.z) - ajji.h) * Math.min(1, dt * 8); const q = Math.min(d, dt * 1.7); ajji.p.x += (door.x - ajji.p.x) / d * q; ajji.p.z += (door.z - ajji.p.z) / d * q; ajji.p.y += (.02 - ajji.p.y) * Math.min(1, dt * 5); ajji.walk += dt * 9; ajji.mood = 'walk'; } else G.hop = .001; }
      if (G.hop) { G.hop += dt * 1.5; if (G.hop >= 1) { G.aboard = 1; ajji.on = false; stage('ride'); tell(); sound.pop(); G.hop = 0; G.side = 0; } }
    } else if (G.stage === 'ride') {
      const d = Math.hypot(p.x - DROP.x, p.z - DROP.z); if (G.st > 5 && car.landed) say('jump', 'Again!'); if (Math.abs(car.tilt) > .2 && sp > 4) say('tilt', 'Three wheels, please.'); if (d < 11) { G.kerbAt = trip.to ? new V(trip.to[2], 0, trip.to[3]) : t1.set(office.x, 0, office.z + 2).clone(); k = trip.step >= 0 ? 0 : sm((11 - d) / 8) * sm(1.3 - sp / 6) * .7; }
      if (d < DROP.r && sp < 1.8) { stage('off'); G.aboard = 0; Object.assign(ajji, { on: true, mood: 'walk', walk: 0 }); ajji.p.set(carV.x, .02, carV.z - 1.2); task(''); trip.to ? say('here', trip.step >= 0 ? 'My turn.' : 'That was worth it.', 2.6) : say('here', 'So this is an office.', 3.4); sound.ding(2); }
    } else if (G.stage === 'off' && trip.to && G.mode === 'drive') {      // they walk off; at the site, through the gate first, and then their stage goes up
      const site = trip.step >= 0, via = site && ajji.p.x > SITE.gate[0] + .15 ? SITE.gate : [trip.to[2], trip.to[3]], dx = via[0] - ajji.p.x, dz = via[1] - ajji.p.z, d = Math.hypot(dx, dz), left = Math.hypot(trip.to[2] - ajji.p.x, trip.to[3] - ajji.p.z); if (d > .05) { ajji.h += wrap(Math.atan2(dx, dz) - ajji.h) * Math.min(1, dt * 9); ajji.walk += dt * 9.5; const q = Math.min(d, dt * (site ? 2.3 : 1.7)); ajji.p.x += dx / d * q; ajji.p.z += dz / d * q; } else ajji.mood = 'stand'; ajji.p.y += (((site ? ajji.p.x < -3 : d < 1.4) ? .13 : .02) - ajji.p.y) * Math.min(1, dt * 6);
      if (site) { car.input.go = 0; if (!G.up && (left < .6 || G.st > 6)) { G.up = G.st; built = trip.step + 1; w.site.stage = built; trips++; solid(); save({ trips, built }); pips(); sound.build(); const s = STAGES[trip.step]; card(`${built} of ${STAGES.length}`, s[0], s[1], 10); }
        if (G.up && w.site.moving > .05 && Math.random() < dt * 40) { const a = Math.random() * 6.28; w.puff('dust', SITE.x + Math.cos(a) * 3.4, .25, SITE.z + Math.sin(a) * 4.1, Math.cos(a) * 1.6, .5 + Math.random(), Math.sin(a) * 1.6); }
        if (G.up && G.st - G.up > 2 && !G.party) { G.party = 1; sound.ding(2); for (let k = 0; k < 34; k++) w.puff('confetti', SITE.x + 3.4 + Math.random(), 2.6, SITE.z + (Math.random() - .5) * 6, 1 + Math.random() * 3, 2 + Math.random() * 3, (Math.random() - .5) * 4, ['#E8412F', '#FFB21A', '#1E9E5A', '#2E6FD8', '#FFF4DC'][k % 5]); }
        if (G.up && G.st - G.up > 4.8) { G.up = G.party = 0; trip.next = 3; stage('free'); if (built % 2 === 0 && built <= 6) { tune = built / 2; save({ tune }); hint(`You earned ${TUNES[tune]}. Try it.`, 5); sound.horn(tune); } tell(); if (built === STAGES.length) { sound.fanfare(); clear(); $('#keys').showModal(); } } }
      else if (G.st > 1.9) { trips++; save({ trips }); trip.next = 5; stage('free'); hint('Another one delivered.', 2.4); for (let k = 0; k < 16; k++) w.puff('petal', carV.x + (Math.random() - .5), 2.2, carV.z + (Math.random() - .5), (Math.random() - .5) * 4, 1.5 + Math.random() * 2, (Math.random() - .5) * 4, k % 2 ? '#F28A0F' : '#F8B81C'); tell(); }
    } else if (G.stage === 'free' && G.mode === 'drive') { trip.next -= dt; if (ajji.on && G.st > 7) ajji.on = false; if (trip.next < 0) { newTrip(); tell(); sound.ding(0); } }
    else if (G.stage === 'off' && G.mode === 'drive') { G.kerbAt = t1.set(office.x - 2, 0, office.z + 1).clone(); k = 1; car.input.go = 0; const dx = DOOR.x - ajji.p.x, dz = DOOR.z - ajji.p.z, d = Math.hypot(dx, dz); ajji.h = Math.atan2(dx, dz); ajji.walk += dt * 10; const q = Math.min(d, dt * 2.1); if (d > .05) { ajji.p.x += dx / d * q; ajji.p.z += dz / d * q; } ajji.p.y = ajji.p.z < -4.5 ? .13 : .02; if (G.st > 2.6) enterToy(); }
    G.kerb += (k - G.kerb) * Math.min(1, dt * 2.6);
  }

  /* billboards: slow down in front of one and you can look inside the real office */
  function boards() { const b = driving() && Math.abs(car.speed) < 6 && G.stage !== 'board' && G.stage !== 'off' ? w.site.near(car.pos, car.fwd) : null; if (b === api.near) return; api.near = b; if (b) { const q = $(`#p-${b.slug}`); $('b', ui.peek).textContent = q.dataset.name; ui.peek.dataset.slug = b.slug; sound.pop(); } show(ui.peek, !!b); }

  /* ---------------------------------------------------------------- one frame */
  const carF = new V(); let acc = 0; const pudd = D.place._puddle; let wet = 0;
  function physics(dt) {
    const i = car.input, locked = !driving() || G.stage === 'board' || G.stage === 'off'; i.go = i.turn = 0; i.brake = false;
    if (locked) i.brake = true; else if (drag.on && Math.hypot(drag.x, drag.y) > .12) { const m = clamp((Math.hypot(drag.x, drag.y) - .1) * 1.25), a = camH - Math.atan2(drag.x, -drag.y), f = carF.set(0, 0, 1).applyQuaternion(carQ), e = wrap(a - Math.atan2(f.x, f.z)); if (Math.abs(e) > 2.3 && car.speed < 2.5) { i.go = -m; i.turn = clamp(-wrap(e - Math.PI) * -1.4, -1, 1) * -1; } else if (Math.abs(e) > 2.3) i.brake = true; else { i.go = m * (1 - .45 * Math.min(1, Math.abs(e) / 1.6)); i.turn = clamp(e * 1.7, -1, 1); } }
    else { i.go = (key.up ? 1 : 0) - (key.dn ? 1 : 0); i.turn = (key.lf ? 1 : 0) - (key.rt ? 1 : 0); i.brake = !!key.br; }
    acc += dt; let n = 0; while (acc >= STEP && n++ < 5) { acc -= STEP; car.before(); world.step(ev); car.after(); ev.drainContactForceEvents((e) => { const f = e.maxForceMagnitude(); if (G.now - (G.bang || -1) > .22 && f > 4500) { G.bang = G.now; const q = clamp(f / 26000); sound.bump(.25 + q * .75); kick = Math.max(kick, q * .8); if (q > .5 && G.aboard) say('bump', 'That was a wall, no?'); } }); } if (n > 5) acc = 0;
    if (car.stuck > 3) { const x = car.pos.x, z = car.pos.z, yaw = Math.atan2(car.fwd.x, car.fwd.z), E = Math.sin(yaw) > 0, S = Math.cos(yaw) > 0, ew = E ? Math.PI / 2 : -Math.PI / 2, ns = S ? 0 : Math.PI, R0 = [[clamp(x, -46, 36), E ? -1.7 : 1.7, ew], [clamp(x, -46, 36), E ? 43.2 : 46.6, ew], [clamp(x, -46, 36), E ? -56.8 : -52.8, ew], [S ? -52.8 : -57, clamp(z, -46, 36), ns], [S ? 49 : 41.4, clamp(z, -40, 36), ns]]; R0.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); car.place(...R0[0], .7); hint('Back on the road.', 2); }
  }
  function effects(dt) {
    const v = Math.abs(car.speed), park = car.pos.x < -3.4 && car.pos.x > -50 && car.pos.z > 4.8 && car.pos.z < 40.8, right = t1.set(1, 0, 0).applyQuaternion(carQ); let slip = 0;
    car.wheels.forEach((q, i) => { const a = q.on && !park && driving() ? q.slip : 0; slip = Math.max(slip, a); w.skid(i, q.at, right, a); if (!q.on || !driving()) return; if (a > .3 && Math.random() < dt * 22) w.puff('smoke', q.at.x, .1, q.at.z, 0, .3, 0); if (park && v > 1.5 && Math.random() < dt * v * 2.4) w.puff('dust', q.at.x, .22, q.at.z, (Math.random() - .5) - car.vel.x * .12, .4 + Math.random() * .5, (Math.random() - .5) - car.vel.z * .12); for (const d of pudd) { const e = Math.hypot((q.at.x - d[0]) / d[2], (q.at.z - d[1]) / d[3]); if (e < 1 && v > 2) { if (G.now - wet > .7) { wet = G.now; sound.splash(); w.ripple.value.set(q.at.x, q.at.z, U.uTime.value, 0); if (G.stage === 'ride') say('puddle', trip.to ? 'My shoes!' : 'My sari!'); } for (let k = 0; k < 3; k++) w.puff('spray', q.at.x, .08, q.at.z, right.x * (i === 1 ? -1 : 1) * (1 + Math.random() * v * .35) + car.vel.x * .3, .8 + Math.random() * v * .28, right.z * (i === 1 ? -1 : 1) * (1 + Math.random() * v * .35) + car.vel.z * .3); } } });
    if (car.landed) { sound.bump(car.landed * .7); kick = Math.max(kick, car.landed * .8); for (let k = 0; k < 8; k++) w.puff('dust', car.pos.x + (Math.random() - .5) * 1.6, .2, car.pos.z + (Math.random() - .5) * 1.6, (Math.random() - .5) * 3, .6, (Math.random() - .5) * 3); car.landed = 0; }
    if (driving()) sound.engine(v, Math.abs(car.input.go), slip, park ? 1 : 0); if (Math.random() < dt * 5) w.puff('steam', 15.75, 1.55, 39.6, .1, .35, .05); if (driving() && Math.random() < dt * (2 + Math.abs(car.input.go) * 7)) { const b = carF.set(.24, .22, -1.42).applyQuaternion(carQ).add(carV); w.puff('smoke', b.x, b.y, b.z, 0, .15, 0); }
  }
  function autos(dt) {
    const fall = new V(); w.auto.root.position.copy(carV); w.auto.root.quaternion.copy(carQ); w.auto.body.position.y = v0(); U.uHeadP.value.set(0, .86, .98).applyQuaternion(carQ).add(carV); U.uHeadD.value.set(0, -.10, 1).normalize().applyQuaternion(carQ); w.auto.pose(car.steer, car.wheels.map((q) => clamp(.1335 - q.len, -.075, .13)), car.wheels.map((q) => q.spin)); void fall;
    traffic.forEach((t, i) => { const a = loop.at(t.s), ah = loop.at(t.s + 5.5); let want = 4.8; const dp = Math.hypot(ah.x - car.pos.x, ah.z - car.pos.z), dq = Math.hypot(a.x - car.pos.x, a.z - car.pos.z), front = (car.pos.x - a.x) * Math.sin(a.h) + (car.pos.z - a.z) * Math.cos(a.h) > 0; if ((dp < 3.0 || dq < 3.4) && front) want = 0; traffic.forEach((o, j) => { if (j !== i) { const g = ((o.s - t.s) % loop.T + loop.T) % loop.T; if (g < 7) want = 0; } }); walkers.forEach((q) => { if (q.show > .5 && q.cross && Math.hypot(q.x - ah.x, q.z - ah.z) < 3) want = 0; }); t.wait = want ? 0 : t.wait + dt; t.shy = Math.max(0, (t.shy || 0) - dt); t.v += (want - t.v) * Math.min(1, dt * (want ? 1.2 : 4)); t.s += t.v * dt; t.side += ((t.shy || t.wait > 2.5 ? .75 : 0) - t.side) * Math.min(1, dt * 1.6); t.h += wrap(a.h - t.h) * Math.min(1, dt * 7); t.x = a.x + Math.cos(a.h) * t.side; t.z = a.z - Math.sin(a.h) * t.side; t.b.setNextKinematicTranslation({ x: t.x, y: 0, z: t.z }); t.b.setNextKinematicRotation(Q.setFromAxisAngle(Y, t.h)); w.autos.set(w.parked + i, w.mat(t.x, Math.sin(G.now * 9 + i) * .004, t.z, t.h)); });
    for (const l of loose) { const s = l.b.isSleeping(); if (s && l.was) continue; l.was = s; const p = l.b.translation(), r = l.b.rotation(), u = l.b.linvel(), sp = Math.hypot(u.x, u.y, u.z); w.loose[l.n].set(l.i, M.compose(t1.copy(p), Q.copy(r), t2.set(1, 1, 1))); if (sp > 1.4 && G.now - l.hit > .7) { l.hit = G.now; sound.knock(); if (l.n === 'basket') for (let k = 0; k < 18; k++) w.puff('petal', p.x, p.y + .3, p.z, (Math.random() - .5) * 5 + u.x * .5, 1.5 + Math.random() * 3, (Math.random() - .5) * 5 + u.z * .5, k % 2 ? '#F28A0F' : '#F8B81C'); if (l.n === 'scooter') sound.bump(.35); } }
    // the train comes every half minute
    const T = 34, tt = (G.now + 20) % T, x = 46.75, z = 150 - tt * 17; const seen = tt < 20; w.train.visible = seen; if (seen) { for (let i = 0; i < 3; i++) w.train.setMatrixAt(i, M.makeTranslation(x, 8.9, z + i * 19.4)); w.train.instanceMatrix.needsUpdate = true; } sound.metro(seen ? clamp(1 - Math.hypot(car.pos.x - x, car.pos.z - z - 19) / 60) * (driving() ? 1 : .4) : 0);
  }
  const v0 = () => (driving() && !CALM ? Math.sin(G.now * 62) * .0016 : 0);
  const fru = new THREE.Frustum(), ball = new THREE.Sphere(new V(), 1.4), near = (x, z) => { ball.center.set(x, .9, z); return ball.center.distanceToSquared(camEye) < 5600 && (fru.intersectsSphere(ball) || ball.center.distanceToSquared(carV) < 60); };
  function folk(dt) { w.cam.updateMatrixWorld(); fru.setFromProjectionMatrix(M2.multiplyMatrices(w.cam.projectionMatrix, w.cam.matrixWorldInverse));
    const P = w.people, now = G.now, C = car.pos, sp = Math.abs(car.speed); for (const k in P) P[k].begin(); const R0 = G.wake, seat = new V();
    // the driver
    seat.set(.0, .735 - HIP.man, .19).applyQuaternion(carQ).add(carV); M.compose(seat, carQ, t2.set(1, 1, 1)); const lean = clamp(-car.side * .02 - car.tilt * .5, -.16, .16), dp = POSE.drive(car.steer * 1.4); dp[0] = [.08, 0, lean]; if (G.now - G.honk < .4) dp[3] = [-.7, 0, 0]; P.man.put(0, M, dp);
    // the passenger, aboard or on foot
    if (G.aboard) { seat.set(.12, .80 - HIP[pax.kind], -.60).applyQuaternion(carQ).add(carV); M.compose(seat, carQ, t2.set(1, 1, 1)); const s = POSE.sit(now); s[0] = [-.05 + clamp(car.input.go * -.05, -.1, .1), 0, lean * 2.2]; if (sp > 7 || Math.abs(car.tilt) > .12) { s[4] = [-1.9, 0, .3]; s[5] = [-.5, 0, 0]; } P[pax.kind].put(pax.id, M, s); }
    else if (ajji.on) { let y = ajji.p.y, pose = ajji.mood === 'stand' ? POSE.cheer(now) : ajji.mood === 'wave' ? (Math.hypot(C.x - ajji.p.x, C.z - ajji.p.z) < 45 ? POSE.wave(now) : POSE.stand(now)) : POSE.walk(ajji.walk, .8); if (ajji.mood === 'wave') { ajji.h += wrap(Math.atan2(C.x - ajji.p.x, C.z - ajji.p.z) - ajji.h) * Math.min(1, dt * 3); } let q = 0; if (G.hop) { q = clamp(G.hop); const f = t1.set(.12, .80 - HIP[pax.kind], -.60).applyQuaternion(carQ).add(carV); t3.copy(ajji.p).lerp(f, sm(q)); t3.y += Math.sin(q * Math.PI) * .28; const h = Math.atan2(Math.sin(ajji.h) * (1 - q) + 2 * (t2.set(0, 0, 1).applyQuaternion(carQ)).x * q, Math.cos(ajji.h) * (1 - q) + 2 * t2.z * q); M.copy(w.mat(t3.x, t3.y, t3.z, h)); P[pax.kind].put(pax.id, M, mixPose(POSE.jump(1), POSE.sit(now), sm(q))); } else { M.copy(w.mat(ajji.p.x, y, ajji.p.z, ajji.h)); P[pax.kind].put(pax.id, M, pose); } }
    const r = G.mode === 'toy' ? toy.step(dt, now) : null; if (r) P.ajji.put(0, r.m, r.pose); if (G.mode === 'toy') toyEvents(); else if (G.mode !== 'toy') toy.step(dt, now);
    // pavements
    const later = [], shadeR = w.low ? 5 : 8;
    for (const q of walkers) {
      const px = q.ax === 'x' ? q.u : q.c, pz = q.ax === 'x' ? q.c : q.u, d = Math.hypot(px - office.x, pz - office.z); const want = q.early || d < R0 - 16 ? 1 : 0; q.show += (want - q.show) * Math.min(1, dt * 1.1); if (q.show < .03) { q.x = 1e4; continue; }
      q.pause = Math.max(0, q.pause - dt); const fd = Math.hypot((q.x ?? px) - C.x, (q.z ?? pz) - C.z); if (fd < 2.5 && sp > .8) { q.hop = Math.max(q.hop, .9); const s = q.ax === 'x' ? Math.sign(pz - C.z) : Math.sign(px - C.x); q.sideV = (q.out && fd < 1.8 ? s : s) * 3.4; } q.hop = Math.max(0, q.hop - dt * 1.6); q.sideV *= Math.exp(-dt * 4); q.side = (q.side + q.sideV * dt) * Math.exp(-dt * (fd > 4 ? .8 : 0)); q.side = clamp(q.side, -1.4, 1.4);
      const door = (1 - sm(q.show)) * 2.2 * (q.out || 0), mv = q.pause > 0 ? 0 : 1; q.u += q.d * q.v * dt * mv; if (q.u < q.a || q.u > q.b) { q.d *= -1; q.u = clamp(q.u, q.a, q.b); } q.ph += dt * q.v * 6.2 * mv; const lat = q.c + q.side + door; q.x = q.ax === 'x' ? q.u : lat; q.z = q.ax === 'x' ? lat : q.u; let h = q.ax === 'x' ? (q.d > 0 ? Math.PI / 2 : -Math.PI / 2) : (q.d > 0 ? 0 : Math.PI); if (!mv) h = Math.atan2(C.x - q.x, C.z - q.z); q.h = (q.h ?? h) + wrap(h - (q.h ?? h)) * Math.min(1, dt * 6);
      if (!near(q.x, q.z)) continue; let pose = mv ? POSE.walk(q.ph, .85) : POSE.wave(now + q.id); if (q.hop > .05) pose = mixPose(pose, POSE.jump(Math.sin(Math.min(1, q.hop) * Math.PI)), Math.min(1, q.hop * 1.6)); M.copy(w.mat(q.x, .13, q.z, q.h, .3 + .7 * sm(q.show * 1.4))); if (Math.hypot(q.x - camEye.x, q.z - camEye.z) > (w.low ? 7 : 13) && fd > shadeR) P[`${q.kind}_far`].put(q.id, M, pose, false); else if (fd < shadeR) P[q.kind].put(q.id, M, pose); else later.push([q, M.clone(), pose]);
    }
    for (const [q, m, pose] of later) P[q.kind].put(q.id, m, pose, false);
    for (const q of crowdAt) { M.copy(w.mat(q.p.x, q.p.y, q.p.z, q.h)); if (!near(q.p.x, q.p.z)) continue; P[q.kind].put(q.id, M, G.mode === 'toy' && toy.mode === 'land' ? POSE.cheer(now + q.id) : POSE.stand(now, q.id), G.mode === 'toy'); }
    // dog: trots along behind for a while, then goes home
    { const dx = C.x - dog.p.x, dz = C.z - dog.p.z, d = Math.hypot(dx, dz), far = dog.p.distanceTo(dog.home); let tx = dog.home.x, tz = dog.home.z, want = 0; if (d < 15 && d > 3.4 && far < 34 && sp > 1.2 && driving()) { tx = C.x; tz = C.z; want = Math.min(6.2, sp + .6); } else if (far > .5 && !(d < 4)) want = 1.6; const hh = want ? Math.atan2(tx - dog.p.x, tz - dog.p.z) : Math.atan2(dx, dz); dog.h += wrap(hh - dog.h) * Math.min(1, dt * 4); dog.v += (want - dog.v) * Math.min(1, dt * 3); if (d < 1.7 && sp > .5) { dog.p.x -= dx / d * dt * 4; dog.p.z -= dz / d * dt * 4; } dog.p.x += Math.sin(dog.h) * dog.v * dt; dog.p.z += Math.cos(dog.h) * dog.v * dt; dog.p.y = dog.p.z > 41 ? 0 : .13; dog.ph += dt * (2 + dog.v * 3.2) * (dog.v > .2 ? 1 : 0); M.copy(w.mat(dog.p.x, dog.p.y, dog.p.z, dog.h)); const ps = dog.v > .25 ? BEAST.walk(dog.ph, Math.min(1, .45 + dog.v * .13)) : BEAST.stand(now, 2); if (now < dog.bark) ps[1] = [-.35 + Math.sin(now * 34) * .16, 0, 0]; P.dog.put(0, M, ps); }
    { cow.look = Math.max(0, cow.look - dt); const ps = BEAST.stand(now * .7, 5), a = clamp(wrap(Math.atan2(C.x - cow.p.x, C.z - cow.p.z) - cow.h), -1.1, 1.1); if (cow.look) ps[1] = [-.12, a * sm(cow.look), 0]; else ps[1][0] = .25 + Math.sin(now * 2.2) * .05; M.copy(w.mat(cow.p.x, cow.p.y, cow.p.z, cow.h)); P.cow.put(0, M, ps); }
    let fly = 0; birds.forEach((b, i) => { if (b.t < 0 && Math.hypot(b.x - C.x, b.z - C.z) < 4.2 && sp > .8) { b.t = 0; b.delay = Math.random() * .22; fly++; } let x = b.x, y = b.y, z = b.z, h = b.h, ps; if (b.t >= 0) { b.t += dt; const k = Math.max(0, b.t - b.delay); y += k * 2.6 + k * k * .55; x += Math.cos(b.a) * k * (3.5 + k); z += Math.sin(b.a) * k * (3.5 + k); h = Math.atan2(Math.cos(b.a), Math.sin(b.a)); const f = Math.sin(now * 38 + b.id) * 1.05; ps = { 0: [-.25, 0, 0], 2: [0, 0, f + .1], 4: [0, 0, -f - .1], 6: [1.2, 0, 0], 8: [1.2, 0, 0] }; if (b.t > 9) b.t = -1; } else { const peck = Math.max(0, Math.sin(now * 1.7 + b.id * 3)) ** 6; h = b.h + Math.sin(now * .5 + b.id) * .8; x += Math.sin(now * .3 + b.id) * .35; z += Math.cos(now * .26 + b.id * 2) * .35; ps = { 1: [peck * 1.5 + Math.max(0, Math.sin(now * 5 + b.id)) * .12, 0, 0], 2: [0, 1.35, -.95], 4: [0, -1.35, .95] }; } M.copy(w.mat(x, y, z, h, 1.25)); P.pigeon.put(i, M, ps, Math.hypot(x - C.x, z - C.z) < 6 && b.t < 0); }); if (fly > 1) { sound.flutter(); for (let k = 0; k < 5; k++) w.puff('feather', C.x + (Math.random() - .5) * 3, .5, C.z + (Math.random() - .5) * 3, (Math.random() - .5) * 2, 1.5, (Math.random() - .5) * 2); }
    for (const k in P) P[k].end();
  }
  function signs(dt) {
    const to = G.stage === 'wait' ? PICK : G.stage === 'ride' ? DROP : null, on = to && G.mode === 'drive'; w.ring.visible = !!on; if (on) { for (let i = 0; i < w.ringN; i++) { const a = i / w.ringN * Math.PI * 2 + G.now * (CALM ? 0 : .10); w.ring.setMatrixAt(i, M.copy(w.mat(to.x + Math.cos(a) * to.r, .06 + (CALM ? 0 : Math.max(0, Math.sin(a * 3 - G.now * 2.4)) * .09), to.z + Math.sin(a) * to.r, i * 1.7, 1.25))); } w.ring.instanceMatrix.needsUpdate = true; }
    const d = on ? Math.hypot(to.x - carV.x, to.z - carV.z) : 0; w.arrow.visible = !!(on && d > 7); if (w.arrow.visible) { let tx = to.x, tz = to.z; if (G.stage === 'ride' && !trip.to) { const x = carV.x, z = carV.z; if (z > 6 && x > 2.5) { if (x < 39.2) { tx = 42; tz = z > 24 ? 44 : 0; } else { tx = 41.5; tz = 0; } } else if (z > 6 && x < -51) { tx = -54; tz = 0; } } else if (!trip.to && carV.z < 38 && carV.x > -51 && carV.x < 39) { tx = carV.x > -3 ? 42 : -20; tz = 44; } const a = Math.atan2(tx - carV.x, tz - carV.z); G.arrow = (G.arrow ?? a) + wrap(a - (G.arrow ?? a)) * Math.min(1, dt * 5); w.arrow.position.set(carV.x, carV.y + 2.12 + (CALM ? 0 : Math.sin(G.now * 3) * .035), carV.z); w.arrow.rotation.y = G.arrow; }
    if (G.sayUntil && G.now > G.sayUntil) { show(ui.say, false); G.sayUntil = 0; } if (G.sayUntil) { if (G.aboard) t1.set(.1, 1.95, -.6).applyQuaternion(carQ).add(carV); else t1.copy(ajji.p).setY(1.72); t1.project(w.cam); const [W, H] = w.size, hw = ui.say.offsetWidth / 2 + 12; ui.say.style.transform = `translate(${clamp((t1.x * .5 + .5) * W, hw, W - hw).toFixed(1)}px, ${clamp((-t1.y * .5 + .5) * H, 120, H - 90).toFixed(1)}px)`; }
  }
  let last = 0, ft = 16, frames = 0, seen = true; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe($('#stage'));
  function tick(dt) {
    G.now += dt; G.t += dt; story(dt); physics(dt); car.at(clamp(acc / STEP), carV, carQ); effects(dt); w.site.step(dt, camEye, carV); boards(); autos(dt); folk(dt);
    if (G.waking) { G.wt += dt; G.wake = Math.min(400, 1 + G.wt * 11.5 + Math.max(0, G.wt - 5) ** 2 * 9); U.uWakeR.value = G.wake; if (G.t > (CALM ? 3 : 8.5) && G.mode === 'wake') { go('drive'); tell(); hint(''); cut = false; api.onWake && api.onWake(); } if (G.wake >= 400) G.waking = false; }
    const awake = G.wake > 30; sound.rain(w.wx.rain * (G.mode === 'toy' ? .35 : 1)); sound.layers({ drone: awake ? .22 : .55, drum: awake ? .8 : G.stage === 'ride' ? .4 : 0, pluck: awake ? .8 : 0, bass: awake ? .7 : 0, bells: awake ? .8 : 0 });
    signs(dt); w.stepPuffs(dt); camera(dt); U.uTime.value = G.now;
  }
  function frame(t) {
    requestAnimationFrame(frame); const raw = t - last; last = t; if (!seen || document.hidden || busy() || root.classList.contains('menuing') || api.hold) return; tick(Math.min(.05, raw / 1000 || .016)); w.render(carV);
    if (raw < 250) ft += (raw - ft) * .05; if (++frames % 80 === 0) { if (ft > 23) w.quality(w.dpr * .86); else if (ft < 13) w.quality(w.dpr * 1.07); } if (frames === 3) root.classList.add('ready'); api.ft = ft;
  }
  addEventListener('resize', () => w.resize()); go('title'); if (saved.woke) G.stage = 'free'; car.read(); requestAnimationFrame(frame);
  Object.assign(api, { loose, tick, clear, render: () => w.render(carV), key, eye: camEye, stage, world, camera, cutTo: () => { cut = true; } }); window.__g = api; return api;
}

/* ---------------------------------------------------------------- the page around the game */
const canPlay = (() => { try { return !!document.createElement('canvas').getContext('webgl2') && !!window.WebAssembly; } catch { return false; } })();
const leave = (to) => { root.classList.remove('playing'); $$('dialog[open]').forEach((d) => d.close()); game && game.leave(); show(ui.toy, false); if (to) requestAnimationFrame(() => { $(to).scrollIntoView({ behavior: CALM ? 'auto' : 'smooth' }); $(to).focus({ preventScroll: true }); }); };
function openMenu() { const d = $('#menu'); if (!d.open) { d.showModal(); sound.pause(true); } }
$('#menu').addEventListener('close', () => { if (root.classList.contains('playing')) sound.pause(false); });
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do;
  if (k === 'work') { e.preventDefault(); leave('#work'); } if (k === 'menu') openMenu(); if (k === 'close') b.closest('dialog').close(); if (k === 'sound') { saved.quiet = !saved.quiet; save({}); sound.mute(saved.quiet); $$('[data-do="sound"]').forEach((x) => { x.setAttribute('aria-pressed', String(!saved.quiet)); }); }
  if (k === 'top') { e.preventDefault(); scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); } if (k === 'reset') game && game.reset(); if (k === 'paint') { game && game.paint(b.value); }
  if (k === 'photo') { $('#menu').close(); game && game.photo(true); } if (k === 'slide' && game) { $('#menu').close(); game.leave(); root.classList.add('playing'); sound.start(); sound.pause(false); game.toOffice(); } if (k === 'photo-off') game && game.photo(false);
  if (k === 'snap' && game) { const f = new File([await game.snap()], 'worth-the-commute.png', { type: 'image/png' }); if (COARSE && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* closed */ } } else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } }
  if (k === 'peek') { game && game.clear(); $(`#p-${b.dataset.slug}`).showModal(); } if (k === 'again') game.again(); if (k === 'real') { $('#real').showModal(); $('#real').scrollTop = 0; }
});
$('#real').addEventListener('close', () => { if (game && game.mode === 'toy') { game.wake(); } });
if (canPlay) {
  $$('#skies input').forEach((i) => { i.checked = i.value === (saved.sky || 'live'); }); $('#skies').addEventListener('change', (e) => { if (game) game.sky(e.target.value); else save({ sky: e.target.value }); });
  root.classList.add('can'); ui.start.hidden = false; $$('[data-do="sound"]').forEach((x) => x.setAttribute('aria-pressed', String(!saved.quiet)));
  $$('#paints input').forEach((i) => { i.checked = i.value === (saved.paint || 'green'); }); $('#paints').addEventListener('change', (e) => game && game.paint(e.target.value));
  ui.start.addEventListener('click', async () => { if (ui.start.dataset.wait) return; ui.start.dataset.wait = 1; if (!game) ui.label.textContent = 'Getting the auto ready'; try { const g = await begin(); scrollTo(0, 0); g.play(); g.cutTo && 0; } catch (err) { console.error(err); root.classList.remove('can'); ui.status.textContent = 'The game could not start on this device. The projects are below.'; $('#fail').hidden = false; } ui.label.textContent = 'Start driving'; delete ui.start.dataset.wait; });
  // fetch the city once the page itself has settled, unless the visitor is saving data or asked for less motion
  const calm = CALM || navigator.connection?.saveData; if (!calm) (window.requestIdleCallback || setTimeout)(() => begin().catch((e) => { console.error(e); }), { timeout: 1500 });
}

// Five short games, one in each office, each with its own way of playing: throw, drive, sweep, untangle, run.
// This file is what they share: the room, the pointer and the keys, words on screen, and a tidy end. The games are in play/.
// Everything moves by dt, so tests can play them.
import * as THREE from 'three';
import { POSE } from './people.js';
import { paint } from './toy.js';
import { roomMat } from './offices.js';
import toss from './play/toss.js';
import drive from './play/drive.js';
import scent from './play/scent.js';
import threads from './play/threads.js';
import floor from './play/floor.js';
import call from './play/call.js';
import show from './play/show.js';

const V = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const GAMES = {
  'seven-eleven-bengaluru': { name: 'Snack toss', make: toss, why: '7-Eleven runs convenience stores. Zyeta hung ring swings in the middle of their floor, so of course you throw through them.' },
  'seven-eleven-phase-2': { name: 'Neon run', make: drive, why: 'Zyeta drew this floor from car culture: a red Mustang, racing simulators, and lines of neon along the ceiling like a route.' },
  'iff-hyderabad': { name: 'Scent lines', make: scent, why: 'IFF makes flavours and fragrances. Zyeta made them a floor that changes mood as you cross it.' },
  'linkedin-bengaluru': { name: 'Untangle', make: threads, why: 'LinkedIn connects people. Zyeta hung a canopy of printed cloth over the place where they meet.' },
  'tdcx-hyderabad': { name: 'Every call', make: floor, why: 'TDCX answers customers all day. Zyeta painted Hyderabad on their brick, and here every answered call paints a little more.' },
};
/** two scenes of the project use the same shell: the phone call, and showing the plate */
const SCENES = { 'first-call': { name: 'The first call', make: call }, 'show-ritu': { name: 'Your floor', make: show } };

export function buildGames(X) {
  const { w, slide, sound, el, CALM } = X, $ = (s) => el.querySelector(s), P = w.people, M = new THREE.Matrix4(), t1 = new V(), t2 = new V(), q1 = new THREE.Quaternion(), UP = new V(0, 1, 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const tray = $('.gm__b'), area = $('.gm__s'), line = $('.gm__l'), num = $('[data-n]'), clock = $('[data-t]'); let made = [], floats = [], quiet = 0, hand = null, handAt = null, handT = 0;
  const G = { id: null, on: false, t: 0, g: null, last: null };
  const C = {
    THREE, V, POSE, G, w, slide, sound, CALM, area, goods: X.goods, paint, roomMat, clamp, sm, mix, keys: { x: 0, y: 0, fire: false }, get port() { return w.size[0] / w.size[1] < .8; },
    get project() { return X.project(); }, stage: X.stage, calls: X.calls, kept: X.kept, back: X.back,
    room: (id) => w.offices.get(id), inside: (r, x, y, z, o) => w.offices.world(r, x, y, z, o),
    /** tell friends in the room how it is going */
    live(d) { if (X.live) X.live({ id: G.id, ...d }); },
    /** one line of help or praise. It leaves by itself */
    words(t, secs = 2.4) { if (line.textContent !== t) { line.textContent = t; line.classList.remove('pop'); void line.offsetWidth; line.classList.add('pop'); } quiet = secs; },
    hud(a, b) { if (num.textContent !== a) num.textContent = a; if (clock.textContent !== b) clock.textContent = b; },
    tag(cls, html) { const b = document.createElement('div'); b.className = `tag ${cls}`; b.innerHTML = html; area.append(b); return b; },
    /** keep a label over a point */
    place(b, p, dy = 0, edge = -1e4, top = -1e4) { t2.copy(p).project(w.cam); const [W, H] = w.size; b.style.transform = `translate(${clamp((t2.x * .5 + .5) * W, edge, W - edge).toFixed(1)}px, ${Math.max(top, (-t2.y * .5 + .5) * H + dy).toFixed(1)}px) translate(-50%, -100%)`; },
    /** a word that rises from a point and fades */
    pop(text, p, cls = '') { const b = document.createElement('b'); b.className = `rise ${cls}`; b.textContent = text; area.append(b); const f = { b, p: p.clone(), t: 0 }; floats.push(f); return f; },
    /** a round button, for the one thing that is not done in the room itself */
    button(label, on) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pad pad--one'; b.innerHTML = '<span></span>'; b.firstChild.textContent = label; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sound.start(); on(); }); b.addEventListener('keydown', (e) => { if (/Space|Enter/.test(e.code) && !e.repeat) { e.preventDefault(); e.stopPropagation(); on(); } }); tray.append(b); return b; },
    /** a hand that shows the first move, until you make it */
    show(kind, where) { C.shown(); handAt = where; handT = 0; hand = document.createElement('i'); hand.className = 'tip'; hand.innerHTML = `<i class="tip--${kind}">` + '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 24V9a4 4 0 0 1 8 0v12l10 2.500a5 5 0 0 1 3.800 5.700L39 39a7 7 0 0 1-7 6H23a8 8 0 0 1-6.500-3.300L9 31a3.600 3.600 0 0 1 5.500-4.600z" fill="#fff" stroke="#1b2030" stroke-width="2.500" stroke-linejoin="round"/></svg></i>'; hand.style.visibility = 'hidden'; area.append(hand); }, shown() { if (hand) { hand.remove(); hand = null; } },
    mesh(geo, mat, parent = w.scene) { const m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false; const h = new THREE.Group(); h.add(m); parent.add(h); made.push(() => { parent.remove(h); m.dispose(); }); return h; },
    group(parent = w.scene) { const h = new THREE.Group(); parent.add(h); made.push(() => parent.remove(h)); return h; },
    /** many copies of one shape. at() places one, rod() stretches one between two points */
    pool(geo, mat, n, parent = w.scene) { const m = new THREE.InstancedMesh(geo, mat, n), Z = new THREE.Matrix4().makeScale(0, 0, 0), Q = new THREE.Quaternion(), S = new V(), A = new V(), E = new THREE.Euler(); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, Z); parent.add(m); made.push(() => { parent.remove(m); m.dispose(); geo.dispose(); });
      return { n, m, hide(i) { m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; }, at(i, x, y, z, s = 1, ry = 0, rx = 0, rz = 0) { m.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? S.set(s, s, s) : S.copy(s))); m.instanceMatrix.needsUpdate = true; }, rod(i, a, b, r) { const d = A.subVectors(b, a), L = d.length(); if (L < 1e-5) return this.hide(i); Q.setFromUnitVectors(UP, d.divideScalar(L)); m.setMatrixAt(i, M.compose(a, Q, S.set(r, L, r))); m.instanceMatrix.needsUpdate = true; } }; },
    rodGeo: (col, glow = 0, id = 5) => paint(new THREE.CylinderGeometry(1, 1, 1, 8, 1).translate(0, .5, 0), col, id, glow), ballGeo: (r, col, glow = 0, id = 5, n = 14) => paint(new THREE.SphereGeometry(r, n, Math.round(n * .7)), col, id, glow), boxGeo: (x, y, z, col, glow = 0, id = 5) => paint(new THREE.BoxGeometry(x, y, z), col, id, glow),
    /** where the pointer meets a flat plane: a point on it and the way it faces */
    hit(p, on, face, out = new V()) { const [W, H] = w.size; ndc.set(p.x / W * 2 - 1, 1 - p.y / H * 2); w.cam.updateMatrixWorld(); ray.setFromCamera(ndc, w.cam); const d = ray.ray.direction.dot(face); if (Math.abs(d) < 1e-4) return null; const k = t1.subVectors(on, ray.ray.origin).dot(face) / d; return k > 0 ? out.copy(ray.ray.origin).addScaledVector(ray.ray.direction, k) : null; },
    screen(p) { t2.copy(p).project(w.cam); const [W, H] = w.size; return [(t2.x * .5 + .5) * W, (-t2.y * .5 + .5) * H]; },
    person(kind, id, p, h, pose) { P[kind].put(id, M.copy(w.mat(p.x, p.y, p.z, h)), pose); }, who: (i) => [i % 2 ? 'man' : 'woman', 1 + (i * 3) % 11],
    petals(p, n = 14, cols = ['#F28A0F', '#F8B81C'], k = 1) { for (let i = 0; i < n; i++) w.puff('petal', p.x, p.y, p.z, (Math.random() - .5) * 3.4 * k, (.8 + Math.random() * 1.6) * k, (Math.random() - .5) * 3.4 * k, cols[i % cols.length]); }, burst(p, n = 34) { for (let k = 0; k < n; k++) w.puff('confetti', p.x + (Math.random() - .5), p.y, p.z + (Math.random() - .5), (Math.random() - .5) * 4, 1.6 + Math.random() * 2.6, (Math.random() - .5) * 4, ['#E8412F', '#FFB21A', '#1E9E5A', '#2E6FD8', '#FFF4DC'][k % 5]); },
    finish(value, stars, text, low) { if (!G.on) return; G.on = false; C.shown(); tray.replaceChildren(); area.replaceChildren(); floats = []; line.textContent = ''; G.last = { id: G.id, value, stars, text, low: !!low }; X.done(G.last); },
  };
  Object.assign(G, {
    keys: C.keys, /** things that outlive a game: what is made inside belongs to whoever asked, with a way to put it away */
    kit(f) { const keep = made; made = []; const o = f(C), own = made; made = keep; return [o, () => own.forEach((q) => q())]; },
    ready: (id) => !!SCENES[id] || id === 'seven-eleven-bengaluru' || !!C.room(id)?.ready,
    start(id) { G.stop(); G.id = id; el.dataset.game = id; G.t = 0; $('.gm__n').textContent = (GAMES[id] || SCENES[id]).name; line.textContent = num.textContent = clock.textContent = ''; G.on = true; G.fresh = true; G.g = (GAMES[id] || SCENES[id]).make(C, id); },
    stop() { if (G.g) { G.g.off && G.g.off(); G.g = null; } made.forEach((f) => f()); made = []; floats = []; G.on = false; C.shown(); Object.assign(C.keys, { x: 0, y: 0, fire: false }); tray.replaceChildren(); area.replaceChildren(); },
    /** news of a friend who is playing the same game */
    heard(name, d) { if (G.on && G.g && G.g.heard && d.id === G.id) G.g.heard(name, d); },
    /** what: down, move or up. touch: a finger rather than a mouse */
    point(what, x, y, touch, held) { if (G.on && G.g && G.g[what]) G.g[what]({ x, y, touch, held }); },
    key(c, on) { const k = C.keys, ax = { ArrowLeft: ['x', -1], KeyA: ['x', -1], ArrowRight: ['x', 1], KeyD: ['x', 1], ArrowUp: ['y', 1], KeyW: ['y', 1], ArrowDown: ['y', -1], KeyS: ['y', -1] }[c]; if (ax) { const [a, s] = ax; if (on) k[a] = s; else if (k[a] === s) k[a] = 0; return true; } if (c === 'Space' || c === 'Enter') { if (on !== k.fire) { k.fire = on; if (G.on && G.g && G.g.fire) G.g.fire(on); } return true; } return false; },
    step(dt, now) { if (!G.g) return; if (G.on) { G.t += dt; G.g.step(dt, now); if (hand) { handT += dt; if (handT > 6.2) C.shown(); else if (handT > .3) { const [x, y] = C.screen(handAt()); hand.style.left = `${x.toFixed(0)}px`; hand.style.top = `${y.toFixed(0)}px`; hand.style.visibility = ''; } } } quiet -= dt; line.classList.toggle('gone', quiet <= 0); for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > .95) { f.b.remove(); floats.splice(i, 1); continue; } f.b.style.opacity = f.t < .6 ? 1 : 1 - (f.t - .6) / .35; C.place(f.b, f.p, -46 * sm(f.t * 1.6)); } }, folk(now) { if (G.g && G.g.folk) G.g.folk(now); }, cam: (port) => { const c = G.g.cam(port); if (G.fresh) { G.fresh = false; c.cut = true; } return c; },
  });
  void q1; return G;
}

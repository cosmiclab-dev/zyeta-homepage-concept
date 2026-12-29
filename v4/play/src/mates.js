// Driving together: the other autos, their names and what they say, holding to talk, and racing.
import * as THREE from 'three';
import { PAINTS } from './auto.js';
import { V as STAMP } from './load.js';
import { readSky } from './wx.js';
import { believe } from './owners.js';
import { buildMotor } from './motor.js';
import { SPECS } from './drive.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), num = (v, a, b) => (Number.isFinite(v) ? clamp(v, a, b) : a), KEYS = Object.keys(PAINTS), V3 = THREE.Vector3;
const tidy = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
export const MAX = 7;                                                     // others in the room: eight drivers in all
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export const codeIn = (hash) => (/^#play=([a-z0-9]{12,40})$/.exec(hash) || [])[1] || null;

/** X: car, w, sound, names layer, log, changed(), said(), score(), race(), me() */
export function buildMates(X) {
  const { w, sound } = X, peers = new Map(), slots = Array.from({ length: MAX }, () => null), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), one = new V3(1, 1, 1), t1 = new V3(); let link = null, sent = 0, mic = null, talking = false, full = false; const G = { code: null, peers, get on() { return !!link; }, get talking() { return talking; } };
  const away = (i) => { w.autos.set(w.parked + w.nT + i, M.makeTranslation(0, -60, 0)); }; slots.forEach((_, i) => away(i));
  const meet = (id) => { let p = peers.get(id); if (p) return p; const i = slots.indexOf(null); if (i < 0) { full = true; return null; } p = { id, i, name: 'Someone', paint: 0, p: new V3(0, -60, 0), q: new THREE.Quaternion(), tp: new V3(), tq: new THREE.Quaternion(), v: new V3(), steer: 0, at: 0, far: true, muted: false, tag: document.createElement('div'), says: 0, honk: -9 }; slots[i] = id; p.tag.className = 'mate'; p.tag.innerHTML = '<b></b><span></span>'; p.tag.firstChild.textContent = p.name; X.names.append(p.tag); peers.set(id, p); return p; };
  const drop = (id) => { const p = peers.get(id); if (!p) return; p.tag.remove(); if (p.audio) { p.audio.pause(); p.audio.srcObject = null; } if (p.motor) w.scene.remove(p.motor.root); slots[p.i] = null; away(p.i); peers.delete(id); X.log(`${p.name} left.`); X.changed(); };
  const hello = (to) => { if (!link) return; if (!to) { for (const id of peers.keys()) hello(id); return; } const L = link, d = X.me(); X.pass(G.code, L.ends(to)).catch(() => null).then((pass) => { if (link === L) L.send('me', pass ? { ...d, pass } : d, to); }); };
  // somebody says they drive an owner's car. Their signature is checked before anyone sees it, and it only fits this room and this connection
  const check = async (p, d) => { if (!d || p.asked || !link) return; p.asked = true; const [ours, theirs] = link.ends(p.id); if (!(await believe(d.c, G.code, [theirs, ours], d.s)) || !peers.has(p.id)) { p.asked = false; return; } try { const m = await buildMotor(d.c, 'assets/'); if (!peers.has(p.id)) return; p.motor = m; p.car = d.c; p.proof = d.s; m.root.position.set(0, -60, 0); w.scene.add(m.root); away(p.i); X.changed(); } catch (e) { console.warn(e); } };
  // one sky for the whole room. The latest choice wins, and someone who arrives takes the room's
  const sky = { k: null, n: 0 }, heard = (d, name) => { const n = num(d.n, 0, 1e6), k = readSky(d.k).join('/'); if (n < sky.n || (n === sky.n && (!n || k <= sky.k))) return; if (k !== sky.k) X.sky(k, name); sky.k = k; sky.n = n; };
  const got = (k, d, id) => {
    if (k === 'error') return; if (k === 'join') { const p = meet(id); if (!p) return; hello(id); if (mic) link.voice(mic); X.changed(); return; } if (k === 'leave') return drop(id); const p = meet(id); if (!p) return;
    if (k === 'me' && d) { const first = p.name === 'Someone'; if (d.sky) heard(d.sky); if (d.proj) X.proj(d.proj, tidy(d.name, 16) || 'Someone'); check(p, d.pass); p.name = tidy(d.name, 16) || 'Someone'; p.paint = clamp(KEYS.indexOf(d.paint), 0, KEYS.length - 1); p.tag.firstChild.textContent = p.name; w.paintAuto(w.parked + w.nT + p.i, PAINTS[KEYS[p.paint]][0]); if (first) { X.log(`${p.name} is here.`); sound.ding(1); } X.changed(); }
    else if (k === 'pos' && Array.isArray(d) && d.length >= 9) { const n = d.map((x) => num(x, -200, 200)); p.tp.set(n[0], num(n[1], -2, 12), n[2]); p.tq.set(n[3], n[4], n[5], n[6]); if (p.tq.lengthSq() < .01) p.tq.set(0, 0, 0, 1); p.tq.normalize(); p.v.set(n[7], 0, n[8]); p.steer = num(d[9], -1, 1); if (p.far || p.p.distanceTo(p.tp) > 9) { p.p.copy(p.tp); p.q.copy(p.tq); p.far = false; } p.at = X.now(); }
    else if (k === 'say' && !p.muted) { const t = tidy(d, 120); if (!t) return; const s = p.tag.lastChild; s.textContent = t; p.says = X.now() + clamp(3 + t.length * .07, 4, 9); X.log(`${p.name}: ${t}`); sound.pop(); }
    else if (k === 'honk' && !p.muted) { if (X.now() - p.honk < .4) return; p.honk = X.now(); if (p.p.distanceTo(X.car.pos) < 45) sound.horn(num(d, 0, 3) | 0); }
    else if (k === 'score' && d && typeof d === 'object') X.score(p, { id: tidy(d.id, 30), text: tidy(d.text, 40), value: num(d.value, 0, 1e5), low: !!d.low }); else if (k === 'sky' && d) heard(d, p.name); else if (k === 'play' && d) X.play(p.name, { id: tidy(d.id, 30), s: num(d.s, 0, 1e5), e: d.e ? 1 : 0 }); else if (k === 'proj' && d) X.proj(d, p.name); else if (k === 'race' && d) X.race(num(d.in, 2, 6), p.name);
    else if (k === 'voice') { p.audio ||= Object.assign(new Audio(), { autoplay: true }); p.audio.srcObject = d; p.audio.muted = p.muted; p.audio.play().catch(() => {}); }
  };
  return Object.assign(G, {
    changed: () => X.changed(),
    async start(code) { if (link) return; const m = await import(new URL(`./net.js${STAMP}`, import.meta.url).href); G.code = code; link = m.join(code, got); X.changed(); },
    stop() { if (!link) return; link.leave(); link = null; for (const id of [...peers.keys()]) drop(id); if (mic) { mic.getTracks().forEach((t) => t.stop()); mic = null; } talking = false; G.code = null; full = false; X.changed(); },
    /** tell the room about a sky chosen here */
    sky(k) { sky.k = k; sky.n++; if (link) link.send('sky', { k, n: sky.n }); }, get skyNow() { return sky.n ? { ...sky } : null; }, freshSky(k) { sky.k = k; sky.n = k ? 1 : 0; },
    hello, send: (k, d) => link && link.send(k, d), say(t) { t = tidy(t, 120); if (!t || !link) return; link.send('say', t); X.log(`You: ${t}`); X.said(t); }, get full() { return full; },
    /** hold to talk. The microphone is asked for the first time, and is silent whenever the button is up */
    async talk(on) { talking = on && !!link; X.changed(); if (!link) return true; if (on && !mic) { try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { talking = false; X.changed(); return false; } mic.getAudioTracks().forEach((t) => { t.enabled = false; }); if (!link) { mic.getTracks().forEach((t) => t.stop()); mic = null; return true; } link.voice(mic); } if (mic) mic.getAudioTracks().forEach((t) => { t.enabled = talking; }); return true; },
    muteOne(id, v) { const p = peers.get(id); if (p) { p.muted = v; if (p.audio) p.audio.muted = v; X.changed(); } },
    order(self) { return [...peers.values()].map((p) => p.name + p.id).concat(self).sort(); },
    step(dt, now, carV, carQ, car) {
      if (!link) return; if (now - sent > .085) { sent = now; const r = (v) => Math.round(v * 1000) / 1000; if (peers.size) link.send('pos', [carV.x, carV.y, carV.z, carQ.x, carQ.y, carQ.z, carQ.w, car.vel.x, car.vel.z, car.steer].map(r)); }
      const [W, H] = w.size; for (const p of peers.values()) { if (p.far) { p.tag.classList.remove('on'); continue; } const late = Math.min(.25, now - p.at); t1.copy(p.tp).addScaledVector(p.v, late); p.p.lerp(t1, 1 - Math.exp(-dt * 11)); p.q.slerp(p.tq, 1 - Math.exp(-dt * 11)); if (p.motor) { const f = Math.hypot(p.v.x, p.v.z), s = SPECS[p.car]; p.roll = (p.roll || 0) + f / s.R * dt; p.motor.root.position.copy(p.p); p.motor.root.quaternion.copy(p.q); p.motor.pose(p.steer, s.wheels.map(() => 0), s.wheels.map(() => p.roll)); } else w.autos.set(w.parked + w.nT + p.i, M.compose(p.p, p.q, one));
        if (p.audio) p.audio.volume = clamp(1.15 - p.p.distanceTo(carV) / 90, .35, 1);
        t1.copy(p.p).setY(p.p.y + SPECS[p.car || 'auto'].tag); const d = t1.distanceTo(w.cam.position); t1.project(w.cam); const on = t1.z < 1 && Math.abs(t1.x) < 1.05 && Math.abs(t1.y) < 1.1 && d < 110 && X.driving(); p.tag.classList.toggle('on', on); p.tag.classList.toggle('says', now < p.says); if (on) p.tag.style.transform = `translate(${((t1.x * .5 + .5) * W).toFixed(1)}px, ${((-t1.y * .5 + .5) * H).toFixed(1)}px) translate(-50%, -100%)`; } },
    folk(P, pose, hip) { for (const p of peers.values()) { if (p.far) continue; const s = SPECS[p.car || 'auto'], who = s.who || 'man'; t1.set(s.seat[0], s.seat[1] - (P[who].joints[0].v.y || hip), s.seat[2]).applyQuaternion(p.q).add(p.p); P[who].put(0, M.compose(t1, p.q, one), pose, p.p.distanceTo(X.car.pos) < 10); } },
    heading: (p) => Math.atan2(2 * (p.q.x * p.q.z + p.q.w * p.q.y), 1 - 2 * (p.q.x ** 2 + p.q.y ** 2)), wrap });
}

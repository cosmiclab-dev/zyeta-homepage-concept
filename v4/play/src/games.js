// Five short games, one in each office. Each comes from what the company does and what Zyeta made for it.
// A game draws in the room, listens to a few buttons, and ends with a score. Everything moves by dt, so tests can run it.
import * as THREE from 'three';
import { U } from './shaders.js';
import { POSE } from './people.js';
import { paint } from './toy.js';
import { roomMat } from './offices.js';

const V = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const S = (d, x = '') => `<svg viewBox="0 0 48 48" aria-hidden="true"${x}>${d}</svg>`;
export const ICON = {
  cup: S('<path d="M27 4l-4 14" stroke="#1E9E5A" stroke-width="4" stroke-linecap="round"/><path d="M11 17h26l-4 27H15z" fill="#E8412F"/><path d="M10 13h28v6H10z" rx="3" fill="#F6F1E6" stroke="#1b2030" stroke-opacity=".25"/>'),
  crisps: S('<path d="M12 5l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3v38l-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3z" fill="#F2A51A"/><circle cx="24" cy="24" r="8" fill="#C9302B"/>'),
  bun: S('<path d="M5 28C5 15 14 9 24 9s19 6 19 19z" fill="#D08A3E"/><path d="M4 28h40v5H4z" fill="#6FA83F"/><path d="M5 33h38c0 5-4 8-9 8H14c-5 0-9-3-9-8z" fill="#C07A32"/><g fill="#F6E7C2"><circle cx="17" cy="18" r="1.8"/><circle cx="26" cy="15" r="1.8"/><circle cx="33" cy="21" r="1.8"/></g>'),
  coffee: S('<path d="M13 14h22l-3 30H16z" fill="#F6F1E6" stroke="#1b2030" stroke-opacity=".25"/><path d="M14.500 24h19l-1.200 12H15.700z" fill="#6B4226"/><path d="M11 8h26v7H11z" fill="#2A2D30"/>'),
  music: S('<path d="M18 36V10l20-4v26" fill="none" stroke="#C9302B" stroke-width="5"/><ellipse cx="13" cy="37" rx="7" ry="5.500" fill="#C9302B"/><ellipse cx="33" cy="33" rx="7" ry="5.500" fill="#C9302B"/>'), cricket: S('<path d="M30 4l8 6-19 27-8-5z" fill="#C99A64"/><path d="M12 33l6 4-4 7-6-4z" fill="#2A2D30"/><circle cx="37" cy="36" r="7" fill="#C9302B"/>'),
  plants: S('<path d="M24 26V12" stroke="#2F6B34" stroke-width="4"/><path d="M24 20C12 20 9 12 9 7c11 0 15 5 15 13zm0-3c0-9 6-13 15-13 0 8-4 13-15 13z" fill="#4F9A45"/><path d="M12 27h24l-4 17H16z" fill="#C2653A"/>'), books: S('<path d="M7 9h9v32H7z" fill="#1F5FA8"/><path d="M17 5h9v36h-9z" fill="#F2A51A"/><path d="M28 11l8-3 10 30-8 3z" fill="#0B6B43"/>'),
  call: S('<path d="M8 27v-4C8 13 15 7 24 7s16 6 16 16v4" fill="none" stroke="currentColor" stroke-width="5"/><rect x="4" y="25" width="10" height="15" rx="5" fill="currentColor"/><rect x="34" y="25" width="10" height="15" rx="5" fill="currentColor"/>'),
};
export const GAMES = {
  'seven-eleven-bengaluru': { name: 'Down the slide', how: 'Customers are waiting at the bottom. Send each one what they ask for.', why: '7-Eleven runs convenience stores. Zyeta put a slide in the middle of their floor.' },
  'seven-eleven-phase-2': { name: 'Five gears', how: 'Press to go on green, then shift each time the needle is in the green.', why: 'Zyeta drew this floor from car culture, with a red Mustang at the storefront.' },
  'iff-hyderabad': { name: 'The blend', how: 'Hold each note to pour. Match the recipe, using the marks on the glass.', why: 'IFF makes flavours and fragrances. Zyeta made a floor that changes mood as you cross it.' },
  'linkedin-bengaluru': { name: 'Connect', how: 'Remember what each person likes, then choose two who share it.', why: 'LinkedIn connects people. Zyeta hung a canopy of folk pattern over the place they meet.' },
  'tdcx-hyderabad': { name: 'Every call', how: 'Press each button as its call reaches the ring. The wall paints itself as you answer.', why: 'TDCX answers customers all day. Zyeta painted Hyderabad on their brick.' },
};

export function buildGames(X) {      // X: w, slide, sound, ui, say how it ended
  const { w, slide, sound, el, CALM } = X, $ = (s) => el.querySelector(s), P = w.people, M = new THREE.Matrix4(), t1 = new V(), t2 = new V(), Y = new V(0, 1, 0), hip = (k) => P[k].joints[0].v.y; void hip;
  const G = { id: null, on: false, t: 0, g: null, last: null }; const tray = $('.gm__b'), area = $('.gm__s'), line = $('.gm__l'), num = $('[data-n]'), clock = $('[data-t]');
  const words = (t) => { line.textContent = t; line.classList.remove('pop'); void line.offsetWidth; line.classList.add('pop'); };
  /** buttons at the bottom. Keys 1 to 4 press them too */
  const pads = (list) => { tray.replaceChildren(...list.map(([k, label, icon, cls], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = `pad ${cls || ''}`; b.innerHTML = `${icon || ''}<span></span>`; b.lastChild.textContent = label; b.dataset.k = k; const dn = (e) => { e.preventDefault(); sound.start(); b.classList.add('down'); press(i, true); try { e.pointerId !== undefined && b.setPointerCapture(e.pointerId); } catch { /* already up */ } }, up = () => { if (b.classList.contains('down')) { b.classList.remove('down'); press(i, false); } }; b.addEventListener('pointerdown', dn); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(n, up); b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('keydown', (e) => { if (/Space|Enter/.test(e.code) && !e.repeat) { e.stopPropagation(); dn(e); } }); b.addEventListener('keyup', up); return b; })); };
  const press = (i, on) => { if (G.on && G.g && G.g.press) G.g.press(i, on); };
  /** a small label that stays over a point in the room */
  const tag = (cls, html, name) => { const b = document.createElement(name ? 'button' : 'div'); if (name) { b.type = 'button'; b.setAttribute('aria-label', name); } b.className = `tag ${cls}`; b.innerHTML = html; area.append(b); return b; };
  const place = (b, p) => { t2.copy(p).project(w.cam); const [W, H] = w.size; b.style.transform = `translate(${((t2.x * .5 + .5) * W).toFixed(1)}px, ${((-t2.y * .5 + .5) * H).toFixed(1)}px) translate(-50%, -100%)`; };
  const mesh = (g, mat, room) => { const m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false; const h = new THREE.Group(); h.add(m); (room ? room.root : w.scene).add(h); return h; };
  const person = (kind, id, p, h, pose) => P[kind].put(id, M.copy(w.mat(p.x, p.y, p.z, h)), pose), who = (i) => [i % 2 ? 'man' : 'woman', 1 + (i * 3) % 11];
  const finish = (value, stars, text, low) => { if (!G.on) return; G.on = false; tray.replaceChildren(); area.replaceChildren(); G.last = { id: G.id, value, stars, text, low: !!low }; X.done(G.last); };
  const burst = (p, n = 24) => { for (let k = 0; k < n; k++) w.puff('confetti', p.x + (Math.random() - .5), p.y, p.z + (Math.random() - .5), (Math.random() - .5) * 4, 1.6 + Math.random() * 2.6, (Math.random() - .5) * 4, ['#E8412F', '#FFB21A', '#1E9E5A', '#2E6FD8', '#FFF4DC'][k % 5]); };
  const room = (id) => w.offices.get(id), inside = (r, x, y, z, o) => w.offices.world(r, x, y, z, o);
  const view = (r, e, l, fov, pe, pl, pf) => (port) => ({ eye: inside(r, ...(port ? pe : e)).clone(), look: inside(r, ...(port ? pl : l)).clone(), fov: port ? pf : fov });
  const All = {};

  /* ---------------------------------------------------------- 7-Eleven, the first: orders go down the slide */
  All['seven-eleven-bengaluru'] = () => {
    const kinds = ['cup', 'crisps', 'bun', 'coffee'], names = ['Cold drink', 'Crisps', 'Bun', 'Coffee'], TIME = 45, line0 = slide.rings[2].x + 1.0, z0 = slide.rings[2].z + 2.1, floor = w.data.office[1]; let sent = 0, served = 0, missed = 0, row = 0, left = TIME; const flying = [], queue = []; const add = () => { const n = queue.length ? queue[queue.length - 1].n + 1 : 0; let want; do want = Math.floor(Math.random() * 4); while (queue.length && queue[queue.length - 1].want === want && Math.random() < .7); const [kind, id] = who(n); queue.push({ n, want, kind, id, x: line0 + 6, mood: 0, tag: tag('tag--ask', ICON[kinds[want]]), done: 0 }); }; for (let i = 0; i < 4; i++) add();
    const mat = slide.mat, geo = kinds.map((k) => X.goods[k].geometry), p = new V(), t = new V();
    pads(kinds.map((k, i) => [k, names[i], ICON[k]]));
    return {
      press(i, on) { if (!on || flying.length > 5) return; const h = mesh(geo[i], mat); h.scale.setScalar(1.3); const c = queue.find((q) => q.n === sent); flying.push({ i, h, c, s: .2, u: 3.4, m: 0, spin: Math.random() * 6 }); sent++; sound.whoosh(.35, .1); while (queue.filter((q) => q.n >= sent).length < 3) add(); },
      step(dt, now) {
        left -= dt; clock.textContent = `${Math.max(0, Math.ceil(left))} s`; num.textContent = `${served} served`;
        for (let k = flying.length - 1; k >= 0; k--) { const f = flying[k]; f.spin += dt * 5; if (f.m === 0) { slide.at(f.s, p, t); f.u += (-t.y * 19 - f.u * .55) * dt + dt * 3; f.s += f.u * dt; f.h.position.copy(p).y += .10; f.h.rotation.set(t.y * .8, Math.atan2(t.x, t.z), Math.sin(f.spin) * .3); if (f.s >= slide.L - .05) { f.m = 1; f.t = 0; f.p0 = f.h.position.clone(); f.dur = .78; f.r = 0; sound.whoosh(.3, .12); } }
          else if (f.m === 1) { f.t += dt / f.dur; const u = clamp(f.t), tx = f.c.x - .28, ty = floor + 1.12; f.h.position.set(mix(f.p0.x, tx, u), mix(f.p0.y, ty, u) + Math.sin(u * Math.PI) * .42, mix(f.p0.z, z0, u)); f.h.rotation.z = -u * 6.28; slide.rings.forEach((r, i) => { if (f.r === i && f.h.position.x > r.x) { f.r++; slide.nudge(i, .22); } }); if (u >= 1) { const ok = f.c.want === f.i; f.c.done = 1; f.c.good = ok; f.c.t = 0; f.c.tag.remove(); if (ok) { served++; row++; left = Math.min(TIME, left + (row % 5 === 0 ? 3 : 0)); sound.ding(row % 3); words(row > 1 && row % 5 === 0 ? `${row} in a row. 3 more seconds.` : 'Thank you!'); for (let q = 0; q < 8; q++) w.puff('petal', tx, ty + .3, z0, (Math.random() - .5) * 3, 1.5 + Math.random(), (Math.random() - .5) * 3, q % 2 ? '#F28A0F' : '#F8B81C'); f.c.has = f.h; flying.splice(k, 1); } else { missed++; row = 0; sound.bump(.3); words(`That one asked for ${names[f.c.want].toLowerCase()}.`); f.m = 2; f.vy = 2.4; } } }
          else { f.vy -= 9 * dt; f.h.position.y += f.vy * dt; f.h.position.z += dt * 1.2; f.h.rotation.x += dt * 9; if (f.h.position.y < floor + .02) { f.h.parent.remove(f.h); flying.splice(k, 1); } } }
        const wait = queue.filter((q) => !q.done); for (let k = queue.length - 1; k >= 0; k--) { const q = queue[k]; if (q.done) { q.t += dt; if (q.t > .55) { q.x += dt * 2.3; q.z = (q.z || 0) + dt * 1.6; } if (q.has) q.has.position.set(q.x - .1, floor + 1.15, z0 + (q.z || 0) + .22); if (q.t > 3) { q.has && q.has.parent.remove(q.has); queue.splice(k, 1); } } else { const j = wait.indexOf(q); q.tx = line0 + j * 1.0; const d = q.tx - q.x; q.x += clamp(d, -dt * 3.4, dt * 3.4); q.walk = Math.abs(d) > .03; place(q.tag, t1.set(q.x, floor + 2.02, z0)); q.tag.classList.toggle('first', q.n === sent); q.tag.hidden = j > 2 || q.n < sent; } }
        if (left <= 0) finish(served, served >= 16 ? 3 : served >= 10 ? 2 : served > 3 ? 1 : 0, `${served} served`);
      },
      folk(now) { for (const q of queue) person(q.kind, q.id, t1.set(q.x, floor, z0 + (q.z || 0)), q.done ? (q.t > .55 ? .95 : -Math.PI / 2) : -Math.PI / 2 + .25, q.done && q.t < .55 ? (q.good ? POSE.cheer(now) : POSE.stand(now)) : q.walk || q.done ? POSE.walk(now * 9 + q.n) : q.n === sent ? POSE.wave(now + q.n) : POSE.stand(now, q.n)); },
      cam(port) { return port ? { eye: slide.local(7.0, -3.0, 3.0), look: slide.local(6.9, 8, .7), fov: 70 } : { eye: slide.local(3.2, -2.4, 3.1), look: slide.local(3.4, 8.2, .75), fov: 60 }; },
      off() { flying.forEach((f) => f.h.parent.remove(f.h)); queue.forEach((q) => { q.tag.remove(); q.has && q.has.parent.remove(q.has); }); },
    };
  };

  /* ---------------------------------------------------------- 7-Eleven, the second: five gears */
  All['seven-eleven-phase-2'] = () => {
    const r = room('seven-eleven-phase-2'), VM = [15, 24, 34, 45, 62], A = [11.5, 8.6, 6.4, 4.9, 3.6], LO = .82, HI = .95; let gear = -1, v = 0, d = 0, t = 0, pre = 3.2, rpm = .2, cut = 0, shake = 0, wh = 0, jump = 0; const base = r.car.position.clone();
    area.innerHTML = `<div class="tach"><svg viewBox="0 0 220 130" aria-hidden="true"><path d="M20 118A90 90 0 0 1 200 118" fill="none" stroke="#ffffff2e" stroke-width="16"/><path class="tach__g" fill="none" stroke="#38E07A" stroke-width="16"/><path class="tach__r" fill="none" stroke="#E8412F" stroke-width="16"/><path class="tach__n" d="M110 118L110 36" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="110" cy="118" r="9" fill="#fff"/></svg><b></b><span></span></div>`;
    const arc = (a, b) => { const q = (u) => [110 - 90 * Math.cos(u * Math.PI), 118 - 90 * Math.sin(u * Math.PI)].map((n) => n.toFixed(1)).join(' '); return `M${q(a)}A90 90 0 0 1 ${q(b)}`; }; $('.tach__g').setAttribute('d', arc(LO, HI)); $('.tach__r').setAttribute('d', arc(HI + .012, 1)); const needle = $('.tach__n'), big = $('.tach b'), small = $('.tach span'); pads([['go', 'Wait', '', 'pad--wide']]); const lab = tray.querySelector('span'), glow0 = r.glow.value.clone();
    return {
      press(i, on) { if (!on) return; if (gear < 0) { if (pre > 0) { jump = 1; words('Wait for green.'); pre = Math.max(pre, 1.1); sound.bump(.2); return; } gear = 0; t = Math.max(0, -pre); sound.whoosh(.8, .3); words(-pre < .3 ? 'Off the line!' : 'Away.'); lab.textContent = 'Shift'; shake = 1; return; }
        if (gear > 3) return; const q = rpm >= LO && rpm <= HI; words(q ? 'Clean shift.' : rpm < LO ? 'Too early.' : 'Too late.'); cut = q ? .10 : .34; gear++; sound.shift(q); shake = q ? .5 : .9; if (q) sound.ding(gear % 3); },
      step(dt) {
        if (gear < 0) { const p0 = Math.ceil(pre); pre -= dt; if (pre > 0) { big.textContent = Math.ceil(pre); if (Math.ceil(pre) !== p0 && !jump) sound.knock(); small.textContent = 'Ready'; } else { if (p0 > 0) { sound.ding(2); lab.textContent = 'Go'; tray.firstChild.classList.add('go-now'); } big.textContent = 'Go'; small.textContent = ''; } rpm = .32 + Math.sin(G.t * 21) * .05; }
        else { tray.firstChild.classList.remove('go-now'); t += dt; cut = Math.max(0, cut - dt); const u = v / VM[gear], tq = u < .25 ? .72 + u : u < .9 ? .97 + .06 * Math.sin((u - .25) * 4.8) : Math.max(.04, 1 - (u - .9) * 9); v += cut ? -1.2 * dt : A[gear] * tq * dt; d += v * dt; rpm += (clamp(v / VM[gear], .12, 1) - rpm) * Math.min(1, dt * 14); big.textContent = Math.round(v * 3.6); small.textContent = `km/h, gear ${gear + 1}`; clock.textContent = `${t.toFixed(2)} s`; if (Math.random() < dt * (gear === 0 ? 40 : 6)) { r.root.updateMatrixWorld(); t1.set(-.5 + Math.random(), .15, -1.3).applyMatrix4(r.car.matrixWorld); w.puff('smoke', t1.x, t1.y, t1.z, (Math.random() - .5) * 2, .5, (Math.random() - .5) * 2); } }
        num.textContent = `${Math.min(402, Math.round(d))} of 402 m`; needle.setAttribute('transform', `rotate(${(rpm - .5) * 180} 110 118)`); shake *= Math.exp(-dt * 4); wh += v * dt / .3; r.wheels.forEach((h) => { h.rotation.x = wh; }); const j = CALM ? 0 : 1; r.car.position.y = base.y + j * Math.sin(G.t * 47) * (.003 + rpm * .006); r.car.rotation.x = -(cut ? -.012 : .02 * clamp(shake + (gear >= 0 ? .4 : 0))) * j; const k = d / 402; r.glow.value.copy(glow0).multiplyScalar(1 - .45 * sm(k * 3)).add(t1.set(.5, .10, .06).multiplyScalar(sm(k * 1.4) * (.7 + .3 * Math.sin(d * .5) * j)));
        sound.engine(gear < 0 ? 4 : 5 + rpm * 16, gear < 0 ? .3 : 1, 0, 0); if (d >= 402) { sound.silence(); burst(inside(r, -.2, 2.4, -3.6), 40); finish(+t.toFixed(2), t < 11.75 ? 3 : t < 12.8 ? 2 : 1, `${t.toFixed(2)} seconds`, true); }
      },
      folk(now) { [[-3.0, -6.0], [-1.9, -6.4], [2.2, -6.5]].forEach(([x, z], i) => { const [k, id] = who(i + 4); inside(r, x, .12, z, t1); person(k, id, t1, r.turn + (x < 0 ? .4 : -.4), gear >= 0 && d > 250 ? POSE.cheer(now + i) : POSE.stand(now, i)); }); },
      cam(port) { const k = clamp(d / 402), s = port ? 1 : 0; return { eye: inside(r, mix(2.3, 1.2, k) - s * .6, mix(1.35, .95, k) + s * 1.0, mix(.8, -.2, k) + s * 1.7).clone(), look: inside(r, -.35, (port ? .95 : 1.1), -4.8).clone(), fov: mix(port ? 62 : 52, port ? 70 : 63, k) }; },
      off() { r.glow.value.copy(glow0); r.car.position.copy(base); r.car.rotation.x = 0; sound.silence(); },
    };
  };

  /* ---------------------------------------------------------- IFF: the blend */
  All['iff-hyderabad'] = () => {
    const r = room('iff-hyderabad'), notes = [['Citrus', '#F4C21C'], ['Jasmine', '#F29AB8'], ['Sandalwood', '#B5662E']], ROUNDS = 3, glow0 = r.glow.value.clone(), mats = [], layer = notes.map(([, c]) => { const g = paint(new THREE.CylinderGeometry(.53, .53, 1, 34).translate(0, .5, 0), c, 7, .18), m = roomMat(r.glow); mats.push(m); const h = mesh(g, m, r); return h; }), stream = notes.map(([, c]) => { const h = mesh(paint(new THREE.CylinderGeometry(.028, .028, 1, 10).translate(0, .5, 0), c, 7, .3), mats[0], r); h.visible = false; return h; });
    let round = 0, want = [], have = [0, 0, 0], hold = -1, sum = 0, show = 0, settle = 0; const FY = .57, STEP = .14, FX = -.15, FZ = -3.1, card = tag('tag--recipe', ''); card.classList.add('still');
    const next = () => { have = [0, 0, 0]; const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 3); want = shuffle([a, b, 9 - a - b > 5 ? 5 : 9 - a - b]).map((n) => Math.max(1, n)); card.innerHTML = `<strong>Recipe ${round + 1} of ${ROUNDS}</strong>` + want.map((n, i) => `<p style="--c:${notes[i][1]}"><i></i>${notes[i][0]}<b>${n}</b></p>`).join(''); show = 0; hold = -1; words(round ? 'Another one.' : 'Hold a note to pour it.'); }; pads([...notes.map(([n, c], i) => [i, n, `<i class="dot" style="background:${c}"></i>`, 'pad--hold']), ['mix', 'Mix it', '', 'pad--go']]); next();
    const error = () => want.reduce((s, n, i) => s + Math.abs(n - have[i]), 0);
    return {
      press(i, on) { if (show) return; if (i < 3) { hold = on ? i : hold === i ? -1 : hold; if (on) sound.splash(); return; } if (!on) return; if (have.reduce((a, b) => a + b, 0) < 1) return words('Pour something first.'); hold = -1; const pc = Math.max(0, Math.round(100 - error() * 9)); sum += pc; show = .001; words(`${pc}% match.${pc >= 92 ? ' Lovely.' : ''}`); sound.ding(pc > 90 ? 2 : pc > 70 ? 1 : 0); const c = want.indexOf(Math.max(...want)), p = inside(r, FX, 2.7, FZ); for (let k = 0; k < 26; k++) w.puff('petal', p.x, p.y, p.z, (Math.random() - .5) * 3, 1 + Math.random() * 2, (Math.random() - .5) * 3, notes[k % 3][1]); void c; },
      step(dt) {
        num.textContent = `Round ${Math.min(ROUNDS, round + 1)} of ${ROUNDS}`; clock.textContent = round ? `${Math.round(sum / round)}%` : ''; if (hold >= 0 && !show) { const tot = have.reduce((a, b) => a + b, 0); if (tot < 9.9) have[hold] = Math.min(have[hold] + dt * 2.6, have[hold] + 9.9 - tot); }
        if (show) { show += dt; if (show > 2.1) { round++; if (round >= ROUNDS) return finish(Math.round(sum / ROUNDS), sum / ROUNDS >= 92 ? 3 : sum / ROUNDS >= 78 ? 2 : 1, `${Math.round(sum / ROUNDS)}% match`); next(); } }
        let y = FY; const swirl = show ? sm(show / 1.2) : 0; have.forEach((n, i) => { const h = Math.max(.0001, n * STEP); layer[i].position.set(FX, y, FZ); layer[i].scale.set(1, h, 1); layer[i].visible = n > .02; layer[i].rotation.y += dt * swirl * 9; y += h; stream[i].visible = hold === i && !show; if (stream[i].visible) { stream[i].position.set(FX, y, FZ); stream[i].scale.y = Math.max(.01, FY + 2.25 - y); } }); settle += dt;
        const tot = have.reduce((a, b) => a + b, 0) || 1, col = have.reduce((o, n, i) => o.add(new V(...new THREE.Color(notes[i][1]).toArray()).multiplyScalar(n / tot)), new V()); r.glow.value.copy(glow0).lerp(t1.copy(glow0).multiply(col).multiplyScalar(1.9), .42 * swirl + (have.some((n) => n > .1) ? .16 : 0));
      },
      folk(now) { [[-2.3, -5.0], [1.2, -5.4], [3.0, -5.9]].forEach(([x, z], i) => { const [k, id] = who(i + 7); inside(r, x, .12, z, t1); const p = inside(r, FX, 0, FZ, t2); person(k, id, t1, Math.atan2(p.x - t1.x, p.z - t1.z), show && show < 1.6 ? POSE.cheer(now + i) : POSE.stand(now, i)); }); },
      cam: view(r, [.95, 1.75, 1.1], [.35, 1.42, -4], 54, [-.15, 2.0, 1.9], [-.15, 1.25, -4], 60),
      off() { [...layer, ...stream].forEach((h) => h.parent.remove(h)); card.remove(); r.glow.value.copy(glow0); },
    };
  };

  /* ---------------------------------------------------------- LinkedIn: connect */
  All['linkedin-bengaluru'] = () => {
    const r = room('linkedin-bengaluru'), likes = ['music', 'cricket', 'plants', 'books'], deck = shuffle([...likes, ...likes]), spot = [[-3.7, -1.0], [-3.1, -4.9], [-1.5, -5.4], [-.3, -.55], [.3, -5.5], [2.1, -5.1], [2.7, -.8], [2.75, -3.1]]; let t = 0, tries = 0, found = 0, look = 0, open = [], shut = 0; const lines = [];
    const ppl = spot.map(([x, z], i) => { const [kind, id] = who(i), p = inside(r, x, .12, z).clone(), o = { i, kind, id, p, like: deck[i], face: r.turn, up: true, done: 0 }; o.b = tag('tag--who up', ICON[deck[i]], `Person ${i + 1}`); o.b.addEventListener('click', () => choose(o)); return o; }); tray.replaceChildren(); const turn = (o, up) => { o.up = up; o.b.classList.toggle('up', up); o.b.innerHTML = up ? ICON[o.like] : '<b>?</b>'; o.b.setAttribute('aria-label', up ? `Person ${o.i + 1} likes ${o.like}` : `Person ${o.i + 1}`); };
    const choose = (o) => { if (look < 3.4 || shut || o.up || !G.on) return; sound.start(); turn(o, true); sound.pop(); open.push(o); if (open.length < 2) return; tries++; const [a, b] = open; open = []; if (a.like === b.like) { found++; a.done = b.done = .001; a.b.classList.add('ok'); b.b.classList.add('ok'); a.mate = b; b.mate = a; sound.ding(found % 3); words(`They both like ${a.like}.`); const m = a.p.clone().lerp(b.p, .5); m.y = 3.1; const c = new THREE.QuadraticBezierCurve3(a.p.clone().setY(1.9), m, b.p.clone().setY(1.9)), g = paint(new THREE.TubeGeometry(c, 30, .028, 7), ['#FFB21A', '#35A0F0', '#E8412F', '#38C07A'][found % 4], 7, .8), h = mesh(g, slide.mat); lines.push(h); for (let k = 0; k < 14; k++) w.puff('petal', m.x, m.y - .4, m.z, (Math.random() - .5) * 3, .8 + Math.random() * 1.4, (Math.random() - .5) * 3, k % 2 ? '#F28A0F' : '#F8B81C'); } else { shut = .9; a.no = b.no = 1; sound.knock(); words('Not those two.'); } };
    words('Look around the room.');
    return {
      press(i, on) { if (on && ppl[i]) choose(ppl[i]); }, keys: 8,
      step(dt) { look += dt; if (look >= 3.4 && look - dt < 3.4) { ppl.forEach((o) => turn(o, false)); words('Who shares an interest?'); sound.whoosh(.4, .1); } if (look > 3.4 && found < 4) t += dt; if (shut) { shut = Math.max(0, shut - dt); if (!shut) ppl.forEach((o) => { if (o.no) { o.no = 0; turn(o, false); } }); } ppl.forEach((o) => { if (o.done) o.done += dt; place(o.b, t1.copy(o.p).setY(2.12)); }); num.textContent = `${found} of 4 connected`; clock.textContent = `${t.toFixed(0)} s`; if (found === 4) { look += 0; shut = 0; (this.end = (this.end || 0) + dt); if (this.end > 1.6) { const s = +(t + Math.max(0, tries - 4)).toFixed(1); burst(inside(r, 0, 2.6, -3), 40); finish(s, tries <= 6 ? 3 : tries <= 9 ? 2 : 1, `${tries} tries, ${t.toFixed(0)} seconds`, true); } } },
      folk(now) { for (const o of ppl) { const m = o.mate, a = m ? Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z) : r.turn; o.face += Math.atan2(Math.sin(a - o.face), Math.cos(a - o.face)) * .12; person(o.kind, o.id, o.p, o.face, o.done && o.done < 1.2 ? POSE.cheer(now + o.i) : o.done ? POSE.wave(now + o.i) : POSE.stand(now, o.i)); } },
      cam: view(r, [0, 2.75, 3.3], [0, 1.15, -4], 56, [0, 2.7, 8.2], [0, 1.2, -4], 62),
      off() { lines.forEach((h) => { h.parent.remove(h); h.children[0].geometry.dispose(); }); ppl.forEach((o) => o.b.remove()); },
    };
  };

  /* ---------------------------------------------------------- TDCX: every call, in time */
  All['tdcx-hyderabad'] = () => {
    const r = room('tdcx-hyderabad'), BEAT = .52, LEAD = 1.7, tune = [0, 1, 2, 1, 0, 2, 1, 1, 0, 0, 2, 1, 2, 0, 1, 2, 0, 1, 0, 2, 1, 2, 1, 0, 2, 2, 1, 0, 1, 2, 0, 1, 2, 1, 0, 0, 1, 2, 2, 1], half = new Set([7, 11, 19, 23, 27, 31, 35, 37]); let b = 0; const notes = tune.map((lane, i) => { const t = 2.4 + b * BEAT; b += half.has(i) ? .5 : 1; return { lane, t, hit: 0, n: i }; }), END = notes[notes.length - 1].t + 1.6; let hits = 0, row = 0, best = 0;
    area.innerHTML = '<div class="lanes"><div></div><div></div><div></div></div>'; const lanes = [...area.querySelectorAll('.lanes div')]; pads([['1', 'Billing', ICON.call, 'pad--ring a'], ['2', 'Travel', ICON.call, 'pad--ring b'], ['3', 'Orders', ICON.call, 'pad--ring c']]); r.done.value = 0; const happy = [0, 0, 0]; words('Get ready.'); if (tray.parentNode) el.classList.add('gm--beat');
    return {
      press(i, on) { if (!on || i > 2) return; const n = notes.find((q) => !q.hit && q.lane === i && Math.abs(q.t - G.t) < .2); if (!n) { row = 0; sound.knock(); return; } const d = Math.abs(n.t - G.t); n.hit = d < .085 ? 2 : 1; hits++; row++; best = Math.max(best, row); happy[i] = .5; sound.note(n.n); if (n.b) { n.b.classList.add('got'); const e = n.b; setTimeout(() => e.remove(), 200); n.b = null; } words(d < .085 ? (row > 5 && row % 6 === 0 ? `${row} in a row!` : 'Right on time.') : 'Answered.'); },
      step(dt) { const H = lanes[0].clientHeight || 300; for (const n of notes) { const k = 1 - (n.t - G.t) / LEAD; if (k > 0 && k < 1.2 && !n.hit) { if (!n.b) { n.b = document.createElement('i'); n.b.className = 'ball'; lanes[n.lane].append(n.b); } n.b.style.transform = `translate(-50%, ${(k * H).toFixed(1)}px) translateY(-50%)`; } if (!n.hit && G.t - n.t > .2) { n.hit = -1; row = 0; if (n.b) { n.b.remove(); n.b = null; } } } const want = hits / notes.length * 1.06; r.done.value += (want - r.done.value) * Math.min(1, dt * 5); happy.forEach((h, i) => { happy[i] = Math.max(0, h - dt); }); num.textContent = `${hits} answered`; clock.textContent = row > 2 ? `${row} in a row` : ''; const q = hits / notes.length; if (G.t > END) { el.classList.remove('gm--beat'); burst(inside(r, -3, 2.6, -4), 40); finish(Math.round(q * 100), q >= .9 ? 3 : q >= .7 ? 2 : 1, `${Math.round(q * 100)}% of calls answered`); } },
      folk(now) { [[-1.3, -4.6], [.1, -5.0], [1.5, -4.6]].forEach(([x, z], i) => { const [k, id] = who(i + 2); inside(r, x, .12, z, t1); person(k, id, t1, r.turn - .15 * (i - 1), happy[i] ? POSE.cheer(now) : POSE.stand(now, i)); }); },
      cam: view(r, [1.7, 1.95, 1.9], [-1.0, 1.75, -4.4], 60, [.6, 2.6, 4.2], [-.8, .9, -4.4], 66),
      off() { el.classList.remove('gm--beat'); r.done.value = 1.1; },
    };
  };

  Object.assign(G, {
    ready: (id) => id === 'seven-eleven-bengaluru' || !!room(id)?.ready,
    start(id) { G.stop(); G.id = id; el.dataset.game = id; G.t = 0; area.replaceChildren(); $('.gm__n').textContent = GAMES[id].name; line.textContent = GAMES[id].how; num.textContent = clock.textContent = ''; G.on = true; G.g = All[id](); },
    stop() { if (G.g) { G.g.off(); G.g = null; } G.on = false; tray.replaceChildren(); area.replaceChildren(); },
    press, step(dt, now) { if (!G.g) return; if (G.on) { G.t += dt; G.g.step(dt, now); } }, folk(now) { if (G.g) G.g.folk(now); }, cam: (port) => G.g.cam(port),
  });
  return G;
}

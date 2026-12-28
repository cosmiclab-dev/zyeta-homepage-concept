// The ride. Scroll (or the handlebars) moves the auto along the road; near a stop the camera swings round to face it.
import { Vector3 } from 'three';
import { createWorld, STOPS, LEN } from './world.js';
import { $, $$, MOTION, lenis } from '../js/site.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const root = document.documentElement, ride = $('#ride'), stops = $$('.stop'), cv = $('#gl');
const PARK = [14.5, 40.5, 91.5, 137.5, 197, 233.5, 281.5, 327.5];
// where the camera stands at each stop: [along, across, up] for the eye and for what it looks at
const SHOT = [{ e: [5.6, -4.3, 1.8], t: [24, -4.4, 3.5], f: 44 }, { e: [48.5, 9.6, 5.8], t: [46, -9, 5.7], f: 50 }, { e: [94.5, -9.6, 5.8], t: [97, 9, 5.7], f: 50 }, { e: [145.5, 9.4, 5.8], t: [143, -9, 5.7], f: 50 }, { e: [188, 1.2, 1.5], t: [207, -.6, 4.7], f: 50 }, { e: [236.5, -9.6, 5.8], t: [239, 9, 5.7], f: 50 }, { e: [289.5, 9.6, 5.8], t: [287, -9, 5.7], f: 50 }, { e: [325.5, -7.4, 5.6], t: [331, 12, 3.0], f: 48 }];
function webgl() { try { const g = document.createElement('canvas').getContext('webgl2'); return !!g; } catch { return false; } }

async function start() {
  const low = matchMedia('(pointer: coarse)').matches || innerWidth < 800;
  await Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('600 40px "Anek Telugu"', 'హై')]).catch(() => {});
  const w = await createWorld(cv, { base: 'assets/', low });
  root.classList.add('live'); w.resize(); let vh = 1, vw = 1, map = [], port = false;
  const measure = () => { vw = innerWidth; vh = cv.clientHeight; port = vw / vh < .86; const top = ride.getBoundingClientRect().top + scrollY; map = stops.map((x) => ({ a: top + x.offsetTop, b: top + x.offsetTop + x.offsetHeight - vh })); w.resize(); };
  measure(); addEventListener('resize', measure); addEventListener('load', measure);
  const sOf = (y) => { for (let i = 0; i < map.length; i++) { if (y < map[i].a) { const p = map[i - 1]; return p ? mix(PARK[i - 1], PARK[i], (y - p.b) / (map[i].a - p.b)) : PARK[0]; } if (y <= map[i].b) return PARK[i]; } return PARK[7]; };
  const yOf = (s) => { let i = PARK.findIndex((p) => Math.abs(p - s) < 2.5); if (i >= 0) return map[i].a + 2; i = PARK.findIndex((p) => p > s); return i < 1 ? (i ? map[7].a : 0) : mix(map[i - 1].b, map[i].a, (s - PARK[i - 1]) / (PARK[i] - PARK[i - 1])); };
  let s = sOf(scrollY), l = -2.2, sp = 0, ps = s, psp = 0, st = 0, h = w.at(s).h, w8 = 0, drive = false, px = 0, py = 0, tx = 0, ty = 0, now = 0, last = 0, ft = 16, frames = 0, shown = -1, seen = true, lastMin = -1; const key = {};
  const eC = new Vector3(), tC = new Vector3(), e2 = new Vector3(), t2 = new Vector3();
  const clock = $('.meter__t'), where = $('.meter__p'), names = stops.map((x, i) => (i ? x.dataset.place : 'Scroll to ride'));
  if (s < 172) { const early = () => { if (!w.hasB && !w.asked) { w.asked = 1; w.loadB(); } }; setTimeout(early, 1500); } else { w.asked = 1; w.loadB(); }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = e.clientX / vw - .5; ty = e.clientY / vh - .5; } });
  new IntersectionObserver((x) => { seen = x[0].isIntersecting; }).observe($('.stage'));

  /* handlebars */
  const bGo = $('.dr__go'), bBr = $('.dr__br'), bDrive = $('.ui__d'), hint = $('.dr__h');
  const hold = (b, k) => { const on = (e) => { e.preventDefault(); key[k] = 1; b.classList.add('is-down'); }, off = () => { key[k] = 0; b.classList.remove('is-down'); }; b.addEventListener('pointerdown', on); ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => b.addEventListener(n, off)); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
  hold(bGo, 'up'); hold(bBr, 'down');
  const setDrive = (o) => { if (o === drive) return; drive = o; root.classList.toggle('driving', o); bDrive.setAttribute('aria-pressed', o); bDrive.innerHTML = o ? 'Scroll<span> instead</span>' : 'Drive<span> it yourself</span>'; Object.keys(key).forEach((k) => { key[k] = 0; }); if (o) { lenis && lenis.stop(); sp = 0; hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Hold Go. Slide a finger to steer.' : 'Arrow keys to drive and steer. H to honk.'; } else { const y = yOf(s); lenis && (lenis.start(), lenis.scrollTo(y, { immediate: true, force: true })); scrollTo(0, y); engine(0); } };
  bDrive.addEventListener('click', () => { if (!drive && scrollY > map[7].b + 4) scrollTo(0, map[7].a); setDrive(!drive); });
  const K = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }, busy = () => $('dialog[open]') || !$('#menu').hidden;
  addEventListener('keydown', (e) => { if (busy() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyH' && seen) honk(); if (!drive) return; if (e.code === 'Escape') setDrive(false); if (K[e.code]) { key[K[e.code]] = 1; e.preventDefault(); } }); addEventListener('keyup', (e) => { if (K[e.code]) key[K[e.code]] = 0; }); addEventListener('blur', () => Object.keys(key).forEach((k) => { key[k] = 0; }));
  let tid = null, x0 = 0; addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; if (drive && !t.target.closest('button, a')) { tid = t.identifier; x0 = t.clientX; } }, { passive: true }); addEventListener('touchmove', (e) => { if (!drive) return; if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === tid) key.x = clamp((t.clientX - x0) / 70, -1, 1); }, { passive: false }); addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === tid) { tid = null; key.x = 0; } });
  addEventListener('wheel', (e) => { if (drive && !busy()) e.preventDefault(); }, { passive: false });

  /* sound: only ever after you ask for it */
  let ac, eng; const audio = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
  const beep = (t, d) => { [415, 523].forEach((f) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .012); g.gain.setValueAtTime(.045, t + d); g.gain.linearRampToValueAtTime(0, t + d + .04); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .06); }); };
  const honk = () => { try { audio(); beep(ac.currentTime + .01, .09); beep(ac.currentTime + .17, .2); } catch { /* no sound here */ } w.honk(now); };
  const engine = (v) => { if (!v) { if (eng) { eng.g.gain.setTargetAtTime(0, ac.currentTime, .12); } return; } if (!ac) return; if (!eng) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0; o.connect(f).connect(g).connect(ac.destination); o.start(); eng = { o, g }; } eng.o.frequency.setTargetAtTime(26 + v * 3.4, ac.currentTime, .1); eng.g.gain.setTargetAtTime(.05, ac.currentTime, .2); };
  $('.ui__h').addEventListener('click', honk);

  /* the route board and #stop links: the auto takes you there */
  const goto = (i) => { const y = map[i].a + 2, far = Math.abs(sOf(scrollY) - PARK[i]); setDrive(false); const d = clamp(1.6 + far / 45, 1.6, 6.5); if (lenis) lenis.scrollTo(y, { duration: d, easing: (t) => sm(t), force: true }); else { const y0 = scrollY, t0 = performance.now(); let stop = 0; const x = () => { stop = 1; }; addEventListener('touchstart', x, { once: true, passive: true }); addEventListener('wheel', x, { once: true, passive: true }); const f = (t) => { const k = clamp((t - t0) / d / 1000); scrollTo(0, mix(y0, y, sm(k))); if (k < 1 && !stop) requestAnimationFrame(f); }; requestAnimationFrame(f); } };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href*="#stop-"]'); if (!a) return; const i = stops.findIndex((x) => '#' + x.id === a.hash); if (i < 0) return; e.preventDefault(); if (!$('#menu').hidden) $('.nav__m').click(); goto(i); });
  if (location.hash.startsWith('#stop-')) { const i = stops.findIndex((x) => '#' + x.id === location.hash); if (i > 0) { scrollTo(0, map[i].a + 2); s = ps = PARK[i]; } }

  function frame(t) {
    requestAnimationFrame(frame); const raw = t - last; last = t; if (!seen || document.hidden || busy() === undefined) return; const dt = Math.min(.05, raw / 1000 || .016); now += dt;
    if (drive) { const up = key.up ? 1 : 0, dn = key.down ? 1 : 0; const next = PARK.find((p) => Math.abs(p - s) < 9), near = next !== undefined && !up ? 1 : 0; sp += (up * 11 - dn * 20 - sp * (.34 + near * .9)) * dt; sp = clamp(sp, dn && sp < .3 ? -3 : 0, 19); s = clamp(s + sp * dt, 1, 340); if (s >= 339.9) sp = 0; const x = (key.x || 0) + (key.right ? 1 : 0) - (key.left ? 1 : 0); st += (x - st) * Math.min(1, dt * 7); l = clamp(l + st * dt * Math.min(5, Math.abs(sp)), -3.5, 3.5); scrollTo(0, yOf(s)); engine(ac ? Math.abs(sp) + 2 : 0); if (!hint.dataset.done && s > 26) { hint.dataset.done = 1; hint.textContent = 'Let go near a stop to pull over.'; } }
    else { const g = sOf(scrollY), k = 1 - Math.exp(-dt * 4.2); let d = (g - s) * k; const cap = Math.max(34, Math.abs(g - s) * 1.6) * dt; d = clamp(d, -cap, cap); s += d; sp += (d / dt - sp) * Math.min(1, dt * 9); l += (-2.2 - l) * Math.min(1, dt * 2); st += (0 - st) * Math.min(1, dt * 5); }
    const a = w.at(s), a2 = w.at(s + 3); let turn = a2.h - a.h; const yaw = a.h - st * .34 * Math.min(1, Math.abs(sp) / 5); h += (yaw - h) * Math.min(1, dt * 9); const acc = (sp - psp) / dt; psp = sp;
    /* chase camera, blended into the nearest stop's own camera */
    let i = 0, b = 0; PARK.forEach((p, n) => { const d = s - p, v = sm(d < 0 ? 1 + d / 19 : 1 - d / 13); if (v > b) { b = v; i = n; } }); if (drive) { const slow = sm(1 - (Math.abs(sp) - 2) / 5); w8 += ((key.up ? 0 : b * slow) - w8) * Math.min(1, dt * 1.8); b = Math.min(b, w8); } else w8 = b;
    const fast = clamp(Math.abs(sp) / 30), q = SHOT[i]; px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
    w.P(s - 7.6 - fast * 1.5, l * .55 + 1.3 + px * 1.2, 3.7 - py * .8, eC); w.P(s + 9, l * .3 + px * 2, 1.9, tC); const [e, g] = [q.e, q.t]; w.P(e[0] + px * 1.4, e[1], e[2] - py * .9, e2); w.P(g[0], g[1], g[2], t2); if (port && !i) w.P(24, -2.2, 3.5, t2);
    eC.lerp(e2, b); tC.lerp(t2, b); const ox = port ? 0 : mix(0, i === 0 ? .1 : .17, b), oy = port ? mix(0, i === 0 ? .06 : -.17, b) : mix(0, i && i !== 4 ? .03 : 0, b);
    const m = w.render({ s, l, h, dist: s - ps, steer: clamp(turn * 1.5 - st * .3, -.5, .5), speed: sp, acc: clamp(acc, -9, 9), eyeW: eC, tgtW: tC, eye: [0, 0, 0], tgt: [0, 0, 1], fov: mix(52 + fast * 12, q.f, b), port: mix(1.18, i === 0 || i === 4 ? 1.35 : 1.66, b), ox, oy, es: s }, now, dt); ps = s;
    if (m !== lastMin) { lastMin = m; clock.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }
    const n = b > .62 ? i : -1; if (n !== shown) { stops.forEach((x, k) => x.classList.toggle('on', k === n)); shown = n; where.textContent = n < 0 ? (s < 172 ? 'Bengaluru' : s < 222 ? 'On the highway' : 'Hyderabad') : names[n]; }
    /* keep it smooth: drop the resolution before dropping frames */
    if (raw < 200) ft += (raw - ft) * .05; if (++frames % 70 === 0) { if (ft > 24) w.quality(w.dpr * .84); else if (ft < 14 && w.dpr < 1.5) w.quality(w.dpr * 1.08); }
    if (frames === 2) root.classList.add('ready');
  }
  requestAnimationFrame(frame); window.__ride = { get s() { return s; }, get drive() { return drive; }, get blend() { return w8; }, w, PARK, goto };
}

/* get off at a stop: the project opens over the street */
const sheet = $('#sheet'), body = $('.sheet__b', sheet); let from = null;
const close = () => { if (sheet.open) sheet.close(); };
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[data-off]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); from = a;
  try { const r = await fetch(a.getAttribute('href')); if (!r.ok) throw 0; const d = new DOMParser().parseFromString(await r.text(), 'text/html'), p = d.querySelector('.pj'); p.querySelectorAll('[src],[srcset],[href]').forEach((x) => ['src', 'srcset', 'href'].forEach((k) => { const v = x.getAttribute(k); if (v) x.setAttribute(k, v.replace(/(^|, )\.\.\//g, '$1')); })); body.replaceChildren(p); const t = p.querySelector('h1'); const h = document.createElement('h2'); h.className = t.className; h.id = 'sheet-t'; h.textContent = t.textContent; t.replaceWith(h); lenis && lenis.stop(); root.classList.add('sheeted'); sheet.showModal(); sheet.scrollTop = 0; } catch { location.href = a.href; }
});
sheet.addEventListener('close', () => { root.classList.remove('sheeted'); lenis && !root.classList.contains('driving') && lenis.start(); body.replaceChildren(); from && from.focus({ preventScroll: true }); });
$$('.sheet__x', sheet).forEach((b) => b.addEventListener('click', close)); sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

if (MOTION && webgl()) start().catch((e) => { console.warn(e); root.classList.remove('live', 'motion3'); }); else root.classList.remove('motion3');

// Home: directs the film. Scroll position in, one camera and one line out.
import { createFloor } from './floor.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const MOTION = root.classList.contains('motion'), FINE = matchMedia('(hover: hover) and (pointer: fine)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, io = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), seg = (v, a, b) => clamp((v - a) / (b - a));
const film = $('#film'), pin = $('.film__s'), cv = $('#gl'), grip = $('.grip input'), hero = $('.hero'), handle = $('.grip__h'), li = $$('.steps li'), cut = $('.cut'), cutI = $('.cut__i'), steps = $('.steps');

// px py pz  tx ty tz  fov | assembly day night plan cutaway exposure
const K = {
  hero: [-6.7, 1.62, 3.7, 4.2, 1.42, -3.5, 60, 1.1, 1, 0, 0, 0, .66],
  s: [
    [-11, 1.6, 2.4, 3, 1.75, -2.6, 62, 0, 0, 0, 0, 0, 1.75],
    [0, 27, 10.5, 0, 0, .4, 42, 0, .25, 0, 1.05, 1, 1.3],
    [-15.5, 15, 19, 0, .3, -.2, 44, .235, .7, 0, 1.12, 1, .86],
    [-21, 10.5, 15, .4, 1.2, -.3, 44, .42, 1, 0, 1.7, 1, .7],
    [-7, 14, 23, .2, .8, -.4, 44, .715, 1, 0, 1.7, 1, .7],
    [13.5, 14.5, 19, 0, .2, -.8, 44, 1.1, 1, 0, 1.7, 1, .7],
    [-6.7, 1.62, 3.7, 4.2, 1.42, -3.5, 60, 1.1, 1, 1, 1.7, 0, 1.65],
    [-5.0, 1.55, .9, -9.0, 1.12, -4.6, 60, 1.1, 1, 1, 1.7, 0, 2.9],
  ],
};
let vh = 1, vw = 1, desk = true, y0 = 0, lh = 1, end = 0, floor = null, hx = 42, hxs = 100, look = 0, looks = 0, sm = null, slow = 0, last = 0;
function measure() { vh = innerHeight; vw = innerWidth; desk = vw >= 900 || (vw >= 560 && vw > vh * 1.3); const t = film.offsetTop; y0 = t + li[0].offsetTop + li[0].parentElement.offsetTop + li[0].offsetHeight / 2 - vh / 2; lh = li[0].offsetHeight; end = t + film.offsetHeight - vh; floor && floor.resize(); }

const st = { asm: 0, x: 0 };
function direct(y) {
  const rest = desk ? .34 : 0, foot = desk ? 0 : .39; let a, b, k, x, yb = 0, line = 1, sx = 0, sy = 0, port = 1.28;
  if (y < y0) {
    // the line sweeps right (all drawing), time runs backwards inside the drawing, then it sweeps back on an empty floor
    const p = y / y0, out = io(seg(p, .06, .46)), back = io(seg(p, .62, .97)); k = io(seg(p, .30, .74)); a = K.hero; b = K.s[0]; x = p < .54 ? mix(hxs / 100, 1, out) : mix(1, rest, back); yb = foot * back; line = desk ? mix(1, 0, seg(p, .7, .95)) : 1; sx = desk ? .17 * back : 0; sy = -yb / 2;
  } else {
    const u = (y - y0) / lh, i = clamp(Math.floor(u), 0, 6), f = u - i; a = K.s[i]; b = K.s[i + 1]; k = io(seg(f, .14, .86)); x = rest; yb = foot; line = 0; sx = desk ? .17 : 0; sy = -yb / 2;
    if (i === 0 || i === 5) { const o = io(seg(f, .10, .42)), c = io(seg(f, .56, .9)); x = f < .5 ? mix(rest, 1, o) : mix(1, rest, c); k = io(seg(f, .3, .66)); line = desk ? Math.max(seg(f, .1, .25) * (1 - seg(f, .74, .9))) : 1; }
    if (u > 7) { k = 1; const o = io(seg((y - y0 - 7 * lh) / Math.max(1, end - y0 - 7 * lh), .1, .95)); x = mix(rest, 1, o); line = o; yb = foot * (1 - o); sy = -yb / 2; sx = desk ? .17 * (1 - o) : 0; }
  }
  const v = a.map((n, q) => mix(n, b[q], k)); const sw = x > .985;
  if (a[11] !== b[11]) { v[11] = k > (b[11] ? .1 : .885) ? b[11] : a[11]; }
  if (a[9] !== b[9]) v[9] = b[9] > a[9] ? io(seg((y - y0) / lh - 5, .62, .98)) : v[9];
  if (y >= y0 && b === K.s[1]) v[10] = 1.05 * seg((y - y0) / lh, .62, 1.08); if (y >= y0 && a === K.s[1]) v[10] = mix(1.05, 1.5, seg((y - y0) / lh - 1, .1, .8));
  const yaw = looks * (v[1] < 3 ? .16 : .3), dx = v[3] - v[0], dz = v[5] - v[2], c = Math.cos(yaw), s = Math.sin(yaw); let P = [v[0], v[1], v[2]], T = [v[0] + dx * c - dz * s, v[4], v[2] + dx * s + dz * c];
  if (v[1] >= 3) { P = [v[3] - (dx * c - dz * s), v[1], v[5] - (dx * s + dz * c)]; T = [v[3], v[4], v[5]]; }
  return { px: P[0], py: P[1], pz: P[2], tx: T[0], ty: T[1], tz: T[2], fov: v[6], asm: v[7], day: v[8], night: v[9], plan: v[10], cut: v[11], expo: v[12], haze: v[11] > .5 ? 1 : 0, lid: 3.42 - 1.0 * io(seg((y - y0) / lh, 4.25, 4.75)), line, x, yb, sx, sy, port: v[11] > .5 ? 1.75 : port, sw };
}

function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; const y = scrollY; sm = sm === null || Math.abs(y - sm) > vh * 2 ? y : mix(sm, y, FINE ? 1 : 1 - Math.exp(-dt * 14));
  hxs += (hx - hxs) * (1 - Math.exp(-dt * 7)); looks += (look - looks) * (1 - Math.exp(-dt * 4));
  if (sm < end + vh) {
    const s = direct(clamp(sm, 0, end)); film.style.setProperty('--x', `${s.x * 100}%`); steps.style.opacity = desk ? 1 - seg(s.x, .38, .56) : 1; film.classList.toggle('no-line', s.x < .004); const h = 1 - seg(sm, vh * .02, vh * .22); handle.style.opacity = h; hero.style.transform = `translateY(${-Math.max(0, sm) * .9}px)`; hero.style.opacity = 1 - seg(sm, vh * .22, vh * .42); film.classList.toggle('is-off', h < .5);
    const u = Math.round((sm - y0) / lh); li.forEach((l, i) => l.classList.toggle('is-on', i === u && sm > y0 - vh * (desk ? .35 : .05) && sm < y0 + 7.35 * lh));
    if (floor) { const t = performance.now(); floor.render(s, now / 1000); // if a phone or old laptop struggles, trade pixels for smoothness
      slow = mix(slow, dt, .06); if (slow > .030 && floor.dpr > 1) { floor.quality(floor.dpr * .8); slow = .016; } void t; }
  }
  if (cut) { const r = cut.getBoundingClientRect(), q = clamp(-r.top / (vh * 1.05) + .06); cutI.style.setProperty('--x', `${(1 - io(q)) * 100}%`); }
}

/* five floors: the open one is built, the rest wait as drawings */
const fl = $$('.fl'), open = (i) => fl.forEach((f, n) => { f.classList.toggle('is-on', n === i); $('.fl__b', f).setAttribute('aria-expanded', n === i); });
if (innerWidth >= 900) fl.forEach((f, i) => { const b = $('.fl__b', f); b.addEventListener('click', () => { open(i); $('.go', f).focus({ preventScroll: true }); }); let t; if (FINE) { f.addEventListener('pointerenter', () => { t = setTimeout(() => open(i), 160); }); f.addEventListener('pointerleave', () => clearTimeout(t)); } b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); $('.fl__b', fl[(i + d + 5) % 5]).focus(); } }); });
else { const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-on')), { rootMargin: '0px 0px -40% 0px' }); fl.forEach((f) => { f.classList.toggle('is-on', !MOTION); o.observe(f); }); }
const tabs = $$('.say [role=tab]'), qs = $$('.say [role=tabpanel]'), pick = (i, f) => { tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; }); qs.forEach((q, n) => { q.hidden = n !== i; }); f && tabs[i].focus(); };
tabs.forEach((t, i) => { t.addEventListener('click', () => pick(i)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });

async function start() {
  if (!MOTION) return;
  try { floor = await createFloor(cv, { base: 'assets/', low: !FINE || innerWidth < 900 }); } catch (e) { cutI.classList.add('is-in'); return; } // no WebGL: the still and the written stages remain
  root.classList.add('live', 'gl'); measure(); grip.addEventListener('input', () => { hx = +grip.value; });
  if (FINE) { addEventListener('pointermove', (e) => { look = (e.clientX / vw - .5) * 2; if (scrollY < vh * .1 && e.clientY > 60) { hx = clamp(e.clientX / vw) * 100; grip.value = hx; } }, { passive: true }); }
  let w = innerWidth; addEventListener('resize', () => { if (FINE || innerWidth !== w) { w = innerWidth; measure(); } }); document.fonts.ready.then(measure); addEventListener('load', measure); requestAnimationFrame(loop); window.__film = { direct, K, floor, get y0() { return y0; }, get lh() { return lh; }, get end() { return end; } };
}
start();

// Home: the building, the walk through the rooms, the model, the lift.
import { MOTION, lenis, goTo } from './site.js';
import { ROOMS, TARGET } from './rooms.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const stage = $('.stage'), track = $('.track'), heroT = $('.hero__t'), cap = $('.hero__cap'), build = $('.build'), steps = $$('.bs li');
let vh = innerHeight, dive = 0, walk = 0, bTop = 0, bLen = 0, bld = null, model = null, fine = matchMedia('(pointer: fine)').matches;
if (MOTION) root.classList.add('live');

function measure() {
  vh = innerHeight;
  if (MOTION) {
    dive = vh * 1.7; walk = Math.max(0, track.scrollWidth - innerWidth);
    stage.style.height = `${dive + vh * 0.25 + walk + vh}px`; build.style.height = `${vh * 6.2}px`;
  }
  bTop = build.getBoundingClientRect().top + scrollY - 60; bLen = build.offsetHeight - vh + 60;
  bld && bld.resize(); model && model.resize();
}

/* 3D is an enhancement: if WebGL is missing, the still picture and the written stages remain */
async function start3d() {
  try {
    const [{ createBuilding }, { createModel }] = await Promise.all([import('./building.js'), import('./model.js')]);
    try {
      bld = createBuilding($('.hero__gl'), { rooms: ROOMS, target: TARGET, base: '../media/', onReady: () => { if (!MOTION) bld.frame(0, true); },
        onHover: (r) => { cap.style.opacity = r ? 1 : 0; if (r) { cap.textContent = r.cap; cap.style.transform = `translate(${Math.min(r.x + 16, innerWidth - cap.offsetWidth - 12)}px, ${r.y + 18}px)`; } } });
      if (MOTION) bld.start(); bld.frame(performance.now(), !MOTION); root.classList.add('gl');
    } catch (e) { bld = null; }
    try { model = createModel($('.build__gl')); model.setProgress(MOTION ? 0 : 0.9999); model.frame(0, true); } catch (e) { model = null; $('.build__gl').remove(); }
    measure();
  } catch (e) { /* keep the still */ }
}

const panel = $('.lift'); let on = -1, sm = null, bsm = 0;
function step(i) { if (i === on) return; on = i; steps.forEach((s, n) => { s.classList.toggle('is-on', n === i); $('button', s).toggleAttribute('aria-current', n === i); }); }
steps.forEach((s, i) => $('button', s).addEventListener('click', () => { if (MOTION) goTo(bTop + bLen * ((i + 0.72) / 7)); }));

/* one loop for the page */
let last = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const y = scrollY;
  sm = sm === null ? y : sm + (y - sm) * (lenis ? 1 : 0.22); if (Math.abs(y - sm) < 0.3) sm = y;
  panel.classList.toggle('is-small', sm > dive * 0.6 && sm < stage.offsetHeight - vh * 0.7);
  if (sm < stage.offsetHeight + vh * 0.2) {
    const k = clamp(sm / dive), inside = k > 0.985;
    heroT.style.opacity = 1 - clamp(k * 5); heroT.style.transform = `translateY(${-k * vh * 0.5}px)`;
    track.style.visibility = inside ? 'visible' : 'hidden'; track.style.opacity = clamp((k - 0.985) / 0.015);
    track.style.transform = `translate3d(${-clamp((sm - dive - vh * 0.12) / (walk || 1)) * walk}px,0,0)`;
    if (bld) { bld.setProgress(k); bld.setActive(k < 1); bld.frame(now); }
  }
  const near = sm > bTop - vh * 1.2 && sm < bTop + bLen + vh;
  if (model) model.setActive(near);
  if (near) {
    const p = clamp((sm - bTop) / bLen); bsm += (p - bsm) * (1 - Math.exp(-dt * 10));
    step(Math.min(6, Math.floor(p * 7))); build.classList.toggle('is-night', bsm > 5.25 / 7);
    if (model) { model.setProgress(bsm); model.frame(now); }
  }
  requestAnimationFrame(loop);
}

/* tabbing into a room that is off to the side walks you there */
track.addEventListener('focusin', (e) => {
  if (!MOTION || !e.target.matches(':focus-visible')) return;
  const x = e.target.getBoundingClientRect().left - track.getBoundingClientRect().left - innerWidth * 0.3;
  $('.stage__pin').scrollLeft = 0; goTo(dive + vh * 0.12 + clamp(x, 0, walk));
});

/* lift panel */
const lifts = $$('.lift a'), secs = $$('section[data-level]');
const targetY = (id) => { const s = document.getElementById(id); const t = s.getBoundingClientRect().top + scrollY; return id === 'work' && MOTION ? dive + 2 : id === 'build' ? t - 58 : t - 60 - 150; };
lifts.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const id = a.hash.slice(1); goTo(targetY(id)); history.replaceState(null, '', a.hash); }));
const level = () => { let cur = secs[0]; secs.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.5) cur = s; }); lifts.forEach((a) => (a.dataset.level === cur.dataset.level ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
addEventListener('scroll', level, { passive: true });

/* lights: slabs switch on as they arrive, the tower fills window by window */
const wins = $$('.rec__tower i'); let s = 11; const order = wins.map((w) => [w, (s = (s * 16807) % 2147483647)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
if (MOTION) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-lit'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30% 0px' });
  $$('.slab').forEach((x) => io.observe(x));
  let lit = 0; const tower = $('.rec__tower');
  addEventListener('scroll', () => { const r = tower.getBoundingClientRect(); const n = Math.round(186 * clamp((vh * 0.9 - r.top) / Math.min(r.height + vh * 0.05, vh * 0.8))); while (lit < n) order[lit++].classList.add('is-lit'); while (lit > n) order[--lit].classList.remove('is-lit'); }, { passive: true });
} else { $$('.slab').forEach((x) => x.classList.add('is-lit')); wins.forEach((w) => w.classList.add('is-lit')); }

/* client tabs */
const tabs = $$('.tabs [role=tab]'), qs = $$('.q');
const pick = (i, f) => { tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; }); qs.forEach((q, n) => { q.hidden = n !== i; q.classList.toggle('is-in', n === i); }); if (f) tabs[i].focus(); };
tabs.forEach((t, i) => { t.addEventListener('click', () => pick(i)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });

measure(); level();
let lastW = innerWidth; addEventListener('resize', () => { if (fine || innerWidth !== lastW) { lastW = innerWidth; measure(); } });
addEventListener('load', () => { measure(); $$('img', track).forEach((i) => { i.loading = 'eager'; }); }); // the walk is sideways, so fetch its rooms before they are needed
 document.fonts.ready.then(measure);
start3d().then(() => { if (MOTION) requestAnimationFrame(loop); if (location.hash && document.getElementById(location.hash.slice(1))) setTimeout(() => scrollTo(0, targetY(location.hash.slice(1))), 60); });

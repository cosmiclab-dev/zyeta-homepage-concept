// The pages around the game: Bengaluru's sky in the opening picture, the road you drive by scrolling, shutters that keep
// local time, the poster wall, the photographs and the meter.
import { weather, lightFor } from './wx.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, MOTION = root.classList.contains('motion');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), saved = (() => { try { return JSON.parse(localStorage.getItem('zyeta-v4-play')) || {}; } catch { return {}; } })();
/** run a step on every frame while it asks to continue */
const loop = (f) => { let on = false, last = 0; const go = (t) => { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (f(dt, t)) requestAnimationFrame(go); else on = false; }; return () => { if (!on) { on = true; last = performance.now(); requestAnimationFrame(go); } }; };
const morph = (f) => (MOTION && document.startViewTransition ? document.startViewTransition(f) : (f(), { finished: Promise.resolve() }));

/* menu, and a bar that steps aside while you read down */
const menu = $('#menu'); $('.bar__m').addEventListener('click', () => menu.showModal());
document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) e.target.closest('dialog').close(); if (e.target.matches('dialog[open]')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } });
{ const bar = $('.bar'); let y0 = scrollY; addEventListener('scroll', () => { const y = scrollY; bar.classList.toggle('solid', y > 40); if (Math.abs(y - y0) > 6) { bar.classList.toggle('away', y > y0 && y > 240 && !bar.contains(document.activeElement)); y0 = y; } }, { passive: true }); bar.addEventListener('focusin', () => bar.classList.remove('away')); }

/* the sky over the first picture */
const sc = $('.scene'); weather(saved.sky || 'live').then((w) => {
  const l = $('[data-wx]'); if (l) { l.textContent = w.choice === 'live' ? `Bengaluru now: ${w.label}` : `${w.label}, chosen by you`; l.hidden = false; } if (!sc) return;
  const k = { night: 'night', cloudy: 'cloudy', awake: 'sunny' }[lightFor(w)]; if (k !== root.dataset.light) { const o = $('.scene__p', sc), n = o.cloneNode(true), sw = (s) => s.replace(`-${root.dataset.light}`, `-${k}`); $('source', n).srcset = sw($('source', n).getAttribute('srcset')); const i = $('img', n); i.src = sw(i.getAttribute('src')); n.classList.add('new'); i.decode().then(() => { o.after(n); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('new'))); setTimeout(() => o.remove(), 1400); }).catch(() => {}); root.dataset.light = k; }
  if (w.rain && MOTION) rain($('.scene__r', sc), w.rain);
});
function rain(c, k) {
  c.hidden = false; const x = c.getContext('2d'); let W = 0, H = 0, D = []; const size = () => { W = c.width = c.clientWidth; H = c.height = c.clientHeight; D = Array.from({ length: Math.round(W * H / 5200 * (.5 + k)) }, () => [Math.random() * W, Math.random() * H, .5 + Math.random()]); }; size(); addEventListener('resize', size); let on = true;
  const go = loop((dt) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#dbe6f2'; x.lineWidth = 1; for (const s of [.5, .8, 1.1]) { x.globalAlpha = .16 + s * .2; x.beginPath(); for (const d of D) { if (Math.abs(d[2] - s - .1) > .2) continue; d[1] += dt * 1150 * d[2]; d[0] -= dt * 130 * d[2]; if (d[1] > H) { d[1] = -30; d[0] = Math.random() * (W + 80); } x.moveTo(d[0], d[1]); x.lineTo(d[0] + 2.6 * d[2], d[1] - 24 * d[2]); } x.stroke(); } return on; }); new IntersectionObserver((e) => { on = e[0].isIntersecting; if (on) go(); }).observe(c);
}

/* the road: laid through every stop, and driven by scrolling */
const road = $('.road'); if (road) {
  const svg = $('.road__s', road), auto = $('.road__a', road), stops = $$('.stp', road); let P = [], Y = [], len = 0, s = -1, v = 0, lean = 0, W = 120, path = null, mt = 0;
  const lay = () => {
    const R = road.getBoundingClientRect(), w = R.width, h = R.height, wide = w >= 900; W = wide ? clamp(w * .085, 84, 128) : 62; const pt = [[wide ? w * .5 : w - W * .5 - 10, -90]];
    for (const q of stops) { const a = $('.stp__s', q).getBoundingClientRect(); pt.push([a.left - R.left + a.width / 2, a.top - R.top, 0], [a.left - R.left + a.width / 2, a.bottom - R.top, 0]); } Y = stops.map((q, i) => (pt[i * 2 + 1][1] + pt[i * 2 + 2][1]) / 2); pt.push([w * .5, h + 90]);
    let d = `M${pt[0][0]} ${pt[0][1]}`; for (let i = 1; i < pt.length; i++) { const [x0, y0] = pt[i - 1], [x1, y1] = pt[i], k = (y1 - y0) * .5; d += Math.abs(x1 - x0) < 1 ? `L${x1} ${y1}` : `C${x0} ${y0 + k} ${x1} ${y1 - k} ${x1} ${y1}`; }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = `${h}px`; road.style.setProperty('--w', `${W}px`);
    const L = (c, sw, ex = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}"${ex}/>`; const ring = stops.map((q, i) => { const [x, y] = pt[i * 2 + 1], y2 = pt[i * 2 + 2][1]; return `<g class="ring" transform="translate(${x} ${(y + y2) / 2})"><circle r="${W * .40}" fill="none" stroke="#F28A0F" stroke-width="${W * .062}" stroke-linecap="round" stroke-dasharray="0 ${(W * .40 * Math.PI * 2 / 26).toFixed(2)}"/></g>`; }).join('');
    svg.innerHTML = L('#1b203024', W + 20) + L('#ffffff', W + 16) + L('#23262e', W + 16, ' stroke-dasharray="34 34"') + L('#3a4050', W) + L('#ffffff', 3.5, ' stroke-dasharray="26 30" opacity=".85"') + ring;
    path = svg.querySelector('path'); len = path.getTotalLength(); P = []; for (let a = 0; a <= len; a += 6) { const q = path.getPointAtLength(a); P.push(q.x, q.y); }
  };
  const at = (a) => { const i = clamp(a / 6, 0, P.length / 2 - 1.001), k = i | 0, f = i - k; return [P[k * 2] + (P[k * 2 + 2] - P[k * 2]) * f, P[k * 2 + 1] + (P[k * 2 + 3] - P[k * 2 + 1]) * f]; };
  const find = (y) => { let a = 0, b = P.length / 2 - 1; while (a < b) { const m = (a + b) >> 1; if (P[m * 2 + 1] < y) a = m + 1; else b = m; } return a * 6; };
  const put = () => { const [x, y] = at(s), [x1, y1] = at(s - 26), [x2, y2] = at(s + 26), a = Math.atan2(x2 - x1, y1 - y2); auto.style.transform = `translate(${x}px, ${y}px) rotate(${a + lean}rad)`; auto.classList.toggle('fast', Math.abs(v) > 500); const g = $$('.ring', svg); stops.forEach((q, i) => { const on = y > Y[i] - Math.min(innerHeight * .34, 330), here = Math.abs(y - Y[i]) < 90; q.classList.toggle('lit', on); g[i].classList.toggle('here', here); }); return a; };
  const goal = () => find(clamp(innerHeight * .56 - road.getBoundingClientRect().top, -60, road.clientHeight + 60)); let a0 = 0;
  const step = (dt) => { const g = goal(); if (s < 0) s = Math.max(0, g - 260); const acc = clamp((g - s) * 46 - v * 12.5, -9000, 9000); v += acc * dt; s = clamp(s + v * dt, 0, len); const a = put(); lean += (clamp((a - a0) / dt * -.012 * Math.sign(v || 1), -.09, .09) - lean) * Math.min(1, dt * 7); a0 = a; return Math.abs(g - s) > .4 || Math.abs(v) > 2 || Math.abs(lean) > .002; };
  if (MOTION) { const go = loop(step), re = () => { lay(); go(); }; lay(); road.classList.add('live'); go(); addEventListener('scroll', go, { passive: true }); new ResizeObserver(() => { clearTimeout(mt); mt = setTimeout(re, 80); }).observe(road); } else { const still = () => { lay(); s = find(Y[0]); put(); stops.forEach((q) => q.classList.add('lit')); }; still(); addEventListener('resize', still); addEventListener('load', still); }
}

/* shutters: the clock in each city decides, and a hand can lift them */
$$('.shop').forEach((q) => {
  const b = $('.shop__d', q), t = $('[data-t]', q); let hand = null, open = null; const set = (on) => { if (on === open) return; open = on; q.classList.toggle('open', on); b.setAttribute('aria-expanded', on); $('span', b).textContent = on ? 'Pull it down' : 'Lift the shutter'; $('a', q).tabIndex = on ? 0 : -1; };
  const f = () => { const n = new Date(), h = +new Intl.DateTimeFormat('en-GB', { timeZone: q.dataset.tz, hour: 'numeric', hourCycle: 'h23' }).format(n); t.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: q.dataset.tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(n).toLowerCase(); if (hand === null) set(h >= 7 && h < 19); }; f(); setInterval(f, 15000); b.addEventListener('click', () => { hand = !open; set(hand); });
});

/* the wall: posters move to their new places */
const chips = $$('[data-filter]'); chips.forEach((c) => c.addEventListener('click', () => { morph(() => { let n = 0; chips.forEach((x) => x.setAttribute('aria-pressed', x === c)); $$('.pos').forEach((l) => { l.hidden = c.dataset.filter !== 'All' && l.dataset.cat !== c.dataset.filter; n += !l.hidden; }); $('#shown').textContent = `${n} shown`; }); }));

/* photographs open from where they hang and go back there */
const big = $('#big'); if (big) {
  const all = $$('[data-ph]'), im = $('img', big), cap = $('p', big); let i = 0; const src = () => $('img', all[i]), fill = () => { const q = src(); im.src = q.currentSrc && !/thumb/.test(q.currentSrc) ? q.currentSrc : q.src; im.alt = q.alt; cap.textContent = q.alt; };
  const swap = (a, b, f) => { a.style.viewTransitionName = 'photo'; const t = morph(() => { a.style.viewTransitionName = ''; f(); b().style.viewTransitionName = 'photo'; }); t.finished.finally(() => { b().style.viewTransitionName = ''; }); };
  all.forEach((b, k) => b.addEventListener('click', () => { i = k; swap(src(), () => im, () => { fill(); big.showModal(); }); })); const close = () => swap(im, src, () => big.close());
  big.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); $('[data-close]', big).addEventListener('click', (e) => { e.stopPropagation(); close(); }); im.addEventListener('click', close);
  const turn = (d) => { i = (i + d + all.length) % all.length; morph(fill); }; $$('[data-go]', big).forEach((b) => b.addEventListener('click', () => turn(+b.dataset.go))); big.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });
}

/* the meter reads the form back to you */
const fm = $('.fm'); if (fm) {
  const dig = $$('[data-dig]'); dig.forEach((d) => { d.innerHTML = Array.from({ length: +d.dataset.n }, () => '<i><b>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</b></i>').join(''); }); const num = new Intl.NumberFormat('en-IN');
  const put = (k, v) => { const d = $(`[data-dig="${k}"]`), n = +d.dataset.n, s = String(clamp(Math.round(v) || 0, 0, 10 ** n - 1)).padStart(n, '0'), lead = s.search(/[1-9]/); $$('i', d).forEach((x, i) => { x.firstChild.style.transform = `translateY(${-s[i] * 10}%)`; x.classList.toggle('off', lead < 0 ? i < n - 1 : i < lead); }); $(`[data-say="${k}"]`).textContent = num.format(+s); };
  const read = () => { const g = (n) => fm.elements[n].value.trim(), p = +g('people') || 0, a = +g('area') || 0, each = p && a ? a / p : 0; put('people', p); put('area', a); put('each', each); const at = g('city') === 'Another city' ? 'in another city' : `in ${g('city')}`; $('[data-line]').textContent = `${g('service') === 'Not sure yet' ? 'A workplace' : g('service')} ${at}${g('date') ? `, by ${g('date')}` : ''}${g('company') ? `, for ${g('company')}` : ''}.`; }; const q = new URLSearchParams(location.search); for (const k of ['people', 'area']) if (+q.get(k)) fm.elements[k].value = +q.get(k); fm.addEventListener('input', read); read();
  const ok = (i) => { const g = i.value.trim() && i.checkValidity(); i.setAttribute('aria-invalid', !g); $(`#${i.id}-e`).hidden = !!g; return g; }, rq = $$('[required]', fm); rq.forEach((i) => i.addEventListener('input', () => i.getAttribute('aria-invalid') === 'true' && ok(i)));
  fm.addEventListener('submit', (e) => { e.preventDefault(); const bad = rq.filter((i) => !ok(i)), m = $('.fm__m'); if (bad.length) { m.textContent = ''; bad[0].focus(); return; } $('.mtr').classList.add('hired'); $('.mtr__u').textContent = 'Hired'; m.innerHTML = 'Your brief reads well. This is a design concept, so nothing was sent. To reach Zyeta, use the form on <a href="https://www.zyeta.com/contact/">zyeta.com</a>.'; m.focus(); });
}

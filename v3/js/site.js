// Every page: smooth scroll, menu, the line on pictures, the plan that draws itself, filters, clocks, the brief.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const MOTION = document.documentElement.classList.contains('motion'), FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const lenis = MOTION && FINE && window.Lenis ? new window.Lenis({ lerp: 0.12 }) : null;
if (lenis) { const f = (t) => { lenis.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }

const mb = $('.nav__m'), menu = $('#menu'), shut = (o) => { mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu'; menu.hidden = !o; document.body.style.overflow = o ? 'hidden' : ''; $$('main, footer').forEach((x) => { x.inert = o; }); };
mb.addEventListener('click', () => shut(menu.hidden)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { shut(false); mb.focus(); } }); matchMedia('(min-width: 900px)').addEventListener('change', () => shut(false));

/* pictures are drawn until you reach them. A photograph behind the line counts as off screen to the browser, so ask for it early */
const pre = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { $$('img', e.target).forEach((i) => { i.loading = 'eager'; }); pre.unobserve(e.target); } }), { rootMargin: '120% 0px' });
$$('.db').forEach((x) => pre.observe(x));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const im = $('.db__p img', e.target); io.unobserve(e.target); const go = () => e.target.classList.add('is-in'); im ? im.decode().then(go, go) : go(); }), { rootMargin: '0px 0px -28% 0px' });
$$('[data-reveal]:not(.cut__i), .pr').forEach((x) => io.observe(x));
$$('[data-slide]').forEach((d) => {
  const r = $('.db__r', d); let goal = 50, x = MOTION ? 100 : 50, on = 0; let was = 0; const draw = (now) => { x += (goal - x) * (1 - Math.exp(-Math.min(.2, was ? (now - was) / 1000 : .016) * 9)); was = now; if (Math.abs(goal - x) < .05) { x = goal; on = 0; } d.style.setProperty('--x', x + '%'); if (on) requestAnimationFrame(draw); }; const to = (v) => { goal = v; r.value = v; if (!on) { on = 1; was = 0; requestAnimationFrame(draw); } };
  let touched = r.value !== '50'; r.addEventListener('input', () => { touched = true; to(+r.value); }); if (FINE) d.addEventListener('pointermove', (e) => { touched = true; const b = d.getBoundingClientRect(); to(Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100))); }); setTimeout(() => { if (!touched) to(50); }, 500); if (touched) to(+r.value);
});

/* set out your floor: benches of desks, then rooms, to scale */
$$('[data-plan]').forEach((p) => {
  const svg = $('svg', p), P = $('[name=people]', p), A = $('[name=area]', p), out = $('.plan__o', p), q = new URLSearchParams(location.search); if (+q.get('people')) P.value = +q.get('people'); if (+q.get('area')) A.value = +q.get('area');
  const draw = () => {
    const n = Math.max(0, Math.min(3000, Math.round(+P.value || 0))), a = Math.max(0, Math.min(400000, +A.value || 0)); if (n < 1 || a < 500) { svg.innerHTML = ''; out.textContent = 'Enter at least one person and 500 square feet.'; return; }
    const W = Math.sqrt(a * 1.75), H = a / W, s = Math.min(940 / W, 560 / H), ox = (1000 - W * s) / 2, oy = (620 - H * s) / 2, X = (v) => (ox + v * s).toFixed(1), Y = (v) => (oy + v * s).toFixed(1), L = []; let len = 0;
    const R = (x, y, w, h, c = 1.4) => L.push(`<rect x="${X(x)}" y="${Y(y)}" width="${(w * s).toFixed(1)}" height="${(h * s).toFixed(1)}" fill="none" stroke="currentColor" stroke-width="${c}"/>`);
    R(0, 0, W, H, 3); const strip = H * .24, rooms = Math.max(1, Math.round(n / 14)), rw = Math.min(26, W / rooms), core = Math.min(W * .16, 46);
    const rn = Math.min(rooms, Math.floor(W / Math.max(9, rw))); for (let i = 0; i < rn; i++) R(i * W / rn, 0, W / rn, strip * .74, 1.8); // rooms along one side
    R(W / 2 - core / 2, H * .5 - core * .22, core, core * .44, 2.4); L.push(`<path d="M${X(W / 2 - core / 2)} ${Y(H * .5 - core * .22)}L${X(W / 2 + core / 2)} ${Y(H * .5 + core * .22)}M${X(W / 2 + core / 2)} ${Y(H * .5 - core * .22)}L${X(W / 2 - core / 2)} ${Y(H * .5 + core * .22)}" stroke="currentColor" stroke-width="1" fill="none"/>`);
    let left = n; const dw = 5, dd = 2.5, aisle = 6, path = [], perRow = Math.max(1, Math.floor((W - 7) / (dw * 3 + aisle))) * 6, need = Math.ceil(n / perRow) + (core < W * .3 && n > perRow ? 1 : 0), bay = Math.max(10.5, Math.min(24, (H - strip - 9) / need)); let seats = 0;
    for (let y = strip + 4; y + 5 < H - 3 && left > 0; y += bay) for (let x = 4; x + dw * 3 < W - 3 && left > 0; x += dw * 3 + aisle) {
      if (x + dw * 3 > W / 2 - core / 2 - 4 && x < W / 2 + core / 2 + 4 && y + 6 > H * .5 - core * .22 - 4 && y < H * .5 + core * .22 + 4) continue;
      for (let k = 0; k < 6 && left > 0; k++) { const cx = x + (k % 3) * dw, cy = y + (k > 2 ? dd : 0); path.push(`M${X(cx)} ${Y(cy)}h${(dw * s).toFixed(1)}v${(dd * s).toFixed(1)}h${(-dw * s).toFixed(1)}z`); left--; seats++; }
    }
    L.push(`<path d="${path.join('')}" fill="none" stroke="currentColor" stroke-width="1.1"/>`); svg.innerHTML = L.join('');
    if (MOTION) [...svg.children].forEach((c, i) => { len = Math.min(9000, c.getTotalLength ? c.getTotalLength() : 1000); c.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 900 + Math.min(900, i * 30), delay: Math.min(700, i * 35), easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' }); });
    const each = Math.round(a / n); out.textContent = left > 0 ? `${each.toLocaleString('en-IN')} square feet each. Only ${seats.toLocaleString('en-IN')} desks fit in this sketch, so ${n.toLocaleString('en-IN')} people would share desks or need more floor.` : `${each.toLocaleString('en-IN')} square feet each, with a desk for all ${n.toLocaleString('en-IN')} people. The sketch adds rooms along one side and a core in the middle.`;
    const b = $('.btn', p); if (b) b.href = `contact.html?people=${n}&area=${a}`;
  };
  let t; [P, A].forEach((i) => i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 260); })); const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) { draw(); o.disconnect(); } }, { rootMargin: '0px 0px -20% 0px' }); o.observe(p);
});

const chips = $$('[data-filter]'); chips.forEach((c) => c.addEventListener('click', () => { let n = 0; chips.forEach((x) => x.setAttribute('aria-pressed', x === c)); $$('[data-cat]').forEach((l) => { l.hidden = c.dataset.filter !== 'All' && l.dataset.cat !== c.dataset.filter; n += !l.hidden; }); $('.ins [role=status]').textContent = `${n} shown`; }));
const tz = $$('[data-tz]'); if (tz.length) { const f = () => tz.forEach((z) => { $('[data-t]', z).textContent = new Intl.DateTimeFormat('en-GB', { timeZone: z.dataset.tz, hour: '2-digit', minute: '2-digit' }).format(new Date()); }); f(); setInterval(f, 20000); }
const fm = $('.fm'); if (fm) { const ok = (i) => { const g = i.value.trim() && i.checkValidity(); i.setAttribute('aria-invalid', !g); $(`#${i.id}-e`).hidden = !!g; return g; }, rq = $$('[required]', fm); rq.forEach((i) => i.addEventListener('input', () => i.getAttribute('aria-invalid') === 'true' && ok(i))); fm.addEventListener('submit', (e) => { e.preventDefault(); const bad = rq.filter((i) => !ok(i)), m = $('.fm__m'); if (bad.length) { m.textContent = ''; bad[0].focus(); return; } m.innerHTML = 'This is a design concept, so nothing was sent. To reach Zyeta, use the form on <a href="https://www.zyeta.com/contact/" target="_blank" rel="noopener">zyeta.com</a>.'; m.focus(); }); }

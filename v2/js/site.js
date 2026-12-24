// Shared by every page: smooth scroll, menu, filters, clocks, brief form.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const MOTION = document.documentElement.classList.contains('motion');
export const lenis = MOTION && window.Lenis && matchMedia('(pointer: fine)').matches ? new window.Lenis({ lerp: 0.11 }) : null;
if (lenis) { const t = (n) => { lenis.raf(n); requestAnimationFrame(t); }; requestAnimationFrame(t); }
export const goTo = (y) => { if (lenis) lenis.scrollTo(y, { duration: 1.5, easing: (x) => 1 - Math.pow(1 - x, 4) }); else scrollTo({ top: y, behavior: MOTION ? 'smooth' : 'auto' }); };

const btn = $('.nav__menu'), menu = $('#menu');
const toggle = (open) => { btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; menu.hidden = !open; document.body.style.overflow = open ? 'hidden' : ''; $$('main, footer, .lift').forEach((x) => { x.inert = open; }); };
btn.addEventListener('click', () => toggle(menu.hidden));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); btn.focus(); } });
matchMedia('(min-width: 960px)').addEventListener('change', () => toggle(false));
$$('a[href="#top"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goTo(0); $('.nav__mark').focus({ preventScroll: true }); }));

const chips = $$('[data-filter]');
chips.forEach((c) => c.addEventListener('click', () => {
  const f = c.dataset.filter; let n = 0;
  chips.forEach((x) => x.setAttribute('aria-pressed', x === c));
  const run = () => $$('[data-cat]').forEach((li) => { li.hidden = f !== 'All' && li.dataset.cat !== f; n += !li.hidden; });
  run(); $('.ins [role=status]').textContent = `${n} shown`;
}));

const zones = $$('[data-tz]');
if (zones.length) {
  const tick = () => zones.forEach((z) => {
    const f = (o) => new Intl.DateTimeFormat('en-GB', { timeZone: z.dataset.tz, ...o }).format(new Date()); const h = +f({ hour: '2-digit', hour12: false });
    $('[data-t]', z).textContent = `${f({ hour: '2-digit', minute: '2-digit' })} local time`;
    z.classList.toggle('is-day', h >= 7 && h < 18); z.classList.toggle('is-eve', h >= 18 && h < 22);
  });
  tick(); setInterval(tick, 20000);
}

const form = $('.form');
if (form) {
  const q = new URLSearchParams(location.search);
  ['area', 'people', 'by'].forEach((k) => { if (q.get(k)) form.elements[k].value = q.get(k).slice(0, 40); });
  const check = (i) => { const ok = i.value.trim() && i.checkValidity(); i.setAttribute('aria-invalid', !ok); $(`#${i.id}-e`).hidden = !!ok; return ok; };
  const req = $$('[required]', form);
  req.forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = req.filter((i) => !check(i)), m = $('.form__m');
    if (bad.length) { m.textContent = ''; bad[0].focus(); return; }
    m.innerHTML = 'This is a design concept, so nothing was sent. To reach Zyeta, use the form on <a href="https://www.zyeta.com/contact/" target="_blank" rel="noopener">zyeta.com</a>.'; m.focus();
  });
}

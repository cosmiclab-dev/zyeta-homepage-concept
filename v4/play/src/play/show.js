// Ritu comes to see the plate. The camera goes from one person to the next, each says how it is, and then you decide.
import { CAST, RITU, BAYS } from './cast.js';
import { PLOT } from '../project.js';
export default (C) => {
  const { V, clamp, mix, sm, area, sound, CALM } = C, pr = C.project, S = pr.S, here = [0, 1, 2, 3, 4].map((b) => S.at.indexOf(b)).filter((i) => i >= 0), ok = (i) => pr.feel[CAST[i].id]?.ok, well = here.filter(ok).length, unheard = CAST.filter((_, i) => !here.includes(i)), EACH = CALM ? 1.6 : 2.5;
  let T = 0, k = -1, done = false; const bub = C.tag('tag--ritu tag--talk', '<b></b><span></span>'); bub.hidden = true; const from = new V(), look = new V();
  const names = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const panel = () => {
    done = true; bub.hidden = true; const d = document.createElement('div'), q = CAST; d.className = 'plan'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Your floor');
    d.innerHTML = '<p class="plan__s"></p><p class="plan__w">Ritu</p><ul></ul><p class="plan__u"></p><p class="plan__z"></p><p class="plan__b"><button class="btn btn--b" type="button">Keep this plan</button><button class="btn btn--w" type="button">Move somebody</button><a class="btn btn--g">Start a brief with these numbers</a></p>'; const [say, , ul, un, z, bs] = d.children;
    say.textContent = RITU.end(well, here.length); here.forEach((i) => { const li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('span'); li.className = ok(i) ? 'ok' : 'no'; li.style.setProperty('--c', q[i].col); a.textContent = q[i].name; b.textContent = pr.feel[q[i].id].say; li.append(a, b); ul.append(li); }); un.textContent = unheard.length ? `You did not hear from ${names(unheard.map((c) => c.name))}.` : ''; z.textContent = `At Zyeta this is strategy and space planning. ${C.stage}`;
    const [keep, move, brief] = bs.children; brief.href = `contact.html?people=${S.people}&area=${S.area}`; keep.addEventListener('click', () => { sound.start(); C.kept(); }); move.addEventListener('click', () => C.back()); area.append(d); keep.focus({ preventScroll: true }); well >= 3 ? sound.fanfare() : sound.ding(1); if (well >= 3) for (let n = 0; n < 3; n++) C.burst(new V(PLOT.x + (n - 1) * 3, 2.4, PLOT.z), 16);
  };
  const skip = () => { if (!done) { k = Math.max(k, Math.floor(T / EACH)); T = (k + 1) * EACH; } };
  return {
    peek: () => ({ done, well, k }), down: skip, fire(on) { if (on) skip(); },
    step(dt) { T += dt; C.hud('', ''); const n = Math.floor(T / EACH); if (!done && n !== k) { k = n; if (k >= here.length) return panel(); const c = CAST[here[k]]; bub.hidden = false; bub.firstChild.textContent = c.name; bub.lastChild.textContent = pr.feel[c.id].say; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); pr.talking = c.id; ok(here[k]) ? sound.ding(k % 3) : sound.pop(); } if (!done && k >= 0) { C.place(bub, new V().copy(pr.body[here[k]].p).setY(2.15), 0, 130, C.port ? 230 : 170); } else pr.talking = null; },
    off() { pr.talking = null; },
    cam: (pt) => { const [W, D] = pr.plateSize(); if (!done && k >= 0 && k < here.length) { const b = S.at[here[k]], p = pr.spotOf(b), s = BAYS[b].x || .4; const far = BAYS[b].z < 0; from.set(p.x - s * (far ? 3.1 : .8), (pt ? 3.6 : 2.9) + (far ? 1.1 : 0), p.z + (pt ? 8 : 6.6) - (far ? 1 : 0)); look.set(p.x, 1.5, p.z); return { soft: 3.2, eye: from, look, fov: pt ? 60 : 48 }; } const a = CALM ? .5 : .5 + sm(clamp((T - here.length * EACH) / 14)) * .5; return { soft: 2, eye: from.set(PLOT.x + Math.sin(a) * (W + (pt ? 5 : 2)), pt ? 11 : 6.8, PLOT.z + Math.cos(a) * (D + (pt ? 9 : 5))), look: look.set(PLOT.x + (pt ? Math.sin(a) * D * .5 : Math.cos(a) * W * .36), 0, PLOT.z + (pt ? Math.cos(a) * D * .5 : -Math.sin(a) * W * .36)), fov: pt ? 60 : mix(50, 50, 0) }; },
  };
};

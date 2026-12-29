// 7-Eleven, the first floor. A slingshot stands in front of the three ring swings. Stretch it, aim, let go: snacks fly to the
// people who asked. A brave, flat throw goes through the rings on the way and is worth more.
// Three rounds: people waiting, people riding the swings themselves, and then everybody at once.
import { ICON } from './icons.js';
export default (C) => {
  const { V, slide, sound, POSE, clamp, mix, sm, w } = C, KIND = ['cup', 'crisps', 'bun', 'coffee'], NAME = ['a cold drink', 'crisps', 'a bun', 'a coffee'], L = (x, y, z) => slide.local(x, -z, y, new V()), O = L(0, 0, 0), LANE = -7.45, fl = O.y, HAND = L(-1.15, 1.08, LANE), mat = slide.mat, bright = C.roomMat({ value: new V(1.05, .98, .90) });
  const ROUNDS = [{ secs: 22, say: 'Stretch it back and let go.' }, { secs: 24, say: 'Now they are on the swings.' }, { secs: 16, say: '' }];
  /* the slingshot: two posts, two bands of neon, and the pouch between them */
  const post = C.pool(C.rodGeo('#17181C', 0, 3), mat, 6), band = C.pool(C.rodGeo('#38E07A', .85, 7), mat, 4), knob = C.pool(C.ballGeo(.055, '#38E07A', .9, 7, 10), mat, 2), dots = C.pool(C.ballGeo(.05, '#FFFFFF', .85, 7, 8), mat, 20), trail = C.pool(C.ballGeo(.07, '#FFE7A8', .8, 7, 8), mat, 36), tips = [-.44, .44].map((k) => L(-.92, 1.22, LANE + k)), foot = L(-.92, 0, LANE);
  { const mid = foot.clone().setY(fl + .62); post.rod(0, foot, mid, .035); tips.forEach((t, i) => { const e = new V(t.x, fl + .86, t.z); post.rod(1 + i, mid, e, .030); post.rod(3 + i, e, t, .026); knob.at(i, t.x, t.y, t.z); }); post.rod(5, foot, foot.clone().setY(fl + .03), .20); }
  const geo = KIND.map((k) => C.goods[k].geometry), hold = geo.map((g) => { const h = C.mesh(g, bright); h.visible = false; return h; });
  let round = 0, left = ROUNDS[0].secs, rest = 0, score = 0, row = 0, best = 0, caught = 0, triples = 0, n = 0, item = 0, load = 0, slow = 0, joy = 0, kick = 0, runner = 9, sent = -1, grumble = -9; const air = [], folk = [], aim = { on: false, x: 0, y: 0, p: 0, yaw: 0, key: 0 }, pouch = HAND.clone(), pv = new V(), live = new Map(), streak = []; let si = 0;
  const say = document.createElement('p'); say.className = 'round'; C.area.append(say); let sayT = 0; const shout = (t, s = 1.7) => { say.textContent = t; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); sayT = s; };
  const crowd = document.createElement('ul'); crowd.className = 'gm-live'; C.area.append(crowd);

  /* ------------------------------------------------------------------ the people */
  const hipOf = (k) => w.people[k].joints[0].v.y, person = (o) => { const k = C.who(n)[0]; const f = { kind: k, id: 1 + n % 11, n: n++, t: 0, out: 0, duck: 0, tag: C.tag('tag--ask', ICON[KIND[o.want]]), ...o }; folk.push(f); return f; };
  const SPOTS = [[7.9, LANE], [5.0, LANE + 2.0], [4.6, LANE - 1.45], [7.5, LANE + 2.6], [2.4, LANE + 1.9], [7.9, LANE - 1.5]];
  const here = () => folk.filter((f) => !f.out), want = () => (n < 4 ? n : Math.floor(Math.random() * 4));
  const come = () => { const open = SPOTS.map((_, i) => i).filter((i) => !here().some((f) => f.i === i)); if (!open.length) return; const i = n < 3 ? n : open[Math.floor(Math.random() * open.length)], [x, z] = SPOTS[i]; person({ i, want: want(), hx: x, hz: z, at: L(x, 0, z + (n < 3 ? .6 : 5.2)) }); };
  const mount = (r) => { const f = person({ ring: r, want: want(), at: L(0, 0, 0) }); f.hx = 0; f.hz = 0; return f; };
  const run = () => { const deep = Math.random() < .5; person({ run: 1, want: -1, at: L(deep ? 8.6 : 6.9, 0, LANE + 6), v: -2.5 }).tag.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="30" cy="8" r="5" fill="#1b2030"/><path d="M27 16l-10 3-4 8M27 16l-3 13 8 6 1 10M24 29l-5 8-10 2M27 16l6 8 8 1" fill="none" stroke="#1b2030" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; folk[folk.length - 1].tag.classList.add('tag--run'); C.pop('Quick!', folk[folk.length - 1].at.clone().setY(fl + 2.2), 'rise--gold'); };
  const next = () => { if (round === 2) { load = Math.min(load, .5); return; } const a = here().filter((f) => f.want >= 0); item = a.length ? a[Math.floor(Math.random() * a.length)].want : item; load = 0; };
  const begin = (r) => {
    round = r; left = ROUNDS[r].secs; rest = 0; here().forEach((f) => { f.out = .95; f.tag.remove(); });
    if (r === 0) { come(); come(); come(); item = folk[0].want; C.words(ROUNDS[0].say, 5); C.show('pull', () => pouch); } if (r === 1) { shout('On the swings'); mount(1); mount(2); come(); next(); runner = 6; }
    if (r === 2) { item = 3; shout('Coffee for everyone!', 2.2); sound.fanfare(); [1, 2].forEach((i) => slide.ride(i, 0)); for (let i = 0; i < 10; i++) { const x = 4.4 + (i % 2) * 1.7 + (i % 3) * .35, z = LANE - 1.5 + Math.floor(i / 2) * 1.05; person({ rush: 1, want: 3, i: 90 + i, hx: x, hz: z, at: L(x, 0, z + 5 + i * .2) }); } load = 1; }
  }; begin(0);

  /* ------------------------------------------------------------------ the throw */
  const start = (p, yaw) => { const s = mix(5.0, 14.2, p), e = mix(.70, .185, Math.sqrt(p)); return new V(Math.cos(e) * Math.cos(yaw) * s, Math.sin(e) * s, Math.cos(e) * Math.sin(yaw) * s); };
  const meets = (p, f) => { const dy = p.y - f.at.y; return Math.hypot(p.x - f.at.x, p.z - f.at.z) < (f.ring ? .52 : .46) && dy > .25 && dy < 2.0; };
  /** which ring, if any, is passed or struck between two points */
  const ringAt = (x0, p) => { for (let i = 0; i < 3; i++) { const r = slide.ringPos(i); if ((x0 - r.x) * (p.x - r.x) > 0 || x0 === p.x) continue; const dy = p.y - r.y, dz = p.z - r.z, d = Math.hypot(dy, dz); if (d < .84) return { i, r, d, dy, dz, clean: d < .56 }; } return null; };
  const go = () => {
    if (load < 1 || air.length > 5 || rest) return; const h = C.mesh(geo[item], bright); air.push({ h, i: item, p: HAND.clone(), v: start(aim.p, aim.yaw), r: 0, t: 0, was: HAND.x, spin: Math.random() * 6, rest: 0, near: new Set() });
    pv.set(9 + aim.p * 16, 1.5, -aim.yaw * 6); kick = .4 + aim.p * .6; sound.whoosh(.35, .10 + aim.p * .16); sound.note(Math.round(aim.p * 7)); C.shown(); next();
  };
  const take = (q) => { const dx = q.x - aim.x, dy = q.y - aim.y, H = Math.min(w.size[1], 760), back = dy >= -8 ? 1 : -1, was = Math.floor(aim.p * 6); aim.p = clamp((Math.hypot(dx, dy) - 10) / (H * .34)); aim.yaw = clamp(-back * dx / (H * .75) * (1.2 - aim.p * .45), -.62, .62); if (Math.floor(aim.p * 6) > was) sound.pop(); };
  const got = (o, f) => {
    row++; best = Math.max(best, row); caught++; const pts = f.rush ? 1 + o.r : (f.run ? 5 : 1) + o.r * 2 + (row >= 3 ? 1 : 0); score += pts; sound.ding(Math.min(2, row - 1)); C.pop(`+${pts}`, o.p, o.r || f.run ? 'rise--big' : ''); C.petals(o.p, 8 + o.r * 10); if (o.r) sound.fanfare(); if (o.r === 3) { triples++; joy = 1.6; C.burst(o.p.clone().setY(o.p.y + .6), 40); shout('All three!'); C.live({ s: score, e: 1 }); } else if (f.run) { shout('Caught on the run!'); joy = .9; } else if (row % 5 === 0) { shout(`${row} in a row`); joy = .7; }
    if (f.rush) { f.happy = 1.1; f.tag.classList.add('gone'); o.h.visible = false; return; } f.out = .001; f.got = o.h; f.tag.remove(); if (o.r === 1 && !o.told && caught < 9 && round === 0) C.words('Through a ring: worth more.');
  };
  return {
    /** for the robots in build/bots.js, and the film */
    peek() {
      const reach = (f, t) => { if (f.run) return new V(f.at.x, f.at.y, f.at.z + f.v * t); if (!f.ring) return f.at; const a = slide.ringPos(f.ring, t); return new V(a.x, a.y - .55 - hipOf(f.kind), a.z); };
      const trial = (f, p, yaw) => { const v = start(p, yaw), q = HAND.clone(); let was = q.x, r = 0; for (let t = 0; t < 2.4; t += 1 / 60) { v.y -= 9.81 / 60; was = q.x; q.addScaledVector(v, 1 / 60); const e = ringAt(was, q); if (e && e.i !== (f.ring ?? -1)) { if (!e.clean || e.d > .46) return -1; r++; } const a = reach(f, t), dy = q.y - a.y; if (Math.hypot(q.x - a.x, q.z - a.z) < .33 && dy > .45 && dy < 1.8) return 1 + r; if (q.y < fl + .1) return -1; } return -1; };
      const them = here().filter((f) => (f.want === item || f.run) && f.t > .6 && !(f.happy > 0)); return { round, air: air.length, ready: load >= 1 && !rest, who: them[0] && them[0].at, trial, them, best() { let b = null, s = 0; for (const f of them) { const a = reach(f, .7), y0 = Math.atan2(a.z - HAND.z, a.x - HAND.x); for (let p = .08; p <= 1; p += .03) for (const k of [-.03, 0, .03]) { const c = trial(f, p, y0 + k); if (c > s) { s = c; b = [p, y0 + k]; } } } return b; }, pull(p, yaw) { const h = Math.min(w.size[1], 760), d = p * h * .34 + 10, x = clamp(-yaw * h * .75 / (1.2 - p * .45), -d * .95, d * .95); return [x, Math.sqrt(d * d - x * x)]; } };
    },
    heard(name, d) { live.set(name, d.s); if (d.e) { C.words(`${name}: all three rings!`); sound.ding(1); } crowd.replaceChildren(...[...live].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, s]) => { const li = document.createElement('li'); li.textContent = `${k} ${s}`; return li; })); },
    down(q) { Object.assign(aim, { on: true, x: q.x, y: q.y, p: 0, yaw: 0 }); if (load < 1 && load > .4) load = 1; }, move(q) { if (aim.on && q.held) take(q); }, up(q) { if (!aim.on) return; take(q); aim.on = false; if (aim.p > .05) go(); },
    fire(on) { if (on) { aim.key = .001; aim.p = 0; } else if (aim.key) { aim.key = 0; go(); } },
    step(real) {
      slow = Math.max(0, slow - real); const dt = real * (slow > 0 ? .32 : 1); joy = Math.max(0, joy - real); if (sayT > 0 && (sayT -= real) <= 0) say.textContent = '';
      if (!rest) { left -= dt; if (round === 2 && left < 3.05 && Math.ceil(left) !== Math.ceil(left + dt) && left > 0) sound.knock(); if (left <= 0) rest = .001; } else { rest += dt; if (rest > (round < 2 ? 1.3 : 1.6) && !air.some((o) => !o.rest)) { if (round < 2) begin(round + 1); else { slide.ride(1, 0); slide.ride(2, 0); joy = 2; C.live({ s: score }); return C.finish(score, score >= 100 ? 3 : score >= 40 ? 2 : score > 3 ? 1 : 0, `${score} points`); } } }
      C.hud(`${score} points`, rest ? '' : `${Math.max(0, Math.ceil(left))} s`); if (score !== sent) { sent = score; C.live({ s: score }); } load = Math.min(1, load + dt * (round === 2 ? 9 : 5)); if (round === 1) [1, 2].forEach((i) => slide.ride(i, .26 + i * .03));
      if (C.keys.x) aim.yaw = clamp(aim.yaw + C.keys.x * real * .7, -.62, .62); if (aim.key) { aim.key += real; aim.p = .5 - .5 * Math.cos(aim.key * 1.9); }
      // the path it will take, fading as it goes
      const show = (aim.on ? aim.p > .05 : !!aim.key || !!C.keys.x) && !rest; if (show) { const v = start(aim.p, aim.yaw), p = HAND.clone(); let on = true; for (let i = 0; i < 20; i++) { for (let k = 0; k < 3; k++) { v.y -= 9.81 * .0165; p.addScaledVector(v, .0165); } if (p.y < fl + .06) on = false; on ? dots.at(i, p.x, p.y, p.z, (1.2 - i * .045) * (1 + .18 * Math.sin(C.G.t * 9 - i))) : dots.hide(i); } } else for (let i = 0; i < 20; i++) dots.hide(i);
      // the pouch has weight: it follows the hand, and swings past when it is let go
      const pull = (aim.on || aim.key) && !rest ? aim.p : 0, to = new V(HAND.x - pull * 1.05 * Math.cos(aim.yaw), HAND.y - pull * .34, HAND.z - Math.sin(aim.yaw) * pull * 1.3), k = pull ? 620 : 420, c = pull ? 38 : 9; pv.addScaledVector(to.sub(pouch), k * real); pv.multiplyScalar(Math.exp(-c * real)); pouch.addScaledVector(pv, real); if (pouch.distanceTo(HAND) > 1.6) pouch.sub(HAND).setLength(1.6).add(HAND);
      hold.forEach((h, i) => { h.visible = i === item && load > .02 && !rest; if (h.visible) { h.position.copy(pouch).y -= .10 + (1 - load) * .3; h.scale.setScalar(1.05 * sm(load)); h.rotation.set(0, C.G.t * .6, pull * .55); } }); tips.forEach((t, i) => { const m = pouch.clone().add(new V(0, 0, (i ? 1 : -1) * .10)); band.rod(i, t, m, .020 - pull * .006); }); band.rod(2, pouch.clone().add(new V(0, 0, -.10)), pouch.clone().add(new V(0, 0, .10)), .026);
      for (let q = air.length - 1; q >= 0; q--) {
        const o = air[q]; o.t += dt; if (!o.rest) for (let s = 0; s < 4 && !o.done; s++) {
          o.v.y -= 9.81 * dt / 4; o.was = o.p.x; o.p.addScaledVector(o.v, dt / 4); const e = !o.hitBack && ringAt(o.was, o.p); if (e && !folk.some((f) => f.ring === e.i && !f.out && meets(o.p, f))) { if (e.clean) { o.r++; slide.nudge(e.i, .10); sound.ding(o.r - 1); if (o.word) o.word.t = 9; o.word = C.pop(['Ring', 'Two rings', 'All three'][o.r - 1], new V(e.r.x, e.r.y + .2 + o.r * .3, e.r.z), 'rise--gold'); if (o.r > 1) slow = .55; } else { slide.nudge(e.i, .30); sound.knock(); sound.bump(.12); o.hitBack = 1; row = 0; o.v.x *= -.32; const g = e.d < .7 ? -1 : 1; o.v.y += g * e.dy / e.d * 2.2; o.v.z += g * e.dz / e.d * 2.2; o.p.x = e.r.x + Math.sign(o.v.x) * .16; } }
          for (const f of folk) { if (f.out || o.done || f.happy > 0) continue; if (meets(o.p, f)) { if (f.run || f.want === o.i) { o.done = 1; got(o, f); } else if (!o.hitBack) { row = 0; o.hitBack = 1; f.duck = .5; sound.bump(.2); if (C.G.t - grumble > 1.6) { grumble = C.G.t; C.pop(`I asked for ${NAME[f.want]}`, o.p); } o.v.set(-1.4, 2.2, (Math.random() - .5) * 2); } break; } if (!o.near.has(f) && Math.hypot(o.p.x - f.at.x, o.p.z - f.at.z) < 1.0 && Math.abs(o.p.y - f.at.y - 1.3) < .8) { o.near.add(f); if (o.v.length() > 8 && f.want !== o.i) { f.duck = .45; if (C.G.t - grumble > 1.6) grumble = C.G.t, C.pop(['Whoa!', 'Close!', 'Hey!'][f.n % 3], f.at.clone().setY(f.at.y + 2.1)); } } }
          if (o.p.y < fl + .10 && o.v.y < 0) { o.p.y = fl + .10; if (o.v.y < -1.2) { o.v.y *= -.38; o.v.x *= .6; o.v.z *= .6; if (!o.hitBack) { o.hitBack = 1; row = 0; } sound.knock(); } else o.rest = .001; }
        }
        if (!o.rest && o.v.length() > 7 && (o.dot = (o.dot || 0) + dt) > .018) { o.dot = 0; streak[si = (si + 1) % 36] = { p: o.p.clone(), t: 1, r: o.r }; }
        if (o.done) { air.splice(q, 1); continue; } if (o.rest) o.rest += dt; o.spin += dt * (o.rest ? 0 : 6); o.h.position.copy(o.p); o.h.rotation.set(o.rest ? 1.5 : Math.sin(o.spin) * .6, o.spin, 0); o.h.scale.setScalar(mix(1.05, 1.6, clamp(o.t * 2.5)) * clamp(1 - (o.rest - 1.4) * 3)); if (o.rest > 1.8 || o.t > 6) { o.h.visible = false; air.splice(q, 1); }
      }
      for (let i = 0; i < 36; i++) { const s = streak[i]; if (!s || s.t <= 0) { trail.hide(i); continue; } s.t -= dt * 2.6; trail.at(i, s.p.x, s.p.y, s.p.z, Math.max(.001, s.t) * (.8 + s.r * .45)); }
      /* people come in from the street, ask, and leave happy. Once in a while somebody runs past */
      if (!rest) { const a = here(); if (round === 0 && a.filter((f) => !f.run).length < 3) { come(); if (!here().some((f) => f.want === item)) next(); } if (round === 1) { [1, 2].forEach((r) => { if (!folk.some((f) => f.ring === r)) { mount(r); if (!here().some((f) => f.want === item)) next(); } }); if (a.filter((f) => !f.ring && !f.run).length < 1) { come(); if (!here().some((f) => f.want === item)) next(); } } if (round < 2 && (runner -= dt) < 0 && left > 4) { runner = 10 + Math.random() * 4; run(); } }
      for (let q = folk.length - 1; q >= 0; q--) {
        const f = folk[q]; f.t += dt; f.duck = Math.max(0, f.duck - dt); if (f.happy > 0 && (f.happy -= dt) <= 0 && !f.out) f.tag.classList.remove('gone');
        if (f.out) { f.out += dt; if (f.out > .9) { if (f.ring) { f.at.y += (fl - f.at.y) * Math.min(1, dt * 7); f.ring = 0; } f.at.x += dt * .4; f.at.z += dt * 2.8; f.at.y = f.at.y > fl + .02 ? mix(f.at.y, fl, Math.min(1, dt * 8)) : fl; } if (f.got) { f.got.scale.setScalar(1.3); f.got.position.set(f.at.x - .22, f.at.y + 1.15, f.at.z + .16); } if (f.out > 3) { if (f.got) f.got.visible = false; folk.splice(q, 1); } continue; }
        if (f.ring) { const a = slide.ringPos(f.ring); f.at.set(a.x, a.y - .57 - hipOf(f.kind), a.z); f.turn = -Math.PI / 2; } else if (f.run) { f.at.z += f.v * dt; f.turn = f.v < 0 ? Math.PI : 0; if (f.at.z < O.z + LANE - 1.1) f.v = Math.abs(f.v); if (f.v > 0 && f.at.z > O.z + LANE + 5.5) { f.tag.remove(); folk.splice(q, 1); continue; } }
        else { const d = L(f.hx, 0, f.hz + (round === 1 ? Math.sin(f.t * 1.1 + f.n * 2) * .8 : 0)).sub(f.at); d.y = 0; const m = d.length(); f.walk = m > .06; f.at.addScaledVector(d, Math.min(1, dt * (f.rush ? 5 : 3.4) / Math.max(m, .3))); f.turn = f.walk && m > .3 ? Math.atan2(d.x, d.z) : -Math.PI / 2; }
        C.place(f.tag, new V(f.at.x, f.at.y + (f.ring ? 2.45 : 2.0), f.at.z)); f.tag.classList.toggle('first', f.want === item || !!f.run); f.tag.hidden = !!f.rush && f.i % 2 > 0;
      }
    },
    folk(now) { for (const f of folk) { const cheer = f.out ? f.out < .9 : f.happy > 0 || joy > 0; let p; if (f.ring) { p = POSE.sit(now, f.n); if (cheer || f.want === item) { const q = cheer ? POSE.cheer(now + f.n) : POSE.wave(now + f.n); for (const j of [2, 3, 4, 5]) if (q[j]) p[j] = q[j]; } } else p = f.run || (f.out && f.out >= .9) ? POSE.walk(now * 13 + f.n, 1.3) : cheer ? POSE.cheer(now + f.n * .3) : f.duck ? POSE.jump(sm(f.duck * 2.4)) : f.walk ? POSE.walk(now * 8 + f.n, .8) : f.want === item ? POSE.wave(now + f.n) : POSE.stand(now, f.n); C.person(f.kind, f.id, f.at, f.out && f.out >= .9 ? .15 : f.turn ?? -Math.PI / 2, p); } },
    cam(port) { const p = (aim.on || aim.key) && !rest ? aim.p : 0; kick *= .92; const j = C.CALM ? 0 : kick, zoom = slow > 0 && !C.CALM ? 7 : 0; return { soft: 7, ...(port ? { eye: L(-4.0 - p * .35 + j * .25, 3.0, LANE + .25), look: L(4.6, 1.2, LANE + .22), fov: 68 - zoom } : { eye: L(-3.5 - p * .4 + j * .3, 2.85, LANE + 1.75), look: L(4.4, 1.35, LANE + .3), fov: 60 - p * 3 - zoom }) }; },
    off() { slide.ride(1, 0); slide.ride(2, 0); },
  };
};

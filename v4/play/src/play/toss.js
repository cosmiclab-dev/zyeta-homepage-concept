// 7-Eleven, the first floor. Pull back and let go: snacks fly to the people who asked for them. A flat, brave throw goes
// through the ring swings on the way, and every ring makes it worth more.
import { ICON } from './icons.js';
export default (C) => {
  const { V, slide, sound, POSE, clamp, mix, w } = C, KIND = ['cup', 'crisps', 'bun', 'coffee'], NAME = ['a cold drink', 'crisps', 'a bun', 'a coffee'], TIME = 60, L = (x, y, z) => slide.local(x, -z, y, new V()), LANE = -7.45, HAND = L(-1.15, 1.02, LANE), fl = L(0, 0, 0).y;
  const mat = slide.mat, dots = C.pool(C.ballGeo(.045, '#FFFFFF', .8, 7, 8), mat, 18), geo = KIND.map((k) => C.goods[k].geometry), hold = geo.map((g) => { const h = C.mesh(g, mat); h.visible = false; return h; });
  let left = TIME, score = 0, row = 0, caught = 0, n = 0, item = 0, load = 0, thrown = 0; const air = [], folk = [], aim = { on: false, x: 0, y: 0, p: 0, yaw: 0, key: 0 };
  const spots = [[7.9, LANE], [5.2, LANE + 1.5], [5.0, LANE - 1.25], [7.6, LANE + 1.9], [3.0, LANE + 1.35], [8.1, LANE - 1.4]];
  const come = () => { const free = spots.findIndex((_, i) => !folk.some((f) => f.i === i && !f.out)); if (free < 0) return; const i = n < 3 ? [0, 1, 2][n] : (() => { let k; do k = Math.floor(Math.random() * spots.length); while (folk.some((f) => f.i === k && !f.out)); return k; })(), [x, z] = spots[i], [kind, id] = C.who(n), want = n < 4 ? n : Math.floor(Math.random() * 4); folk.push({ i, kind, id: 1 + n % 11, want, x, z, hx: x, hz: z, at: L(x, 0, z + 5.5), t: 0, wait: 0, tag: C.tag('tag--ask', ICON[KIND[want]]), n: n++ }); void kind; void id; };
  const next = () => { const wants = folk.filter((f) => !f.out).map((f) => f.want); item = wants.length ? wants[Math.floor(Math.random() * wants.length)] : Math.floor(Math.random() * 4); load = 0; };
  come(); come(); come(); item = folk[0].want; C.words('Pull back, aim and let go.', 5); C.show('pull');
  /** where a throw goes: a gentle one is a lob, a strong one is flat */
  const start = (p, yaw) => { const s = mix(5.0, 14.2, p), e = mix(.70, .185, Math.sqrt(p)); return new V(Math.cos(e) * Math.cos(yaw) * s, Math.sin(e) * s, Math.cos(e) * Math.sin(yaw) * s); };
  const fly = (o, dt) => { o.v.y -= 9.81 * dt; o.was = o.p.x; o.p.addScaledVector(o.v, dt); };
  const go = () => { if (load < 1 || air.length > 4) return; const h = C.mesh(geo[item], mat); h.scale.setScalar(1.5); air.push({ h, i: item, p: HAND.clone(), v: start(aim.p, aim.yaw), r: 0, t: 0, was: HAND.x, spin: Math.random() * 6, rest: 0 }); thrown++; sound.whoosh(.35, .12 + aim.p * .12); C.shown(); next(); };
  const take = (q) => { const dx = q.x - aim.x, dy = q.y - aim.y, H = Math.min(w.size[1], 760), back = dy >= -8 ? 1 : -1; aim.p = clamp((Math.hypot(dx, dy) - 10) / (H * .34)); aim.yaw = clamp(-back * dx / (H * .75) * (1.2 - aim.p * .45), -.62, .62); };
  return {
    /** for the robots in build/bots.js */
    peek() { const f = folk.find((q) => !q.out && q.want === item && q.t > .8); return { air: air.length, ready: load >= 1, hand: HAND, start, who: f && f.at, pull(p, yaw) { const h = Math.min(w.size[1], 760), d = p * h * .34 + 10, s = -yaw * h * .75 / (1.2 - p * .45), x = clamp(s, -d * .95, d * .95); return [x, Math.sqrt(d * d - x * x)]; } }; },
    down(q) { if (load < 1) load = 1; Object.assign(aim, { on: true, x: q.x, y: q.y, p: 0, yaw: 0 }); }, move(q) { if (aim.on) take(q); }, up(q) { if (!aim.on) return; take(q); aim.on = false; if (aim.p > .04) go(); },
    fire(on) { if (on) { aim.key = .001; aim.p = 0; } else if (aim.key) { aim.key = 0; go(); } },
    step(dt) {
      left -= dt; C.hud(`${score} points`, `${Math.max(0, Math.ceil(left))} s`); load = Math.min(1, load + dt * 5); const late = TIME - left;
      if (C.keys.x) aim.yaw = clamp(aim.yaw + C.keys.x * dt * .7, -.62, .62); if (aim.key) { aim.key += dt; aim.p = .5 - .5 * Math.cos(aim.key * 1.9); }
      const show = aim.on ? aim.p > .04 : !!aim.key || !!C.keys.x; if (show) { const o = { p: HAND.clone(), v: start(aim.p, aim.yaw), was: 0 }; for (let i = 0; i < 18; i++) { for (let k = 0; k < 3; k++) fly(o, .0175); o.p.y < fl + .05 ? dots.hide(i) : dots.at(i, o.p.x, o.p.y, o.p.z, 1.25 - i * .045); } } else for (let i = 0; i < 18; i++) dots.hide(i);
      hold.forEach((h, i) => { h.visible = i === item && load > .02; if (h.visible) { const pull = aim.on || aim.key ? aim.p : 0; h.position.set(HAND.x - pull * .42, HAND.y - .05 - pull * .14 - (1 - load) * .5, HAND.z - Math.sin(aim.yaw) * pull * .4); h.scale.setScalar(1.05); h.rotation.set(0, C.G.t * .8, pull * .5); } });
      for (let k = air.length - 1; k >= 0; k--) {
        const o = air[k]; o.t += dt; if (!o.rest) for (let s = 0; s < 4 && !o.done; s++) {
          fly(o, dt / 4);
          slide.rings.forEach((r) => { if ((o.was - r.x) * (o.p.x - r.x) <= 0 && o.was !== o.p.x) { const dy = o.p.y - r.y, dz = o.p.z - r.z, d = Math.hypot(dy, dz); if (d < .55 && o.v.x > 0) { o.r++; slide.nudge(slide.rings.indexOf(r), .25); sound.ding(o.r - 1); C.pop(['Ring', 'Two rings', 'All three'][o.r - 1], new V(r.x, r.y + .2 + o.r * .3, r.z), 'rise--gold'); } else if (d < .84) { slide.nudge(slide.rings.indexOf(r), 1.1); sound.knock(); o.v.x *= -.32; const k2 = d < .7 ? -1 : 1; o.v.y += k2 * dy / d * 2.2; o.v.z += k2 * dz / d * 2.2; o.p.x = r.x + Math.sign(o.v.x) * .16; } } });
          for (const f of folk) if (!f.out && !o.done && o.p.y > f.at.y + .25 && o.p.y < f.at.y + 2.0 && Math.hypot(o.p.x - f.at.x, o.p.z - f.at.z) < .46) {
            o.done = 1; if (f.want === o.i) { row++; caught++; const pts = 1 + o.r * 2 + (row >= 3 ? 1 : 0); score += pts; f.out = .001; f.got = o.h; f.tag.remove(); sound.ding(Math.min(2, row - 1)); if (o.r) sound.fanfare(); C.pop(`+${pts}`, o.p, o.r ? 'rise--big' : ''); C.petals(o.p, 8 + o.r * 10); if (row === 3) C.words('Three in a row. One extra from now on.'); else if (o.r === 1 && caught < 6) C.words('Through a ring: worth more.'); } else { row = 0; sound.bump(.2); C.pop(`I asked for ${NAME[f.want]}`, o.p); o.done = 0; o.v.set(-1.4, 2.2, (Math.random() - .5) * 2); o.hitBack = 1; break; }
          }
          if (o.p.y < fl + .10 && o.v.y < 0) { o.p.y = fl + .10; if (o.v.y < -1.2) { o.v.y *= -.38; o.v.x *= .6; o.v.z *= .6; if (!o.hitBack) { o.hitBack = 1; row = 0; } sound.knock(); } else o.rest = .001; }
        }
        if (o.done) { air.splice(k, 1); continue; } if (o.rest) o.rest += dt; o.spin += dt * (o.rest ? 0 : 5); o.h.position.copy(o.p); o.h.rotation.set(o.rest ? 1.5 : Math.sin(o.spin) * .5, o.spin, 0); o.h.scale.setScalar(mix(1.05, 1.6, clamp(o.t * 2.5)) * clamp(1 - (o.rest - 1.4) * 3)); if (o.rest > 1.8 || o.t > 6) { o.h.visible = false; air.splice(k, 1); }
      }
      // people come in from the street, ask, wander a little more as time goes on, and leave happy
      const many = late < 16 ? 3 : 4; if (folk.filter((f) => !f.out).length < many && left > 3) { come(); if (!folk.some((f) => !f.out && f.want === item)) next(); }
      for (let k = folk.length - 1; k >= 0; k--) { const f = folk[k]; f.t += dt; if (f.out) { f.out += dt; if (f.out > .9) { f.x += dt * .4; f.z += dt * 2.6; } const g = L(f.x, 0, f.z); f.at.lerp(g, Math.min(1, dt * 6)); if (f.got) { f.got.scale.setScalar(1.3); f.got.position.set(f.at.x - .22, f.at.y + 1.15, f.at.z + .16); } if (f.out > 3) { if (f.got) f.got.visible = false; folk.splice(k, 1); } continue; }
        const sway = late < 14 ? 0 : late < 34 ? .55 : .95, to = L(f.hx, 0, f.hz + Math.sin(f.t * (late > 34 ? 1.5 : .9) + f.n * 2) * sway); const d = to.sub(f.at); d.y = 0; const m = d.length(); f.walk = m > .05; f.at.addScaledVector(d, Math.min(1, dt * 3.2 / Math.max(m, .3))); f.x = f.at.x - L(0, 0, 0).x; f.z = f.at.z - L(0, 0, 0).z; f.turn = f.walk ? Math.atan2(d.x, d.z) : -Math.PI / 2; C.place(f.tag, new V(f.at.x, f.at.y + 2.0, f.at.z)); f.tag.classList.toggle('first', f.want === item); }
      if (left <= 0) C.finish(score, score >= 40 ? 3 : score >= 16 ? 2 : score > 3 ? 1 : 0, `${score} points`);
    },
    folk(now) { for (const f of folk) C.person(f.kind, f.id, f.at, f.out ? (f.out > .9 ? .2 : -Math.PI / 2) : -Math.PI / 2, f.out ? (f.out < .9 ? POSE.cheer(now) : POSE.walk(now * 9)) : f.want === item ? POSE.wave(now + f.n) : f.walk ? POSE.walk(now * 6 + f.n, .5) : POSE.stand(now, f.n)); },
    cam(port) { const p = aim.on || aim.key ? aim.p : 0; return port ? { eye: L(-3.7 - p * .3, 2.5, LANE), look: L(5, 1.05, LANE), fov: 66 } : { eye: L(-3.8 - p * .35, 2.05, LANE + .1), look: L(6, 1.12, LANE + .1), fov: 52 - p * 3 }; },
  };
};

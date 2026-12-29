// IFF. Three scents rise from their bottles. Sweep the air to carry each one to the people whose ring has its colour.
// A ring of two colours wants both.
export default (C, id) => {
  const { V, THREE, sound, clamp, mix, sm, POSE } = C, r = C.room(id), mat = C.roomMat(r.glow), glow0 = r.glow.value.clone(), port = C.port, X = port ? 1.75 : 3.7, Y0 = .62, Y1 = port ? 4.0 : 3.55, Z = -.75, COL = ['#FFC21F', '#F0588A', '#35C6A0'], NAME = ['citrus', 'rose', 'mint'], N = C.w.low ? 90 : 130, BEADS = 18;
  const LEVELS = [
    { from: [[-.78, 0]], to: [[.62, .52, [0]]], say: 'Sweep the air towards the yellow ring.' },
    { from: [[-.85, 0], [.85, 1]], to: [[-.42, .62, [1]], [.42, .62, [0]]], say: 'Now two. Each ring wants its own colour.' },
    { from: [[-.8, 2]], to: [[.70, .22, [2]], [.70, .84, [2]]], breeze: -.55, say: 'There is a breeze in here. Push against it.' },
    { from: [[-.85, 0], [.85, 1]], to: [[-.50, .80, [1, 0]], [.50, .80, [0, 1]]], say: 'Two colours in a ring: they like a blend. Bring both.' },
    { from: [[-.9, 0], [0, 1], [.9, 2]], to: [[-.66, .74, [2, 1]], [.04, .60, [0, 2]], [.70, .74, [1, 0]]], breeze: .28, say: 'Everything at once. Take your time.' },
  ];
  const drops = COL.map((c) => C.pool(C.ballGeo(.044, c, .55, 7, 8), mat, N, r.root)), beads = COL.map((c) => C.pool(C.ballGeo(.075, c, .7, 7, 10), mat, BEADS * 3, r.root)), dull = COL.map((c) => { const k = new THREE.Color(c).lerp(new THREE.Color('#5a5650'), .55); return C.pool(C.ballGeo(.052, `#${k.getHexString()}`, 0, 5, 8), mat, BEADS * 3, r.root); }), wind = C.pool(C.ballGeo(.03, '#FFFFFF', .6, 7, 6), mat, 60, r.root);
  const bottle = COL.map((c) => { const g = C.group(r.root); C.mesh(paintLathe(c), mat, g); C.mesh(C.boxGeo(.10, .09, .10, '#E8D9B8', 0, 3), mat, g).position.y = .47; g.visible = false; return g; });
  function paintLathe(c) { return C.paint(new THREE.LatheGeometry([[0, 0], [.17, .0], [.20, .04], [.20, .26], [.13, .33], [.055, .36], [.055, .43], [0, .43]].map((q) => new THREE.Vector2(...q)), 20), c, 5, 0); }
  let lv = -1, L = null, t = 0, won = 0, tint = 0, last = null, cur = null; const P = [], gust = [], rings = [], p = new V();
  const next = () => { lv++; L = LEVELS[lv]; won = 0; P.length = 0; gust.length = 0; rings.length = 0; for (const [u, v, cols] of L.to) rings.push({ x: u * X, y: mix(Y0, Y1, v), cols, have: cols.map(() => 0), full: 0, i: rings.length, pulse: 0 }); [0, 1, 2].forEach((c) => { bottle[c].visible = false; }); for (const [u, c] of L.from) { bottle[c].visible = true; bottle[c].position.set(u * X, .14, Z); } beads.concat(dull).forEach((q) => { for (let i = 0; i < q.n; i++) q.hide(i); }); C.words(L.say, 4.5); };
  next(); C.show('sweep'); const need = (g) => BEADS / g.cols.length, plane = () => [r.root.localToWorld(new V(0, 0, Z)), new V(0, 0, 1).transformDirection(r.root.matrixWorld)], spot = (q) => { const h = C.hit(q, ...plane()); return h && r.root.worldToLocal(h); };
  const blow = (x, y, vx, vy) => { const s = Math.hypot(vx, vy); if (s < .05) return; const k = Math.min(1, 7 / s); gust.push({ x, y, vx: vx * k, vy: vy * k, t: 1 }); if (gust.length > 60) gust.shift(); };
  const emit = L ? [0, 0, 0] : null;
  return {
    peek() { const job = []; for (const g of rings) g.cols.forEach((c, j) => { if (g.have[j] < need(g) - .01) { const u = L.from.find((q) => q[1] === c)[0] * X; job.push([u - Math.sign(g.x - u) * .3, .95, g.x, g.y]); } }); return { job: job.length ? job : null, world: (x, y) => r.root.localToWorld(new V(x, y, Z)) }; },
    down(q) { const s = spot(q); last = s && { x: s.x, y: s.y, at: C.G.t }; }, move(q) { if (!q.held) return; const s = spot(q); if (!s) return; if (!last) { last = { x: s.x, y: s.y, at: C.G.t }; return; } const dx = s.x - last.x, dy = s.y - last.y, d = Math.hypot(dx, dy); if (d < .16) return; const dt = Math.max(.012, C.G.t - last.at), n = Math.min(6, Math.ceil(d / .3)), sp = clamp(d / dt, 2.2, 7) / d; for (let i = 1; i <= n; i++) blow(last.x + dx * i / n, last.y + dy * i / n, dx * sp, dy * sp); last = { x: s.x, y: s.y, at: C.G.t }; C.shown(); if (Math.random() < .12) sound.whoosh(.25, .05); }, up() { last = null; },
    step(dt) {
      if (won < 1e-6) t += dt; C.hud(`${lv + 1} of ${LEVELS.length}`, `${t.toFixed(0)} s`);
      const k = C.keys; if (k.x || k.y || k.fire) { cur ||= { x: 0, y: 2, a: 0 }; cur.x = clamp(cur.x + k.x * dt * 3.2, -X, X); cur.y = clamp(cur.y + k.y * dt * 3.2, Y0, Y1); if ((k.x || k.y) && C.G.t - cur.a > .05) { cur.a = C.G.t; blow(cur.x, cur.y, k.x * 4.5, k.y * 4.5); C.shown(); } }
      // scent rises from each bottle
      if (!won) for (const [u, c] of L.from) { emit[c] += dt * (C.w.low ? 15 : 20); while (emit[c] > 1) { emit[c]--; if (P.reduce((a, q) => a + (q.c === c), 0) < N) P.push({ c, x: u * X + (Math.random() - .5) * .1, y: .62, vx: (Math.random() - .5) * .2, vy: .8, t: 0, life: 6 + Math.random() * 3, w: Math.random() * 6 }); } }
      for (let i = gust.length - 1; i >= 0; i--) { gust[i].t -= dt / 1.5; if (gust[i].t <= 0) gust.splice(i, 1); }
      for (let i = P.length - 1; i >= 0; i--) {
        const q = P[i]; q.t += dt; let ax = Math.sin(C.G.t * 1.7 + q.w + q.y * 2) * .35, ay = .34 * (1 - (q.y - Y0) / (Y1 - Y0)) - .02; for (const g of gust) { const dx = q.x - g.x, dy = q.y - g.y, e = dx * dx + dy * dy; if (e < .75) { const f = Math.exp(-e * 5.2) * g.t * 6.5; ax += (g.vx - q.vx) * f * .55; ay += (g.vy - q.vy) * f * .55; } }
        if (L.breeze) ax += L.breeze * (.6 + .4 * Math.sin(C.G.t * .8)) * clamp(q.y - .8);
        let gone = q.t > q.life || won; for (const g of rings) { const dx = g.x - q.x, dy = g.y - q.y, e = Math.hypot(dx, dy); if (e > .75) continue; const j = g.cols.indexOf(q.c); if (j >= 0 && g.have[j] < need(g)) { ax += dx / e * 7; ay += dy / e * 7; if (e < .30) { g.have[j] = Math.min(need(g), g.have[j] + .34); g.pulse = 1; gone = 1; if (Math.random() < .25) sound.note(Math.floor(g.have[j])); } } else if (e < .5 && !g.full) { ax -= dx / e * 5; ay -= dy / e * 5; } }
        q.vx += ax * dt; q.vy += ay * dt; const dr = Math.exp(-dt * .9); q.vx *= dr; q.vy *= dr; q.x += q.vx * dt; q.y += q.vy * dt; if (Math.abs(q.x) > X + .25) { q.x = Math.sign(q.x) * (X + .25); q.vx *= -.4; } if (q.y > Y1 + .25) { q.y = Y1 + .25; q.vy *= -.3; } if (q.y < .35) { q.y = .35; q.vy = Math.abs(q.vy); } if (gone) P.splice(i, 1);
      }
      const nn = [0, 0, 0]; for (const q of P) { const f = clamp(q.t * 5) * clamp((q.life - q.t) * 1.5); drops[q.c].at(nn[q.c]++, q.x, q.y, Z + Math.sin(q.w + C.G.t) * .10, f * (1 + .3 * Math.sin(q.w * 3))); } drops.forEach((d, c) => { for (let i = nn[c]; i < N; i++) d.hide(i); }); for (let i = 0; i < 60; i++) { const g = gust[i]; g && i % 2 === 0 ? wind.at(i, g.x + (1 - g.t) * g.vx * .25, g.y + (1 - g.t) * g.vy * .25, Z + .1, g.t) : wind.hide(i); }
      // every ring is a string of beads: they light as the scent arrives
      const bi = [0, 0, 0], di = [0, 0, 0]; for (const g of rings) { g.pulse *= Math.exp(-dt * 6); const cols = g.cols.length, R = .40 + g.pulse * .04 + (g.full ? .05 * Math.sin(Math.min(1, g.full * 3) * Math.PI) : 0), cnt = g.cols.map(() => 0); for (let b = 0; b < BEADS; b++) { const j = b % cols, c = g.cols[j], a = b / BEADS * Math.PI * 2 + C.G.t * .25, lit = cnt[j]++ < g.have[j] - .01; const y = g.y + Math.sin(a) * R, x = g.x + Math.cos(a) * R; (lit ? beads[c].at(bi[c]++, x, y, Z) : dull[c].at(di[c]++, x, y, Z)); } if (!g.full && g.have.every((h) => h >= need(g) - .01)) { g.full = .001; sound.ding(2); C.petals(r.root.localToWorld(p.set(g.x, g.y, Z)).clone(), 18, g.cols.map((c) => COL[c])); C.pop(g.cols.length > 1 ? `${NAME[g.cols[0]]} and ${NAME[g.cols[1]]}`.replace(/^./, (a) => a.toUpperCase()) : 'Lovely', p.clone(), 'rise--gold'); } if (g.full) g.full += dt; } [0, 1, 2].forEach((c) => { for (let i = bi[c]; i < BEADS * 3; i++) beads[c].hide(i); for (let i = di[c]; i < BEADS * 3; i++) dull[c].hide(i); });
      const all = rings.every((g) => g.full); if (all) { if (!won) sound.fanfare(); won += dt; if (won > 1.5) { if (lv + 1 < LEVELS.length) next(); else { C.burst(r.root.localToWorld(p.set(0, 2.8, Z)).clone(), 40); return C.finish(+t.toFixed(1), t < 75 ? 3 : t < 130 ? 2 : 1, `${t.toFixed(0)} seconds`, true); } } }
      // the room takes on the colour of what has been delivered
      const sum = new V(); let n = 0; for (const g of rings) g.cols.forEach((c, j) => { const k2 = g.have[j] / need(g), q = new THREE.Color(COL[c]); sum.x += q.r * k2; sum.y += q.g * k2; sum.z += q.b * k2; n += k2; }); tint += (clamp(n / rings.length) - tint) * Math.min(1, dt * 2); if (n > .01) r.glow.value.copy(glow0).lerp(sum.multiplyScalar(1 / n).multiply(glow0).multiplyScalar(1.7), tint * .55);
    },
    folk(now) { for (const g of rings) { const [k, i] = C.who(g.i * 2 + lv + 5), q = C.inside(r, g.x, .12, Z - 1.1, new V()); C.person(k, i, q, r.turn, g.full ? POSE.cheer(now + g.i) : POSE.stand(now, g.i)); } },
    cam: (pt) => ({ eye: C.inside(r, 0, pt ? 2.3 : 2.1, pt ? 6.4 : 3.0, new V()), look: C.inside(r, 0, pt ? 2.2 : 1.62, -4, new V()), fov: pt ? 58 : 53 }),
    off() { r.glow.value.copy(glow0); },
  }; void sm;
};

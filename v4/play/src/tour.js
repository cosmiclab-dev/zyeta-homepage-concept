// The ride: one road that passes every part of the website. Scrolling moves the auto along it, from stop to stop.
// The auto is still driven for real: this only decides where to steer and how fast.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** corners of the road, always in the lane that keeps left. The work comes first, the brief last. The first stretch is
 *  only driven once: after the last stop the road joins again where that stretch ends */
const W = [[-4, -53.4], [-9, -55.4], [-15, -55.4], [-20, -53.4], [-53.2, -53.2]];      // the north street, round the crates
const JOIN = [30, 43.2], ROAD = [[-52.4, 43.2], JOIN, [41.4, 43.2], [41.4, 1.4], [29, 1.0], [25, -.7], [20, -.7], [15, 1.0], [-53.2, 1.4], [-53.2, 43.2], [-1.1, 43.2], [-1.1, -1.7], [41.4, -1.7], [41.4, -53.2], ...W, [-53.2, -1.7], [1.1, -1.7], [1.1, 43.2], [41.4, 43.2], [41.4, -53.2], ...W, [-53.2, -1.7], [1.1, -1.7], [1.1, 43.2], JOIN];
/** id, where to stop, what to look at, and half the size of what can be clicked, in the order of the ride */
export const STOPS = [
  { id: 'seven-eleven-bengaluru', at: [-5, 1.3], see: [-5, 3.2, -14], top: 9.4, box: [11.4, 5, 7] },
  { id: 'seven-eleven-phase-2', at: [-49.2, 1.4], see: [-65.2, 2.3, 0], top: 6.3, box: [4.2, 2.6, 4.9] },
  { id: 'iff-hyderabad', at: [-53.2, 41.2], see: [-65.2, 2.3, 45], top: 6.3, box: [4.2, 2.6, 4.9] },
  { id: 'linkedin-bengaluru', at: [36.4, -1.7], see: [59.2, 2.3, 0], top: 6.3, box: [4.2, 2.6, 4.9] },
  { id: 'tdcx-hyderabad', at: [33, -53.3], see: [59.2, 2.3, -55], top: 6.3, box: [4.2, 2.6, 4.9] },
  { id: 'services', at: [1.1, 31.6], see: [-10.2, 1.5, 31.6], top: 4.6, box: [3, 1.8, 3.8] },
  { id: 'careers', at: [41.4, -16], see: [45, 5.0, -24], top: 7.4, box: [2.2, 4.6, 3] },
  { id: 'studio', at: [8, -53.3], see: [8, 2.2, -46.8], top: 5.2, box: [5.6, 2.4, 1.6] },
  { id: 'insights', at: [-30, -1.7], see: [-30, 2.1, -8.4], top: 5.0, box: [5.6, 2.4, 1.6] },
  { id: 'contact', at: [20.6, 43.2], see: [16.5, 1.6, 39.4], top: 3.9, box: [1.8, 1.7, 1.3] },
];

export function buildTour(car, traffic, seen = () => false) {
  const P = [], H = .5; { const n = ROAD.length, pts = [ROAD[0]]; for (let i = 1; i < n - 1; i++) { const p = ROAD[i], a = ROAD[i - 1], b = ROAD[i + 1], da = Math.hypot(p[0] - a[0], p[1] - a[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), c = Math.min(5.4, da * .45, db * .45), A = [p[0] + (a[0] - p[0]) / da * c, p[1] + (a[1] - p[1]) / da * c], B = [p[0] + (b[0] - p[0]) / db * c, p[1] + (b[1] - p[1]) / db * c]; for (let j = 0; j <= 10; j++) { const t = j / 10, u = 1 - t; pts.push([A[0] * u * u + p[0] * 2 * u * t + B[0] * t * t, A[1] * u * u + p[1] * 2 * u * t + B[1] * t * t]); } }
    pts.push(ROAD[n - 1]); let left = 0; for (let i = 1; i < pts.length; i++) { const [x, z] = pts[i - 1], [x1, z1] = pts[i], d = Math.hypot(x1 - x, z1 - z); while (left < d) { P.push([x + (x1 - x) * left / d, z + (z1 - z) * left / d]); left += H; } left -= d; } }
  const N = P.length, LEN = N * H, first = (q, from) => { let i = Math.ceil(from / H); while (i < N && Math.hypot(P[i][0] - q[0], P[i][1] - q[1]) > 1.6) i++; let b = i; for (let k = i; k < Math.min(N, i + 12); k++) if (Math.hypot(P[k][0] - q[0], P[k][1] - q[1]) < Math.hypot(P[b][0] - q[0], P[b][1] - q[1])) b = k; return b * H; };
  const PRE = first(JOIN, 0), LOOP = LEN - PRE, norm = (s) => (s < LEN ? Math.max(0, s) : PRE + ((s - PRE) % LOOP)), at = (s) => { s = norm(s) / H; const i = s | 0, f = s - i, a = P[i], b = P[i + 1] || P[Math.round(PRE / H)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }, dir = (s) => { const a = at(s - .5), b = at(s + .6); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  /** metres from here to there along the road, always forwards */
  const ahead = (s, to) => { s = norm(s); const d = to - s; return d >= -.001 || s < PRE ? d : d + LOOP; }, gap = (s, to) => { const d = ahead(s, to); return d > LOOP / 2 && norm(s) >= PRE ? d - LOOP : d; };
  { let s = PRE; for (const q of STOPS) { s = q.s = first(q.at, s + 1); q.h = dir(q.s); } }
  const local = (x, z, from, span) => { let best = 1e9, s = from; for (let v = from - span; v <= from + span; v += H) { const p = at(v), d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; s = v; } } return Math.max(0, s); };
  const T = { on: false, s: 0, goal: 0, hold: null, at, dir, ahead: (q) => ahead(T.s, q.s), off: 0, idle: 0, jam: 0, passed: null, stops: STOPS, stop(id) { return STOPS.find((q) => q.id === id); },
    /** the road passes some streets twice. Take the pass that leads to the wanted place, or to the first place not yet seen */
    find(to) { const x = car.pos.x, z = car.pos.z, h = Math.atan2(car.fwd.x, car.fwd.z), cost = (i) => Math.hypot(P[i][0] - x, P[i][1] - z) + Math.abs(wrap(dir(i * H) - h)) * 1.6; let best = 1e9; const c = P.map((_, i) => { const d = cost(i); if (d < best) best = d; return d; }), near = []; for (let i = 0; i < N; i++) if (c[i] < best + 1.4 && c[i] <= (c[i - 1] ?? 1e9) && c[i] < (c[i + 1] ?? 1e9)) near.push(i * H);
      const rank = (s) => { if (to) return ahead(s, to.s); const q = T.next(s), i = STOPS.indexOf(q); return (seen(q.id) ? 1e4 : i * 1e3) + ahead(s, q.s) / LOOP; }; T.s = near.reduce((a, b) => (rank(b) < rank(a) ? b : a)); const p = at(T.s); T.off = Math.hypot(p[0] - x, p[1] - z); return T.off; },
    begin() { if (!T.on) { T.find(); T.goal = T.s; T.on = true; T.idle = T.jam = 0; } }, end() { T.on = false; },
    next(s = T.on ? T.s : (T.find(), T.s)) { return STOPS.reduce((b, q) => (ahead(s + 1.6, q.s) < ahead(s + 1.6, b.s) ? q : b)); },
    /** metres along the road; never further than the next stop, so every stop is seen */
    push(m) { T.begin(); const g = T.goal - T.s; let stop = 26; if (T.hold !== null) { const d = gap(T.s, T.hold); if (d > -2 && d < stop) stop = Math.max(0, d); } for (const q of STOPS) { const d = gap(T.s, q.s); if (q === T.passed) { if (d < -4 || d > 12) T.passed = null; else continue; } if (d > -1.2 && d < stop) stop = Math.max(0, d); } T.goal = T.s + clamp(g + m, -9, stop); T.idle = 0; }, go(q) { T.begin(); T.goal = T.s + ahead(T.s, q.s); T.idle = 0; },
    /** a clear piece of road just ahead, for when something has blocked the way */
    clear() { let s = T.s + 3; for (let k = 0; k < 8; k++, s += 2.5) { const p = at(s); if (traffic.every((t) => Math.hypot(t.x - p[0], t.z - p[1]) > 4.2)) break; } return s; },
    /** steer, called before the physics; returns false when there is nothing left to do */
    drive(dt, i) {
      const yaw = Math.atan2(car.fwd.x, car.fwd.z), v = car.speed; T.s = local(car.pos.x, car.pos.z, T.s, 7); const r = T.goal - T.s, back = r < -.8 && v < 1; const far = Math.abs(r);
      if (far < .7 && Math.abs(v) < .5) { i.go = 0; i.turn = 0; i.brake = true; T.idle += dt; return T.idle < .3; }
      const look = 2.6 + Math.abs(v) * .42, p = at(T.s + (back ? -look : look)), a = Math.atan2(p[0] - car.pos.x, p[1] - car.pos.z); let e = wrap(a - yaw + (back ? Math.PI : 0)); let bend = 0; for (let k = 2; k < 11; k += 3) bend = Math.max(bend, Math.abs(wrap(dir(T.s + k) - yaw))); let top = back ? 3 : bend > .5 ? 5 : bend > .22 ? 7.5 : 11.5; if (Math.abs(e) > 1) top = Math.min(top, 3);
      if (!back) for (const t of traffic) { const dx = t.x - car.pos.x, dz = t.z - car.pos.z, f = dx * car.fwd.x + dz * car.fwd.z, side = Math.abs(dx * car.fwd.z - dz * car.fwd.x); if (f > 0 && f < 11 && side < 1.7) top = Math.min(top, Math.max(0, (f - 3.6) * .9)); }
      const want = Math.min(top, Math.sqrt(2 * 2.7 * Math.max(0, far - .35))), sp = Math.abs(v); i.turn = clamp(e * (back ? -2 : 2.3), -1, 1); i.brake = sp > want + 1.1 || (far < .5 && sp > .3) || (r < -.8 && v > 1); i.go = i.brake ? 0 : clamp((want - sp) * .9, 0, 1) * (back ? -1 : 1);
      T.jam = far > 1.5 && sp < .3 ? T.jam + dt : Math.max(0, T.jam - dt * 2); return true;
    } };
  T.firstAt = (x, z) => first([x, z], 0); return T;
}

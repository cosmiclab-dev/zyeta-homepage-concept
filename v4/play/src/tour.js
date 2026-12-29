// The ride: one road that passes every part of the website. Scrolling moves the auto along it, from stop to stop.
// The auto is still driven for real: this only decides where to steer and how fast.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** corners of the road, in the lane that keeps left; the last leads back to the first */
const ROAD = [[-53.2, 43.2], [41.4, 43.2], [41.4, 1.4], [29, 1.0], [25, -.7], [20, -.7], [15, 1.0], [-53.2, 1.4], [-53.2, 43.2], [-1.1, 43.2], [-1.1, -1.7], [41.4, -1.7], [41.4, -53.2], [-4, -53.4], [-9, -55.4], [-15, -55.4], [-20, -53.4], [-53.2, -53.2]];
/** id, where to stop, what to look at, and half the size of what can be clicked, in the order of the ride */
export const STOPS = [
  { id: 'contact', at: [20.6, 43.2], see: [16.5, 1.6, 39.4], top: 3.9, box: [1.8, 1.7, 1.3] },
  { id: 'seven-eleven-bengaluru', at: [-5, 1.3], see: [-5, 3.2, -14], top: 9.4, box: [11.4, 5, 7] },
  { id: 'insights', at: [-30, 1.4], see: [-30, 2.1, -8.4], top: 5.0, box: [5.6, 2.4, 1.6] },
  { id: 'seven-eleven-phase-2', at: [-49.2, 1.4], see: [-64.5, 3.1, 0], top: 5.8, box: [.9, 1.9, 3] },
  { id: 'iff-hyderabad', at: [-53.2, 41.2], see: [-64.5, 3.1, 45], top: 5.8, box: [.9, 1.9, 3] },
  { id: 'services', at: [-1.1, 31.6], see: [-10.2, 1.5, 31.6], top: 4.6, box: [3, 1.8, 3.8] },
  { id: 'linkedin-bengaluru', at: [36.4, -1.7], see: [57.3, 3.1, 0], top: 5.8, box: [.9, 1.9, 3] },
  { id: 'careers', at: [41.4, -16], see: [45, 5.0, -24], top: 7.4, box: [2.2, 4.6, 3] },
  { id: 'tdcx-hyderabad', at: [41.4, -48], see: [57.3, 3.1, -55], top: 5.8, box: [.9, 1.9, 3] },
  { id: 'studio', at: [8, -53.3], see: [8, 2.2, -46.8], top: 5.2, box: [5.6, 2.4, 1.6] },
];

export function buildTour(car, traffic) {
  const P = [], H = .5; { const n = ROAD.length, pts = []; for (let i = 0; i < n; i++) { const p = ROAD[i], a = ROAD[(i + n - 1) % n], b = ROAD[(i + 1) % n], da = Math.hypot(p[0] - a[0], p[1] - a[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]); if (da < .1 || db < .1) continue; const c = Math.min(5.4, da * .45, db * .45), A = [p[0] + (a[0] - p[0]) / da * c, p[1] + (a[1] - p[1]) / da * c], B = [p[0] + (b[0] - p[0]) / db * c, p[1] + (b[1] - p[1]) / db * c]; for (let j = 0; j <= 10; j++) { const t = j / 10, u = 1 - t; pts.push([A[0] * u * u + p[0] * 2 * u * t + B[0] * t * t, A[1] * u * u + p[1] * 2 * u * t + B[1] * t * t]); } }
    pts.push(pts[0]); let left = 0; for (let i = 1; i < pts.length; i++) { const [x, z] = pts[i - 1], [x1, z1] = pts[i], d = Math.hypot(x1 - x, z1 - z); while (left < d) { P.push([x + (x1 - x) * left / d, z + (z1 - z) * left / d]); left += H; } left -= d; } }
  const N = P.length, LEN = N * H, mod = (s) => ((s % LEN) + LEN) % LEN, at = (s) => { s = mod(s) / H; const i = s | 0, f = s - i, a = P[i % N], b = P[(i + 1) % N]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }, dir = (s) => { const a = at(s - .5), b = at(s + .5); return Math.atan2(b[0] - a[0], b[1] - a[1]); }, gap = (a, b) => mod(b - a + LEN / 2) - LEN / 2;
  const near = (x, z, h, from, span) => { let best = 1e9, s = 0; const go = (i) => { const p = P[((i % N) + N) % N], d = Math.hypot(p[0] - x, p[1] - z) + (h === null ? 0 : Math.abs(wrap(dir(i * H) - h)) * 1.6); if (d < best) { best = d; s = i * H; } }; if (from === undefined) for (let i = 0; i < N; i++) go(i); else for (let i = Math.floor((from - span) / H); i <= (from + span) / H; i++) go(i); return s; };
  for (const q of STOPS) { let b = 1e9; for (let i = 0; i < N; i++) { const d = Math.hypot(P[i][0] - q.at[0], P[i][1] - q.at[1]); if (d < b - .01) { b = d; q.s = i * H; } } q.h = dir(q.s); }
  STOPS.sort((a, b) => mod(a.s - STOPS[0].s) - mod(b.s - STOPS[0].s));
  const T = { on: false, s: 0, goal: 0, len: LEN, at, dir, off: 0, idle: 0, jam: 0, passed: null, stops: STOPS, stop(id) { return STOPS.find((q) => q.id === id); },
    find() { T.s = near(car.pos.x, car.pos.z, Math.atan2(car.fwd.x, car.fwd.z)); const p = at(T.s); T.off = Math.hypot(p[0] - car.pos.x, p[1] - car.pos.z); return T.off; },
    begin() { if (!T.on) { T.find(); T.goal = T.s; T.on = true; T.idle = T.jam = 0; } }, end() { T.on = false; },
    next(s = T.on ? T.s : (T.find(), T.s)) { return STOPS.reduce((b, q) => (mod(q.s - s - 1.6) < mod(b.s - s - 1.6) ? q : b)); },
    /** metres along the road; never further than the next stop, so every stop is seen */
    push(m) { T.begin(); const g = gap(T.s, T.goal); let stop = 26; for (const q of STOPS) { const d = gap(T.s, q.s); if (q === T.passed) { if (d < -4 || d > 12) T.passed = null; else continue; } if (d > -1.2 && d < stop) stop = Math.max(0, d); } T.goal = T.s + clamp(g + m, -9, stop); T.idle = 0; }, go(q) { T.begin(); T.goal = T.s + mod(q.s - T.s); T.idle = 0; },
    /** a clear piece of road just ahead, for when something has blocked the way */
    clear() { let s = T.s + 3; for (let k = 0; k < 8; k++, s += 2.5) { const p = at(s); if (traffic.every((t) => Math.hypot(t.x - p[0], t.z - p[1]) > 4.2)) break; } return s; },
    /** steer, called before the physics; returns false when there is nothing left to do */
    drive(dt, i) {
      const yaw = Math.atan2(car.fwd.x, car.fwd.z), v = car.speed; T.s = near(car.pos.x, car.pos.z, null, T.s, 7); const r = T.goal - T.s > LEN / 2 || T.goal - T.s < -LEN / 2 ? gap(T.s, T.goal) : T.goal - T.s, back = r < -.8 && v < 1; const far = Math.abs(r);
      if (far < .7 && Math.abs(v) < .5) { i.go = 0; i.turn = 0; i.brake = true; T.idle += dt; return T.idle < .3; }
      const look = 2.6 + Math.abs(v) * .42, p = at(T.s + (back ? -look : look)), a = Math.atan2(p[0] - car.pos.x, p[1] - car.pos.z); let e = wrap(a - yaw + (back ? Math.PI : 0)); let bend = 0; for (let k = 2; k < 11; k += 3) bend = Math.max(bend, Math.abs(wrap(dir(T.s + k) - yaw))); let top = back ? 3 : bend > .5 ? 5 : bend > .22 ? 7.5 : 11.5; if (Math.abs(e) > 1) top = Math.min(top, 3);
      if (!back) for (const t of traffic) { const dx = t.x - car.pos.x, dz = t.z - car.pos.z, f = dx * car.fwd.x + dz * car.fwd.z, side = Math.abs(dx * car.fwd.z - dz * car.fwd.x); if (f > 0 && f < 11 && side < 1.7) top = Math.min(top, Math.max(0, (f - 3.6) * .9)); }
      const want = Math.min(top, Math.sqrt(2 * 2.7 * Math.max(0, far - .35))), sp = Math.abs(v); i.turn = clamp(e * (back ? -2 : 2.3), -1, 1); i.brake = sp > want + 1.1 || (far < .5 && sp > .3) || (r < -.8 && v > 1); i.go = i.brake ? 0 : clamp((want - sp) * .9, 0, 1) * (back ? -1 : 1);
      T.jam = far > 1.5 && sp < .3 ? T.jam + dt : Math.max(0, T.jam - dt * 2); return true;
    } };
  return T;
}

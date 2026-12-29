// The map of the street plan: a small one beside the road that turns with you, and the whole city when it is opened.
// Everything on it is read from the same data the city and the physics use, so it cannot drift from the streets.
const BOX = { x: -76, z: -67, w: 147, h: 128 }, TAU = Math.PI * 2;
const C = { road: '#bdb29d', walk: '#efe4cc', roof: '#d6c6a4', edge: '#c3b18b', green: '#a3c98a', tree: '#7fae69', ink: '#1b2030', sun: '#ffb21a', red: '#c8321f', me: '#0b6b43' };

/** the plan itself, drawn once. s: how many pixels to a metre */
function plan(D, rooms, s) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(BOX.w * s); c.height = Math.round(BOX.h * s); g.scale(s, s); g.translate(-BOX.x, -BOX.z);
  const rect = (x, z, hx, hz, t, r = 0) => { g.save(); g.translate(x, z); g.rotate(-t); g.beginPath(); g.roundRect(-hx, -hz, hx * 2, hz * 2, r); g.fill(); g.restore(); };
  g.fillStyle = C.road; g.fillRect(BOX.x, BOX.z, BOX.w, BOX.h); const flat = D.col.boxes.filter((b) => b[4] < .1), tall = D.col.boxes.filter((b) => b[4] > 2 && b[3] > 1.5 && b[5] > 1.5);
  for (const b of flat) { g.fillStyle = b[0] > -27 && b[0] < -26 && b[2] > 0 ? C.green : C.walk; rect(b[0], b[2], b[3], b[5], b[6], 1.6); }
  g.strokeStyle = '#ffffffa6'; g.lineWidth = .28; g.setLineDash([2.2, 2.6]); g.beginPath(); for (const [x, z, x1, z1] of [[-59, 0, 51, 0], [-59, -55, 51, -55], [-59, 45, 51, 45], [-55, -59, -55, 49], [0, 4, 0, 41], [43, -59, 43, 49]]) { g.moveTo(x, z); g.lineTo(x1, z1); } g.stroke(); g.setLineDash([]);
  g.fillStyle = C.tree; for (const k of ['rain', 'pink', 'palm']) for (const t of D.place[k] || []) { g.beginPath(); g.arc(t[0], t[2], k === 'rain' ? 2.1 : 1.3, 0, TAU); g.fill(); }
  g.fillStyle = C.edge; for (const b of tall) rect(b[0], b[2], b[3], b[5], b[6], .5); g.fillStyle = C.roof; for (const b of tall) rect(b[0], b[2] - .5, b[3] - .1, b[5] - .2, b[6], .5);
  g.fillStyle = '#e59a86'; for (const r of rooms) rect(r.x + Math.sin(r.turn) * -4.2, r.z + Math.cos(r.turn) * -4.2, 4.7, 4.15, r.turn, .6); rect(-5, -14, 11, 6, 0, .6);
  return c;
}

/** X: data, rooms, stops, small (canvas), large (canvas), now() gives what is on the map this moment */
export function buildMap(X) {
  const art = plan(X.data, X.rooms, 6), OFF = new Set([...X.rooms.map((r) => r.id), 'seven-eleven-bengaluru']);
  const fit = (cv) => { const r = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } return r; };
  const dot = (g, x, y, r, fill, ring = '#fff', w = 2) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = ring; g.fill(); g.beginPath(); g.arc(x, y, r - w, 0, TAU); g.fillStyle = fill; g.fill(); };
  const arrow = (g, x, y, a, r, fill) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .78, r * .82); g.lineTo(0, r * .42); g.lineTo(-r * .78, r * .82); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = fill; g.fill(); g.restore(); };
  /** what stands on the map, placed by at(x, z) which returns [x, y, inside] */
  const marks = (g, n, at, k, beat, turn) => {
    for (const q of X.stops) { const p = at(q.at[0], q.at[1]), next = q === n.next; if (!p[2] && !next) continue; const o = OFF.has(q.id); if (next) { g.beginPath(); g.arc(p[0], p[1], (o ? 8.5 : 7) * k * (1.25 + beat * .35), 0, TAU); g.fillStyle = `rgba(200,50,31,${(.42 - beat * .3).toFixed(2)})`; g.fill(); } dot(g, p[0], p[1], (o ? 7 : 5.2) * k, next ? C.red : o ? C.sun : '#fff', next ? '#fff' : C.ink, 1.8 * k); }
    if (n.person) { const p = at(...n.person); g.save(); g.translate(p[0], p[1]); dot(g, 0, 0, 8.5 * k, '#1f5fa8', '#fff', 2 * k); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -2.2 * k, 1.9 * k, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 4 * k, 3.4 * k, Math.PI, TAU); g.fill(); g.restore(); }
    for (const f of n.folk || []) { const p = at(f.x, f.z); dot(g, p[0], p[1], 6.5 * k, f.colour, '#1b2030', 1.8 * k); }
    for (const f of n.friends) { const p = at(f.x, f.z); arrow(g, p[0], p[1], Math.PI - f.h + turn, 7 * k, f.colour); }
  };
  return {
    /** the small one: the road ahead is always up */
    small(beat) {
      const cv = X.small; if (!cv.clientWidth) return; const r = fit(cv), g = cv.getContext('2d'), W = cv.width, H = cv.height, n = X.now(), s = Math.min(W, H) / 78, cx = W / 2, cy = H * .60, turn = n.h - Math.PI, k = r * (cv.clientWidth < 120 ? .82 : 1);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.walk; g.fillRect(0, 0, W, H); g.translate(cx, cy); g.rotate(turn); g.scale(s / 6, s / 6); g.drawImage(art, (BOX.x - n.x) * 6, (BOX.z - n.z) * 6); g.setTransform(1, 0, 0, 1, 0, 0);
      const c = Math.cos(turn), q = Math.sin(turn), pad = 11 * r, at = (x, z) => { const dx = (x - n.x) * s, dz = (z - n.z) * s; let X1 = dx * c - dz * q, Y1 = dx * q + dz * c; const m = Math.max(1, X1 > 0 ? X1 / (W - cx - pad) : -X1 / (cx - pad), Y1 > 0 ? Y1 / (H - cy - pad) : -Y1 / (cy - pad)); return [cx + X1 / m, cy + Y1 / m, m < 1.02]; };
      marks(g, n, at, k, beat, turn); arrow(g, cx, cy, 0, 9 * k, C.me);
    },
    /** the whole city, north up */
    large(beat) { const cv = X.large; if (!cv.clientWidth) return; const r = fit(cv), g = cv.getContext('2d'), n = X.now(), s = cv.width / BOX.w, at = (x, z) => [(x - BOX.x) * s, (z - BOX.z) * s, true]; g.imageSmoothingQuality = 'high'; g.drawImage(art, 0, 0, cv.width, cv.height); const k = r * (cv.clientWidth < 460 ? .9 : 1.25); marks(g, n, at, k, beat, 0); const p = at(n.x, n.z); arrow(g, p[0], p[1], Math.PI - n.h, 10.5 * k, C.me); },
    /** where a place is on the whole map, in percent */
    where: (x, z) => [(x - BOX.x) / BOX.w * 100, (z - BOX.z) / BOX.h * 100],
  };
}

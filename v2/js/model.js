// How a floor gets built: an architect's white card model, drawn in axonometric.
// Seven stages. The ceiling lifts off as a layer so the furniture can be seen going in.
import * as THREE from '../../vendor/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - clamp(t), 4);

export function createModel(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -80, 160);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xc9d3e6, 1.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.5); sun.position.set(-13, 24, 11); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 }); scene.add(sun);

  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...o });
  const card = M(0xf3f4f3), cardCut = M(0x2b3a5c), slabM = M(0xe3e6ea), timber = M(0xd9ab78), navy = M(0x2a3b63), coral = M(0xe07a5c), green = M(0x5e8f62), cobalt = M(0x2f62c9), lampM = M(0xffc65c), dark = M(0x26304a), rugM = M(0x9fb4d8), screen = M(0x1d2742, { roughness: 0.4 });
  const g = new THREE.Group(); scene.add(g);
  const L = { plan: new THREE.Group(), walls: new THREE.Group(), mep: new THREE.Group(), ceil: new THREE.Group(), furn: new THREE.Group(), people: new THREE.Group() };
  Object.values(L).forEach((x) => g.add(x));
  const mesh = (geo, mat, parent, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const W = 24, D = 15, H = 2.9;

  /* 1 the plate, its columns and the plan */
  mesh(box(W + 0.6, 0.5, D + 0.6), slabM, g, 0, -0.25, 0);
  mesh(box(W + 0.62, 0.09, D + 0.62), cardCut, g, 0, -0.32, 0);
  const cols = [];
  for (let x = -9; x <= 9; x += 6) for (const z of [-5.4, 5.4]) { const m = mesh(box(0.5, H, 0.5), card, g, x, H / 2, z); cols.push(m); }
  const pts = []; const line = (x1, z1, x2, z2) => { const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.25)); for (let i = 0; i < n; i++) pts.push(lerp(x1, x2, i / n), 0.02, lerp(z1, z2, i / n), lerp(x1, x2, (i + 1) / n), 0.02, lerp(z1, z2, (i + 1) / n)); };
  const WALLS = [[-12, -2, -7.2, -2], [-6, -2, -1.6, -2], [-6.6, -7.5, -6.6, -2], [-1.6, -7.5, -1.6, -2], [-12, 2.6, -8.4, 2.6], [-7, 2.6, -5, 2.6], [-5, 2.6, -5, 7.5], [5.4, -7.5, 5.4, -3.4], [5.4, -3.4, 8.2, -3.4], [9.6, -3.4, 12, -3.4]];
  line(-12, -7.5, 12, -7.5); line(12, -7.5, 12, 7.5); line(12, 7.5, -12, 7.5); line(-12, 7.5, -12, -7.5); WALLS.forEach((w) => line(...w));
  for (let x = -9; x <= 9; x += 6) line(x, -7.5, x, 7.5); for (const z of [-5.4, 0, 5.4]) line(-12, z, 12, z);
  const planGeo = new THREE.BufferGeometry(); planGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const plan = new THREE.LineSegments(planGeo, new THREE.LineBasicMaterial({ color: 0x2f62c9 })); L.plan.add(plan);

  /* 2 partitions, core, stair, glass */
  const walls = [];
  WALLS.forEach(([x1, z1, x2, z2]) => { const len = Math.hypot(x2 - x1, z2 - z1), geo = box(x1 === x2 ? 0.16 : len + 0.16, H, x1 === x2 ? len : 0.16); geo.translate(0, H / 2, 0); walls.push(mesh(geo, card, L.walls, (x1 + x2) / 2, 0, (z1 + z2) / 2)); });
  // cut faces: the dark poche of a section drawing, on top of every wall
  walls.forEach((w) => { const b = w.geometry.parameters; const c = new THREE.Mesh(box(b.width, 0.04, b.depth), cardCut); c.position.set(0, H + 0.02, 0); w.add(c); });
  const coreGeo = box(4.4, H, 3); coreGeo.translate(0, H / 2, 0); const core = mesh(coreGeo, card, L.walls, 1.4, 0, -0.4); walls.push(core);
  const cc = new THREE.Mesh(box(4.4, 0.04, 3), cardCut); cc.position.y = H + 0.02; core.add(cc);
  [-1.1, 1.1].forEach((x) => { const d = new THREE.Mesh(box(1.3, 2.1, 0.06), dark); d.position.set(x, 1.05, 1.51); core.add(d); });
  const glassM = new THREE.MeshStandardMaterial({ color: 0xaec4ea, transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false });
  const glass = []; [[0, -7.5, W, 0.05], [-12, 0, 0.05, D]].forEach(([x, z, w, d]) => { const ge = box(w, H, d); ge.translate(0, H / 2, 0); const m = mesh(ge, glassM, L.walls, x, 0, z); m.castShadow = false; glass.push(m); });
  for (let i = 0; i <= 12; i++) { const ge = box(0.06, H, 0.06); ge.translate(0, H / 2, 0); glass.push(mesh(ge, card, L.walls, -12 + i * 2, 0, -7.5)); }
  for (let i = 1; i <= 7; i++) { const ge = box(0.06, H, 0.06); ge.translate(0, H / 2, 0); glass.push(mesh(ge, card, L.walls, -12, 0, -7.5 + i * 2)); }

  /* 3 services: round ducts, branches, diffusers, a cable tray */
  const mep = [];
  const duct = (r, len, x, z, along, mat) => { const ge = new THREE.CylinderGeometry(r, r, len, 20); ge.rotateZ(Math.PI / 2); const m = mesh(ge, mat, L.mep, x, 3.3, z, along ? 0 : Math.PI / 2); mep.push(m); return m; };
  duct(0.34, 22, 0, -4.4, true, lampM); duct(0.34, 22, 0, 4.4, true, lampM); duct(0.26, 9, -10.9, 0, false, lampM);
  for (let x = -8; x <= 10; x += 3.6) { duct(0.15, 2.6, x, -5.9, false, lampM); duct(0.15, 2.6, x, 3.0, false, lampM); mep.push(mesh(box(0.7, 0.1, 0.7), card, L.mep, x, 3.05, 1.7)); }
  [-1.7, 6.4].forEach((z) => mep.push(mesh(box(22.6, 0.1, 0.42), cobalt, L.mep, 0, 3.55, z)));
  for (let x = -10; x <= 10; x += 4) mep.push(mesh(box(0.05, 0.05, 14), coral, L.mep, x + 0.8, 3.72, 0));

  /* 4 ceiling rafts and light bars */
  const ceil = [];
  [[-9.3, -4.75, 4.6, 4.6], [-4.1, -4.75, 4.2, 4.6], [-8.5, 5.1, 6.2, 4], [8.7, -5.5, 5.8, 3.4], [8.2, 2.6, 6.6, 7.4], [-1, 5, 6, 3.6]].forEach(([x, z, w, d]) => {
    const n = Math.round(w / 0.34); const ge = box(0.12, 0.3, d); const inst = new THREE.InstancedMesh(ge, card, n); const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { o.position.set(-w / 2 + (i + 0.5) * (w / n), 0, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
    inst.position.set(x, 2.85, z); inst.castShadow = true; L.ceil.add(inst); ceil.push(inst);
  });
  const glow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 0 });
  [[-9.3, -4.75], [-4.1, -4.75], [-8.5, 5.1], [8.7, -5.5], [7, 2.6], [9.6, 2.6], [-1, 5]].forEach(([x, z]) => ceil.push(mesh(box(0.12, 0.08, 3), glow, L.ceil, x, 2.62, z)));

  /* 5 furniture */
  const items = []; const add = (grp, x, z, ry = 0) => { grp.position.set(x, 0, z); grp.rotation.y = ry; L.furn.add(grp); items.push(grp); return grp; };
  const part = (grp, geo, mat, x, y, z, ry = 0) => mesh(geo, mat, grp, x, y, z, ry);
  const chairG = { s: box(0.46, 0.08, 0.46), b: box(0.46, 0.5, 0.07), l: new THREE.CylinderGeometry(0.03, 0.16, 0.42, 8) };
  const chair = (grp, x, z, ry, mat) => { const c = new THREE.Group(); part(c, chairG.s, mat, 0, 0.46, 0); part(c, chairG.b, mat, 0, 0.75, 0.22); part(c, chairG.l, dark, 0, 0.21, 0); c.position.set(x, 0, z); c.rotation.y = ry; grp.add(c); };
  const bench = (x, z) => { const b = new THREE.Group(); part(b, box(3, 0.07, 1.5), timber, 0, 0.74, 0); [-1.4, 1.4].forEach((q) => part(b, box(0.07, 0.72, 1.3), card, q, 0.36, 0)); part(b, box(2.9, 0.34, 0.05), rugM, 0, 0.94, 0);
    [-0.75, 0.75].forEach((q) => { part(b, box(0.72, 0.4, 0.04), screen, q, 1.08, -0.22); part(b, box(0.72, 0.4, 0.04), screen, q, 1.08, 0.22); chair(b, q, 1.12, 0, navy); chair(b, q, -1.12, Math.PI, navy); }); add(b, x, z); };
  [[6.4, 0], [6.4, 3], [6.4, 5.9], [10, 0], [10, 3], [10, 5.9]].forEach(([x, z]) => bench(x, z));
  const meet = (x, z, w, d, n, mat) => { const t = new THREE.Group(); part(t, box(w, 0.08, d), timber, 0, 0.74, 0); part(t, box(w * 0.5, 0.7, d * 0.3), card, 0, 0.36, 0); for (let i = 0; i < n; i++) { const q = -w / 2 + (i + 0.5) * (w / n); chair(t, q, d / 2 + 0.4, 0, mat); chair(t, q, -d / 2 - 0.4, Math.PI, mat); } add(t, x, z); };
  meet(-9.4, -4.8, 3.2, 1.3, 4, coral); meet(-4.1, -4.8, 2.4, 1.2, 3, cobalt); meet(8.8, -5.5, 3.6, 1.3, 4, green);
  const lounge = new THREE.Group(); part(lounge, new THREE.CylinderGeometry(2.1, 2.1, 0.03, 48), rugM, 0, 0.02, 0);
  [[0, -1.5, 2.6, 0.9, 0], [1.6, 0.1, 0.9, 2, 0]].forEach(([x, z, w, d]) => { part(lounge, box(w, 0.42, d), coral, x, 0.21, z); });
  part(lounge, box(2.6, 0.42, 0.24), coral, 0, 0.6, -1.86); part(lounge, box(0.24, 0.42, 2), coral, 1.95, 0.6, 0.1); part(lounge, new THREE.CylinderGeometry(0.55, 0.55, 0.32, 28), timber, -0.1, 0.17, 0); add(lounge, -1.2, 4.9);
  const cafe = new THREE.Group(); part(cafe, box(4.4, 1.05, 0.8), cobalt, 0, 0.52, 0); part(cafe, box(4.6, 0.07, 1), timber, 0, 1.08, 0); [-1.5, -0.5, 0.5, 1.5].forEach((x) => { part(cafe, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 16), lampM, x, 0.74, -0.95); part(cafe, new THREE.CylinderGeometry(0.03, 0.14, 0.72, 8), dark, x, 0.36, -0.95); }); add(cafe, -8.6, 5.6);
  const recep = new THREE.Group(); part(recep, box(3, 1.05, 0.7), timber, 0, 0.52, 0); part(recep, box(3.2, 0.08, 0.9), card, 0, 1.08, 0); add(recep, 2.4, -5.4);
  const leafG = new THREE.IcosahedronGeometry(0.42, 1), potG = new THREE.CylinderGeometry(0.28, 0.22, 0.5, 16);
  [[-11.4, 0.2], [-6, 0.4], [4.2, 6.8], [11.4, -2.6], [-1, -1], [4.6, -2.6], [-3.9, 6.9], [4.2, 1.7], [-0.2, -6.8], [-11.3, 7]].forEach(([x, z], i) => { const p = new THREE.Group(); part(p, potG, card, 0, 0.25, 0); part(p, leafG, green, 0, 0.95, 0); part(p, leafG, green, 0.2, 1.3, 0.12).scale.setScalar(0.75); part(p, leafG, green, -0.18, 1.2, -0.1).scale.setScalar(0.7); add(p, x, z, i); });
  items.forEach((o, i) => { o.userData.d = ((o.position.x + 12) / 24) * 0.5 + (i % 3) * 0.04; });

  /* 7 people, as card scale figures */
  const bodyG = new THREE.CapsuleGeometry(0.17, 0.85, 4, 12), headG = new THREE.SphereGeometry(0.15, 16, 12); const figM = [card, navy, coral, lampM, cobalt, card];
  const ppl = [[-7.4, 0.6], [-3.6, 0.2], [-2.7, 0.5], [2.2, 2.4], [3.1, 2.2], [4.4, 4.6], [8.3, 1.6], [8.1, 4.4], [2.2, -4.3], [-9.6, 4.1], [-7.7, 4], [-10.2, -0.6], [6.4, -2], [0, 6.9], [3.3, -7]].map(([x, z], i) => { const p = new THREE.Group(); const m = figM[i % 6]; part(p, bodyG, m, 0, 0.62, 0); part(p, headG, m, 0, 1.42, 0); p.position.set(x, 0, z); L.people.add(p); return p; });

  /* 6 lamps that actually light the floor */
  const lamps = [[-9.3, -4.75], [-4.1, -4.75], [-7.5, 4.8], [8.7, -5.2], [8.2, 1], [8.2, 5], [-0.6, 4.6]].map(([x, z]) => { const l = new THREE.PointLight(0xffb765, 0, 8.5, 1.4); l.position.set(x, 2.4, z); g.add(l); return l; });

  let progress = 0, active = false, w = 1, h = 1, lastP = -1, t0 = 0, spin = 0, spinT = 0;
  function resize() { w = canvas.clientWidth || 1; h = canvas.clientHeight || 1; renderer.setSize(w, h, false); lastP = -1; }

  const azim = [0.0, 0.62, 0.78, 0.7, 0.55, 0.42, 0.62], elev = [1.5, 0.68, 0.56, 0.66, 0.74, 0.7, 0.72], lift = [0, 0, 0, 0, 1, 1, 1], away = [0, 0, 0, 0, 0, 1, 1];
  const c1 = new THREE.Color(), night = new THREE.Color(0x6f86c4), day = new THREE.Color(0xffffff);

  function frame(now = 0, force) {
    if (!active && !force) return;
    spin += (spinT - spin) * 0.06;
    if (!force && Math.abs(progress - lastP) < 0.00005 && Math.abs(spin - t0) < 0.0004) return; // nothing moved: do not redraw
    lastP = progress; t0 = spin;
    const P = progress * 7, s = Math.min(6, Math.floor(P)), loc = P - s, st = (n) => clamp((P - n) / 0.62);
    const k = s === 0 ? 1 : ease(clamp(loc / 0.62)), pr = Math.max(0, s - 1), mix = (arr) => lerp(arr[pr], arr[s], k);

    // plan draws itself; walls rise out of it
    planGeo.setDrawRange(0, 2 * Math.floor((pts.length / 6) * clamp(P / 0.6)));
    const d2 = st(1); walls.forEach((m, i) => { const t = out(d2 * 1.7 - i * 0.06); m.scale.y = Math.max(0.001, t); m.visible = t > 0.001; });
    cols.forEach((m, i) => { const t = out(clamp(P / 0.5) * 1.6 - i * 0.06); m.scale.y = Math.max(0.001, t); m.position.y = (H / 2) * t; });
    glass.forEach((m, i) => { const t = out(d2 * 1.8 - 0.6 - i * 0.012); m.scale.y = Math.max(0.001, t); m.visible = t > 0.001; });

    // the lid: services and ceiling go in, then lift clear of the floor
    const up = mix(lift), gone = mix(away), d3 = st(2), d4 = st(3);
    mep.forEach((m, i) => { const t = out(d3 * 1.7 - i * 0.018); m.visible = t > 0.001; m.scale.setScalar(Math.max(0.001, t)); });
    L.mep.position.y = (1 - out(d3)) * 5 + up * 8.4 + gone * 26; L.mep.visible = L.ceil.visible = gone < 0.98;
    ceil.forEach((m, i) => { const t = out(d4 * 1.7 - i * 0.05); m.visible = t > 0.001; m.scale.set(1, 1, Math.max(0.001, t)); });
    L.ceil.position.y = (1 - out(d4)) * 2.4 + up * 6 + gone * 26;
    // lifted layers must not shade the floor below
    const cast = up < 0.4; mep.forEach((m) => { m.castShadow = cast; }); ceil.forEach((m) => { m.castShadow = cast; });

    const d5 = st(4); items.forEach((o) => { const t = out((d5 - o.userData.d) / 0.42); o.visible = t > 0.001; o.position.y = (1 - t) * 2.6; o.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * t)); });
    const d7 = st(6); ppl.forEach((o, i) => { const t = out(d7 * 1.8 - i * 0.055); o.visible = t > 0.001; o.scale.setScalar(Math.max(0.001, t * 1.2)); });

    // commissioning: the sun goes, the floor lights itself
    const d6 = ease(st(5)); lamps.forEach((l, i) => { l.intensity = 34 * clamp(d6 * 2.2 - i * 0.16); }); glow.emissiveIntensity = 3 * d6;
    sun.intensity = lerp(2.5, 0.55, d6); sun.color.copy(c1.set(0xfff1dc).lerp(night, d6)); hemi.intensity = lerp(1.7, 0.75, d6); hemi.color.copy(c1.copy(day).lerp(night, d6));

    // axonometric camera, fitted to the canvas so nothing ever leaves the frame
    const tall = w / h < 0.95, k2 = tall ? (s === 0 ? 0 : s === 1 ? k : 1) : 0;
    const az = mix(azim) + 0.42 * k2 + spin * (P > 1 ? 1 : 0), el = mix(elev) + 0.2 * k2;
    const cy = lerp(0.4, 4.9, up * (1 - gone)) + gone * 0.6; cam.position.set(Math.sin(az) * Math.cos(el) * 40, cy + Math.sin(el) * 40, Math.cos(az) * Math.cos(el) * 40); cam.lookAt(0, cy, 0);
    const fw = (Math.abs(Math.cos(az)) * W + Math.abs(Math.sin(az)) * D) + 2, fh = (Math.abs(Math.sin(az)) * W + Math.abs(Math.cos(az)) * D) * Math.sin(el) + Math.cos(el) * lerp(4.5, 13.5, up * (1 - gone)) + 1.5;
    const hw = Math.max(fw / 2, (fh / 2) * (w / h)), hh = hw * (h / w);
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  }
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); spinT = ((e.clientX - r.left) / r.width - 0.5) * 0.35; });
  canvas.addEventListener('pointerleave', () => { spinT = 0; });
  resize();
  return { frame, resize, setProgress(p) { progress = clamp(p, 0, 0.9999); }, setActive(v) { active = v; lastP = -1; } };
}

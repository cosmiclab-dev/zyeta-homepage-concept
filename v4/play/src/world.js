// Everything you see: the city, its props, people, traffic, the light and the camera's picture.
import * as THREE from 'three';
import { U, initDetail, CITY_V, CITY_F, PROP_V, PROP_F, LITE_V, LITE_F, SHUT_V, SHUT_F, DEPTH_F, SKY_V, SKY_F, PUFF_V, PUFF_F, SKID_V, SKID_F, POOL_V, POOL_F } from './shaders.js';
import { parts, tex, splitFine, V } from './load.js';
import { sunShadow } from './shadow.js';
import { crowd } from './people.js';
import { buildAuto, PAINTS } from './auto.js';
import { MAX } from './mates.js';
import { buildSite, inSite } from './build.js';
import { buildOffices, inRoom } from './offices.js';
import { weather, lightFor, applySky, turnSky, stepSky, buildRain } from './sky.js';

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export async function buildWorld(canvas, { base, low, look = 'live', built = 0, woke = false, onProgress = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low || devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; initDetail();
  let done = 0; const total = 12, step = (p) => p.then((v) => { onProgress(++done / total); return v; });
  const q = low ? '_s' : ''; let wx = await weather(look);
  const [city, asleep, awake, atlas, probe, shut, props, autoG, autoAO, folk, joints, data, lite, siteG, goods] = await Promise.all([
    step(parts(`${base}city_a.glb`)), step(woke ? tex(`${base}${lightFor(wx)}${q}.webp`) : tex(`${base}asleep${q}.webp`)), null, step(tex(`${base}atlas${q}.webp`, { aniso: 8 })), tex(`${base}probe.webp`),
    step(parts(`${base}shutters.glb`)), step(parts(`${base}props.glb`)), step(parts(`${base}auto${q}.glb`)), step(tex(`${base}auto_ao.webp`)), step(parts(`${base}people.glb`)),
    step(fetch(`${base}people.json${V}`).then((r) => r.json())), step(fetch(`${base}district.json${V}`).then((r) => r.json())), parts(`${base}auto_lite.glb`), step(parts(`${base}pavilion.glb`)), parts(`${base}office_goods.glb`)]);
  for (const n in data.place) data.place[n] = data.place[n].filter((a) => a.length < 4 || typeof a[2] !== 'number' || n === '_puddle' || !inRoom(a[0], a[2])); data.col.boxes = data.col.boxes.filter((b) => b[4] < .1 || !inRoom(b[0], b[2])); data.col.cyls = data.col.cyls.filter((b) => !inRoom(b[0], b[2]));
  for (const n of ['shrub', 'wicket']) data.place[n] = data.place[n].filter((a) => !inSite(a));
  probe.generateMipmaps = false; probe.minFilter = THREE.LinearFilter; U.uProbe.value = probe; U.uProbeBox.value.set(...data.probe);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .12, 420), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3();
  const mat = (x, y, z, t = 0, s = 1) => M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, t), Z.set(s, s, s));

  /* sky, city, shutters */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = 1; scene.add(sky);
  const cityM = new THREE.ShaderMaterial({ uniforms: { ...U, uAsleep: { value: asleep }, uAwake: { value: awake || asleep }, uBefore: { value: asleep }, uTurn: { value: 1 }, uAtlas: { value: atlas } }, vertexShader: CITY_V, fragmentShader: CITY_F, side: THREE.DoubleSide });
  const crowns = [], pools = [], small = [], lay = (city) => { for (const k in city) { const q = splitFine(city[k].geometry), put = (g) => { const m = new THREE.Mesh(g, cityM); m.matrixAutoUpdate = false; scene.add(m); return m; }; if (q.big.index.count) put(q.big); q.small.forEach((c, i) => { if (c) small.push({ c, m: put(c.geometry), far: i ? (low ? 16 : 28) : (low ? 32 : 54) }); }); } }; lay(city);
  const fr = new THREE.Frustum(), fm = new THREE.Matrix4(), lastP = new THREE.Vector3(1e4, 0, 0), lastQ = new THREE.Quaternion(); let lastF = 0;
  const seen = () => { cam.updateMatrixWorld(); fr.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); };
  /** choose what to draw: small city pieces, thinner far trees, and only the loose things in view */
  const closeUp = (focus) => {
    seen(); if (cam.position.distanceToSquared(lastP) > .8 || Math.abs(cam.quaternion.dot(lastQ)) < .9993 || Math.abs(cam.fov - lastF) > 2) { lastP.copy(cam.position); lastQ.copy(cam.quaternion); lastF = cam.fov; for (const s of small) s.m.visible = s.c.choose(cam.position, fr, s.far) > 0; }
    for (const c of crowns) { const d = c.m.boundingSphere.distanceToPoint(cam.position); c.m.geometry = d > c.at ? c.thin : c.full; c.m.visible = d < c.end; }
    for (const p of pools) p.gather(focus);
  };
  const sh = new THREE.Mesh(shut.shutters.geometry, new THREE.ShaderMaterial({ uniforms: U, vertexShader: SHUT_V, fragmentShader: SHUT_F, side: THREE.DoubleSide })); sh.matrixAutoUpdate = false; scene.add(sh);

  /* props that stand still */
  const propM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: PROP_F, side: THREE.DoubleSide });
  const propD = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const many = (geo, list, m = propM, tile = 0) => {
    // copies are grouped by place, so whole groups can be skipped when out of view
    const cells = {}; list.forEach((a) => { const k = tile ? `${Math.floor(a[0] / tile)},${Math.floor(a[2] / tile)}` : '0'; (cells[k] ||= []).push(a); });
    return Object.values(cells).map((l) => { const im = new THREE.InstancedMesh(geo, m, l.length); l.forEach((a, i) => im.setMatrixAt(i, mat(...a))); im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im); return im; });
  };
  const half = (g, k) => { const c = g.clone(); c.setDrawRange(0, Math.floor(g.index.count * k / 6) * 6); return c; };
  for (const n of ['rain', 'pink', 'palm']) { many(props[n].geometry, data.place[n]); const g = props[`${n}_leaf`].geometry, full = low && n !== 'palm' ? half(g, .55) : g, thin = half(g, low ? .3 : .5); many(full, data.place[n], propM, 24).forEach((m) => crowns.push({ m, full, thin, at: low ? 16 : 30, end: 999 })); }
  many(props.shrub_leaf.geometry, low ? data.place.shrub.filter((_, i) => i % 2 === 0) : data.place.shrub, propM, 13).forEach((m) => crowns.push({ m, full: props.shrub_leaf.geometry, thin: half(props.shrub_leaf.geometry, .3), at: low ? 7 : 13, end: low ? 26 : 52 }));
  for (const n of ['lamp', 'bench', 'bollard', 'cart', 'wicket']) if (data.place[n]) many(props[n].geometry, data.place[n], propM, 46);

  /** copies that move: keep every place, draw only those in view, nearest first so only they cast shadows */
  const pool = (mesh, n, radius, paint, far) => { const near3 = mesh.geometry; const all = Array.from({ length: n }, () => new THREE.Matrix4()), ball = new THREE.Sphere(new THREE.Vector3(), radius), e = [], o = mesh.geometry.attributes.iPaint; mesh.frustumCulled = false; mesh.userData.depth = propD; mesh.layers.enable(1);
    const p = { set(i, m) { all[i].copy(m); }, gather(focus) { e.length = 0; for (let i = 0; i < n; i++) { const q = all[i].elements; ball.center.set(q[12], q[13] + .8, q[14]); const f = Math.hypot(q[12] - focus.x, q[14] - focus.z); if (f < 13 || (fr.intersectsSphere(ball) && ball.center.distanceTo(cam.position) < 95)) e.push([f, i]); } e.sort((a, b) => a[0] - b[0]); e.forEach(([, i], k) => { mesh.setMatrixAt(k, all[i]); if (paint) o.setXYZ(k, ...paint[i]); }); mesh.count = e.length; if (far) mesh.geometry = e.some((q) => Math.hypot(all[q[1]].elements[12] - cam.position.x, all[q[1]].elements[14] - cam.position.z) < (low ? 8 : 15)) ? near3 : far; mesh.visible = e.length > 0; mesh.userData.near = e.filter((q) => q[0] < (low ? 7 : 11)).length; mesh.instanceMatrix.needsUpdate = true; if (paint) o.needsUpdate = true; } }; pools.push(p); return p; };

  /* autos parked and passing */
  const paints = ['green', 'green', 'black', 'green', 'blue', 'green', 'black'], nT = low ? 2 : 3, liteN = data.place.auto.length + nT + MAX;
  const lg = lite.lite.geometry; const ip = new THREE.InstancedBufferAttribute(new Float32Array(liteN * 3), 3);  lg.setAttribute('iPaint', ip);
  const liteM = new THREE.InstancedMesh(lg, new THREE.ShaderMaterial({ uniforms: { ...U, uAO: { value: autoAO } }, vertexShader: LITE_V, fragmentShader: LITE_F, side: THREE.DoubleSide }), liteN); scene.add(liteM); const autoPaint = Array.from({ length: liteN }, (_, i) => lin(PAINTS[paints[i % 7]][0])), autos = pool(liteM, liteN, 2.4, autoPaint); data.place.auto.forEach((a, i) => autos.set(i, mat(...a)));

  /* two footballs in the park, in the colours of the autos */
  { const g = new THREE.IcosahedronGeometry(.23, 3), p = g.attributes.position, c = new Float32Array(p.count * 4), m = new Float32Array(p.count * 3), v = new THREE.Vector3(), col = [lin('#F6EEDC'), lin('#0E7A46'), lin('#F2A51A')]; for (let i = 0; i < p.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) { v.x += p.getX(i + k); v.y += p.getY(i + k); v.z += p.getZ(i + k); } v.normalize(); const s = Math.max(...[[0, 1, 1.618], [0, 1, -1.618], [1, 1.618, 0], [1, -1.618, 0], [1.618, 0, 1], [1.618, 0, -1]].map((a) => Math.abs(v.x * a[0] + v.y * a[1] + v.z * a[2]) / 1.902)); const q = s > .93 ? col[1 + (i / 3 | 0) % 1] : s > .80 && s < .83 ? col[2] : col[0]; for (let k = 0; k < 3; k++) { c.set([...q, 1], (i + k) * 4); m.set([.5 / 32, 0, 0], (i + k) * 3); } } g.computeVertexNormals(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('_mat', new THREE.BufferAttribute(m, 3)); props.ball = { geometry: g }; data.place.ball = [[-24.5, .36, 21.5, 0], [-15.5, .36, 22.6, 1]]; }

  /* loose things, moved by the physics */
  const loose = {}; for (const n of ['ball', 'crate', 'cone', 'basket', 'scooter', 'stool', 'drum', 'barricade']) { const L = data.place[`_${n}`] || data.place[n], im = new THREE.InstancedMesh(props[n].geometry, propM, L.length); scene.add(im); loose[n] = pool(im, L.length, 1.1, null, n === 'scooter' ? props.scooter_far.geometry : null); L.forEach((q, i) => loose[n].set(i, mat(...q))); }
  const train = new THREE.InstancedMesh(props.train.geometry, propM, 3); train.frustumCulled = false; scene.add(train); train.visible = false;

  let auto = buildAuto(autoG, autoAO, 'green', lite.lite.geometry); scene.add(auto.root); const ride = (m) => { scene.remove(auto.root); auto = m; scene.add(m.root); };
  const people = {}; const cap = { man: low ? 14 : 30, woman: low ? 14 : 30, ajji: 3, dog: 2, cow: 1, pigeon: low ? 18 : 34, man_far: low ? 14 : 30, woman_far: low ? 14 : 30 };
  for (const k in cap) { people[k] = crowd(folk[k].geometry, joints[k.replace('_far', '')], cap[k], people[k.replace('_far', '')]); scene.add(people[k].mesh); }

  /* the marigold ring on the road, and the arrow on the roof */
  const flower = new THREE.IcosahedronGeometry(.085, 1).scale(1, .62, 1); { const n = flower.attributes.position.count, c = new Float32Array(n * 4), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const o = i % 2 ? lin('#F28A0F') : lin('#E9720F'); c.set([...o, .75 + .25 * Math.sign(flower.attributes.position.getY(i))], i * 4); m.set([(13.5) / 32, 0, 0], i * 3); } flower.setAttribute('color', new THREE.BufferAttribute(c, 4)); flower.setAttribute('_mat', new THREE.BufferAttribute(m, 3)); }
  const ringN = 46, ring = new THREE.InstancedMesh(flower, propM, ringN); ring.frustumCulled = false; scene.add(ring); ring.visible = false;
  const arrowG = new THREE.ExtrudeGeometry(new THREE.Shape([[0, .34], [.24, .02], [.10, .02], [.10, -.26], [-.10, -.26], [-.10, .02], [-.24, .02]].map((a) => new THREE.Vector2(...a))), { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }).rotateX(Math.PI / 2);
  { const n = arrowG.attributes.position.count, c = new Float32Array(n * 4), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c.set([...lin('#FFB21A'), 1], i * 4); m.set([7.5 / 32, .35, 0], i * 3); } arrowG.setAttribute('color', new THREE.BufferAttribute(c, 4)); arrowG.setAttribute('_mat', new THREE.BufferAttribute(m, 3)); }
  const arrow = new THREE.InstancedMesh(arrowG, propM, 1); arrow.setMatrixAt(0, new THREE.Matrix4()); arrow.frustumCulled = false; scene.add(arrow); arrow.visible = false;

  /* puffs: dust, spray, petals, steam */
  const pn = low ? 90 : 220, pg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(pn * s), s); a.setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, a); return a; };
  const pP = at('iPos', 3), pD = at('iData', 4), pC = at('iCol', 3); pg.instanceCount = pn; const puffM = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: PUFF_V, fragmentShader: PUFF_F, transparent: true, depthWrite: false })); puffM.frustumCulled = false; puffM.renderOrder = 6; scene.add(puffM);
  const puffs = Array.from({ length: pn }, () => ({ t: 9, life: 1 })); let pi = 0;
  const KINDS = { dust: { c: '#A98A62', s: [.25, 1.5], a: .34, life: 1.1, g: -.15, drag: 2.2, k: 0 }, smoke: { c: '#8A8A8E', s: [.12, .7], a: .16, life: .9, g: -.5, drag: 2, k: 0 }, steam: { c: '#D8DCE4', s: [.08, .5], a: .30, life: 1.7, g: -.45, drag: 1.2, k: 0 }, spray: { c: '#A9C0D0', s: [.07, .03], a: .75, life: .6, g: 9, drag: .4, k: 1 }, petal: { c: '#F28A0F', s: [.07, .06], a: 1, life: 1.9, g: 2.4, drag: 2.6, k: 2 }, feather: { c: '#C9CCD6', s: [.06, .05], a: .9, life: 1.8, g: .8, drag: 2.4, k: 2 }, confetti: { c: '#FFC93C', s: [.09, .08], a: 1, life: 2.8, g: 2.0, drag: 1.6, k: 2 } };
  const puff = (kind, x, y, z, vx = 0, vy = 0, vz = 0, col) => { const p = puffs[pi = (pi + 1) % pn], K = KINDS[kind]; Object.assign(p, { K, x, y, z, vx, vy, vz, t: 0, life: K.life * (.7 + Math.random() * .6), r: Math.random() * 6, w: (Math.random() - .5) * (K.k > 1 ? 9 : 1), c: lin(col || K.c) }); };
  const stepPuffs = (dt) => { puffs.forEach((p, i) => { if (p.t >= p.life) { pD.setXYZW(i, 0, 0, 0, 0); return; } p.t += dt; const K = p.K, k = Math.min(1, p.t / p.life), d = Math.exp(-K.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - K.g * dt; p.x += p.vx * dt; p.y = Math.max(.03, p.y + p.vy * dt); p.z += p.vz * dt; p.r += p.w * dt; pP.setXYZ(i, p.x, p.y, p.z); pD.setXYZW(i, K.s[0] + (K.s[1] - K.s[0]) * Math.sqrt(k), K.a * (K.k === 0 ? (1 - k) * Math.min(1, k * 8) : 1 - k * k * k), p.r, K.k); pC.setXYZ(i, ...p.c); }); pP.needsUpdate = pD.needsUpdate = pC.needsUpdate = true; };

  /* skid marks: a loop of short strips */
  const sn = 360, sg = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(sn * 12), 3), sa = new THREE.BufferAttribute(new Float32Array(sn * 4), 1), su = new Float32Array(sn * 8), si = []; for (let i = 0; i < sn; i++) { su.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); const b = i * 4; si.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  sg.setAttribute('position', sp); sg.setAttribute('aA', sa); sg.setAttribute('uv', new THREE.BufferAttribute(su, 2)); sg.setIndex(si); const skids = new THREE.Mesh(sg, new THREE.ShaderMaterial({ vertexShader: SKID_V, fragmentShader: SKID_F, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); skids.frustumCulled = false; skids.renderOrder = 2; scene.add(skids); let sk = 0; const lastSkid = [null, null, null, null];
  const skid = (i, p, right, a) => { const o = lastSkid[i]; if (a > .05) { const L = [p.x - right.x * .05, p.y + .012, p.z - right.z * .05], R2 = [p.x + right.x * .05, p.y + .012, p.z + right.z * .05]; if (o) { sp.array.set([...o.L, ...o.R, ...R2, ...L], sk * 12); sa.array.fill(a, sk * 4, sk * 4 + 4); sk = (sk + 1) % sn; sp.needsUpdate = sa.needsUpdate = true; } lastSkid[i] = { L, R: R2 }; } else lastSkid[i] = null; };

  const site = buildSite(scene, siteG, built), offices = buildOffices(scene, base);
  applySky(wx); const rain = buildRain(scene, low); rain.set(wx.rain);
  /** the rest: the other streets, and the light for when the city wakes. Asked for once the first street is on screen */
  const light = async () => { let k, t; do { k = lightFor(wx); t && t.dispose(); t = await tex(`${base}${k}${q}.webp`); } while (k !== lightFor(wx)); const o = cityM.uniforms.uAwake.value; cityM.uniforms.uAwake.value = t; if (o !== asleep || woke) o.dispose(); lit = true; };      // the sky may change while its light is on the way
  let rest = null, lit = woke; const whole = () => (rest ||= Promise.all([parts(`${base}city_b.glb`).then((c) => { lay(c); lastF = 0; }), lit ? null : light()]).catch((e) => { rest = null; throw e; }));
  let old = null, asked = 0; const drop = () => { if (old && old !== asleep) old.dispose(); old = null; cityM.uniforms.uTurn.value = 1; };
  /** secs: how long the change takes. The new light is fetched first, then everything turns together */
  const setWeather = async (k, secs = 0) => {
    const me = ++asked, n = await weather(k), name = lightFor(n); if (me !== asked) return wx; let t = null; if (lit && name !== lightFor(wx)) { t = await tex(`${base}${name}${q}.webp`); if (me !== asked) { t.dispose(); return wx; } } wx = n;
    if (t) { drop(); old = cityM.uniforms.uAwake.value; cityM.uniforms.uBefore.value = old; cityM.uniforms.uAwake.value = t; cityM.uniforms.uTurn.value = 0; } if (secs) turnSky(wx, secs); else { turnSky(wx, .01); stepWeather(1); } return wx;
  };
  /** every frame: carry on a change that has begun */
  const stepWeather = (dt) => { const k = stepSky(dt); if (k === null) return; if (old) cityM.uniforms.uTurn.value = k; rain.set(U.uRain.value); if (k >= 1) drop(); };
  /* puddles */
  const pq = data.place._puddle, pg2 = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); pg2.setAttribute('iPool', new THREE.InstancedBufferAttribute(new Float32Array(pq.flat()), 4)); pg2.instanceCount = pq.length; const ripple = { value: new THREE.Vector4(0, 0, -99, 0) };
  const pools2 = new THREE.Mesh(pg2, new THREE.ShaderMaterial({ uniforms: { ...U, uRipple: ripple }, vertexShader: POOL_V, fragmentShader: POOL_F, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); pools2.frustumCulled = false; pools2.renderOrder = 1; scene.add(pools2);

  const shadow = sunShadow(renderer, scene, low ? 9 : 13);
  let w = 1, h = 1, dpr = Math.min(devicePixelRatio, low ? 1.6 : 2);
  const resize = () => { w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; resize();
  return {
    THREE, scene, cam, renderer, data, get auto() { return auto; }, ride, people, loose, train, autos, nT, parked: data.place.auto.length, ring, ringN, arrow, site, offices, goods, paintAuto(i, h) { autoPaint[i] = lin(h); }, puff, stepPuffs, skid, mat, resize, low, U,
    setWeather, stepWeather, whole, ripple, get wx() { return wx; },
    get size() { return [w, h]; }, get dpr() { return dpr; }, quality(d) { d = Math.min(Math.max(d, low ? .8 : .75), Math.min(devicePixelRatio, low ? 1.6 : 2)); if (Math.abs(d - dpr) > .04) { dpr = d; resize(); } },
    render(focus) { renderer.info.reset(); closeUp(focus); scene.updateMatrixWorld(); shadow.render(focus); renderer.render(scene, cam); },
  };
}

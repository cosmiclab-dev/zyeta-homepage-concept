// Everything you see: the city, its props, people, traffic, the light and the camera's picture.
import * as THREE from 'three';
import { U, initDetail, CITY_V, CITY_F, PROP_V, PROP_F, LITE_V, LITE_F, SHUT_V, SHUT_F, DEPTH_F, SKY_V, SKY_F, PUFF_V, PUFF_F, SKID_V, SKID_F, COMMON } from './shaders.js';
import { parts, tex, splitFine, V } from './load.js';
import { sunShadow } from './shadow.js';
import { crowd } from './people.js';
import { buildAuto, PAINTS } from './auto.js';
import { weather, lightFor, applySky, buildRain } from './sky.js';

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export async function buildWorld(canvas, { base, low, look = 'live', onProgress = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low || devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; initDetail();
  let done = 0; const total = 11, step = (p) => p.then((v) => { onProgress(++done / total); return v; });
  const q = low ? '_s' : ''; let wx = await weather(look);
  const [city, asleep, awake, atlas, probe, shut, props, autoG, autoAO, folk, joints, data, lite] = await Promise.all([
    step(parts(`${base}city.glb`)), step(tex(`${base}asleep${q}.webp`)), step(tex(`${base}${lightFor(wx)}${q}.webp`)), step(tex(`${base}atlas.webp`, { aniso: 8 })), tex(`${base}probe.webp`),
    step(parts(`${base}shutters.glb`)), step(parts(`${base}props.glb`)), step(parts(`${base}auto.glb`)), step(tex(`${base}auto_ao.webp`)), step(parts(`${base}people.glb`)),
    step(fetch(`${base}people.json${V}`).then((r) => r.json())), step(fetch(`${base}district.json${V}`).then((r) => r.json())), parts(`${base}auto_lite.glb`)]);
  probe.generateMipmaps = false; probe.minFilter = THREE.LinearFilter; U.uProbe.value = probe; U.uProbeBox.value.set(...data.probe);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .12, 420), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Z = new THREE.Vector3();
  const mat = (x, y, z, t = 0, s = 1) => M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, t), Z.set(s, s, s));

  /* sky, city, shutters */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = 1; scene.add(sky);
  const cityM = new THREE.ShaderMaterial({ uniforms: { ...U, uAsleep: { value: asleep }, uAwake: { value: awake }, uAtlas: { value: atlas } }, vertexShader: CITY_V, fragmentShader: CITY_F, side: THREE.DoubleSide });
  const fine = []; for (const k in city) splitFine(city[k].geometry).forEach((g, i) => { if (!g.index.count) return; const m = new THREE.Mesh(g, cityM); m.matrixAutoUpdate = false; scene.add(m); if (i) { m.userData.far = [0, low ? 50 : 78, low ? 28 : 46][i]; g.computeBoundingBox(); fine.push(m); } });
  const closeUp = () => { for (const m of fine) m.visible = m.geometry.boundingBox.distanceToPoint(cam.position) < m.userData.far; for (const c of crowns) c.m.geometry = c.m.boundingSphere.distanceToPoint(cam.position) > (low ? 26 : 42) ? c.thin : c.full; };
  const sh = new THREE.Mesh(shut.shutters.geometry, new THREE.ShaderMaterial({ uniforms: U, vertexShader: SHUT_V, fragmentShader: SHUT_F, side: THREE.DoubleSide })); sh.matrixAutoUpdate = false; scene.add(sh);

  /* props that stand still */
  const propM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: PROP_F, side: THREE.DoubleSide });
  const propD = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PROP_V, fragmentShader: DEPTH_F, side: THREE.DoubleSide });
  const many = (geo, list, m = propM, tile = 0) => {
    // copies are grouped by place, so whole groups can be skipped when out of view
    const cells = {}; list.forEach((a) => { const k = tile ? `${Math.floor(a[0] / tile)},${Math.floor(a[2] / tile)}` : '0'; (cells[k] ||= []).push(a); });
    return Object.values(cells).map((l) => { const im = new THREE.InstancedMesh(geo, m, l.length); l.forEach((a, i) => im.setMatrixAt(i, mat(...a))); im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im); return im; });
  };
  const crowns = [], half = (g, k) => { const c = g.clone(); c.setDrawRange(0, Math.floor(g.index.count * k / 6) * 6); return c; };
  for (const n of ['rain', 'pink', 'palm']) { many(props[n].geometry, data.place[n]); const g = props[`${n}_leaf`].geometry, full = low && n !== 'palm' ? half(g, .55) : g, thin = half(g, low ? .3 : .5); many(full, data.place[n], propM, 24).forEach((m) => crowns.push({ m, full, thin })); }
  many(props.shrub_leaf.geometry, low ? data.place.shrub.filter((_, i) => i % 2 === 0) : data.place.shrub, propM, 26).forEach((m) => crowns.push({ m, full: props.shrub_leaf.geometry, thin: half(props.shrub_leaf.geometry, .4) }));
  for (const n of ['lamp', 'scooter', 'drum', 'stool', 'bench', 'barricade', 'bollard', 'cart', 'wicket']) if (data.place[n]) many(props[n].geometry, data.place[n], propM, 46);

  /* autos parked and passing */
  const paints = ['green', 'green', 'black', 'green', 'blue', 'green', 'black'], nT = low ? 2 : 3, liteN = data.place.auto.length + nT;
  const lg = lite.lite.geometry; const ip = new THREE.InstancedBufferAttribute(new Float32Array(liteN * 3), 3); for (let i = 0; i < liteN; i++) ip.setXYZ(i, ...lin(PAINTS[paints[i % 7]][0])); lg.setAttribute('iPaint', ip);
  const liteM = new THREE.InstancedMesh(lg, new THREE.ShaderMaterial({ uniforms: { ...U, uAO: { value: autoAO } }, vertexShader: LITE_V, fragmentShader: LITE_F, side: THREE.DoubleSide }), liteN); liteM.frustumCulled = false; liteM.userData.depth = propD; liteM.layers.enable(1); scene.add(liteM);
  data.place.auto.forEach((a, i) => liteM.setMatrixAt(i, mat(...a)));

  /* loose things, moved by the physics */
  const loose = {}; for (const n of ['crate', 'cone', 'basket']) { const im = many(props[n].geometry, data.place[`_${n}`])[0]; im.frustumCulled = false; im.userData.depth = propD; im.layers.enable(1); loose[n] = im; }
  const train = new THREE.InstancedMesh(props.train.geometry, propM, 3); train.frustumCulled = false; scene.add(train); train.visible = false;

  const auto = buildAuto(autoG, autoAO, 'green', lite.lite.geometry); scene.add(auto.root);
  const people = {}; const cap = { man: low ? 14 : 30, woman: low ? 14 : 30, ajji: 3, dog: 2, cow: 1, pigeon: low ? 18 : 34 };
  for (const k in cap) { people[k] = crowd(folk[k].geometry, joints[k], cap[k]); scene.add(people[k].mesh); }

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
  sg.setAttribute('position', sp); sg.setAttribute('aA', sa); sg.setAttribute('uv', new THREE.BufferAttribute(su, 2)); sg.setIndex(si); const skids = new THREE.Mesh(sg, new THREE.ShaderMaterial({ vertexShader: SKID_V, fragmentShader: SKID_F, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); skids.frustumCulled = false; skids.renderOrder = 2; scene.add(skids); let sk = 0; const lastSkid = [null, null, null];
  const skid = (i, p, right, a) => { const o = lastSkid[i]; if (a > .05) { const L = [p.x - right.x * .05, p.y + .012, p.z - right.z * .05], R2 = [p.x + right.x * .05, p.y + .012, p.z + right.z * .05]; if (o) { sp.array.set([...o.L, ...o.R, ...R2, ...L], sk * 12); sa.array.fill(a, sk * 4, sk * 4 + 4); sk = (sk + 1) % sn; sp.needsUpdate = sa.needsUpdate = true; } lastSkid[i] = { L, R: R2 }; } else lastSkid[i] = null; };

  applySky(wx); const rain = buildRain(scene, low); rain.set(wx.rain);
  const setWeather = async (k) => { const n = await weather(k); if (lightFor(n) !== lightFor(wx)) { const t = await tex(`${base}${lightFor(n)}${q}.webp`), o = cityM.uniforms.uAwake.value; cityM.uniforms.uAwake.value = t; o.dispose(); } wx = n; applySky(n); rain.set(n.rain); return n; };
  const shadow = sunShadow(renderer, scene, low ? 9 : 13);
  let w = 1, h = 1, dpr = Math.min(devicePixelRatio, low ? 1.6 : 2);
  const resize = () => { w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; resize();
  return {
    THREE, scene, cam, renderer, data, auto, people, loose, train, liteM, nT, parked: data.place.auto.length, ring, ringN, arrow, puff, stepPuffs, skid, mat, resize, low, U,
    setWeather, get wx() { return wx; },
    get size() { return [w, h]; }, get dpr() { return dpr; }, quality(d) { d = Math.min(Math.max(d, low ? .8 : .75), Math.min(devicePixelRatio, low ? 1.6 : 2)); if (Math.abs(d - dpr) > .04) { dpr = d; resize(); } },
    render(focus) { renderer.info.reset(); closeUp(); for (const n in loose) loose[n].userData.depth = data.place[`_${n}`].some((a) => Math.hypot(a[0] - focus.x, a[2] - focus.z) < 22) ? propD : null; { let near = false; for (let i = 0; i < liteN; i++) { liteM.getMatrixAt(i, M); if (Math.hypot(M.elements[12] - focus.x, M.elements[14] - focus.z) < 17) near = true; } liteM.userData.depth = near ? propD : null; } scene.updateMatrixWorld(); shadow.render(focus); renderer.render(scene, cam); },
  };
}

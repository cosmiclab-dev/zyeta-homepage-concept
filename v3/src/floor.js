// One floor, two ways of seeing it. The model and its light come from Blender (see ../blender).
// render() draws the hidden-line drawing on one side of the line and the lit room on the other.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const PAPER = [0xf4 / 255, 0xf6 / 255, 0xf6 / 255], BLUE = [0x24 / 255, 0x46 / 255, 1];
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// albedo per material, same order as scene.py
const ALB = [[.40, .235, .12], [.55, .16, .09], [.085, .15, .32], [.8, .79, .76], [.035, .037, .042], [.5, .51, .52], [.17, .2, .26], [.075, .17, .06], [1, .93, .8], [.012, .016, .026], [.47, .46, .44], [.5, .42, .33], [.6, .52, .45], [.6, .58, .54], [.52, .49, .45]];

const ANIM = `
  attribute vec3 _center; attribute vec3 _data; uniform float uAsm;
  varying vec3 vW; flat varying vec3 vC; flat varying float vM; varying float vT;
  float arrive(float delay){ return clamp((uAsm - delay) / .075, 0., 1.); }
  vec3 assemble(vec3 w, out float e){
    float k = _data.y; e = 1.;
    if (k > .5) {
      float t = arrive(_data.z); e = 1. - pow(1. - t, 4.);
      if (k < 1.5) w.y = _center.y + (w.y - _center.y) * e;
      else if (k < 2.5) { w = _center + (w - _center) * mix(.8, 1., e); w.y += (1. - e) * 1.5; }
      else if (k < 3.5) { vec3 d = w - _center; float a = (1. - e) * .9; d = vec3(d.x, d.y * cos(a) - d.z * sin(a), d.y * sin(a) + d.z * cos(a)); w = _center + d; w.y += (1. - e) * .7; }
      else w = _center + (w - _center) * e;
      if (t <= 0.) e = 0.;
    }
    return w;
  }`;

const VERT = `${ANIM}
  attribute vec2 uv1lm; varying vec2 vUv; varying vec3 vN;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.); float e; w.xyz = assemble(w.xyz, e); vT = e;
    vW = w.xyz; vC = _center; vM = _data.x; vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w; if (e <= 0.) gl_Position = vec4(2., 2., 2., 1.);
  }`;

const FRAG = `
  uniform sampler2D uDawn, uOpenT, uDayT, uNightT, uNoise; uniform float uDay, uNight, uIsShell, uDraw, uCutY, uOpen, uExpo, uAsm; uniform float uMax; uniform vec3 uAlb[15]; uniform vec3 uPaper, uInk;
  varying vec3 vW; flat varying vec3 vC; flat varying float vM; varying float vT; varying vec2 vUv; varying vec3 vN;
  vec3 dec(sampler2D t){ vec3 c = texture2D(t, vUv).rgb; return c * c * uMax; }
  float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  vec3 sky(vec3 d){
    float u = clamp(d.y * 2.2 + .25, 0., 1.);
    vec3 a = mix(vec3(1.5, .82, .5), vec3(.42, .56, .95), u), b = mix(vec3(1.25, 1.35, 1.45), vec3(.75, 1.05, 1.6), u), c = mix(vec3(.10, .13, .28), vec3(.02, .035, .11), u);
    return mix(mix(a, b, uDay), c, uNight);
  }
  // reflections: intersect the room itself, so windows, mullions and lamps land where they should
  vec3 room(vec3 p, vec3 r, float rough){
    vec3 inv = 1. / (r + 1e-5), a = (vec3(-12., 0., -7.) - p) * inv, b = (vec3(12., 3.55, 7.) - p) * inv, m = max(a, b); float t = min(m.x, min(m.y, m.z)); vec3 h = p + r * t;
    vec3 amb = mix(mix(vec3(.30, .27, .27), vec3(.42, .42, .42), uDay), vec3(.20, .135, .08) * uNight, uNight);
    if (m.z <= t + 1e-3 && r.z < 0.) { float w = .06 + rough * .5 + t * .012, g = abs(fract((h.x + 12.) / 1.5 + .5) - .5) * 1.5; float mu = smoothstep(.02, w, g); mu *= smoothstep(-.02, w, h.y) * smoothstep(3.6, 3.6 - w, h.y); return mix(amb * .3, sky(vec3(r.x, max(r.y, .02), r.z)), mu); }
    if (m.y <= t + 1e-3 && r.y > 0.) { float on = uNight * step(.52, uAsm), w = .16 + rough * .5; float s = (smoothstep(w + .05, .0, abs(h.z + 3.05)) + smoothstep(w + .05, .0, abs(h.z + 5.35))) * smoothstep(3.5, 3.1, abs(h.x - 1.4)); float q = smoothstep(w + .05, 0., abs(h.z - 4.1)) * smoothstep(1.05, .9, abs(mod(h.x + 11.65, 3.3) - 1.65)); return amb * .7 + (s + q) * on * vec3(2.0, 1.5, 1.0); }
    return amb;
  }
  vec3 tone(vec3 x){ x *= uExpo; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  void main(){
    if (vW.y > uCutY) discard;
    if (uOpen > .5 && vW.y > .002 && uIsShell > .5 && (vW.z > 6.95 || abs(vW.x) > 11.93)) discard;
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N; float nv = clamp(dot(N, V), 0., 1.); int m = int(vM + .5);
    if (uDraw > .5) { float sil = m == 7 ? 0. : smoothstep(.0, fwidth(nv) * 1.6 + .02, nv - .06); vec3 pc = uPaper * (1. - .045 * smoothstep(.35, 1., abs(N.z)) - .02 * abs(N.x)); gl_FragColor = vec4(mix(uInk, pc, sil), 1.); return; }
    vec3 lm = uIsShell > .5 ? mix(mix(dec(uDawn), mix(dec(uOpenT), dec(uDayT), smoothstep(.62, 1., uAsm)), uDay), dec(uNightT), uNight) : mix(dec(uDayT), dec(uNightT), uNight);
    if (uNight > 0.) lm *= mix(vec3(1.), vec3(.94, 1.02, 1.34), uNight);
    if (m == 5) lm = mix(mix(vec3(.55, .5, .48), vec3(1.5), uDay), vec3(.46, .39, .31), uNight) * (.62 + .38 * N.y * N.y);
    if (m == 6 || (m == 0 && vW.y < .03)) lm = mix(vec3(1.7), lm, max(uNight, smoothstep(.72, .98, uAsm)));
    vec3 alb = uAlb[m]; float id = h1(floor(vC * 53.)), rough = .8, f0 = .03, gl = .25; vec3 q = vW;
    if (m == 0) { vec2 g = abs(N.y) > .5 ? q.xz : (abs(N.x) > .5 ? q.yz : q.yx); if (vC.y > .5 && abs(N.y) < .5 && vC.y < 2.7) g = g.yx * vec2(1., 1.); float a = texture2D(uNoise, g * vec2(.35, 5.) + id).r, b = texture2D(uNoise, g * vec2(.9, 21.) + id * 3.).g; alb *= (.72 + .5 * id) * (.62 + .5 * a + .34 * b); rough = .34; gl = .75; f0 = .04; }
    else if (m == 10) { vec2 g = abs(N.y) > .5 ? q.xz : (abs(N.x) > .5 ? q.zy : q.xy); float a = texture2D(uNoise, g * .07).r, b = texture2D(uNoise, g * .31 + .3).g, c = texture2D(uNoise, g * 1.7).b; alb *= .70 + .34 * a + .2 * b + .12 * c;
      if (N.y > .5) { alb *= mix(1., .62, uDay * (1. - uNight)); rough = .10 + .25 * a * b; gl = 1.; f0 = .045; vec2 j = abs(fract(g / vec2(6., 7.) + vec2(.5, 0.)) - .5) * vec2(6., 7.); alb *= 1. - .35 * smoothstep(.012, .004, min(j.x, j.y)); }
      else { vec2 j = abs(fract(g / vec2(2.4, 1.2)) - .5); float s = smoothstep(.497, .4995, max(j.x, j.y)); vec2 hole = (fract(g / vec2(1.2, 1.2) + .25) - .5) * 1.2; alb *= 1. - .3 * s - .35 * smoothstep(.022, .016, length(hole)) * step(abs(N.y), .5); } }
    else if (m == 5) { rough = .22; gl = 1.; f0 = .62; alb *= .6; float sp = abs(fract((vW.x + vW.y * .35) * 7.) - .5); alb *= .8 + .4 * smoothstep(.0, .12, sp); }
    else if (m == 4) { rough = .3; gl = .8; } else if (m == 9) { rough = .08; gl = 1.; f0 = .05; } else if (m == 13) { rough = .2; gl = .9; f0 = .04; alb *= .86 + .2 * texture2D(uNoise, q.xz * .8 + q.y).r; }
    else if (m == 6) { alb *= .72 + .5 * texture2D(uNoise, q.xz * 6.).b; alb *= .9 + .2 * step(.5, id); } else if (m == 1 || m == 2 || m == 11) { float wv = texture2D(uNoise, (abs(N.y) > .5 ? q.xz : q.xy + q.zz) * 9.).b; alb *= .8 + .4 * wv; alb += .06 * pow(1. - nv, 3.) * alb; }
    else if (m == 7) { alb *= .7 + .6 * id + .25 * texture2D(uNoise, q.xz * 3.).r; rough = .4; gl = .6; } else if (m == 14) alb *= .9;
    vec3 c = alb * lm;
    if (m == 8) c = mix(vec3(1., .96, .9) * 2.4 * step(.5, uAsm) + alb * lm * .4, vec3(1., .78, .5) * 5.5, uNight * step(.5, uAsm));
    else { float F = (f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rough * .75)) * gl; vec3 bump = m == 10 && N.y > .5 ? vec3(texture2D(uNoise, q.xz * .5).r - .5, 0., texture2D(uNoise, q.zx * .5).g - .5) * .016 : vec3(0.); vec3 R = reflect(-V, normalize(N + bump)); float occ = clamp(dot(lm, vec3(.333)) * 1.6, 0., 1.); c += room(vW, R, rough) * F * mix(.35, 1., occ); }
    gl_FragColor = vec4(tone(c), 1.);
    #include <colorspace_fragment>
  }`;

export async function createFloor(canvas, { base = '', low = false, onProgress } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  const maxDpr = low ? 1.75 : 2; let dpr = Math.min(devicePixelRatio, maxDpr);
  renderer.setPixelRatio(dpr); renderer.autoClear = false; renderer.setScissorTest(true); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const tl = new THREE.TextureLoader(), sz = low ? 's' : '';
  const files = ['shell_dawn', 'shell_open', 'shell_day', 'shell_night', `fit_day${sz}`, `fit_night${sz}`]; let got = 0; const tick = () => onProgress && onProgress(++got / (files.length + 2));
  const load = (f) => tl.loadAsync(`${base}${f}.webp`).then((t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.anisotropy = 4; tick(); return t; });
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const [g, noise, ...T] = await Promise.all([gl.loadAsync(`${base}floor.glb`).then((x) => (tick(), x)), tl.loadAsync(`${base}noise.webp`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; tick(); return t; }), ...files.map(load)]);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 900);
  const U = { uAsm: { value: 1.1 }, uDay: { value: 1 }, uNight: { value: 0 }, uDraw: { value: 0 }, uCutY: { value: 99 }, uOpen: { value: 0 }, uExpo: { value: 1 }, uMax: { value: 6 }, uNoise: { value: noise }, uAlb: { value: ALB.map((a) => new THREE.Vector3(...a)) }, uPaper: { value: new THREE.Vector3(...PAPER) }, uInk: { value: new THREE.Vector3(...BLUE) }, uLine: { value: 1 }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uHaze: { value: 0 }, uPlan: { value: 0 } };
  const solid = new THREE.Group(), real = new THREE.Group(), drawn = new THREE.Group(); scene.add(solid, real, drawn);
  let lineGeo, shaftMat;
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (o.isLineSegments) { lineGeo = o; return; }
    if (!o.isMesh) return;
    const shell = o.name.startsWith('shell') || o.geometry.attributes.position.count < 9000;
    const u = { ...U, uIsShell: { value: shell ? 1 : 0 }, uDawn: { value: T[0] }, uOpenT: { value: T[1] }, uDayT: { value: shell ? T[2] : T[4] }, uNightT: { value: shell ? T[3] : T[5] } };
    const m = new THREE.Mesh(o.geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT.replace('attribute vec2 uv1lm; ', ''), fragmentShader: FRAG, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 2 }));
    m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.frustumCulled = false; solid.add(m);
  });

  /* the drawing: every hard edge of every piece */
  const lmat = (ox, oy) => new THREE.ShaderMaterial({ uniforms: { ...U, uO: { value: new THREE.Vector2(ox, oy) } }, transparent: true, depthWrite: false,
    vertexShader: `${ANIM} uniform vec2 uO, uPx; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.); float e; w.xyz = assemble(w.xyz, e); vT = e; vW = w.xyz; vM = _data.x; vC = _center; gl_Position = projectionMatrix * viewMatrix * w; vD = gl_Position.w; gl_Position.xy += uO / uPx * 2. * gl_Position.w; if (e <= 0. || (length(uO) > .1 && abs(_data.x - 7.) < .5)) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform float uLine, uCutY, uOpen; uniform vec3 uInk; varying vec3 vW; flat varying float vM; varying float vT, vD; flat varying vec3 vC; void main(){ if (vW.y > uCutY) discard; if (uOpen > .5 && vM < 0. && vW.y > .002 && (vW.z > 6.95 || abs(vW.x) > 11.93)) discard; float a = uLine * mix(1., .28, smoothstep(5., 26., vD)); if (vM > 6.5 && vM < 7.5) a *= .42; if (vM > 5.5 && vM < 6.5) a *= .35; gl_FragColor = vec4(uInk, a); }` });
  for (const [x, y] of low ? [[0, 0], [.6, .6]] : [[0, 0], [.7, 0], [0, .7]]) { const l = new THREE.LineSegments(lineGeo.geometry, lmat(x, y)); l.matrixAutoUpdate = false; l.matrix.copy(lineGeo.matrixWorld); l.frustumCulled = false; drawn.add(l); }

  /* setting out: the foot of every wall and floor, snapped onto the slab in chalk */
  {
    const P = lineGeo.geometry.attributes.position, D = lineGeo.geometry.attributes._data, I = lineGeo.geometry.index, v = new THREE.Vector3(), w = new THREE.Vector3(), pos = [], uv = [], ord = [];
    const snap = (a, b, o) => { const d = b.clone().sub(a), len = d.length(); if (len < .3) return; d.normalize(); const n = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(.04); const c = [a.clone().sub(n), a.clone().add(n), b.clone().add(n), b.clone().sub(n)]; [0, 1, 2, 0, 2, 3].forEach((k) => { pos.push(c[k].x, .006, c[k].z); uv.push(k < 2 ? 0 : len, k === 0 || k === 3 ? 0 : 1); ord.push(o); }); };
    for (let i = 0; i < I.count; i += 2) { const a = I.getX(i), b = I.getX(i + 1), k = D.getY(a); if (k < .5 || (k > 1.5 && k < 3.5)) continue; v.fromBufferAttribute(P, a).applyMatrix4(lineGeo.matrixWorld); w.fromBufferAttribute(P, b).applyMatrix4(lineGeo.matrixWorld); if (v.y > .03 || w.y > .03) continue; snap(v.clone(), w.clone(), (v.x + 12) / 24 * .7 + Math.random() * .15); }
    const A = (x1, z1, x2, z2, o) => snap(new THREE.Vector3(x1, 0, z1), new THREE.Vector3(x2, 0, z2), o);
    [-9, -3, 3, 9].forEach((x, i) => A(x, -7, x, 7, i * .06)); A(-12, -3.4, 12, -3.4, .02); A(-12, .4, 12, .4, .1); [[-11.15, -6.95, -4.6, -.6], [-3.9, -6.9, 6.2, -2.3], [6.4, -7, 12, -1.4], [-1.85, .1, 3.05, 1.1]].forEach(([a, b, c, d], i) => { A(a, b, c, b, .2 + i * .15); A(c, b, c, d, .23 + i * .15); A(c, d, a, d, .26 + i * .15); A(a, d, a, b, .29 + i * .15); });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setAttribute('ord', new THREE.Float32BufferAttribute(ord, 1));
    const m = new THREE.Mesh(ge, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute float ord; varying vec2 vU; varying float vO; varying vec3 vP; void main(){ vU = uv; vO = ord; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform float uPlan, uNight; uniform sampler2D uNoise; uniform vec3 uInk; varying vec2 vU; varying float vO; varying vec3 vP; void main(){ float t = clamp((uPlan - vO * .8) / .2, 0., 1.); if (vU.x > t * 14.) discard; float n = texture2D(uNoise, vP.xz * 2.5).b * .7 + texture2D(uNoise, vP.xz * 9.).g * .5; float a = smoothstep(.0, .35, vU.y) * smoothstep(1., .65, vU.y) * smoothstep(.2, .75, n) * step(.0001, uPlan) * smoothstep(1.6, 1.15, uPlan); gl_FragColor = vec4(pow(uInk, vec3(1.)) , a * .95); }` }));
    m.frustumCulled = false; real.add(m);
  }

  /* glass, city and sky */
  const SKY = `uniform float uDay, uNight, uHaze; vec3 skyc(float y){ float u = clamp(y * 1.7 + .12, 0., 1.); vec3 a = mix(vec3(1., .80, .66), vec3(.55, .68, .90), pow(u, .8)), b = mix(vec3(.93, .96, .98), vec3(.60, .78, .96), u), c = mix(vec3(.20, .24, .42), vec3(.035, .06, .17), pow(u, .6)); return mix(mix(mix(a, b, uDay), c, uNight), vec3(.93, .945, .95), uHaze); }`;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }', fragmentShader: `${SKY} varying vec3 vP; void main(){ gl_FragColor = vec4(skyc(normalize(vP).y), 1.); }` })); dome.renderOrder = -5; dome.frustumCulled = false; real.add(dome);
  { let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), n = 340, city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vP, vNn; flat varying float vId; varying float vDist; void main(){ vec4 w = instanceMatrix * vec4(position, 1.); vP = w.xyz; vNn = normal; vId = fract(instanceMatrix[3][0] * .137 + instanceMatrix[3][2] * .311); vDist = length(w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${SKY} varying vec3 vP, vNn; flat varying float vId; varying float vDist; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } void main(){ vec2 g = abs(vNn.x) > .5 ? vP.zy : vP.xy; vec2 c = floor(g / vec2(3.2, 3.6)), f = fract(g / vec2(3.2, 3.6)); float win = step(.14, f.x) * step(f.x, .86) * step(.22, f.y) * step(f.y, .84) * step(abs(vNn.y), .5); vec2 fw = fwidth(g / vec2(3.2, 3.6)); float far = smoothstep(.25, .8, max(fw.x, fw.y)); win = mix(win, .42, far); float lit = mix(step(.80, h(c + floor(vId * 91.))), .2, far); vec3 base = mix(mix(vec3(.62, .55, .56), vec3(.70, .74, .78), uDay), vec3(.05, .065, .12), uNight) * (.8 + .35 * vId) * (abs(vNn.x) > .5 ? .84 : 1.); base *= 1. - .16 * win * (1. - uNight); base += win * lit * uNight * vec3(1., .72, .42) * .8; float fog = 1. - exp(-vDist / mix(230., 330., uNight)); gl_FragColor = vec4(mix(base, skyc(.02), max(fog, uHaze)), 1.); }` }), n);
    const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = -Math.PI * (r() * 1.3 - .15), d = 55 + Math.pow(r(), .7) * 330, w = 12 + r() * 24; const hgt = 40 + r() * 62 + (r() > .9 ? 40 : 0); m.makeScale(w, hgt, 12 + r() * 22); m.setPosition(Math.cos(a) * d, -105, Math.sin(a) * d - 14); city.setMatrixAt(i, m); } city.frustumCulled = false; real.add(city); }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.6).translate(0, 1.8, -7.05), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }', fragmentShader: `uniform float uNight, uOpen, uAsm; varying vec3 vP; void main(){ vec3 V = normalize(cameraPosition - vP); float F = pow(1. - abs(V.z), 3.); vec3 R = vP + reflect(-V, vec3(0.,0.,1.)) * vec3(1.) * 4.; float lamp = uNight * step(.52, uAsm) * smoothstep(.10, .0, abs(vP.y - 2.45 + (cameraPosition.y - 1.6) * .2)) * step(fract(vP.x * .3), .62); gl_FragColor = vec4(mix(vec3(.9,.95,1.), vec3(1.,.75,.45), uNight), (.03 + .16 * F) * (1. - uOpen) * (1. - uNight * .6) + lamp * .35 * (1. - uOpen)); }` })); real.add(pane);
  /* meeting room glass, arrives with its frame */
  const mg = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'uniform float uAsm; varying vec3 vP; varying float vE; void main(){ vE = clamp((uAsm - .12) / .08, 0., 1.); vec3 p = position; p.y *= vE; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p,1.); }', fragmentShader: 'uniform float uNight; varying vec3 vP; varying float vE; void main(){ if (vE <= 0.) discard; vec3 V = normalize(cameraPosition - vP); float s = smoothstep(.45, .5, fract((vP.x + vP.z + vP.y * .8) * .22)) * .05; gl_FragColor = vec4(mix(vec3(.85,.93,1.), vec3(1.,.82,.6), uNight), .07 + s); }' }));
  mg.geometry.setAttribute('position', new THREE.Float32BufferAttribute([6.4, 0, -1.4, 6.4, 0, -7, 6.4, 2.7, -7, 6.4, 0, -1.4, 6.4, 2.7, -7, 6.4, 2.7, -1.4, 7.8, 0, -1.4, 12, 0, -1.4, 12, 2.7, -1.4, 7.8, 0, -1.4, 12, 2.7, -1.4, 7.8, 2.7, -1.4], 3)); mg.frustumCulled = false; real.add(mg);
  /* dawn light you can see: thin sheets along the sun's path */
  { const pos = [], uv = [], d = new THREE.Vector3(-.62, -.33, 1).multiplyScalar(9); for (let i = 0; i < 64; i++) { const x = -12 + (i + .5) * 24 / 64 + .05; if (((x + 12) % 1.5) < .1) continue; const c = [[x, 0, -7], [x, 3.55, -7], [x + d.x, 3.55 + d.y, -7 + d.z], [x + d.x, d.y, -7 + d.z]]; [0, 1, 2, 0, 2, 3].forEach((k) => { pos.push(...c[k]); uv.push(k > 1 ? 1 : 0, k === 1 || k === 2 ? 1 : 0); }); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    shaftMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }', fragmentShader: 'uniform sampler2D uNoise; uniform float uTime, uDay, uNight, uOpen; varying vec2 vU; varying vec3 vP; void main(){ if (vP.y < 0.) discard; float n = texture2D(uNoise, vec2(vP.x * .06 + uTime * .006, vP.y * .12 + uTime * .004)).r; float a = (1. - vU.x) * smoothstep(0., .12, vU.y) * smoothstep(1., .85, vU.y) * n * n * .10 * (1. - uDay) * (1. - uNight) * (1. - uOpen); gl_FragColor = vec4(vec3(1., .72, .48) * a, a); }' }); const m = new THREE.Mesh(ge, shaftMat); m.frustumCulled = false; real.add(m); }
  /* glow around lamps */
  { const pts = []; for (let i = 0; i < 4; i++) pts.push([-1 + i * 1.07, 1.95, .55, 1.5]); pts.push([-10.55, 1.66, -5.9, 1.8]); const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => p.slice(0, 3)), 3)); ge.setAttribute('sz', new THREE.Float32BufferAttribute(pts.map((p) => p[3]), 1)); const m = new THREE.Points(ge, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float sz; uniform vec2 uPx; void main(){ vec4 v = viewMatrix * vec4(position,1.); gl_Position = projectionMatrix * v; gl_PointSize = sz * uPx.y * .9 / -v.z; }', fragmentShader: 'uniform float uNight, uAsm; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 3.) * .5 * uNight * step(.9, uAsm); gl_FragColor = vec4(vec3(1., .66, .34) * a, a); }' })); m.frustumCulled = false; real.add(m); }

  let W = 1, Hh = 1;
  function resize() { W = canvas.clientWidth || 1; Hh = canvas.clientHeight || 1; renderer.setPixelRatio(dpr); renderer.setSize(W, Hh, false); U.uPx.value.set(W * dpr, Hh * dpr); }
  resize();
  const paper = new THREE.Color().setRGB(...PAPER, THREE.SRGBColorSpace), dirty = { v: true };

  /** s: camera (px,py,pz,tx,ty,tz,fov), asm, day, night, plan, expo, cut (0..1), haze, line (drawing strength), x (0..1 line), yb (0..1 paper from the bottom), sx, sy (shift of the picture, fractions) */
  function render(s, time = 0) {
    U.uAsm.value = s.asm; U.uDay.value = s.day; U.uNight.value = s.night; U.uPlan.value = s.plan; U.uExpo.value = s.expo; U.uOpen.value = s.cut > .5 ? 1 : 0; U.uCutY.value = s.cut > .5 ? s.lid : 99; U.uHaze.value = s.haze; U.uLine.value = s.line; U.uTime.value = time;
    cam.fov = s.fov; cam.aspect = W / Hh; if (cam.aspect < 1) cam.fov = Math.min(88, 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * (s.port || 1.28)) * 180 / Math.PI);
    cam.position.set(s.px, s.py, s.pz); cam.lookAt(s.tx, s.ty, s.tz); cam.setViewOffset(W, Hh, -s.sx * W, -s.sy * Hh, W, Hh); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const x = Math.round(s.x * W), y = Math.round(s.yb * Hh);
    renderer.setViewport(0, 0, W, Hh);
    if (x > 0 || y > 0) {
      renderer.setClearColor(paper, 1); renderer.setScissor(0, 0, W, Hh); renderer.clear();
      if (s.line > .004 && x > 0) { renderer.setScissor(0, y, x, Hh - y); U.uDraw.value = 1; real.visible = false; drawn.visible = true; renderer.render(scene, cam); }
    }
    if (x < W) { renderer.setClearColor(0x000000, 1); renderer.setScissor(x, y, W - x, Hh - y); renderer.clear(); U.uDraw.value = 0; real.visible = true; drawn.visible = false; renderer.render(scene, cam); }
  }
  return { render, resize, palette(a, b) { U.uAlb.value[1].set(...lin(a)); U.uAlb.value[2].set(...lin(b)); }, quality(d) { const n = Math.max(1, Math.min(maxDpr, d)); if (Math.abs(n - dpr) > .05) { dpr = n; resize(); } }, get dpr() { return dpr; }, info: () => renderer.info.render, dirty };
}

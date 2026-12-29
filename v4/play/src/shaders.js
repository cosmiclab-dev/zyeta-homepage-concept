// One lighting model for everything. The city reads light baked in Blender; moving things are lit here,
// using the same sun and sky and a small map of where the sun reaches the ground.
import * as THREE from 'three';

// in step with the ids in blender/kit.py
export const MAT = { PAINT: 0, RUBBER: 1, CANVAS: 2, METAL: 3, GLASS: 4, PLASTIC: 5, LEATHER: 6, LAMP: 7, PLASTER: 8, ASPHALT: 9, PAVING: 10, CONCRETE: 11, WOOD: 12, LEAF: 13, EARTH: 14, CLOTH: 15, SKIN: 16, HAIR: 17, WINDOW: 18, NEON: 19, BRICK: 20, WATER: 21, MURAL: 22, SHUTTER: 23 };

/** tiling detail: r fine grain, g soft blotches, b woven cloth, a coarse grit */
function detailTexture(size = 256) {
  const rnd = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const octave = (n) => {
    const g = Float32Array.from({ length: n * n }, rnd), out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * n, fy = y / size * n, i = Math.floor(fx), j = Math.floor(fy);
      let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const at = (a, b) => g[(b % n) * n + (a % n)];
      out[y * size + x] = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    }
    return out;
  };
  const o = [4, 8, 16, 32, 64, 128].map(octave), data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const weave = (Math.sin(x / size * Math.PI * 64) * .5 + .5) * ((y >> 2) % 2 ? 1 : .55) * .6 + (Math.sin(y / size * Math.PI * 64) * .5 + .5) * .4;
    data[i * 4] = 255 * (o[5][i] * .55 + o[4][i] * .3 + rnd() * .15);
    data[i * 4 + 1] = 255 * (o[0][i] * .36 + o[1][i] * .28 + o[2][i] * .2 + o[3][i] * .16);
    data[i * 4 + 2] = 255 * weave;
    data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, (o[4][i] * .5 + o[5][i] * .5 - .5) * 2.4 + .5));
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;

export const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(.56, .56, .61).normalize() },
  uWakeC: { value: new THREE.Vector2(0, 0) }, uWakeR: { value: 0 },          // the line of sunlight moving outwards
  uDetail: { value: null }, uProbe: { value: white }, uProbeBox: { value: new THREE.Vector4(-100, -100, 200, 200) },
  uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 },
  uLampOn: { value: 1 }, uHeadP: v3(0, -99, 0), uHeadD: v3(0, 0, 1), uFog: v3(.0065, 0, 0),
  // what it is like once awake: set from the real weather by sky.js
  uSunC: v3(4.5, 3.4, 2.2), uSkyT: v3(.1, .3, .74), uSkyH: v3(.98, .8, .62), uAmbLo: v3(.6, .5, .38), uAmbHi: v3(.6, .68, .84), uTint: v3(1, 1, 1), uNight: { value: 0 }, uCloud: { value: .2 }, uWet: { value: 0 }, uRain: { value: 0 }, uDim: { value: 1 }, uSite: { value: new THREE.Vector4(-10.2, 0, 31.6, 0) },
};
export const initDetail = () => { U.uDetail.value = detailTexture(); };

export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 uHeadP, uHeadD, uSun, uFog, uSunC, uSkyT, uSkyH, uAmbLo, uAmbHi, uTint; uniform float uNight, uCloud, uWet, uRain, uDim, uTime, uWakeR, uShadowOn, uLampOn; uniform vec2 uWakeC; uniform vec4 uSite;
uniform sampler2D uDetail, uProbe; uniform sampler2DShadow uShadow; uniform vec4 uProbeBox; uniform mat4 uShadowM;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// the light is always that of the chosen sky. What wakes is the street's life: shutters, windows, neon, people
float awake(vec2 p){ return 1.; }
float life(vec2 p){ float d = distance(p, uWakeC) + (texture2D(uDetail, p * .013).g - .5) * 26.; return 1. - smoothstep(uWakeR - 20., uWakeR, d); }
// light: x asleep, y awake
#define SUN1 uSunC
#define SKYT1 uSkyT
#define SKYH1 uSkyH
#define DARK(w) mix(1., uNight, w)
vec3 sky(vec3 d, float w){
  float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec3 day = mix(SKYH1, SKYT1, pow(h, .42)) + uSunC * .23 * (pow(s, 8.) * .55 + pow(s, 90.) * 1.6) * (1. - uCloud * .9);
  return day;
}
vec3 envir(vec3 d, float rough, float w){            // what a surface reflects: sky above, street below
  vec3 up = sky(normalize(vec3(d.x, abs(d.y) * .9 + rough * .25 + .02, d.z)), w);
  vec3 street = mix(vec3(.05, .06, .09), uAmbLo * .48, w);
  float edge = mix(.02, .55, rough);
  float roofs = d.y - .10 - .10 * texture2D(uDetail, vec2(atan(d.x, d.z) * .7, .37)).g * (1. - rough);
  return mix(street, up, smoothstep(-edge, edge, roofs));
}
vec3 tone(vec3 c){                                     // keeps hues while rolling off the bright end
  c *= 1.02; float x = min(c.r, min(c.g, c.b)), off = x < .08 ? x - 6.25 * x * x : .04; c -= off;
  float p = max(c.r, max(c.g, c.b)); if (p > .76) { float d = .24, np = 1. - d * d / (p + d - .76); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); c = mix(c, vec3(np), g); }
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
vec3 air(vec3 c, vec3 w, float wake){
  vec3 v = w - cameraPosition; float d = length(v); float f = 1. - exp(-max(0., d - 14.) * uFog.x * mix(1.25, 1., clamp(w.y / 20., 0., 1.)));
  return mix(c, sky(normalize(vec3(v.x, max(v.y, 0.) * .4 + 2., v.z)), wake) * mix(.8, .92, wake), f * .86);
}
vec3 lamps(vec3 P, vec3 N, float w){                     // street lamps and the auto's headlight, when it is dark
  float k = DARK(w); if (k < .02) return vec3(0.); float pool = texture2D(uProbe, (P.xz - uProbeBox.xy) / uProbeBox.zw).b; pool = pool * pool * 1.5 + pool * .22;
  vec3 c = vec3(1.5, .84, .36) * pool * (.30 + .70 * max(N.y, 0.) + .28 * (1. - abs(N.y))) * smoothstep(7.5, 3.2, P.y);
  if (uSite.w > .01) { vec2 q = max(abs(P.xz - uSite.xz) - vec2(2.75, 3.45), 0.); float e = dot(q, q); c += vec3(1.7, 1.16, .62) * uSite.w * (e < .001 ? .62 + .5 * max(N.y, 0.) : .75 * max(N.y, .25)) / (1. + e * .7) * smoothstep(3.3, 2.9, P.y); }      // the finished office glows after dark
  vec3 d = P - uHeadP; float r = length(d); d /= max(r, .01); float cone = smoothstep(.80, .975, dot(d, uHeadD)); c += vec3(1.9, 1.55, 1.05) * cone * max(.12, dot(N, -d)) * 1.5 / (1. + r * r * .016) * smoothstep(34., 20., r) * smoothstep(.2, .9, r);
  // the beam lying on the road: narrow and bright near the vehicle, wider and softer ahead
  vec2 hd = normalize(uHeadD.xz), hq = P.xz - uHeadP.xz; float hf = dot(hq, hd), hl = abs(hq.x * hd.y - hq.y * hd.x), hw = 1.05 + hf * .17; if (hf > .2 && hf < 38.) { float two = .72 + .28 * smoothstep(.0, .6, hl / hw) * smoothstep(1.4, .7, hl / hw); c += vec3(9.5, 8.3, 6.2) * two * exp(-hl * hl / (hw * hw) * 1.25) * smoothstep(.3, 2.6, hf) * smoothstep(38., 12., hf) / (1. + hf * .07) * (.25 + .75 * max(N.y, 0.)) * smoothstep(1.9, .2, P.y - uHeadP.y + .8); }
  return c * k; }
float shade(vec3 w, float bias){                       // shadows of moving things
  if (uShadowOn < .5) return 1.; vec4 p = uShadowM * vec4(w, 1.); vec3 q = p.xyz * .5 + .5;
  if (q.x < .01 || q.y < .01 || q.x > .99 || q.y > .99) return 1.; float s = 0.; vec2 t = vec2(1. / 1024.);
  for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : vec2(i < 3 ? -1. : 1., mod(float(i), 2.) < .5 ? -1. : 1.) * .9; s += texture(uShadow, vec3(q.xy + o * t, q.z - bias)); }
  vec2 e = smoothstep(vec2(.5), vec2(.42), abs(q.xy - .5)); return mix(1., s / 5., e.x * e.y);
}
vec3 bump(vec3 N, vec3 P, float h){ vec3 dx = dFdx(P), dy = dFdy(P); float hx = dFdx(h), hy = dFdy(h); vec3 a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a); return normalize(abs(det) * N - sign(det) * (hx * a + hy * b)); }
vec4 detail(vec3 P, vec3 N, float s){ vec3 a = abs(N); vec2 q = a.y > a.x && a.y > a.z ? P.xz : a.x > a.z ? P.zy : P.xy; return texture2D(uDetail, q * s); }
`;

/** lighting for anything that moves or is repeated many times */
export const LIT = /* glsl */`
vec3 lit(vec3 col, float id, float extra, vec3 P, vec3 Lp, vec3 Ln, vec3 N, vec3 V, float ao, vec2 at){
  int k = int(id + .5); float w = awake(P.xz), rough = .7, metal = 0., spec = .04; vec4 d = detail(Lp, Ln, 1.);
  if (k == 0) { rough = .30 + d.g * .10; spec = .05; col *= .94 + .10 * d.g; }                                         // enamel paint
  else if (k == 1) { vec4 g = detail(Lp, Ln, 5.); rough = .86; spec = .028; col *= .8 + .4 * g.r; col += vec3(.030, .024, .018) * smoothstep(.45, .75, d.g); }
  else if (k == 2) { vec4 g = detail(Lp, Ln, 1.3), q = detail(Lp.yzx, Ln.yzx, .55); rough = .50; spec = .045; float cr = g.g * .6 + q.g * .4; col *= .90 + .18 * cr; col = mix(col, col * vec3(.78, .70, .58), smoothstep(.50, .74, q.g) * .5); N = bump(N, P, cr * .010); }      // coated canvas: soft creases, dust in the folds
  else if (k == 3) { rough = .40; metal = .85; col *= .85 + .3 * d.g; }
  else if (k == 5) { rough = .55; }
  else if (k == 6) { vec4 g = detail(Lp, Ln, 6.); rough = .48; col *= .84 + .3 * g.g; N = bump(N, P, g.g * .003); }
  else if (k == 12) { col *= .74 + .5 * texture2D(uDetail, vec2(Lp.x * .3 + Lp.z * .3, Lp.y * 4.)).g; rough = .65; }
  else if (k == 13) { rough = .55; spec = .035; }
  else if (k == 15) { vec4 g = detail(Lp, Ln, 7.); rough = .9; spec = .02; col *= .86 + .2 * g.b; }
  else if (k == 16) { rough = .55; spec = .03; }
  else if (k == 17) { rough = .5; }
  else { col *= .86 + .25 * d.g; rough = .85; }
  vec4 pr = texture2D(uProbe, (at - uProbeBox.xy) / uProbeBox.zw);                                                       // r sun reaches here, g open sky
  float sun = pr.r * w * shade(P + N * .04, .0014), open = mix(.45, 1., pr.g);
  float nl = dot(N, uSun), dif = max(nl, 0.), nv = clamp(dot(N, V), .001, 1.);
  if (k == 13) dif = max(nl * .7 + .3, 0.) + .55 * pow(max(dot(V, -uSun), 0.), 3.);                                      // leaves let light through
  if (k == 2) dif = max(dif, .34 * max(-nl, 0.) + .16);
  if (k == 16) dif = max(nl * .85 + .15, 0.);
  vec3 S = SUN1 * sun; float up = N.y * .5 + .5;
  vec3 lampL = lamps(P, N, w) * .85;
  vec3 amb = lampL + mix(mix(vec3(.19, .19, .24), vec3(.36, .42, .62), up) * uDim, mix(uAmbLo, uAmbHi, up), w) * open;
  if (k == 2) amb *= 1.85; vec3 dc = col * (1. - metal), f0 = mix(vec3(spec), col, metal);
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  vec3 c = dc * (S * dif * .3183 * 3.1416 * .34 + amb * ao);
  vec3 H = normalize(V + uSun); float nh = max(dot(N, H), 0.), a2 = pow(rough, 4.), den = nh * nh * (a2 - 1.) + 1.;
  c += F * S * dif * min(a2 / (3.1416 * den * den) * .25 / max(.12, nv * .5 + .25), 6.);
  vec3 R = reflect(-V, N); c += envir(R, rough, w) * F * mix(ao, 1., .25) * open; c += F * lampL * pow(nv, 2.) * ao;
  if (k == 0) { float cf = .04 + .96 * pow(1. - nv, 5.); c = c * (1. - cf * .6) + envir(R, .06, w) * cf * ao * open; float g = max(dot(N, H), 0.); c += S * dif * cf * pow(g, 900.) * 22.; }
  if (k == 7) ao = 1.; if (k == 7) c = mix(c, col * 1.0, .55) + col * extra * (DARK(w) * 1.7 + .4);
  return air(c, P, w);
}`;

export const DYN_V = /* glsl */`
attribute vec4 color; attribute vec3 _mat; varying vec3 vP, vN, vL, vLn; varying vec4 vC; varying vec2 vM, vUv; varying vec2 vAt; uniform vec3 uPaint, uCanvas, uPaint0, uCanvas0;
void main(){ vC = color; vM = vec2(floor(_mat.x * 32.), _mat.y); vUv = uv; vL = position; vLn = normal;
  // recolour only the painted steel and the canvas, keeping their darker and lighter pieces
  if (vM.x < .5 && distance(color.rgb, uPaint0) < .05) vC.rgb = uPaint; if (abs(vM.x - 2.) < .5 && distance(color.rgb, uCanvas0) < .12) vC.rgb = uCanvas;
  vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vAt = modelMatrix[3].xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const DYN_F = /* glsl */`${COMMON}${LIT}
uniform sampler2D uAO; uniform float uSpin; varying vec3 vP, vN, vL, vLn; varying vec4 vC; varying vec2 vM, vUv, vAt;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N; float ao = texture2D(uAO, vUv).r; ao = mix(.12, 1., ao);
  gl_FragColor = vec4(tone(lit(vC.rgb, vM.x, vM.y, vP, vL, normalize(vLn), N, V, ao, vP.xz)), 1.); }`;
export const DYN_GLASS_F = /* glsl */`${COMMON}
varying vec3 vP, vN; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float w = awake(vP.xz), f = .05 + .95 * pow(1. - clamp(dot(N, V), 0., 1.), 4.); vec3 c = envir(reflect(-V, N), .02, w); gl_FragColor = vec4(tone(c), clamp(f + .07, 0., .85)); }`;
export const DEPTH_F = 'precision highp float; void main(){ gl_FragColor = vec4(gl_FragCoord.z, 0., 0., 1.); }';

export const SKY_V = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }';
export const SKY_F = /* glsl */`${COMMON} varying vec3 vD;
void main(){ vec3 d = normalize(vD); vec2 at = cameraPosition.xz + normalize(d.xz + 1e-4) * 60.; float w = awake(at); vec3 c = sky(d, w);
  vec2 q = d.xz / (d.y + .16); float a = texture2D(uDetail, q * .055 + uTime * .0004).g, b = texture2D(uDetail, q * vec2(.13, .24) - uTime * .0006).g;  // thin high cloud
  float cv = mix(.35, uCloud, w); float cl = smoothstep(.66 - cv * .34, .84 - cv * .24, a * .62 + b * .42) * smoothstep(.0, mix(.22, .08, cv), d.y);
  c = mix(c, mix(vec3(.36, .33, .46) * uDim, mix(mix(uSkyH * 1.22, uSkyH * (.62 + .75 * a), uCloud), vec3(.075, .07, .10), uNight), w) * (.75 + .5 * pow(max(dot(d, uSun), 0.), 3.) * (1. - uCloud)), cl * mix(.62, .95, cv * w));
  float st = step(.9986, hash(floor(d.xz / (d.y + .4) * 130.))) * DARK(w) * (1. - cl) * smoothstep(.22, .6, d.y) * (.4 + .6 * hash(floor(d.xz * 90.))); gl_FragColor = vec4(tone(c + st * .5) + (hash(gl_FragCoord.xy) - .5) / 255., 1.); }`;

// ---------------------------------------------------------------- the city: light comes from one baked map for each sky
export const CITY_V = /* glsl */`
attribute vec4 color; attribute vec3 _mat; varying vec3 vP, vN; varying vec3 vC; varying vec3 vM; varying vec2 vUv;
void main(){ vC = color.rgb; vM = vec3(floor(_mat.x * 32.), _mat.yz); vUv = uv; vN = normal; vP = position + normal * (abs(vM.x - 22.) < .5 ? .016 : abs(vM.x - 18.) < .5 ? .007 : 0.);          // signs and glass stand clear of what is behind them
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
export const CITY_F = /* glsl */`${COMMON}
uniform sampler2D uAwake, uBefore, uAtlas; uniform float uTurn; varying vec3 vP, vN; varying vec3 vC; varying vec3 vM; varying vec2 vUv;
float brick(vec2 p, vec2 s, out vec2 id){ p /= s; float r = floor(p.y); p.x += .5 * mod(r, 2.); id = vec2(floor(p.x), r); vec2 f = fract(p); vec2 e = fwidth(p) + vec2(.02, .05); vec2 a = smoothstep(vec2(0.), e, f) * smoothstep(vec2(0.), e, 1. - f); return a.x * a.y; }
void main(){
  int k = int(vM.x + .5); if (k == 21) discard;                         // puddles are drawn on their own, with soft edges
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float w = awake(vP.xz), dist = length(cameraPosition - vP);
  vec3 b = texture2D(uAwake, vUv).rgb; if (uTurn < 1.) b = mix(texture2D(uBefore, vUv).rgb, b, uTurn); b *= b * 4. * uTint; vec3 c = vC;
  float near = 1. - smoothstep(18., 60., dist); vec4 d1 = detail(vP, N, .11), d2 = detail(vP, N, .9); float rough = .8, spec = 0.; vec3 add = vec3(0.);
  if (k == 8) {                                                         // painted plaster: rain streaks, patches, a dirty foot
    float st = texture2D(uDetail, vec2((vP.x + vP.z) * .55, vP.y * .035)).g; float drip = smoothstep(.50, .80, st) * (abs(N.y) < .5 ? 1. : 0.);
    c *= .90 + .20 * d1.g; c *= 1. - .30 * drip; c = mix(c, c * vec3(.60, .55, .50), smoothstep(1.3, .1, vP.y) * (.35 + .5 * d1.g) * (abs(N.y) < .5 ? 1. : 0.)); c *= mix(1., .93 + .14 * d2.r, near); if (near > .01) N = bump(N, vP, d2.r * .004 * near); }
  else if (k == 9) { c *= .80 + .40 * d1.g; c *= mix(1., .62 + .76 * d2.a, near * .8); float tr = texture2D(uDetail, vP.xz * .031).g; c = mix(c, c * vec3(1.25, 1.15, 1.02), smoothstep(.45, .62, tr) * .5); rough = .75; spec = .05; }
  else if (k == 10) { vec2 id; float m = brick(vP.xz, vec2(.60, .60), id); float h = hash(id); c *= mix(.94, mix(.50, .86 + .24 * h, m), near); c *= .84 + .32 * d1.g; c *= mix(1., .88 + .24 * d2.r, near); }
  else if (k == 11) { c *= .82 + .36 * d1.g; c *= mix(1., .88 + .24 * d2.r, near); }
  else if (k == 12) { c *= .72 + .56 * texture2D(uDetail, abs(N.y) > .5 ? vP.xz * vec2(.25, 3.) : vec2((vP.x + vP.z) * .25, vP.y * 3.)).g; spec = .04; rough = .6; }
  else if (k == 14) { vec4 g = texture2D(uDetail, vP.xz * .22); c = mix(c * .72, c * 1.22, g.g); c *= mix(1., .70 + .60 * d2.a, near * .7); }
  else if (k == 20) { vec2 id; vec2 q = abs(N.x) > .5 ? vP.zy : vP.xy; float m = abs(N.y) > .5 ? 1. : brick(q, vec2(.23, .075), id); c = mix(vec3(.45, .40, .34), c * (.75 + .5 * hash(id)), mix(.85, m, near)); }
  else if (k == 22) { c = pow(texture2D(uAtlas, vM.yz).rgb, vec3(2.2)) * (.86 + .24 * d1.g); spec = .03; rough = .5; }
  else if (k == 0) { spec = .06; rough = .35; c *= .92 + .14 * d1.g; }
  else if (k == 1) { c *= mix(1., .72 + .56 * d2.a, near); spec = .04; rough = .6; }
  else if (k == 2) { c *= .84 + .30 * texture2D(uDetail, (vP.xz + vP.yy) * .45).g; c *= .9 + .2 * d1.g; }
  else if (k == 3) { spec = .25; rough = .4; c *= .85 + .3 * d1.g; if (N.y > .9 && vP.y < .05) { vec2 q = abs(fract(vP.xz * 9.) - .5); c *= .55 + .9 * smoothstep(.12, .2, min(q.x, q.y)); spec = .03; rough = .7; } }          // drain covers: cast iron with a raised grid
  else if (k == 5 || k == 15) { c *= .9 + .2 * d1.g; }
  bool room = abs(vP.x + 5.) < 10.95 && vP.z < -12.02 && vP.z > -24.95 && vP.y < 5.9;                                   // the slide room: ribbed panels, and lights that graze the walls from above
  float wash = 0.; if (room && abs(N.y) < .5) { float u = abs(N.x) > .5 ? vP.z : vP.x, down = clamp((5.7 - vP.y) / 5.6, 0., 1.), q = abs(fract(u / 2.2) - .5) * 2.; wash = exp(-q * q * mix(26., 2.6, sqrt(down))) * exp(-down * 1.5) * smoothstep(0., .05, down);
    if (k == 8) { float r = fract(u / .16), e = fwidth(u / .16); float rib = mix(.5 + .5 * cos(r * 6.2832), .5, smoothstep(.2, .7, e)); c *= mix(.70, 1.16, rib); float seam = smoothstep(.0, .02, abs(fract(u / 2.2 + .5) - .5) - .004); c *= mix(.45, 1., seam); N = normalize(N + (abs(N.x) > .5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.)) * sin(r * 6.2832) * .35 * (1. - smoothstep(.2, .7, e))); spec = .05; rough = .5; } }
  if (k == 9 || k == 10) { b = max(b, mix(uAmbLo, uAmbHi, .8) * mix(.40, .10, uNight)); }
  float s = 1.; if (uShadowOn > .5) { s = shade(vP + N * .06, .0016); vec3 am = mix(uAmbLo, uAmbHi, .6) * mix(.66, .40, uNight); b = mix(min(b, am * max(.4, N.y * .4 + .6)), b, s); }
  vec3 lm = b + lamps(vP, N, w); if (room) lm = lm * 1.22 + vec3(.06) + vec3(1.15, .98, .76) * wash * 1.5; vec3 o = c * lm; float nv = clamp(dot(N, V), 0., 1.); vec3 R = reflect(-V, N); float open = clamp(dot(lm, vec3(.4)) * 1.4, 0., 1.);
  if (k == 18) {                                                        // windows: some lit, all reflecting
    float seed = vM.y; float on = step(.42, fract(seed * 7.31)), lf = life(vP.xz), wake2 = smoothstep(.0, .6, lf - fract(seed * 3.7) * .4); vec3 room = mix(vec3(1., .66, .34), vec3(1., .84, .62), fract(seed * 13.)) * (.30 + .5 * fract(seed * 5.)); float cur = step(fract(seed * 17.), .5) * smoothstep(.2, .8, texture2D(uDetail, vec2((vP.x + vP.z) * .9, .2)).g);
    vec2 wq = vec2(abs(N.x) > .5 ? vP.z : vP.x, vP.y); float fold = .72 + .28 * sin(wq.x * 46. + 3. * sin(wq.y * 1.3 + seed * 20.)), drawn = step(fract(seed * 29.3), .42), gap = smoothstep(.10, .16, abs(fract(wq.x * .62 + seed * 9.) - .5)); vec3 tint = mix(vec3(1., .80, .52), fract(seed * 41.) < .5 ? vec3(.95, .55, .40) : vec3(.62, .78, .72), drawn * .55); room *= mix(1., fold * mix(.35, 1., gap), drawn) * tint * (.62 + .55 * smoothstep(-.6, .9, sin(wq.y * 2.03 - 1.))); if (drawn < .5) { float shelf = step(.5, fract(wq.y * 1.9 + seed)) * step(.35, hash(floor(vec2(wq.x * 5., wq.y * 1.9)) + seed)); room *= mix(1., .55, shelf * near); }
    vec3 inside = mix(vec3(.012, .016, .026), vec3(.05, .055, .06), w * (1. - uNight)) + room * on * mix(step(.86, fract(seed * 7.31)) * .9, wake2, lf) * (.55 + .45 * cur); vec3 rf = envir(R, .03, w) * (.10 + .75 * pow(1. - nv, 3.)) * (.35 + .65 * open); o = inside * mix(1.15, mix(.8, 1.35, uNight), w) + rf; }
  else if (k == 19) { float g = vM.y; if (g < .02) { float t = smoothstep(.1, .8, life(vP.xz)); o = c * lm * .7 + c * t * mix(1.5, 2.6, uNight); } else o = c * (.75 + g * .9) + vec3(.12) * g; }
  else if (k == 7) o = c * lm + c * DARK(w) * 1.4;
  else if (k == 21) { vec3 q = R; float rp = texture2D(uDetail, vP.xz * .5 + uTime * .012).g - .5; q.xz += rp * .05; vec3 m = envir(normalize(q), .02, w); float f = .10 + .85 * pow(1. - nv, 3.); o = c * lm * .35 + m * f; }
  else if (spec > 0.) { vec3 F = vec3(spec) + (max(vec3(1. - rough), vec3(spec)) - spec) * pow(1. - nv, 5.); o += envir(R, rough, w) * F * open; float nh = max(dot(N, normalize(V + uSun)), 0.), a2 = pow(rough, 4.), den = nh * nh * (a2 - 1.) + 1.; float lit = smoothstep(.75, 1.3, b.r) * s * w; o += SUN1 * lit * F * min(a2 / (3.14 * den * den) * .25, 5.); }
  if (uWet > .01 && N.y > .6 && (k == 9 || k == 10 || k == 11 || k == 14 || k == 12)) {             // rain on the ground: dark, with standing water and rings
    float wet = uWet * smoothstep(.10, .32, texture2D(uProbe, (vP.xz - uProbeBox.xy) / uProbeBox.zw).g); float pool = smoothstep(.50, .60, texture2D(uDetail, vP.xz * .047 + .31).g * .7 + texture2D(uDetail, vP.xz * .19).g * .3) * (k == 9 ? 1. : .55); vec3 n = N;
    if (uRain > .01 && dist < 32.) { for (int i = 0; i < 2; i++) { vec2 q = vP.xz * (1.9 + float(i) * .8) + float(i) * 7.3, c0 = floor(q), f = fract(q) - .5; float h0 = hash(c0), t = fract(uTime * (.9 + h0 * .5) + h0 * 9.), r = length(f - (vec2(hash(c0 + 3.), hash(c0 + 9.)) - .5) * .4), ringW = smoothstep(.05, .0, abs(r - t * .42)) * (1. - t) * step(h0, .35 + uRain * .6); n.xz += normalize(f + 1e-4) * ringW * .22 * mix(.35, 1., pool); } }
    float f = .025 + .975 * pow(1. - clamp(dot(n, V), 0., 1.), 5.); f = mix(f * .55, f, pool); vec3 Rw = reflect(-V, normalize(n + vec3(texture2D(uDetail, vP.xz * .7).g - .5, 0., texture2D(uDetail, vP.zx * .6).g - .5) * (1. - pool) * .35)); vec3 m = envir(Rw, mix(.35, .04, pool), w) + lm * vec3(1.1, .9, .7) * (.25 + .75 * DARK(w)) * (1. - pool * .3); o = mix(o, o * mix(.62, .42, pool) + m * f * 1.25, wet); }
  gl_FragColor = vec4(tone(air(o + add, vP, w)), 1.); }`;

// ---------------------------------------------------------------- props: many copies, contact shade kept per corner
const WIND = /* glsl */`vec3 wind(vec3 p, vec3 o, float ph, float k){ float t = uTime; vec2 g = vec2(sin(t * .9 + o.x * .11 + o.z * .07), cos(t * .7 + o.z * .13)) * .045; p.xz += g * p.y * p.y * .035 * k; p += vec3(sin(t * 2.6 + ph * 40. + o.x), sin(t * 3.1 + ph * 60.) * .6, cos(t * 2.3 + ph * 50. + o.z)) * .022 * k; return p; }`;
export const PROP_V = /* glsl */`
attribute vec4 color; attribute vec3 _mat; varying vec3 vP, vN, vL, vLn; varying vec4 vC; varying vec2 vM, vAt; uniform float uTime, uLeaf; ${WIND}
void main(){ vC = color; vM = vec2(floor(_mat.x * 32.), _mat.y); vec3 p = position; vec4 o = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
  if (abs(vM.x - 13.) < .5 && _mat.z > .1) { p = wind(p, o.xyz, _mat.y, _mat.z); }
  vL = position; vLn = normal; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vAt = mix(o.xz, w.xz, .75); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const PROP_F = /* glsl */`${COMMON}${LIT}
varying vec3 vP, vN, vL, vLn; varying vec4 vC; varying vec2 vM, vAt;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing && abs(vM.x - 13.) > .5) N = -N; gl_FragColor = vec4(tone(lit(vC.rgb, vM.x, vM.y, vP, vL, normalize(vLn), N, V, vC.a, vAt)), 1.); }`;

// parked autos share the hero's painted shade map
export const LITE_V = PROP_V.replace('varying vec2 vM, vAt;', 'varying vec2 vM, vAt; varying vec2 vUv; attribute vec3 iPaint;').replace('vC = color;', 'vC = color; vUv = uv; if (_mat.x < .03 && distance(color.rgb, vec3(.0060, .2159, .0685)) < .05) vC.rgb = iPaint;');
export const LITE_F = PROP_F.replace('varying vec2 vM, vAt;', 'varying vec2 vM, vAt; varying vec2 vUv; uniform sampler2D uAO;').replace('V, vC.a, vAt', 'V, mix(.12, 1., texture2D(uAO, vUv).r), vAt');

// ---------------------------------------------------------------- shutters roll up as the light reaches them
export const SHUT_V = /* glsl */`${COMMON.replace('precision highp sampler2DShadow;', '').replace(/vec3 lamps[\s\S]*?return c \* k; }\n/, '').replace(/float shade[\s\S]*?\n}\n/, '').replace(/vec3 bump[^\n]*\n/, '').replace('uniform sampler2DShadow uShadow;', '')}
attribute vec4 color; attribute vec3 _mat; varying vec3 vP, vN; varying vec3 vC; varying float vH;
void main(){ vC = color.rgb; vec3 p = position; float h = _mat.y * 4., t = _mat.z; float w = life(p.xz + floor(p.xz * .3) * .4); float up = smoothstep(.25, 1., w); float open = .55 + .45 * hash(floor(p.xz * .25)); vH = t; p.y += min(1., up * 1.02 * mix(1., open, 0.)) * h * (1. - t) * .97; vP = p; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
export const SHUT_F = /* glsl */`${COMMON}${LIT} varying vec3 vP, vN; varying vec3 vC; varying float vH;
void main(){ vec3 V = normalize(cameraPosition - vP); vec3 N = normalize(vN); if (dot(N, V) < 0.) N = -N; float r = sin(vH * 88.); N = normalize(N + vec3(0., r * .55, 0.)); vec3 c = vC * (.82 + .18 * r); c = mix(c, c * vec3(.62, .52, .44), smoothstep(.62, .85, texture2D(uDetail, vP.xy * vec2(.4, .16) + vP.zz * .3).g)); vec3 q = vP; q.xz += V.xz * .4; gl_FragColor = vec4(tone(lit(c, 11., 0., vP, vP, vN, N, V, .8, vP.xz + vec2(V.x, V.z) * 1.2)), 1.); }`;

// ---------------------------------------------------------------- people and animals: ten bones each, poses in a texture
export const CROWD_V = /* glsl */`
precision highp float; precision highp sampler2D; attribute vec4 color; attribute vec3 _mat; attribute float iRow; attribute vec3 iTop, iLow, iSkin, iHair, iAcc; uniform sampler2D uBones; uniform float uRows;
varying vec3 vP, vN, vL, vLn; varying vec4 vC; varying vec2 vM, vAt;
mat4 bone(float b){ int x = int(b * 16.) * 3, y = int(iRow + .5); vec4 r0 = texelFetch(uBones, ivec2(x, y), 0), r1 = texelFetch(uBones, ivec2(x + 1, y), 0), r2 = texelFetch(uBones, ivec2(x + 2, y), 0); return transpose(mat4(r0, r1, r2, vec4(0., 0., 0., 1.))); }
void main(){ float s = floor(_mat.z * 8.); vC = color; if (s > .5) vC.rgb = s < 1.5 ? iTop : s < 2.5 ? iLow : s < 3.5 ? iSkin : s < 4.5 ? iHair : iAcc; vM = vec2(floor(_mat.x * 32.), 0.);
  mat4 a = bone(_mat.y); mat4 B = uv.y > .004 ? a * (1. - uv.y) + bone(uv.x) * uv.y : a; vec4 w = modelMatrix * B * vec4(position, 1.); vL = position; vLn = normal; vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(B) * normal); vAt = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;

// ---------------------------------------------------------------- dust, spray, petals, feathers
export const PUFF_V = /* glsl */`attribute vec3 iPos; attribute vec4 iData; attribute vec3 iCol; varying vec2 vQ; varying vec4 vD; varying vec3 vC, vP; void main(){ vQ = position.xy; vD = iData; vC = iCol; vec4 m = viewMatrix * vec4(iPos, 1.); float a = iData.z; mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a)); m.xy += r * position.xy * iData.x; vP = iPos; gl_Position = projectionMatrix * m; }`;
export const PUFF_F = /* glsl */`${COMMON} varying vec2 vQ; varying vec4 vD; varying vec3 vC, vP; void main(){ if (vD.y < .004) discard; float d = length(vQ) * 2.; float soft = vD.w < .5 ? smoothstep(1., .1, d) * (.55 + .6 * texture2D(uDetail, vQ * .4 + vD.z).g) : step(d, vD.w > 1.5 ? 1. : .9) * (vD.w > 1.5 ? step(abs(vQ.x) * 2.4, 1. - abs(vQ.y) * 1.6) : 1.); float w = awake(vP.xz); vec3 c = vC * mix(vec3(.22, .25, .36), uAmbHi * mix(1.35, 2.2, uNight), w); gl_FragColor = vec4(tone(c), soft * vD.y); }`;
// skid marks lie on the road
export const SKID_V = 'attribute float aA; varying float vA; varying vec2 vU; void main(){ vA = aA; vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }';
export const SKID_F = 'precision highp float; varying float vA; varying vec2 vU; void main(){ float e = smoothstep(0., .25, vU.x) * smoothstep(1., .75, vU.x); gl_FragColor = vec4(.02, .02, .025, vA * e * .62); }';

export const RAIN_V = /* glsl */`precision highp float; attribute vec4 iSeed; uniform float uTime, uRain; uniform sampler2D uProbe; uniform vec4 uProbeBox; varying float vA; void main(){ vec3 B = vec3(26., 13., 26.); vec3 p = iSeed.xyz * B; p.y -= uTime * (11. + iSeed.w * 4.); p.x += uTime * 1.3; vec3 o = cameraPosition - vec3(B.x * .5, B.y * .42, B.z * .5); p = mod(p - o, B) + o; vec3 w = p + vec3(.05, .42 + .3 * iSeed.w, 0.) * position.y; vec3 s = normalize(cross(vec3(.1, 1., 0.), cameraPosition - w)); w += s * position.x * .010; float g = texture2D(uProbe, (p.xz - uProbeBox.xy) / uProbeBox.zw).g; float d = distance(w, cameraPosition); vA = step(.10, g) * smoothstep(.6, 2.4, d) * smoothstep(14., 8., d) * step(0., p.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
export const RAIN_F = 'precision highp float; varying float vA; uniform vec3 uSkyH; void main(){ gl_FragColor = vec4(pow(uSkyH * .7 + .28, vec3(.4545)), vA * .34); }';

// puddles: an uneven edge, a dark wet rim, then sky
export const POOL_V = 'attribute vec4 iPool; varying vec2 vQ; varying vec3 vP; varying float vR; void main(){ vQ = position.xy * 2.6; vR = iPool.z; vP = vec3(iPool.x + position.x * iPool.z * 2.6, .012, iPool.y - position.y * iPool.w * 2.6); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }';
export const POOL_F = /* glsl */`${COMMON} varying vec2 vQ; varying vec3 vP; varying float vR; uniform vec4 uRipple;
void main(){ float n = texture2D(uDetail, vP.xz * .33).g * .75 + texture2D(uDetail, vP.xz * 1.3).g * .25, d = length(vQ) + (n - .5) * 1.9; float wet = smoothstep(1.32, .98, d), deep = smoothstep(1.0, .86, d); if (wet < .01) discard;
  float w = awake(vP.xz); vec3 V = normalize(cameraPosition - vP), N = vec3(0., 1., 0.); vec2 g = vec2(texture2D(uDetail, vP.xz * .8 + uTime * .02).g, texture2D(uDetail, vP.zx * .8 - uTime * .017).g) - .5; float r = distance(vP.xz, uRipple.xy), a = uTime - uRipple.z, wave = a < 4. ? sin(r * 13. - a * 15.) * exp(-r * .8 - a * 1.2) * smoothstep(0., .4, a * 5. - r) : 0.; N.xz += g * .05 + normalize(vP.xz - uRipple.xy + 1e-4) * wave * .35; N = normalize(N);
  float f = .04 + .96 * pow(1. - clamp(dot(N, V), 0., 1.), 4.); vec3 mud = mix(vec3(.030, .029, .030), vec3(.055, .048, .040), n) * mix(vec3(.3, .35, .5), uAmbHi, w); vec3 c = mix(mud, envir(reflect(-V, N), .02, w), f * deep) + lamps(vP, N, w) * vec3(.05, .045, .04); float s = shade(vP, .001); c *= mix(.6, 1., s); gl_FragColor = vec4(tone(air(c, vP, w)), wet * mix(.55, .96, deep)); }`;

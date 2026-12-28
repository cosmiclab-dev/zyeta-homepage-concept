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
  uLampOn: { value: 1 }, uFog: v3(.0065, 0, 0),
};
export const initDetail = () => { U.uDetail.value = detailTexture(); };

export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 uSun, uFog; uniform float uTime, uWakeR, uShadowOn, uLampOn; uniform vec2 uWakeC;
uniform sampler2D uDetail, uProbe; uniform sampler2DShadow uShadow; uniform vec4 uProbeBox; uniform mat4 uShadowM;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float awake(vec2 p){ float d = distance(p, uWakeC) + (texture2D(uDetail, p * .013).g - .5) * 26.; return 1. - smoothstep(uWakeR - 20., uWakeR, d); }
// light: x asleep, y awake
const vec3 SUN1 = vec3(4.3, 3.15, 1.95), SKYT0 = vec3(.055, .095, .235), SKYT1 = vec3(.10, .30, .74), SKYH0 = vec3(.24, .27, .43), SKYH1 = vec3(.98, .80, .62);
vec3 sky(vec3 d, float w){
  float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec3 asleep = mix(SKYH0, SKYT0, pow(h, .48)) + vec3(.34, .15, .10) * pow(s, 5.) * (1. - h);
  vec3 day = mix(SKYH1, SKYT1, pow(h, .42)) + vec3(1., .62, .28) * (pow(s, 8.) * .55 + pow(s, 90.) * 1.6);
  return mix(asleep, day, w);
}
vec3 envir(vec3 d, float rough, float w){            // what a surface reflects: sky above, street below
  vec3 up = sky(normalize(vec3(d.x, abs(d.y) * .9 + rough * .25 + .02, d.z)), w);
  vec3 street = mix(vec3(.05, .06, .09), vec3(.30, .235, .17), w);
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
  else if (k == 2) { vec4 g = detail(Lp, Ln, 7.); rough = .78; col *= .90 + .14 * g.b; col *= .93 + .12 * d.g; N = bump(N, P, g.b * .0011); }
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
  float sun = pr.r * w * shade(P + N * .02, .0012), open = mix(.45, 1., pr.g);
  float nl = dot(N, uSun), dif = max(nl, 0.), nv = clamp(dot(N, V), .001, 1.);
  if (k == 13) dif = max(nl * .7 + .3, 0.) + .55 * pow(max(dot(V, -uSun), 0.), 3.);                                      // leaves let light through
  if (k == 2) dif = max(dif, .30 * max(-nl, 0.) + .10);
  if (k == 16) dif = max(nl * .85 + .15, 0.);
  vec3 S = SUN1 * sun; float up = N.y * .5 + .5;
  vec3 amb = mix(mix(vec3(.10, .11, .15), vec3(.225, .28, .46), up), mix(vec3(.62, .49, .36), vec3(.60, .68, .84), up), w) * open;
  vec3 dc = col * (1. - metal), f0 = mix(vec3(spec), col, metal);
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  vec3 c = dc * (S * dif * .3183 * 3.1416 * .34 + amb * ao);
  vec3 H = normalize(V + uSun); float nh = max(dot(N, H), 0.), a2 = pow(rough, 4.), den = nh * nh * (a2 - 1.) + 1.;
  c += F * S * dif * min(a2 / (3.1416 * den * den) * .25 / max(.12, nv * .5 + .25), 6.);
  vec3 R = reflect(-V, N); c += envir(R, rough, w) * F * mix(ao, 1., .25) * open;
  if (k == 0) { float cf = .04 + .96 * pow(1. - nv, 5.); c = c * (1. - cf * .6) + envir(R, .06, w) * cf * ao * open; float g = max(dot(N, H), 0.); c += S * dif * cf * pow(g, 900.) * 22.; }
  if (k == 7) ao = 1.; if (k == 7) c = mix(c, col * 1.0, .55) + col * extra * (uLampOn * 1.6 + .5);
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
  float cl = smoothstep(.53, .78, a * .62 + b * .42) * smoothstep(.02, .22, d.y);
  c = mix(c, mix(vec3(.36, .33, .46), vec3(1.25, 1.02, .84), w) * (.75 + .5 * pow(max(dot(d, uSun), 0.), 3.)), cl * .62);
  float st = step(.9986, hash(floor(d.xz / (d.y + .4) * 130.))) * (1. - w) * smoothstep(.25, .7, d.y); gl_FragColor = vec4(tone(c + st * .5) + (hash(gl_FragCoord.xy) - .5) / 255., 1.); }`;

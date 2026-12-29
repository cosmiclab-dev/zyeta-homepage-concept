// The sky over the game is the sky over Bengaluru. The clock and the sun's height are worked out here; cloud and rain come
// from Open-Meteo, asked once and kept for 20 minutes. If it cannot be reached, the time of day still holds and the sky is clear.
import * as THREE from 'three';
import { U, RAIN_V, RAIN_F } from './shaders.js';
import { weather, lightFor, clock, sunHeight, readSky } from './wx.js';
export { weather, lightFor, clock, sunHeight, readSky };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const set = (u, a, b, t) => u.value.set(...a.map((v, i) => mix(v, b ? b[i] : v, t || 0)));
const KEPT = ['uNight', 'uCloud', 'uWet', 'uRain', 'uDim', 'uSunC', 'uSkyT', 'uSkyH', 'uAmbLo', 'uAmbHi', 'uTint', 'uFog'], copy = (v) => (typeof v === 'number' ? v : v.clone());
let from = null, to = null, part = 1;
/** a change of weather passes over the city instead of switching: the light, the sky, the rain and the wet road together */
export function turnSky(w, secs) { from = KEPT.map((k) => copy(U[k].value)); applySky(w); to = KEPT.map((k) => copy(U[k].value)); part = 0; turnSky.pace = 1 / Math.max(.01, secs); stepSky(0); }
/** returns how far the change has come, 0 to 1, or null when nothing is changing */
export function stepSky(dt) { if (part >= 1) return null; part = Math.min(1, part + dt * turnSky.pace); const k = part * part * (3 - 2 * part); KEPT.forEach((n, i) => { if (typeof to[i] === 'number') U[n].value = mix(from[i], to[i], k); else U[n].value.lerpVectors(from[i], to[i], k); }); return k; }
/** hand the weather to the shaders */
export function applySky(w) {
  const kind = lightFor(w), low = clamp((w.alt - 3) / 26), gold = 1 - low; U.uNight.value = w.night ? 1 : 0; U.uCloud.value = Math.max(w.cloud, w.rain ? 1 : 0); U.uWet.value = w.rain ? .75 + w.rain * .25 : 0; U.uRain.value = w.rain; U.uDim.value = w.night ? .95 : 1;
  if (kind === 'awake') { set(U.uSunC, [4.5, 3.75, 2.75], [4.5, 2.75, 1.35], gold); set(U.uSkyT, [.10, .30, .74], [.15, .27, .60], gold); set(U.uSkyH, [.82, .87, .92], [1.12, .70, .42], gold); set(U.uAmbLo, [.60, .52, .42], [.60, .44, .32], gold); set(U.uAmbHi, [.58, .69, .88], [.62, .60, .76], gold); set(U.uTint, [.98, 1.04, 1.12], [1.08, .92, .78], gold); }
  else if (kind === 'cloudy') { const k = w.rain ? .78 : 1; set(U.uSunC, [.35, .35, .36]); set(U.uSkyT, [.50 * k, .56 * k, .66 * k]); set(U.uSkyH, [.78 * k, .80 * k, .84 * k]); set(U.uAmbLo, [.56 * k, .55 * k, .53 * k]); set(U.uAmbHi, [.96 * k, 1.0 * k, 1.06 * k]); set(U.uTint, [k, k, k * 1.03]); }
  else { set(U.uSunC, [.10, .12, .20]); set(U.uSkyT, [.012, .020, .060]); set(U.uSkyH, [.105, .085, .125]); set(U.uAmbLo, [.17, .13, .11]); set(U.uAmbHi, [.14, .16, .26]); set(U.uTint, [1.5, 1.42, 1.42]); }
  U.uFog.value.x = .0040 + w.mist * .02 + w.rain * .006;
}

/** falling rain: thin streaks in a box that travels with the camera */
export function buildRain(scene, low) {
  const n = low ? 700 : 1600, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: RAIN_V, fragmentShader: RAIN_F, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); return { set(k) { m.visible = k > 0; g.instanceCount = Math.floor(n * (.35 + .65 * k)); } };
}

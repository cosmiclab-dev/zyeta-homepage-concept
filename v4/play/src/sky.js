// The sky over the game is the sky over Bengaluru. The clock and the sun's height are worked out here; cloud and rain come
// from Open-Meteo, asked once and kept for 20 minutes. If it cannot be reached, the time of day still holds and the sky is clear.
import * as THREE from 'three';
import { U, RAIN_V, RAIN_F } from './shaders.js';

const PLACE = { name: 'Bengaluru', lat: 12.97, lon: 77.59, tz: 'Asia/Kolkata' }, RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const clock = (d = new Date()) => new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: PLACE.tz }).format(d).replace(/\s/g, ' ').toLowerCase();
/** degrees above the horizon */
export function sunHeight(d = new Date()) {
  const n = d / 864e5 - 10957.5, L = (280.46 + .9856474 * n) * RAD, g = (357.528 + .9856003 * n) * RAD, l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), h = (18.697374558 + 24.06570982441908 * n) * 15 * RAD + PLACE.lon * RAD - ra;
  return Math.asin(Math.sin(PLACE.lat * RAD) * Math.sin(dec) + Math.cos(PLACE.lat * RAD) * Math.cos(dec) * Math.cos(h)) / RAD;
}
const words = (c) => (c >= 95 ? 'thunderstorm' : c >= 80 ? 'showers' : c >= 61 ? 'rain' : c >= 51 ? 'light rain' : c >= 45 ? 'mist' : c === 3 ? 'cloudy' : c === 2 ? 'some cloud' : 'clear');
const read = (c) => ({ temp: Math.round(c.temperature_2m), code: c.weather_code, cloud: clamp((c.cloud_cover ?? 0) / 100), rain: c.weather_code >= 95 ? 1 : c.weather_code >= 80 ? .8 : c.weather_code >= 63 ? .8 : c.weather_code >= 61 ? .55 : c.weather_code >= 51 ? .35 : 0, mist: c.weather_code >= 45 && c.weather_code < 50 ? 1 : 0, wind: c.wind_speed_10m || 6 });
/** what it is like there now, or a chosen look: sunny, cloudy, rain, night */
export async function weather(choice = 'live') {
  const alt = sunHeight(), night = alt < -3; const set = { sunny: { night: false, alt: 34, cloud: .15, rain: 0 }, cloudy: { night: false, alt: 40, cloud: 1, rain: 0 }, rain: { night: false, alt: 40, cloud: 1, rain: .9 }, night: { night: true, alt: -30, cloud: .2, rain: 0 } }[choice]; if (set) return { mist: 0, wind: 8, live: false, choice, label: { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', night: 'Night' }[choice], ...set };
  let w = null; try { const k = JSON.parse(sessionStorage.getItem('zyeta-wx') || 'null'); if (k && Date.now() - k.at < 12e5) w = k.w; } catch { /* no storage */ }
  if (!w) { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 3500), r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m`, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); clearTimeout(t); if (r.ok) { w = read((await r.json()).current); try { sessionStorage.setItem('zyeta-wx', JSON.stringify({ at: Date.now(), w })); } catch { /* no storage */ } } } catch { /* offline or blocked */ } }
  const base = { night, alt, cloud: .2, rain: 0, mist: 0, wind: 8, live: !!w, choice: 'live', ...(w || {}) }; base.label = w ? `${clock()}, ${w.temp}°C, ${words(w.code)}` : clock(); base.storm = w && w.code >= 95; return base;
}
export const lightFor = (w) => (w.night ? 'night' : w.cloud > .72 || w.rain ? 'cloudy' : 'awake');

const set = (u, a, b, t) => u.value.set(...a.map((v, i) => mix(v, b ? b[i] : v, t || 0)));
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

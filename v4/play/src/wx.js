// The clock, the sun's height and the live weather in Bengaluru. Used by the game and by every other page.
const PLACE = { name: 'Bengaluru', lat: 12.97, lon: 77.59, tz: 'Asia/Kolkata' }, RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const clock = (d = new Date()) => new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: PLACE.tz }).format(d).replace(/\s/g, ' ').toLowerCase();
/** degrees above the horizon */
export function sunHeight(d = new Date()) {
  const n = d / 864e5 - 10957.5, L = (280.46 + .9856474 * n) * RAD, g = (357.528 + .9856003 * n) * RAD, l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), h = (18.697374558 + 24.06570982441908 * n) * 15 * RAD + PLACE.lon * RAD - ra;
  return Math.asin(Math.sin(PLACE.lat * RAD) * Math.sin(dec) + Math.cos(PLACE.lat * RAD) * Math.cos(dec) * Math.cos(h)) / RAD;
}
const words = (c) => (c >= 95 ? 'thunderstorm' : c >= 80 ? 'showers' : c >= 61 ? 'rain' : c >= 51 ? 'light rain' : c >= 45 ? 'mist' : c === 3 ? 'cloudy' : c === 2 ? 'some cloud' : 'clear');
const read = (c) => ({ temp: Math.round(c.temperature_2m), code: c.weather_code, cloud: clamp((c.cloud_cover ?? 0) / 100), rain: c.weather_code >= 95 ? 1 : c.weather_code >= 80 ? .8 : c.weather_code >= 63 ? .8 : c.weather_code >= 61 ? .55 : c.weather_code >= 51 ? .35 : 0, mist: c.weather_code >= 45 && c.weather_code < 50 ? 1 : 0, wind: c.wind_speed_10m || 6 });
/** a choice is a weather and a time: live, sunny, cloudy or rain, then now, day or night. "live/now" is Bengaluru as it is */
export const readSky = (k) => { const m = /^(live|sunny|cloudy|rain|night)(?:\/(now|day|night))?$/.exec(k || '') || [0, 'live', 'now']; return m[1] === 'night' ? ['live', 'night'] : [m[1], m[2] || (m[1] === 'live' ? 'now' : 'day')]; };
export async function weather(choice = 'live/now') {
  const [sky, time] = readSky(choice), sun = sunHeight(), night = time === 'now' ? sun < -3 : time === 'night', alt = time === 'now' ? sun : night ? -30 : 34, at = night ? 'night' : 'day', id = `${sky}/${time}`;
  const set = { sunny: { cloud: night ? .1 : .15, rain: 0 }, cloudy: { cloud: 1, rain: 0 }, rain: { cloud: 1, rain: .9 } }[sky]; if (set) return { mist: 0, wind: 8, live: false, choice: id, sky, time, night, alt, label: { sunny: night ? 'Clear night' : 'Sunny day', cloudy: `Cloudy ${at}`, rain: `Rainy ${at}` }[sky], ...set };
  let w = null; try { const k = JSON.parse(sessionStorage.getItem('zyeta-wx') || 'null'); if (k && Date.now() - k.at < 12e5) w = k.w; } catch { /* no storage */ }
  if (!w) { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 3500), r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m`, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); clearTimeout(t); if (r.ok) { w = read((await r.json()).current); try { sessionStorage.setItem('zyeta-wx', JSON.stringify({ at: Date.now(), w })); } catch { /* no storage */ } } } catch { /* offline or blocked */ } }
  const base = { night, alt, cloud: .2, rain: 0, mist: 0, wind: 8, live: !!w, choice: id, sky, time, ...(w || {}) }; base.words = w ? words(w.code) : 'clear'; base.label = time !== 'now' ? `${night ? 'Night' : 'Day'}, ${base.words}` : w ? `${clock()}, ${w.temp}°C, ${words(w.code)}` : clock(); base.storm = w && w.code >= 95; return base;
}
export const lightFor = (w) => (w.night ? 'night' : w.cloud > .72 || w.rain ? 'cloudy' : 'awake');

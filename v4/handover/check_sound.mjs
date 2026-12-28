// Renders each sound from task 08 without speakers and measures it.
// usage: node v4/handover/check_sound.mjs v4/handover/work/08-sounds/sounds.js
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(path.join(process.cwd(), 'x.js'))('playwright');
const NAMES = ['bat_hits_ball', 'tea_poured', 'cycle_bell', 'pressure_cooker', 'temple_bell', 'koel_bird', 'shutter_rolls_up', 'crowd_cheers'];
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); }, f = process.argv[2];
if (!fs.existsSync(f)) { ok('file exists', false, f); process.exit(1); } const src = fs.readFileSync(f, 'utf8');
ok('source size', src.length <= 14336, `${src.length} of 14336 bytes`); ok('no imports, files or network', !/\bimport\b|fetch\(|XMLHttp|new Audio\(|decodeAudioData/.test(src));
const b = await chromium.launch(), p = await b.newPage();
const r = await p.evaluate(async ([src, names]) => { const m = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))), out = {}; for (const n of names) { const s = m.sounds && m.sounds[n]; if (!s) { out[n] = null; continue; } try { const c = new OfflineAudioContext(1, 44100 * 5, 44100); s.play(c, c.destination, .1); const d = (await c.startRendering()).getChannelData(0); let peak = 0, sum = 0, last = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); peak = Math.max(peak, v); sum += v * v; if (v > .002) last = i; } out[n] = { seconds: s.seconds, peak, end: last / 44100 - .1, first: Math.abs(d[4411]), nan: Number.isNaN(sum) }; } catch (e) { out[n] = { error: e.message }; } } return out; }, [src, NAMES]);
for (const n of NAMES) { const s = r[n]; if (!s || s.error || s.nan) { ok(n, false, s ? s.error || 'not a number' : 'missing'); continue; } ok(`${n}: level`, s.peak >= .05 && s.peak <= .9, s.peak.toFixed(2)); ok(`${n}: length`, s.seconds <= 4 && s.end <= s.seconds + .1, `${s.end.toFixed(2)} s`); ok(`${n}: no click at the start`, s.first < .05); }
await b.close(); console.log(bad ? `\n${bad} to fix` : '\nPASS'); process.exit(bad ? 1 : 0);

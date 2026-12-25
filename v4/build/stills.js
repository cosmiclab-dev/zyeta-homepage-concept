// Takes the pictures used when 3D is off, and at the top of the inner pages. Needs playwright and a local server.
// usage: node v4/build/stills.js http://localhost:8123/v4/ OUTDIR wide|tall 0,1,2
const { chromium } = require('playwright'); const [, , url, out, kind, list] = process.argv; const [w, h] = kind === 'wide' ? [1600, 900] : [900, 1200];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(url); await p.waitForFunction('window.__ride', { timeout: 60000 }); await p.addStyleTag({ content: '.nav,.ui,.stops .kerb{display:none!important}' });
  for (const i of list.split(',').map(Number)) { const id = await p.evaluate((n) => { const r = window.__ride, e = document.querySelectorAll('.stop')[n]; r.w.quality(1); scrollTo(0, e.getBoundingClientRect().top + scrollY + 4); return e.id.slice(5); }, i); await p.waitForFunction((n) => Math.abs(window.__ride.s - window.__ride.PARK[n]) < 0.2, i, { timeout: 120000 }); if (i > 3) await p.waitForFunction('window.__ride.w.hasB', { timeout: 60000 }); await p.evaluate(() => window.__ride.w.quality(1)); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/${id}${kind === 'tall' ? '-tall' : ''}.png` }); }
  await b.close();
})();

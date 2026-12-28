// Photographs atlas.html into assets/atlas.webp.  usage: node atlas.js KANNADA_FONT.woff2 OUTDIR
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [, , font, out] = process.argv, dir = __dirname, b64 = 'data:font/woff2;base64,' + fs.readFileSync(font).toString('base64');
  let h = fs.readFileSync(dir + '/atlas.html', 'utf8').replace('KFONT', b64);
  // draw only once both fonts are in
  h = h.replace('<script>', '<script>(async()=>{await document.fonts.load("800 60px K","ಚಹಾ");await document.fonts.load("800 60px B");').replace(/window\.cells=cells;\s*<\/script>/, 'window.cells=cells;})()</script>');
  const tmp = path.join(dir, '_atlas.html'); fs.writeFileSync(tmp, h);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.goto('file://' + tmp); await p.waitForFunction('window.cells');
  const d = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png')); fs.writeFileSync(out + '/atlas.png', Buffer.from(d.split(',')[1], 'base64'));
  fs.writeFileSync(dir + '/atlas.json', JSON.stringify(await p.evaluate('window.cells'))); fs.unlinkSync(tmp); await b.close();
})();

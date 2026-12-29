// Bundles the game. The physics engine's WebAssembly goes into its own gzipped file instead of a long string.
// usage: NODE_MODULES=/path/to/node_modules node bundle.mjs [look]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { gzipSync } from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const nm = process.env.NODE_MODULES, esbuild = createRequire(nm + '/x.js')('esbuild'), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), look = process.argv[2] === 'look';
const rapier = { name: 'rapier', setup(b) { b.onLoad({ filter: /rapier\.mjs$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'), m = s.match(/[\w$]+\.toByteArray\("(AGFz[^"]+)"\)\.buffer/); fs.writeFileSync(`${root}/js/rapier.wasm.gz`, gzipSync(Buffer.from(m[1], 'base64'), { level: 9 })); return { contents: s.replace(m[0], 'globalThis.__rapierWasm'), loader: 'js' }; }); } };
const h = createHash('sha1'); for (const f of fs.readdirSync(`${root}/assets`).sort()) h.update(fs.readFileSync(`${root}/assets/${f}`)); const stamp = h.digest('hex').slice(0, 8);
await esbuild.build({ define: { __STAMP__: JSON.stringify(stamp) }, entryPoints: [look ? 'build/look.src.js' : 'src/main.js'], outfile: look ? 'build/look.js' : 'js/play.js', absWorkingDir: root, bundle: true, minify: !look, format: 'esm', target: 'es2022', nodePaths: [nm], legalComments: 'eof', logLevel: 'warning', plugins: [rapier] });
if (!look) { // stamp the page's own links too
  const id = (f) => createHash('sha1').update(fs.readFileSync(`${root}/${f}`)).digest('hex').slice(0, 8), pg = `${root}/index.html`; fs.writeFileSync(pg, fs.readFileSync(pg, 'utf8').replace(/(css\/play\.css|js\/play\.js)(\?v=\w+)?/g, (_, f) => `${f}?v=${id(f)}`)); }
if (!look) for (const f of ['play.js', 'rapier.wasm.gz']) console.log(fs.statSync(`${root}/js/${f}`).size, f);

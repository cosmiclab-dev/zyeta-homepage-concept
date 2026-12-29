// Makes a new private link for one of the two owners' cars, and puts only the public half in src/owners.js.
// usage: node build/keys.mjs x3|models /a/private/folder      The link is written to a file there and never shown here.
// Run it again whenever a link is lost or leaked, then release: the old link stops working.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [, , id, dir] = process.argv, root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), repo = path.resolve(root, '../..'), src = `${root}/src/owners.js`;
if (!['x3', 'models'].includes(id) || !dir) throw new Error('usage: node build/keys.mjs x3|models FOLDER'); if (path.resolve(dir).startsWith(repo)) throw new Error('Choose a folder outside the repository.');
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), k = await crypto.subtle.exportKey('jwk', pair.privateKey);
const s = fs.readFileSync(src, 'utf8'), line = new RegExp(`(  ${id}: \\{.*pub: \\{ x: ')[^']*(', y: ')[^']*(' \\} \\})`); if (!line.test(s)) throw new Error('owners.js has changed shape'); fs.writeFileSync(src, s.replace(line, `$1${k.x}$2${k.y}$3`));
fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const f = path.join(dir, `${id}.txt`); fs.writeFileSync(f, `https://cosmiclab-dev.github.io/zyeta-homepage-concept/v4/play/#key=${k.d}\n`, { mode: 0o600 }); console.log(`New link for ${id} written to ${f}`);

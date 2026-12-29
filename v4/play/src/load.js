// Loading and small geometry helpers.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** every release has its own stamp, so a browser never mixes old and new files */
export const V = `?v=${__STAMP__}`;
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const tl = new THREE.TextureLoader();

/** fetch a file that may be gzipped, and unpack it here */
export async function bytes(url) {
  const r = await fetch(url + V); if (!r.ok) throw new Error(`${r.status} ${url}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
}

/** named meshes of a GLB, with plain float attributes and no parent scaling to worry about */
export async function parts(url) {
  const g = await gl.parseAsync(await bytes(`${url}.gz`), ''), out = {};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry;
    for (const [n, size] of [['position', 3], ['normal', 3], ['_mat', 3], ['color', 4], ['uv', 2]]) {
      const a = geo.attributes[n]; if (!a) continue;
      const v = new Float32Array(a.count * size); for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) v[i * size + k] = k < a.itemSize ? a.getComponent(i, k) : 1;
      geo.setAttribute(n, new THREE.BufferAttribute(v, size));
    }
    // quantised files carry a scale; bake that in, but keep the pivot as the position
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); o.matrixWorld.decompose(p, q, s);
    const pivot = o.userData.pivot ? new THREE.Vector3(...o.userData.pivot) : new THREE.Vector3();
    geo.applyMatrix4(o.matrixWorld); geo.translate(-pivot.x, -pivot.y, -pivot.z);
    let name = o.name || o.parent.name; if (!name && o.parent) name = o.parent.name;
    out[name] = { geometry: geo, position: pivot };
  });
  return out;
}
export const tex = (url, { flip = false, aniso = 4, nearest = false } = {}) => tl.loadAsync(url + V).then((t) => { t.flipY = flip; t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; if (nearest) t.minFilter = t.magFilter = THREE.NearestFilter; return t; });

/** Split a tile of city into what reads from afar (kept whole) and small things: goods, bars, brackets.
 *  Small things are sorted into 9 m cells. Only cells near the camera and in view are put in the draw list. */
export function splitFine(geo, cell = 9) {
  const p = geo.attributes.position.array, ix = geo.index.array, big = [], cells = [new Map(), new Map()];
  for (let i = 0; i < ix.length; i += 3) {
    const u = ix[i] * 3, v = ix[i + 1] * 3, w = ix[i + 2] * 3, x1 = p[v] - p[u], y1 = p[v + 1] - p[u + 1], z1 = p[v + 2] - p[u + 2], x2 = p[w] - p[u], y2 = p[w + 1] - p[u + 1], z2 = p[w + 2] - p[u + 2], area = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) / 2;
    if (area > .45) { big.push(ix[i], ix[i + 1], ix[i + 2]); continue; }
    const m = cells[area < .11 ? 1 : 0], k = `${Math.floor(p[u] / cell)},${Math.floor(p[u + 1] / cell)},${Math.floor(p[u + 2] / cell)}`; let c = m.get(k); if (!c) m.set(k, c = { l: [], a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9] }); c.l.push(ix[i], ix[i + 1], ix[i + 2]); for (const q of [u, v, w]) for (let d = 0; d < 3; d++) { c.a[d] = Math.min(c.a[d], p[q + d]); c.b[d] = Math.max(c.b[d], p[q + d]); }
  }
  const mk = (l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); g.boundingSphere = geo.boundingSphere; return g; }; geo.computeBoundingSphere();
  const T = geo.attributes.position.count > 65535 ? Uint32Array : Uint16Array;
  const small = cells.map((m) => { const list = [...m.values()].map((c) => ({ ix: new T(c.l), box: new THREE.Box3(new THREE.Vector3(...c.a), new THREE.Vector3(...c.b)).expandByScalar(1.5) })), n = list.reduce((s, c) => s + c.ix.length, 0); if (!n) return null; const g = mk(new THREE.BufferAttribute(new T(n), 1)); g.index.setUsage(THREE.DynamicDrawUsage); g.setDrawRange(0, 0);
    return { geometry: g, choose(cam, frustum, far) { let o = 0; const a = g.index.array; for (const c of list) if (c.box.distanceToPoint(cam) < far && frustum.intersectsBox(c.box)) { a.set(c.ix, o); o += c.ix.length; } g.setDrawRange(0, o); if (o) { g.index.clearUpdateRanges(); g.index.addUpdateRange(0, o); g.index.needsUpdate = true; } return o; } }; });
  return { big: mk(big), small };
}

/** pull the triangles of one material id out into their own geometry */
export function splitGlass(geo, id) {
  const m = geo.attributes._mat, ix = geo.index.array, a = [], b = [];
  for (let i = 0; i < ix.length; i += 3) (Math.floor(m.getX(ix[i]) * 32) === id ? b : a).push(ix[i], ix[i + 1], ix[i + 2]);
  const mk = (l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); return g; };
  return [mk(a), b.length ? mk(b) : null];
}

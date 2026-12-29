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

/** split a tile of city into what reads from afar and what only matters up close: goods, bars, brackets */
export function splitFine(geo) {
  const p = geo.attributes.position.array, ix = geo.index.array, L = [[], [], []];
  for (let i = 0; i < ix.length; i += 3) { const u = ix[i] * 3, v = ix[i + 1] * 3, w = ix[i + 2] * 3, x1 = p[v] - p[u], y1 = p[v + 1] - p[u + 1], z1 = p[v + 2] - p[u + 2], x2 = p[w] - p[u], y2 = p[w + 1] - p[u + 1], z2 = p[w + 2] - p[u + 2], area = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) / 2; L[area < .11 ? 2 : area < .45 ? 1 : 0].push(ix[i], ix[i + 1], ix[i + 2]); }
  const mk = (l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); g.boundingSphere = geo.boundingSphere; return g; }; geo.computeBoundingSphere();
  return L.map(mk);
}

/** pull the triangles of one material id out into their own geometry */
export function splitGlass(geo, id) {
  const m = geo.attributes._mat, ix = geo.index.array, a = [], b = [];
  for (let i = 0; i < ix.length; i += 3) (Math.floor(m.getX(ix[i]) * 32) === id ? b : a).push(ix[i], ix[i + 1], ix[i + 2]);
  const mk = (l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); return g; };
  return [mk(a), b.length ? mk(b) : null];
}

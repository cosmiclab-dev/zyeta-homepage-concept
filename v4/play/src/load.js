// Loading and small geometry helpers.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const tl = new THREE.TextureLoader();

/** fetch a file that may be gzipped, and unpack it here */
export async function bytes(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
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
export const tex = (url, { flip = false, aniso = 4, nearest = false } = {}) => tl.loadAsync(url).then((t) => { t.flipY = flip; t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; if (nearest) t.minFilter = t.magFilter = THREE.NearestFilter; return t; });

/** pull the triangles of one material id out into their own geometry */
export function splitGlass(geo, id) {
  const m = geo.attributes._mat, ix = geo.index.array, a = [], b = [];
  for (let i = 0; i < ix.length; i += 3) (Math.floor(m.getX(ix[i]) * 32) === id ? b : a).push(ix[i], ix[i + 1], ix[i + 2]);
  const mk = (l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); return g; };
  return [mk(a), b.length ? mk(b) : null];
}

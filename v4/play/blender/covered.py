"""Finds ground that lies hidden under a slab, kerb or path, and wall that lies hidden behind a window, a frame or a sign.
It bakes black, and that black shows as a dirty line along the edge. encode.py treats these texels as empty and fills them from the light beside them.
Usage: python covered.py OUT SIZE   (after district.py export)"""
import sys, json, struct, numpy as np
out, N = sys.argv[1], int(sys.argv[2])
f = open(f'{out}/city.glb', 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20 + n]); B = f[28 + n:]
T = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}; W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    return np.frombuffer(B, T[a['componentType']], a['count'] * W[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, W[a['type']])


P, UV = [], []
for m in j['meshes']:
    for p in m['primitives']:
        ix = acc(p['indices']).ravel().astype(int); P.append(acc(p['attributes']['POSITION'])[ix].reshape(-1, 3, 3)); UV.append(acc(p['attributes']['TEXCOORD_0'])[ix].reshape(-1, 3, 2))
P, UV = np.concatenate(P).astype(float), np.concatenate(UV).astype(float)
nr = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(nr, axis=1) + 1e-12
flat = (np.abs(nr[:, 1]) / L > .95) & (P[:, :, 1].max(1) < .6) & (L > 2e-4)
wall = (np.abs(nr[:, 1]) / L < .2) & (L > .02); PW, UW, NW, ALL = P[wall], UV[wall], nr[wall] / L[wall][:, None], P
P, UV = P[flat], UV[flat]; print(len(P), 'flat pieces near the ground')


def raster(tri, size, pad=0.):
    """rows, columns and weights of the cells whose middle is inside a triangle"""
    x0, y0 = np.maximum(np.floor(tri.min(0) - pad), 0).astype(int); x1, y1 = np.minimum(np.ceil(tri.max(0) + pad), size).astype(int)
    if x1 <= x0 or y1 <= y0: return None
    xs, ys = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); a, b, c = tri; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(d) < 1e-12: return None
    u = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / d; v = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / d; w = 1 - u - v
    k = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6); return (ys[k] - .5).astype(int), (xs[k] - .5).astype(int), u[k], v[k], w[k]


S, O, G = 25., 95., 4750                                    # 4 cm cells, 190 m across
lay = [np.full((G, G), -9., np.float32) for _ in range(3)]  # the three highest low surfaces at every spot
for t in P[np.argsort(P[:, :, 1].max(1))]:
    r = raster((t[:, [0, 2]] + O) * S, G)
    if r is None or not len(r[0]): continue
    y = r[2] * t[0, 1] + r[3] * t[1, 1] + r[4] * t[2, 1]; q = r[:2]; new = y > lay[0][q] + .003
    lay[2][q] = np.where(new, lay[1][q], lay[2][q]); lay[1][q] = np.where(new, lay[0][q], lay[1][q]); lay[0][q] = np.maximum(lay[0][q], y)
hid = np.zeros((N, N), bool); seen = np.zeros((N, N), bool)
for t, uv in zip(P, UV):
    r = raster(uv * N, N)
    if r is None or not len(r[0]): continue
    x, y, z = (r[2][:, None] * t[0] + r[3][:, None] * t[1] + r[4][:, None] * t[2]).T; gx, gz = ((np.array([x, z]) + O) * S).astype(int).clip(0, G - 1)
    c = np.zeros(len(x), bool)
    for l in lay: d = l[gz, gx] - y; c |= (d > .004) & (d < .17)
    hid[r[:2]] |= c; seen[r[:2]] |= ~c
# walls: from every dark spot look straight out. Something a hand away or nearer is lying on the wall
import bpy; from mathutils.bvhtree import BVHTree
lum = np.load(f'{out}/lm_awake.npy')[..., :3].mean(2); tree = BVHTree.FromPolygons(ALL.reshape(-1, 3).tolist(), np.arange(len(ALL) * 3).reshape(-1, 3).tolist()); rays = 0
for t, uv, nn in zip(PW, UW, NW):
    r = raster(uv * N, N)
    if r is None or not len(r[0]): continue
    k = lum[r[:2]] < .10
    if not k.any(): continue
    q = (r[2][k][:, None] * t[0] + r[3][k][:, None] * t[1] + r[4][k][:, None] * t[2]); way = nn.tolist(); at = (q + nn * .002).tolist(); rays += len(at)
    c = np.fromiter((tree.ray_cast(o, way, .16)[0] is not None for o in at), bool, len(at)); hid[r[0][k], r[1][k]] |= c
print(rays, 'dark spots on walls looked at')
g = hid.copy()
for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): g |= np.roll(hid, d, (0, 1))
np.save(f'{out}/covered.npy', g); print(f'{hid.mean():.2%} of the map is hidden')

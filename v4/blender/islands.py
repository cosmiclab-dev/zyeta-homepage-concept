"""Which unwrapped piece each texel belongs to, so light can be smoothed without leaking between pieces. usage: islands.py DIR A|B SIZE"""
import sys, bpy, numpy as np; from PIL import Image, ImageDraw
d, h, n = sys.argv[-3], sys.argv[-2], int(sys.argv[-1]); bpy.ops.wm.open_mainfile(filepath=f'{d}/{h}.blend'); me = next(o for o in bpy.data.objects if o.type == 'MESH').data
L = len(me.loops); uv = np.empty(L * 2, np.float32); me.uv_layers['LM'].uv.foreach_get('vector', uv); uv = uv.reshape(-1, 2); v = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', v); k = np.unique(np.column_stack([v, np.round(uv * 65536)]).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); par = list(range(k.max() + 1))
def f(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for p in me.polygons:
    r = [f(int(k[i])) for i in p.loop_indices]
    for q in r[1:]: par[f(q)] = f(r[0])
im = Image.new('I', (n, n), 0); g = ImageDraw.Draw(im)
for p in me.polygons: q = uv[list(p.loop_indices)] * n; g.polygon([(float(a), float(n - b)) for a, b in q], fill=f(int(k[p.loop_start])) + 1)
np.save(f'{d}/{h}_{n}_id.npy', np.array(im).astype(np.int32)); print('islands', len({f(i) for i in range(len(par))}))

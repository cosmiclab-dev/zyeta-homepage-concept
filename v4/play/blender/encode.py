"""Baked light to small pictures: sqrt(light / 4) in 8 bits. Grain is smoothed inside each piece, gaps are filled
so edges never go dark.   Usage: python encode.py OUT ASSETS asleep|awake|cloudy|night"""
import sys, os, numpy as np
from PIL import Image
out, assets, name = sys.argv[1:4]
a = np.load(f'{out}/lm_{name}.npy').astype(np.float32)
m = a[..., 3] > .5
if os.path.exists(f'{out}/covered.npy'): m &= ~np.load(f'{out}/covered.npy')      # ground under slabs, see covered.py
c = np.where(m[..., None], np.minimum(a[..., :3], 4), 0)
N = c.shape[0]
# specks: a texel far darker or brighter than most of its neighbours takes their middle value
for _ in range(2):
    lum = c.mean(2)
    N8 = [(dy, dx) for dy in (-2, -1, 0, 1, 2) for dx in (-2, -1, 0, 1, 2) if (dy or dx) and abs(dy) + abs(dx) < 4]
    st = np.stack([np.where(np.roll(m, q, (0, 1)), np.roll(lum, q, (0, 1)), np.nan).astype(np.float16) for q in N8[::2]])
    srt = np.sort(st, axis=0)                          # gaps sort to the end
    cnt = (~np.isnan(st)).sum(0)
    med = np.take_along_axis(srt, np.maximum((cnt - 1) // 2, 0)[None], 0)[0].astype(np.float32)
    del st, srt
    odd = m & (cnt > 4) & ((lum < med * .72 - .004) | (lum > med * 1.6 + .02))
    c = np.where(odd[..., None], c * (med / np.maximum(lum, 1e-4))[..., None] * (lum > .01)[..., None] + (lum <= .01)[..., None] * med[..., None], c)
for step, sig in ((1, .55), (2, .30), (1, .2)):          # edge-aware: shadows stay sharp, grain goes
    lum = c.mean(2)
    acc, ws = c * 1.0, m.astype(np.float32)[..., None] * 1.0
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        q = np.roll(c, (dy * step, dx * step), (0, 1)); l = np.roll(lum, (dy * step, dx * step), (0, 1)); k = np.roll(m, (dy * step, dx * step), (0, 1))
        w = (k & m) * np.exp(-((lum - l) / (sig * (lum + .06))) ** 2)
        acc += q * w[..., None]; ws += w[..., None]
    c = acc / np.maximum(ws, 1e-6)
lv = [(c, m.astype(np.float32)[..., None])]
while lv[-1][0].shape[0] > 8:
    x, w = lv[-1]
    f = lambda q: q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]
    W = f(w); lv.append((f(x * w) / np.maximum(W, 1e-6), np.minimum(W, 1)))
o = lv[-1][0]
for x, w in lv[-2::-1]:
    o = np.where(w > 0, x, np.repeat(np.repeat(o, 2, 0), 2, 1))
im = Image.fromarray((np.sqrt(np.clip(o, 0, 4) / 4) * 255 + .5).astype(np.uint8))
im.save(f'{assets}/{name}.webp', quality=82, method=5)
im.resize((min(2048, N // 2 if N > 2048 else N),) * 2, Image.LANCZOS).save(f'{assets}/{name}_s.webp', quality=78, method=5)
print(name, N)

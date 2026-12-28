"""Baked light to small pictures: sqrt(light / 4) in 8 bits. Grain is smoothed inside each piece, gaps are filled
so edges never go dark.   Usage: python encode.py OUT ASSETS asleep|awake|cloudy|night"""
import sys, numpy as np
from PIL import Image
out, assets, name = sys.argv[1:4]
a = np.load(f'{out}/lm_{name}.npy').astype(np.float32)
m = a[..., 3] > .5
c = np.where(m[..., None], np.minimum(a[..., :3], 4), 0)
N = c.shape[0]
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

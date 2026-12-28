"""Baked light -> small textures. sqrt(light / 6) in 8 bits; gaps between pieces are filled so edges never go dark. usage: encode.py DIR ASSETS NAME..."""
import os, sys, numpy as np; from PIL import Image
for n in sys.argv[3:]:
    a = np.load(f'{sys.argv[1]}/{n}.npy').astype(np.float32); m = a[..., 3] > .5; c = np.where(m[..., None], a[..., :3], 0)
    q = f'{sys.argv[1]}/{n[0]}_{a.shape[0]}_id.npy'
    if os.path.exists(q):
        ID = np.load(q); N = ID.shape[0]
        for step, sg in ((1, .9), (2, .45), (1, .3)):   # smooth the grain, only within a piece and never across a shadow edge
            lum = c.mean(2); acc = np.zeros_like(c); ws = np.zeros((N, N, 1), np.float32)
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    sl = lambda k: (slice(max(0, k), N + min(0, k)), slice(max(0, -k), N + min(0, -k))); (ya, yb), (xa, xb) = sl(dy * step), sl(dx * step)
                    w = (ID[ya, xa] == ID[yb, xb]) * np.exp(-(dx * dx + dy * dy) / 5 - ((lum[ya, xa] - lum[yb, xb]) / (sg * (lum[ya, xa] + .12))) ** 2).astype(np.float32); acc[ya, xa] += w[..., None] * c[yb, xb]; ws[ya, xa] += w[..., None]
            c = acc / np.maximum(ws, 1e-6)
    lv = [(c, m.astype(np.float32)[..., None])]
    while lv[-1][0].shape[0] > 8:
        x, w = lv[-1]; h = x.shape[0] // 2 * 2; f = lambda q: q[:h:2, :h:2] + q[1:h:2, :h:2] + q[:h:2, 1:h:2] + q[1:h:2, 1:h:2]; W = f(w); lv.append((f(x * w) / np.maximum(W, 1e-6), np.minimum(W, 1)))
    o = lv[-1][0]
    for x, w in lv[-2::-1]: u = np.repeat(np.repeat(o, 2, 0), 2, 1); s = x.shape[0]; u = np.pad(u, ((0, max(0, s - u.shape[0])), (0, max(0, s - u.shape[1])), (0, 0)), 'edge')[:s, :s]; o = np.where(w > 0, x, u)
    im = Image.fromarray((np.sqrt(np.clip(o, 0, 6) / 6) * 255 + .5).astype(np.uint8)); im.save(f'{sys.argv[2]}/{n}.webp', quality=84, method=5); im.resize((2048, 2048), Image.LANCZOS).save(f'{sys.argv[2]}/{n}s.webp', quality=84, method=5)

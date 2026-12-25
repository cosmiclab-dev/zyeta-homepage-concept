"""Raw bake to web texture: fill the gutters, denoise as a lightmap, store the square root. usage: lightmap.py IN.npy OUT.webp SIZE [EXPOSURE]"""
import sys, numpy as np; from PIL import Image; from scipy.ndimage import distance_transform_edt; from pyoidn import denoise
MAX = 6.0
a = np.load(sys.argv[1]).astype(np.float32); hit = a[..., 3] > .5; rgb = np.nan_to_num(a[..., :3])
i = distance_transform_edt(~hit, return_distances=False, return_indices=True); rgb = np.ascontiguousarray(np.clip(rgb[i[0], i[1]], 0, 60))
rgb = denoise(rgb, hdr=True, filter_type='RTLightmap')
v = np.sqrt(np.clip(np.asarray(rgb) * (float(sys.argv[4]) if len(sys.argv) > 4 else 1), 0, MAX) / MAX); r = np.random.default_rng(1).random(v.shape) - .5
im = Image.fromarray(np.clip(v * 255 + r * .8 + .5, 0, 255).astype('uint8')); n = int(sys.argv[3]); im = im.resize((n, n), Image.LANCZOS) if n != im.width else im; im.save(sys.argv[2], quality=86, method=6)
print(sys.argv[2], im.size)

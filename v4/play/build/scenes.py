"""Shrinks the pictures from scenes.js into ../img.  Usage: python scenes.py INDIR"""
import sys, os, glob
from PIL import Image
o = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img'); os.makedirs(o, exist_ok=True)
for f in sorted(glob.glob(f'{sys.argv[1]}/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f)
    if im.mode == 'RGBA' and im.getextrema()[3][0] < 255:
        im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        if n == 'auto': im = im.crop(im.getbbox())
        im.save(f'{o}/{n}.webp', quality=84, alpha_quality=90, method=6)
    else: im.convert('RGB').save(f'{o}/{n}.webp', quality=76, method=6)
    print(n, im.size, os.path.getsize(f'{o}/{n}.webp') // 1024, 'kB')

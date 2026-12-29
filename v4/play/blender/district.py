"""The playground quarter, built around the first 7-Eleven office.

x runs east, y runs north, z up, in metres. The game sees (x, z, -y).
Usage:
  python district.py OUT build                     geometry, light map layout, colliders, placements
  python district.py OUT bake asleep|awake|cloudy|night SIZE SAMPLES
"""
import sys, os, math, random, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
import kit as K
from kit import *

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, CMD = sys.argv[1], sys.argv[2]
SUN = Vector((.56, -.61, .56)).normalized()                # towards the sun; same as uSun in shaders.js
ATLAS = json.load(open(f'{HERE}/../build/atlas.json'))
R = random.Random(21)
KERB = .13
COL = dict(boxes=[], cyls=[], meshes=[])                   # physics shapes, in game axes
PLACE = {}                                                 # name -> [x, y, z, turn, size]
SHUT = []

WALLS = ['#E3C9A0', '#D9A77A', '#C9D3C0', '#E6D9BF', '#B9CBD1', '#DDB08E', '#EBCB7C', '#C98C74', '#A9BFA0', '#E9E2D2', '#D8B7A6']
TRIMS = ['#F3EBDC', '#8C4A32', '#4B6B64', '#EFE3CB', '#6A4A3A', '#3F5A73']


import time
T0 = time.time()


def clock(what):
    print(f'{time.time() - T0:6.1f}s {what}', flush=True)


def put(name, x, y, z=KERB, turn=0., size=1.):
    """turn is about the vertical, anticlockwise from above"""
    PLACE.setdefault(name, []).append([round(x, 3), round(z, 3), round(-y, 3), round(turn, 3), round(size, 3)])


def solid(x, y, w, d, h, z=0., turn=0.):
    COL['boxes'].append([round(v, 3) for v in (x, z + h / 2, -y, w / 2, h / 2, d / 2, turn)])


def solid_in(P, x, y, w, d, h, z=0.):
    p = P @ Vector((x, y, 0))
    solid(p.x, p.y, w, d, h, z + p.z, P.to_euler().z)


def sheet(cell, w, h, mx, mat=MURAL, flip=False):
    """a flat picture from the atlas, facing -Y, centred at the bottom edge"""
    x, y, cw, ch = ATLAS[cell]
    e = 1.5
    u0, u1, v0, v1 = (x + e) / 2048, (x + cw - e) / 2048, (y + ch - e) / 2048, (y + e) / 2048
    bm = bmesh.new()
    vs = [bm.verts.new(q) for q in ((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h))]
    bm.faces.new(vs)
    o = K.piece(bm, '#FFFFFF', mat, mx, 30)
    o.yz = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    return o


def quad(col, w, h, mx, mat, extra=0., **k):
    """facing -Y"""
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(q) for q in ((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h))])
    return K.piece(bm, col, mat, mx, 30, extra)


def glow(o, day, night):
    o['em_day'], o['em_night'] = day, night
    return o


def flat(col, x0, x1, y0, y1, z, mat=PAVING):
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(q) for q in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))])
    return K.piece(bm, col, mat, None, 30)      # keeps the way it faces: light is baked on the front only


def part_box(col, x, y, z, w, d, h, mat, mx, sides='ftlr', rz=0.):
    """a box with only the faces that can be seen: f front, k back, t top, l left, r right"""
    a, b, c = w / 2, d / 2, h
    F = dict(f=((-a, -b, 0), (a, -b, 0), (a, -b, c), (-a, -b, c)), k=((a, b, 0), (-a, b, 0), (-a, b, c), (a, b, c)), t=((-a, -b, c), (a, -b, c), (a, b, c), (-a, b, c)),
             l=((-a, b, 0), (-a, -b, 0), (-a, -b, c), (-a, b, c)), r=((a, -b, 0), (a, b, 0), (a, b, c), (a, -b, c)))
    bm = bmesh.new()
    for s in sides:
        bm.faces.new([bm.verts.new(q) for q in F[s]])
    return K.piece(bm, col, mat, mx @ T(x, y, z, rz=rz), 20)


def bar(col, x, y, z, h, r, P):
    """a thin upright with three sides and no ends"""
    bm = bmesh.new()
    v = [[bm.verts.new((r * math.cos(t), r * math.sin(t), q)) for t in (-1.571, .524, 2.618)] for q in (0, h)]
    for i in range(3):
        bm.faces.new((v[0][i], v[0][(i + 1) % 3], v[1][(i + 1) % 3], v[1][i]))
    return K.piece(bm, col, METAL, P @ T(x, y, z), 180)


# ------------------------------------------------------------------ streets
def island(x0, x1, y0, y1, col='#A79C8D', mat=PAVING, r=2.2):
    """a raised block with rounded corners and a painted kerb"""
    P = rounded([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r, 6)
    prism(col, P, KERB, .02, mat, T(0, 0, KERB / 2), 2, 'Z')
    # black and white kerb stones, as Indian streets have
    n = len(P)
    run = 0
    for i in range(n):
        a, b = Vector(P[i]), Vector(P[(i + 1) % n])
        L = (b - a).length
        k = max(1, round(L / 1.2))
        for j in range(k):
            p, q = a.lerp(b, j / k), a.lerp(b, (j + 1) / k)
            m = (p + q) / 2
            d = q - p
            run += 1
            part_box('#D9D3C6' if run % 2 else '#33343A', m.x, m.y, 0, d.length * .985, .16, KERB + .015, CONCRETE, T(), 'fkt', math.atan2(d.y, d.x))
    COL['boxes'].append([round(v, 3) for v in ((x0 + x1) / 2, KERB / 2, -(y0 + y1) / 2, (x1 - x0) / 2, KERB / 2, (y1 - y0) / 2, 0)])


def dashes(x0, y0, x1, y1, w=.12, on=2., off=3.):
    a, b = Vector((x0, y0, 0)), Vector((x1, y1, 0))
    L = (b - a).length
    d = (b - a) / L
    t = 1
    while t + on < L:
        m = a + d * (t + on / 2)
        box('#CFC8B8', m.x, m.y, -.004, on, w, .012, 0, ASPHALT, rz=math.atan2(d.y, d.x))
        t += on + off


def zebra(x, y, across, turn=0.):
    P = T(x, y, 0, rz=turn)
    n = int(across / 1.1)
    for i in range(n):
        box('#D8D2C4', -across / 2 + .75 + i * 1.1, 0, -.004, .55, 2.6, .012, 0, ASPHALT, P)


def breaker(x, y, w, turn=0.):
    """a painted speed breaker, 6 cm high"""
    prof = [(-.45, 0), (-.28, .04), (0, .06), (.28, .04), (.45, 0)]
    P = T(x, y, 0, rz=turn)
    for i in range(int(w / .6)):
        prism('#E9B824' if i % 2 else '#2A2A2D', prof + [(0, -.02)], .6, 0, ASPHALT, P @ T(-w / 2 + .3 + i * .6, 0, 0))
    mesh_collider([[P @ Vector((s * w / 2, a, b)) for a, b in prof] for s in (-1, 1)])


def mesh_collider(rows):
    V, F = [], []
    n = len(rows[0])
    for r in rows:
        for p in r:
            V += [round(p.x, 3), round(p.z, 3), round(-p.y, 3)]
    for j in range(len(rows) - 1):
        for i in range(n - 1):
            a = j * n + i
            F += [a, a + 1, a + n + 1, a, a + n + 1, a + n]
    COL['meshes'].append(dict(v=V, i=F))


def puddle(x, y, r, s=1.6, turn=0.):
    q = random.Random(int(x * 10 + y))
    o = [q.uniform(.72, 1.15) for _ in range(9)]
    pts = rounded([(math.cos(i / 9 * math.tau) * r * s * o[i], math.sin(i / 9 * math.tau) * r * o[i]) for i in range(9)], r * .5, 4)
    bm = bmesh.new()
    bm.faces.new([bm.verts.new((a, b, 0)) for a, b in pts])
    K.piece(bm, '#4A4742', WATER, T(x, y, .008, rz=turn), 30)
    PLACE.setdefault('_puddle', []).append([x, -y, r * s, r])


def streets():
    bm = bmesh.new()                                         # the road, in 4 m squares: covered squares are dropped later
    bmesh.ops.create_grid(bm, x_segments=46, y_segments=37, size=1)
    bmesh.ops.scale(bm, vec=(92, 74, 1), verts=bm.verts)
    K.piece(bm, '#4A4A4F', ASPHALT, T(0, 8, 0), 30)
    isl = [(-50.5, 39, 4.5, 50.5), (3, 39, -41, -4.5), (51, 70, 4.5, 50.5), (51, 70, -41, -4.5), (-78, -59.5, 4.5, 50.5), (-78, -59.5, -41, -4.5), (-92, 92, 59.5, 82), (-92, 92, -66, -49)]
    for a in isl:
        island(*a)
    island(-50.5, -3, -41, -4.5, '#8C7A5C', EARTH)
    for x0, x1, y in ((-50, -6, 0), (5, 38, 0), (-50, 38, 55), (-50, 38, -45), (-60, -56, 0), (49, 53, 0)):
        dashes(x0, y, x1, y)
    for y0, y1 in ((-40, -6), (6, 50)):
        dashes(-55, y0, -55, y1)
    for x, y, w, t in ((-46, 0, 9, math.pi / 2), (36, 0, 9, math.pi / 2), (-55, -9, 9, 0), (-46, -45, 8, math.pi / 2), (16, 0, 9, math.pi / 2)):
        zebra(x, y, w, t)
    breaker(-28, 0, 9, math.pi / 2)
    breaker(8, -45, 8, math.pi / 2)
    breaker(-55, 28, 9, 0)
    puddle(27, -43.6, .9, 1.9, .1)
    puddle(31, -45.8, .6, 1.6, .6)
    puddle(42.1, -25, .7, 2.0, 1.5)
    puddle(-16.6, -3.6, .6, 1.9, .1)
    # manhole covers and patches give the road a history
    for x, y in ((-36, 1.2), (12, -1.4), (-55.8, -28), (41.6, 18), (-20, 54), (18, -45.6)):
        cyl('#3B3A3C', x, y, -.012, .33, .02, n=24, mat=METAL)
    laid = []
    for i in range(16):
        x, y, w, d = R.choice([(R.uniform(-50, 38), R.uniform(-3, 3), R.uniform(1, 3), R.uniform(.7, 1.5)), (R.uniform(-50, 38), R.uniform(52, 58), 2, 1), (-55 + R.uniform(-3, 3), R.uniform(-40, 50), 1, 2.4)])
        tone = R.choice(['#3C3C41', '#56555A', '#434247'])
        if any(x < b and x + w > a and y < f and y + d > e for a, b, e, f in laid) or abs(y) > 48 and x > 5 and x < 11 or abs(x + 28) < 3.2:
            continue                                         # repairs never overlap each other or a speed breaker
        laid.append((x, x + w, y, y + d))
        flat(tone, x, x + w, y, y + d, .003, ASPHALT)
    # two ways out are closed; at the other four stand the offices (see blender/offices.py)
    for x, y, t in ((-63, 55, 1), (56, -45, -1)):
        for i in (-1, 0, 1):
            put('barricade', x, y + i * 2.6, 0, math.pi / 2 + R.uniform(-.06, .06))
        solid(x, y, .5, 9.4, 1.2)
        solid(x + (-3 if t > 0 else 3), y, .5, 10, 4)


# ------------------------------------------------------------------ ordinary buildings
def railing(P, w, d, z, col='#33383B'):
    """balcony rail on three sides, in front of the wall"""
    n = max(3, int(w / .16))
    for i in range(n + 1):
        bar(col, -w / 2 + w * i / n, -d, z, .92, .010, P)
    for s in (-1, 1):
        for j in range(1, max(2, int(d / .16))):
            bar(col, s * w / 2, -j * .16, z, .92, .010, P)
        box(col, s * w / 2, -d / 2, z + .92, .03, d, .03, 0, METAL, P)
    box(col, 0, -d, z + .92, w + .03, .03, .03, 0, METAL, P)


def window(P, x, y, z, w, h, trim, style, k=1.):
    """frame, glass, sill and a concrete sunshade. The wall behind is solid, the glass sits just proud of it."""
    quad('#8FB1B8', w, h, P @ T(x, y - .012, z), WINDOW, R.random() * .98 + .01)
    t = .07
    for a in (-1, 1):
        box(trim, x + a * (w / 2 + t / 2), y - .03, z - t, t, .08, h + 2 * t, 0, PAINT, P)
    box(trim, x, y - .03, z + h, w, .08, t, 0, PAINT, P)
    box(trim, x, y - .05, z - t, w + .24, .14, t, 0, CONCRETE, P)
    for i in range(1, 3 if w > 1.4 else 2):
        box(trim, x - w / 2 + w * i / (3 if w > 1.4 else 2), y - .02, z, .035, .04, h, 0, PAINT, P)
    if style == 'grille':
        for i in range(1, 6):
            box('#4A4F52', x, y - .06, z + h * i / 6, w, .012, .012, 0, METAL, P)
    box(trim, x, y - .26, z + h + .12, w + .5, .52, .07, 0, CONCRETE, P)


GOODS = ['#C8371F', '#E9A62B', '#2F7A45', '#1F4E79', '#E8D9B8', '#7A2F5B', '#D96C2C', '#5FA39A']


def shop(P, x, w, h, name, depth=2.2, full=True):
    """an open shopfront with shelves, a shutter that rolls up when the street wakes, and a painted sign"""
    e = R.random()
    quad('#D9C6A4', w, h, P @ T(x, depth, 0), PLASTER)
    flat_in(P, '#8A7B6A', x, depth / 2, .02, w, depth)
    flat_in(P, '#E9DCC0', x, depth / 2, h, w, depth, -1)
    glow(box('#FFE2AE', x, depth * .45, h - .05, w * .72, .9, .04, 0, NEON, P, extra=.5), 6.5, .0)
    for j in range(3):                                      # stocked shelves
        z = .75 + j * .62
        box('#8A5E3A', x, depth - .2, z, w - .3, .36, .03, 0, WOOD, P)
        q = -w / 2 + .25
        while q < w / 2 - .3:
            b = R.uniform(.12, .34) * (1 if full else 1.7)
            part_box(R.choice(GOODS), x + q + b / 2, depth - .2, z + .03, b * .92, .25, R.uniform(.18, .46), PLASTIC, P, 'ftlr' if full else 'ft')
            q += b + (.0 if R.random() < .8 else .2)
    box(R.choice(['#7A5236', '#A8A198', '#3F5A60']), x - w * .12, .75, .0, w * .62, .55, .92, .02, WOOD, P)
    for i in range(4):
        box(R.choice(GOODS), x - w * .32 + i * w * .13, .72, .92, .2, .26, R.uniform(.12, .3), .01, PLASTIC, P, seg=1)
    # shutter: rows run from the floor to the roller box; the game slides them up
    n = 14
    bm = bmesh.new()
    rows = [[bm.verts.new((a * (w / 2 - .02), .10 + (.018 if i % 2 else 0), h * i / n)) for a in (-1, 1)] for i in range(n + 1)]
    for a, b in zip(rows, rows[1:]):
        bm.faces.new((a[0], a[1], b[1], b[0]))
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(P @ T(x, 0, 0))
    o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
    o['col'], o['mat'], o['extra'], o['angle'] = R.choice(['#6E7F86', '#8D8F8C', '#587A74', '#9A7D5C']), SHUTTER, 0., 20
    K.PER_VERTEX[o.name] = [(h / 4, i / n) for i in range(n + 1) for _ in (0, 1)]
    SHUT.append(o)
    box('#5B5F62', x, .06, h, w, .3, .26, .02, METAL, P)
    # sign and awning
    box('#2C2B2B', x, -.05, h + .30, w - .06, .10, .84, .01, PAINT, P)
    sheet(name, w - .16, (w - .16) / 4 if w < 3.4 else .78, P @ T(x, -.105, h + .335))
    if e < .55:
        c = R.choice(['#B8322A', '#2F6B57', '#D99A2B', '#2E5E8C'])
        rows = []
        for i in range(17):
            u = -w / 2 + w * i / 16
            rows.append([P @ Vector((x + u, 0, h + .22)), P @ Vector((x + u, -.75, h - .05)), P @ Vector((x + u, -1.38, h - .38)), P @ Vector((x + u, -1.40, h - .56 - (.05 if i % 2 else 0)))])
        K.grid(c, rows, CANVAS, solid=.012)
        for s in (-1, 1):
            tube('#4A4F52', [P @ Vector((x + s * (w / 2 - .05), -.02, h - .5)), P @ Vector((x + s * (w / 2 - .05), -1.34, h - .4))], .012, 5, 1)


def flat_in(P, col, x, y, z, w, d, up=1, mat=CONCRETE):
    bm = bmesh.new()
    q = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]
    v = [bm.verts.new((x + a, y + b, z)) for a, b in q]
    bm.faces.new(v if up > 0 else v[::-1])
    return K.piece(bm, col, mat, P, 30)


def building(x, y, turn, w, d, floors, shops=(), wall=None, trim=None, balcony=None, detail=2, brick=False, lift=0.):
    """front centre at (x, y), facing -Y before turning. detail 1 is for buildings seen from far away."""
    P = T(x, y, lift or (KERB if detail > 1 else 0), rz=turn)
    WM = BRICK if brick else PLASTER
    wall = wall or R.choice(WALLS)
    trim = trim or R.choice(TRIMS)
    G, F = (.35 if lift else 3.55), 3.05
    H = G + F * floors
    if not lift:
        solid_in(P, 0, d / 2, w, d, 8)
    if shops:
        dep = 2.2
        box(wall, 0, dep + (d - dep) / 2, 0, w, d - dep, G, 0, WM, P)
        n = len(shops)
        bw = w / n
        for i in range(n + 1):
            pw = .30
            px = min(max(-w / 2 + bw * i, -w / 2 + pw / 2), w / 2 - pw / 2)
            box(wall, px, dep / 2, 0, pw, dep, G, 0, WM, P)
        for i, s in enumerate(shops):
            lo = -w / 2 + bw * i + (.30 if i == 0 else .15)
            hi = -w / 2 + bw * (i + 1) - (.30 if i == n - 1 else .15)
            shop(P, (lo + hi) / 2, hi - lo, 2.5, s, dep, detail > 1)
        box(wall, 0, dep / 2, 2.5, w, dep, G - 2.5, 0, WM, P)
        box(wall, 0, d / 2, G, w, d, H - G, 0, WM, P)
    else:
        box(wall, 0, d / 2, 0, w, d, H, 0, WM, P)
        box(trim, 0, d / 2, 0, w + .06, d + .06, .30 if lift else .75, .02, PLASTER, P)
    if detail < 2:
        n = max(2, int(w / 2.6))
        for f in range(floors + (0 if shops else 1)):
            z = (G if shops else .3) + F * f + .9
            for i in range(n):
                quad('#8FB1B8', 1.2, 1.35, P @ T(-w / 2 + w * (i + .5) / n, -.02, z), WINDOW, R.random() * .98 + .01)
                box(trim, -w / 2 + w * (i + .5) / n, -.2, z + 1.42, 1.5, .4, .06, 0, CONCRETE, P)
        box(trim, 0, d / 2, H, w + .2, d + .2, .3, 0, CONCRETE, P)
        return P
    n = max(2, round(w / 3.1))
    bw = w / n
    style = R.choice(['plain', 'grille', 'plain'])
    bal = [i for i in range(n) if (balcony if balcony is not None else R.random() < .4)]
    if len(bal) == n:
        bal = bal[1:] if n > 2 else bal[:1]
    for f in range(floors):
        z = G + F * f
        box(trim, 0, -.05, z - .06, w + .1, .16, .16, .0, CONCRETE, P)                    # floor band
        for i in range(n):
            cx = -w / 2 + bw * (i + .5)
            if i in bal:
                quad('#8FB1B8', 1.7, 2.15, P @ T(cx, -.012, z + .1), WINDOW, R.random() * .98 + .01)
                for a in (-1, 0, 1):
                    box(trim, cx + a * .87, -.03, z + .1, .07, .08, 2.2, 0, PAINT, P)
                box(trim, cx, -.55, z - .06, min(bw - .3, 2.5), 1.1, .14, .0, CONCRETE, P)
                railing(P @ T(cx, 0, 0), min(bw - .35, 2.4), 1.05, z + .08)
                q = R.random()
                if q < .35:                                                                # washing
                    for j in range(5):
                        quad(R.choice(['#C8371F', '#E9E2D2', '#2E5E8C', '#E9A62B', '#8AA68A']), .30, R.uniform(.45, .8), P @ T(cx - .8 + j * .38, -1.12, z + .42), CLOTH)
                elif q < .8:
                    for j in range(R.randint(2, 4)):
                        px = cx - .9 + j * .55
                        lathe('#B5623C', [(0, 0), (.10, 0), (.135, .22), (.11, .22), (0, .18)], 10, CONCRETE, mx=P @ T(px, -.88, z + .09))
                        p = P @ Vector((px, -.88, z + .27))
                        put('shrub', p.x, p.y, p.z, R.random() * 6, R.uniform(.45, .7))
            else:
                window(P, cx, 0, z + .95, R.choice([1.25, 1.5]), 1.35, trim, style)
                if R.random() < .3:                                                        # air conditioner and its stain
                    box('#D9D6CC', cx + .1, -.30, z + .22, .78, .32, .52, .02, PLASTIC, P)
                    cyl('#5C5F60', cx - .02, -.465, z + .48, .19, .02, n=14, axis='Y', mat=METAL, mx=P)
        for s in (-1, 1):                                                                 # side walls
            for j in range(max(1, int(d / 4.5))):
                window(P @ T(s * w / 2, 2.4 + j * 3.6, 0, rz=s * math.pi / 2), 0, 0, z + 1., 1.1, 1.2, trim, 'plain')
        if R.random() < .8:
            for i in range(2):
                quad('#8FB1B8', 1.1, 1.2, P @ T(-w / 4 + i * w / 2, d + .01, z + 1., rz=math.pi), WINDOW, R.random() * .98 + .01)
    # roof: parapet, stair head, water tank, dish
    for a, b, ww, dd in ((0, .1, w + .2, .2), (0, d - .1, w + .2, .2), (-w / 2 + .1, d / 2, .2, d), (w / 2 - .1, d / 2, .2, d)):
        box(wall, a, b, H, ww, dd, .85, 0, WM, P)
    box(trim, 0, .06, H + .85, w + .3, .34, .08, 0, CONCRETE, P)
    box(wall, -w * .22, d * .62, H, 2.6, 2.8, 2.3, 0, WM, P)
    box(trim, -w * .22, d * .62, H + 2.3, 3.1, 3.3, .12, 0, CONCRETE, P)
    tx, ty = w * .22, d * .55
    for a in (-1, 1):
        for b in (-1, 1):
            box('#8E8A84', tx + a * .45, ty + b * .45, H, .12, .12, 1.0, 0, CONCRETE, P)
    box('#9A958C', tx, ty, H + 1., 1.35, 1.35, .1, 0, CONCRETE, P)
    lathe('#1D1E20', [(.58, 0), (.60, .05), (.60, .50), (.625, .52), (.60, .55), (.60, 1.0), (.50, 1.16), (.2, 1.22), (.2, 1.30), (0, 1.30)], 14, PLASTIC, mx=P @ T(tx, ty, H + 1.1))
    if R.random() < .6:
        lathe('#C9CCCE', [(0, 0), (.2, .02), (.38, .10), (.42, .14)], 16, METAL, mx=P @ T(w * .35, .7, H + 1.1, rx=.9, rz=.6))
        tube('#6B6E70', [P @ Vector((w * .35, .8, H + .5)), P @ Vector((w * .35, .8, H + 1.15))], .02, 5, 1)
    return P


def over(side, y0, y1, floors, wall, trim, balcony, brick=False, kiosk=None):
    """the building an office belongs to: floors above it, and walls down to the ground on either side.
    side 1 is the east end of a street, -1 the west"""
    x, t = (54.6, -math.pi / 2) if side > 0 else (-63., math.pi / 2)
    cy = {(1, 0): 0, (1, 1): 55, (-1, 0): 0, (-1, -1): -45}[(side, (y0 + y1 > 60) - (y0 + y1 < -60))]
    building(x, (y0 + y1) / 2, t, y1 - y0, 9.4, floors, (), wall, trim, balcony, brick=brick, lift=5.02)
    m = BRICK if brick else PLASTER
    for a, b in ((y0, cy - 4.98), (cy + 4.98, y1)):
        if b - a < .15:
            continue
        P = T(x, (a + b) / 2, KERB, rz=t)
        if kiosk and b - a > 1.6:
            shop(P, 0, b - a - .3, 2.5, kiosk, 2.0)
            box(wall, 0, 1.2, 3.62, b - a, 2.4, 5.02 - KERB - 3.62, 0, m, P)
            for s in (-1, 1):
                box(wall, s * ((b - a) / 2 - .08), 1.1, 0, .16, 2.2, 3.7, 0, m, P)
            box(wall, 0, 5.8, 0, b - a, 7.2, 5.02 - KERB, 0, m, P)
        else:
            box(wall, 0, 4.7, 0, b - a, 9.4, 5.02 - KERB, 0, m, P)
            box(trim, 0, 4.7, 0, b - a + .04, 9.44, .7, .01, PLASTER, P)
        solid_in(P, 0, 4.7, b - a, 9.4, 5)


def basin(x, y, w, d):
    """a stone pool with lotus, for the lake end"""
    for a, b, ww, dd in ((0, -d / 2, w, .22), (0, d / 2, w, .22), (-w / 2, 0, .22, d), (w / 2, 0, .22, d)):
        box('#B9B2A2', x + a, y + b, KERB, ww + .02, dd + .02, .42, .02, CONCRETE)
    flat('#1E5A66', x - w / 2, x + w / 2, y - d / 2, y + d / 2, KERB + .30, PAINT)
    for i in range(int(w * d * 2.2)):
        a, b = x + R.uniform(-w / 2 + .3, w / 2 - .3), y + R.uniform(-d / 2 + .3, d / 2 - .3)
        lathe(R.choice(['#3F8040', '#5C9A4A', '#2F6B34']), [(0, 0), (R.uniform(.14, .26), .012), (0, .02)], 12, CLOTH, mx=T(a, b, KERB + .31))
        if R.random() < .45:
            lathe('#E98AB0', [(.02, 0), (.10, .07), (.06, .16), (0, .10)], 8, CLOTH, mx=T(a, b, KERB + .32))
    solid(x, y, w, d, .5, KERB)


def fronts():
    """the four streets that end in an office, each with its own character"""
    over(1, -7.4, 6.2, 3, '#E6DCC8', '#2E5E8C', 0)                                         # LinkedIn: pale walls, pink trees, a lotus pool
    over(1, 48.7, 62.9, 3, '#D08A66', '#EFE4CF', 1, True, 'books')                          # TDCX: old brick lanes
    over(-1, -7.4, 6.2, 4, '#E2B24A', '#15512F', 1)                                         # the second 7-Eleven: a market
    over(-1, -52.6, -39.7, 3, '#EFE9DC', '#1C57A5', 1, False, 'flowers')                    # IFF: green terraces
    for x, y, k, s in ((52.7, 8.4, 'pink', 1.15), (52.7, -8.6, 'pink', 1.2), (52.7, 14.6, 'pink', 1.0), (52.7, 33, 'rain', .8), (52.7, 47.2, 'rain', .8), (52.7, -33, 'pink', .95), (-61.2, 8.2, 'rain', .75), (-61.2, -8.8, 'pink', .9), (-61.2, 34, 'pink', .95), (-61.2, -37.6, 'palm', 1.0), (-61.2, -31, 'palm', .9)):
        put(k, x, y, KERB, R.random() * 6.28, s)
        COL['cyls'].append([x, 1.2, -y, .28 * s, 1.2])
        for a in range(4):
            box('#9A5A3E', x + [0, .55, 0, -.55][a], y + [.55, 0, -.55, 0][a], KERB, [1.2, .1, 1.2, .1][a], [.1, 1.2, .1, 1.2][a], .12, .01, BRICK)
    for x, y, t in ((51.6, 6.4, -math.pi / 2), (51.6, -6.6, -math.pi / 2), (51.6, 27, -math.pi / 2), (51.6, 49.0, -math.pi / 2), (51.6, -25, -math.pi / 2), (-60.1, 6.4, math.pi / 2), (-60.1, -6.6, math.pi / 2), (-60.1, 27, math.pi / 2), (-60.1, -26, math.pi / 2), (-60.1, -39.2, math.pi / 2)):
        put('lamp', x, y, KERB, t)
        COL['cyls'].append([x, 1.5, -y, .1, 1.5])
        LAMPS.append((x, y, t))
    basin(51.95, 11.5, 1.3, 3.8)
    for x, y, t in ((52.4, -12, -math.pi / 2), (52.4, 17.6, -math.pi / 2), (52.4, 43.5, -math.pi / 2), (-60.8, -13, math.pi / 2), (-60.8, -34.4, math.pi / 2)):
        put('bench', x, y, KERB, t)
        solid(x, y, .5, 1.7, .8, KERB)
    for x, y, t in ((-60.4, 11.6, 1.5), (-60.4, 14.6, 1.62), (-60.4, 18.0, 1.55), (51.9, 38.6, -1.6)):   # the market's carts, and one in the brick lane
        put('cart', x, y, KERB, t)
        solid(x, y, 1.2, 1.9, 1.2, KERB)
    for x, y in ((-60.4, 9.8), (-61.6, 16.3), (52.2, 45.6), (-60.5, 20.2)):
        put('drum', x, y)
        COL['cyls'].append([x, .55, -y, .3, .45])
    for x, y in ((-60.2, 13.0), (-60.0, 13.4), (-60.3, 16.5), (52.0, 40.6), (52.2, 41.1)):
        put('_crate', x, y, KERB, R.random())
    for a, b in (((-59.8, 6.4, 6.0), (-51.2, 5.4, 6.0)), ((-59.8, 10.5, 6.0), (-51.2, 9.5, 6.0)), ((-59.8, 14.5, 6.0), (-51.2, 13.5, 6.0)), ((51.6, 49, 6.0), (39.2, 50, 6.0))):
        garland(a, b)
    # the yards behind the main street: a garden wall with trees above it, in place of bare back walls
    for x, y0, y1, c in ((-49.3, 18.6, 37.0, '#E8D9BC'), (38.2, 18.6, 37.0, '#D9B48A'), (38.2, -27.4, -17.4, '#CFE0D2')):
        n = 5
        for i in range(n):
            y = y0 + (y1 - y0) * (i + .5) / n
            box(c, x, y, KERB, .22, (y1 - y0) / n - .3, 2.1, .01, PLASTER)
            box('#A9573A', x, y, KERB + 2.1, .40, (y1 - y0) / n - .3, .12, .02, CONCRETE)
        for i in range(n + 1):
            y = y0 + (y1 - y0) * i / n
            box('#A65A3A', x, y, KERB, .42, .42, 2.45, .01, BRICK)
            box('#E9E2D2', x, y, KERB + 2.45, .54, .54, .10, .02, CONCRETE)
        solid(x, (y0 + y1) / 2, .4, y1 - y0, 2.4)
        s = 1 if x < 0 else -1
        for i, k in enumerate(('rain', 'pink', 'rain') if y1 - y0 > 12 else ('pink', 'rain')):
            y = y0 + (y1 - y0) * (i + .5) / (3 if y1 - y0 > 12 else 2)
            put(k, x + s * 2.4, y, KERB, R.random() * 6.28, 1.15)
            COL['cyls'].append([x + s * 2.4, 1.2, -y, .32, 1.2])
    for i in range(3):                                                                     # IFF: planted boxes along the kerb
        y = -36.4 + i * 2.3
        box('#1C57A5', -60.4, y, KERB, .6, 1.7, .5, .02, PAINT)
        for q in range(3):
            put('shrub', -60.4, y - .55 + q * .55, KERB + .45, R.random() * 6, .8)
        solid(-60.4, y, .6, 1.7, .6, KERB)


# ------------------------------------------------------------------ the office
OX, OY, OW, OD, OH = -5., 12., 22., 13., 5.8               # where its front stands, and the open floor's size


def slide_path():
    """centre line of the slide in office space, from the platform to the lip"""
    cx, cy, r = -4.6, 8.6, 1.15
    pts = [Vector((cx - r, cy + .95 - i * .1, 3.42 - .008 * i)) for i in range(9)]
    n = 60
    for i in range(n + 1):
        t = i / n
        a = math.pi + t * math.tau * 1.25
        pts.append(Vector((cx + r * math.cos(a), cy + r * math.sin(a), 3.32 - 2.56 * (t ** 1.02))))
    end = pts[-1]
    run = [(0.4, .60), (.8, .49), (1.2, .425), (1.6, .41), (2.0, .44), (2.35, .52), (2.6, .60)]
    pts += [Vector((end.x + a, end.y, b)) for a, b in run]
    return pts


RINGS = [(1.2, 7.45, 1.18), (3.7, 7.45, 1.24), (6.3, 7.45, 1.30)]


def office():
    P = T(OX, OY, KERB)
    w2 = OW / 2
    # shell: floor, black ceiling, walls, piers and three glazed floors above
    flat_in(P, '#2B2C2F', 0, OD / 2, .012, OW - .6, OD, 1, RUBBER)
    for i in range(1, 22):                                   # rubber tiles
        box('#1F2022', -w2 + .3 + i * 1.0, OD / 2, .010, .012, OD, .004, 0, RUBBER, P)
    for i in range(1, 13):
        box('#1F2022', 0, i * 1.0, .010, OW - .6, .012, .004, 0, RUBBER, P)
    flat_in(P, '#8F8C87', 0, -2.2, .004, OW, 4.4, 1, PAVING)
    box('#17191A', 0, OD / 2, OH, OW, OD, .5, 0, PAINT, P)
    quad('#1E4634', OW, OH, P @ T(0, OD - .15, 0), PLASTER)
    box('#C9C2B4', 0, OD + .1, 0, OW, .4, OH + 9.8, 0, PLASTER, P)
    for s in (-1, 1):
        box('#D6CFC0', s * (w2 + .15), OD / 2, 0, .5, OD + .2, OH + 9.8, 0, PLASTER, P)
    solid_in(P, 0, OD - .2, OW, .8, 8)
    for s in (-1, 1):
        solid_in(P, s * (w2 + .15), OD / 2, .5, OD, 8)
    sheet('mural', 11.9, 4.46, P @ T(-w2 + .115, 6.3, .55, rz=math.pi / 2))
    sheet('swirl', 3.6, 3.6, P @ T(-7.4, OD - .17, 1.2))
    # upper floors
    U = OH + .5
    for f in range(3):
        z = U + f * 3.1
        box('#2A2E30', 0, .1, z, OW + .5, .5, .55, .02, PAINT, P)
        o = box('#3BE58C', 0, -.17, z + .24, OW - .4, .04, .05, 0, NEON, P, extra=.55)
        glow(o, 1, 5)
        n = 14
        for i in range(n):
            quad('#6F9AA0', OW / n - .08, 2.5, P @ T(-w2 + OW * (i + .5) / n, .12, z + .56), WINDOW, .30 + .69 * R.random())
            box('#1E2123', -w2 + OW * i / n, .08, z + .55, .08, .2, 2.55, 0, PAINT, P)
        for i in range(5):
            quad('#6F9AA0', 1.8, 1.7, P @ T(w2 + .41, 1.8 + i * 2.4, z + .9, rz=math.pi / 2), WINDOW, R.random() * .98 + .01)
            quad('#6F9AA0', 1.8, 1.7, P @ T(-w2 - .41, 1.8 + i * 2.4, z + .9, rz=-math.pi / 2), WINDOW, R.random() * .98 + .01)
    box('#2A2E30', 0, OD / 2, U + 9.3, OW + .7, OD + .6, .6, .03, PAINT, P)
    for i, x in enumerate((-6, 0, 6)):
        box('#8E9496', x, 7, U + 9.9, 2.6, 2.2, 1.3, .05, METAL, P)
    # name above the opening
    box('#173A2C', 0, -.30, OH - .05, 7.4, .22, 1.15, .03, PAINT, P)
    glow(text('#FFF6E6', '7-Eleven', 1.12, P @ T(0, -.43, OH + .56), NEON, .03, f'{OUT}/baloo.ttf', 4, extra=.75), 2, 6)
    # stair, platform and the red spiral slide
    S = '#1B1D1F'
    n = 13
    for i in range(n):
        box(S, -9.75 + i * .255, 9.5, .22 + i * .247, .27, .95, .035, 0, METAL, P)
    for s in (-1, 1):
        tube(S, [P @ Vector((-9.9, 9.5 + s * .5, .08)), P @ Vector((-6.5, 9.5 + s * .5, 3.32))], .05, 6, 1)
        tube(S, [P @ Vector((-9.7, 9.5 + s * .5, 1.05)), P @ Vector((-6.5, 9.5 + s * .5, 4.25)), P @ Vector((-6.3, 9.5 + s * .5, 4.25)) if s > 0 else P @ Vector((-6.45, 9.0, 4.25))], .028, 8, 1)
        for i in range(6):
            x = -9.5 + i * .6
            tube(S, [P @ Vector((x, 9.5 + s * .5, .35 + i * .575)), P @ Vector((x, 9.5 + s * .5, 1.25 + i * .575))], .016, 6, 1)
    box(S, -5.85, 9.6, 3.30, 1.35, 1.25, .08, 0, METAL, P)
    for a, b in ((-6.45, 10.15), (-5.25, 10.15), (-6.45, 9.05)):
        tube(S, [P @ Vector((a, b, 0)), P @ Vector((a, b, 4.25))], .045, 8, 1)
    tube(S, [P @ Vector((-6.45, 10.15, 4.25)), P @ Vector((-5.25, 10.15, 4.25)), P @ Vector((-5.25, 9.0, 4.25))], .028, 8, 1)
    cyl(S, -4.6, 8.6, 0, .09, 4.4, n=14, mat=METAL, mx=P)
    path = slide_path()
    rows, m = [], len(path)
    for i, p in enumerate(path):
        t = (path[min(m - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        side = t.cross(Vector((0, 0, 1))).normalized()
        up = side.cross(t)
        k = min(1, max(0, (i - 4) / 10)) * min(1, max(0, (m - 6 - i) / 8))
        row = []
        for j in range(13):
            a = -1 + 2 * j / 12                              # a = 1 is the outside of the bend
            lift = .30 * abs(a) ** 2.6 + (k * .34 * max(0, a) ** 1.7)
            row.append(P @ (p + side * a * .40 + up * lift))
        rows.append(row)
    K.grid('#C41A17', rows, PAINT, solid=.03, angle=70)
    for j in (0, 12):                                        # rolled rims
        tube('#C41A17', [r[j] for r in rows], .035, 8, 1, PAINT)
    for i in (12, 27, 42, 57):
        q = path[i]
        tube(S, [P @ Vector((-4.6, 8.6, q.z - .12)), P @ Vector((q.x, q.y, q.z - .06))], .03, 6, 1)
    box(S, -2.6, 7.45, 0, .5, .08, .40, 0, METAL, P)
    # seesaw
    Q = P @ T(3.6, 3.3, 0, rz=.42)
    box(S, 0, 0, 0, .9, .6, .03, .01, METAL, Q)
    for s in (-1, 1):
        box(S, 0, s * .17, .02, .1, .05, .72, 0, METAL, Q)
    tube('#EBA58E', [Q @ Vector((-2.3, 0, .30)), Q @ Vector((2.3, 0, 1.08))], .155, 16, 1, PLASTIC)
    for s in (-1, 1):
        ball('#EBA58E', s * 2.3, 0, .69 + s * .39, .155, mx=Q)
        tube('#F3CBB8', [Q @ Vector((s * 1.65, -.22, .98 + s * .28)), Q @ Vector((s * 1.65, .22, .98 + s * .28))], .035, 8, 1, PLASTIC)
        tube('#F3CBB8', [Q @ Vector((s * 1.65, 0, .72 + s * .28)), Q @ Vector((s * 1.65, 0, .98 + s * .28))], .03, 8, 1, PLASTIC)
    # planting along the back, and low beds at the front corners
    beds = [(3.4, 11.4, 12.4, 1.3), (-9.6, 1.0, 1.9, 1.3), (9.3, 1.3, 2.2, 1.6)]
    for x, y, bw, bd in beds:
        box('#1D2022', x, y, 0, bw, bd, .52, .02, PAINT, P)
        glow(box('#FFC98A', x, y - bd / 2 - .012, .015, bw - .1, .02, .03, 0, NEON, P, extra=.7), 1.5, 2.5)
        flat_in(P, '#3A2C22', x, y, .50, bw - .1, bd - .1, 1, EARTH)
        solid_in(P, x, y, bw, bd, .5)
        for i in range(int(bw * bd * 2.6)):
            p = P @ Vector((x + R.uniform(-.46, .46) * bw, y + R.uniform(-.40, .40) * bd, .48))
            put('shrub', p.x, p.y, p.z, R.random() * 6.28, R.uniform(.9, 1.7))
    # neon arches at the back right
    for i in range(6):
        y = 9.9 - i * .52
        r = 1.45
        pts = [(9.1 - r, y, .02), (9.1 - r, y, 2.0)] + [(9.1 + r * math.cos(a), y, 2.0 + r * math.sin(a)) for a in [math.pi - math.pi * j / 12 for j in range(1, 12)]] + [(9.1 + r, y, 2.0), (9.1 + r, y, .02)]
        glow(tube('#E9FFF2', [P @ Vector(p) for p in pts], .028, 6, 1, NEON, extra=.95), 1.5, 2.5)
        q = [(a + (.10 if a > 9.1 else -.10 if a < 9.1 else 0), b, c + (.06 if c > 2 else 0)) for a, b, c in pts]
        tube('#1C5A3E', [P @ Vector((a, b + .2, c)) for a, b, c in q], .09, 6, 1, PAINT)
    # ceiling: linear lights, ducts, a red sprinkler pipe, two neon loops
    for i in range(6):
        o = box('#FFF7EA', -8.5 + i * 3.4, 4.5 + (i % 2) * 3.2, OH - .55, .09, 3.2, .05, 0, NEON, P, extra=1)
        glow(o, 2.5, 2.5)
    tube('#3A3D40', [P @ Vector((-w2 + .4, 2.2, OH - .45)), P @ Vector((w2 - .4, 2.2, OH - .45))], .24, 14, 1, METAL)
    tube('#A3221C', [P @ Vector((-w2 + .4, 3.1, OH - .16)), P @ Vector((w2 - .4, 3.1, OH - .16))], .035, 6, 1, PAINT)
    for c, pts in (('#35F08A', [(-8.5, 4.2), (-3.5, 2.9), (.5, 3.6), (1.2, 5.4), (-2, 6.0), (-6.5, 5.6), (-9, 5.2)]), ('#FF8A2B', [(9.6, 5.8), (6, 4.6), (3.2, 5.3), (2.4, 7.4), (5.4, 8.2), (9.6, 7.7)])):
        glow(tube(c, [P @ Vector((a, b, OH - 1.15 + .12 * math.sin(a))) for a, b in pts], .04, 8, 6, NEON, extra=.9), 2, 3)
        for a, b in pts[::2]:
            tube('#101112', [P @ Vector((a, b, OH - 1.1)), P @ Vector((a, b, OH))], .006, 4, 1)
    # plaza
    for x in (-9.6, -7.2, 7.2, 9.6):
        p = P @ Vector((x, -3.4, 0))
        put('bollard', p.x, p.y)
        COL['cyls'].append([p.x, .55, -p.y, .10, .45])
    solid_in(P, 0, .4, OW, .3, .32)                          # stops the auto at the threshold, invisible
    return P


# ------------------------------------------------------------------ metro, park, clutter
def metro():
    x = 45.
    for y in (-54, -32, -12, 12, 33, 72):
        cyl('#B7B2A8', x, y, 0, .85, 7.0, n=20, mat=CONCRETE)
        cyl('#A39E95', x, y, 0, 1.25, .8, n=20, mat=CONCRETE, bev=.06)
        prism('#B7B2A8', [(-.8, 6.6), (.8, 6.6), (3.4, 8.0), (3.4, 8.5), (-3.4, 8.5), (-3.4, 8.0)], 1.9, .05, CONCRETE, T(x, y, 0), axis='Y')
        COL['cyls'].append([x, 1.5, -y, 1.25, 1.5])
        for k in range(4):
            box('#E9B824' if k % 2 else '#2A2A2D', x, y, .82 + k * .28, 1.74, 1.74, .28, .3, PAINT, seg=3)
    prism('#C3BEB3', [(-3.9, 8.75), (-2.2, 8.5), (2.2, 8.5), (3.9, 8.75), (3.9, 10.0), (3.65, 10.0), (3.65, 9.0), (-3.65, 9.0), (-3.65, 10.0), (-3.9, 10.0)], 190, 0, CONCRETE, T(x, 10, 0), axis='Y')
    for i in range(24):
        box('#8E8A82', x, -82 + i * 8, 8.55, 7.9, .04, 1.44, 0, CONCRETE)
    for s in (-1, 1):
        for q in (-.75, .75):
            box('#6E6C6A', x + s * 1.75 + q, 10, 9.0, .07, 190, .12, 0, METAL)


def park():
    # paths of packed earth, a low wall with three openings, a ramp and two mounds
    for a in ((-24, -16, -40.6, -4.9), (-50, -24, -25.5, -20.5), (-16, -3.4, -25.5, -20.5)):      # laid side by side: overlapping pieces would shade each other
        flat('#A98A62', *a, KERB + .004, EARTH)
    W = '#C9B79A'
    for x0, x1, y in ((-49.4, -26, -5.6), (-14, -4, -5.6), (-49.4, -26, -39.9), (-14, -4, -39.9)):
        box(W, (x0 + x1) / 2, y, KERB, x1 - x0, .24, .62, .02, PLASTER)
        box('#8E4A32', (x0 + x1) / 2, y, KERB + .62, x1 - x0 + .1, .34, .07, .01, CONCRETE)
        solid((x0 + x1) / 2, y, x1 - x0, .24, .7, KERB)
    for y0, y1, x in ((-38.8, -28.5, -4.1), (-17.5, -6.6, -4.1), (-39.8, -5.7, -49.4)):
        box(W, x, (y0 + y1) / 2, KERB, .24, y1 - y0, .62, .02, PLASTER)
        box('#8E4A32', x, (y0 + y1) / 2, KERB + .62, .34, y1 - y0 + .1, .07, .01, CONCRETE)
        solid(x, (y0 + y1) / 2, .24, y1 - y0, .7, KERB)
    for x, y in ((-26, -5.6), (-14, -5.6), (-26, -39.9), (-14, -39.9), (-4.1, -28.5), (-4.1, -17.5)):
        box('#B8653F', x, y, KERB, .5, .5, 1.25, .03, BRICK)
        ball('#E9DCC0', x, y, KERB + 1.42, .2, mat=CONCRETE)
        solid(x, y, .5, .5, 1.3, KERB)
    for x, y in ((-20, -4.5), (-20, -41), (-3, -23)):        # dropped kerbs
        turn = 0 if x < -10 else math.pi / 2
        s = 1 if y == -4.5 or x > -10 else -1
        P = T(x, y, 0, rz=turn if x < -10 else -math.pi / 2)
        prof = [(s * .9, .0), (0, KERB + .02), (-s * .4, KERB + .02)] if x < -10 else [(.9, 0), (0, KERB + .02), (-.4, KERB + .02)]
        prism('#8C8579', prof + [(0, -.02)], 7.6, 0, CONCRETE, P)
        mesh_collider([[P @ Vector((q, a, b)) for a, b in (prof if s > 0 else prof[::-1])] for q in (-3.8, 3.8)])
    # wooden ramp left by the fair
    P = T(-20, -30.5, KERB, rz=0)
    prof = [(-2.6, 0), (-1.6, .16), (-.4, .50), (.9, .98)]
    for i in range(9):
        a, b = i / 9, (i + 1) / 9
        f = lambda t: (np.interp(t, [0, .3, .65, 1], [q[0] for q in prof]), np.interp(t, [0, .3, .65, 1], [q[1] for q in prof]))
        (y0, z0), (y1, z1) = f(a), f(b)
        prism(['#A9794A', '#B8875A', '#98693D'][i % 3], [(y0 + .01, z0), (y1 - .01, z1), (y1 - .01, z1 - .06), (y0 + .01, z0 - .06)], 3.4, 0, WOOD, P)
    for s in (-1, 1):
        for y, h in ((-.4, .44), (.8, .90)):
            box('#7A5230', s * 1.55, y, 0, .1, .1, h, 0, WOOD, P)
        tube('#7A5230', [P @ Vector((s * 1.55, -.4, .1)), P @ Vector((s * 1.55, .8, .8))], .04, 5, 1, WOOD)
    mesh_collider([[P @ Vector((q, a, b)) for a, b in prof] + [P @ Vector((q, .92, 0))] for q in (-1.7, 1.7)])
    PLACE['_ramp'] = [[-20, 30.5]]
    for cx, cy, r, h in ((-38, -13, 7.0, 1.25), (-39, -33, 5.5, .9)):
        rows = []
        n = 18
        for i in range(n + 1):
            rows.append([Vector((cx + (i / n * 2 - 1) * r, cy + (j / n * 2 - 1) * r, KERB - .02 + h * max(0, 1 - ((i / n * 2 - 1) ** 2 + (j / n * 2 - 1) ** 2)) ** 1.6)) for j in range(n + 1)])
        K.grid('#7E8F4B', rows, EARTH, angle=180)
        mesh_collider(rows)
    # grass in tufts, drawn as many copies
    g = random.Random(8)
    for i in range(420):
        x, y = g.uniform(-48.5, -5), g.uniform(-39, -6.5)
        if -24.6 < x < -15.4 or -26 < y < -20 or (x + 38) ** 2 + (y + 13) ** 2 < 40 or (x + 39) ** 2 + (y + 33) ** 2 < 24:
            continue
        put('shrub', x, y, KERB - .05, g.random() * 6, g.uniform(.35, .6))
    put('wicket', -10, -14.5, KERB, 0)
    put('wicket', -10, -34, KERB, 0)
    flat('#C2A070', -11.4, -8.6, -35.5, -13, KERB + .006, EARTH)


def wires(x0, y0, x1, y1, n, side):
    """power poles with sagging cables"""
    a, b = Vector((x0, y0, 0)), Vector((x1, y1, 0))
    d = (b - a).normalized()
    s = Vector((-d.y, d.x, 0))
    top = []
    for i in range(n):
        p = a.lerp(b, i / (n - 1))
        tube('#8F8A82', [(p.x, p.y, 0), (p.x, p.y, 7.6)], [.13, .09], 8, 1, CONCRETE)
        for z in (6.9, 7.3):
            box('#5B5E60', p.x, p.y, z, 1.3 if abs(s.x) > .5 else .08, 1.3 if abs(s.y) > .5 else .08, .07, 0, METAL)
        COL['cyls'].append([p.x, 1.5, -p.y, .14, 1.5])
        top.append(p)
        if i % 2 == 0:
            box('#6E7C80', p.x + side * s.x * .3, p.y + side * s.y * .3, 5.0, .5, .4, .8, .03, METAL)
    for p, q in zip(top, top[1:]):
        for k, z in ((-.55, 7.0), (.0, 7.0), (.55, 7.0), (-.4, 7.4), (.4, 7.4), (.2, 6.3)):
            m = [p.lerp(q, t) + s * k + Vector((0, 0, z - (1.0 + .25 * abs(k)) * 4 * t * (1 - t) * .7)) for t in [j / 7 for j in range(8)]]
            tube('#1C1C1E', m, .012, 3, 1, RUBBER)


def garland(a, b, sag=1.2, n=26):
    """a string of bulbs across the street"""
    a, b = Vector(a), Vector(b)
    pts = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
    tube('#1C1C1E', pts, .010, 3, 1, RUBBER)
    for i, p in enumerate(pts[1:-1]):
        o = ball(['#FFC44D', '#FF7A3D', '#FFE2A0'][i % 3], p.x, p.y, p.z - .10, .065, sub=1, mat=NEON, extra=-1)      # -1: comes on when the street wakes
        o['extra'] = .0
        glow(o, 3, 0)


def chai():
    """the stall where the first passenger waits"""
    P = T(16.5, -39.6, KERB)
    box('#2F6B57', 0, 0, 0, 2.6, .95, .95, .02, WOOD, P)
    box('#A9A39A', 0, 0, .95, 2.75, 1.1, .05, .01, METAL, P)
    for i in range(3):
        box('#245544', -.85 + i * .85, -.485, .14, .72, .015, .66, .01, WOOD, P)
    for a in (-1, 1):
        for b in (-1, 1):
            tube('#6E5A44', [P @ Vector((a * 1.32, b * .9 + .3, 0)), P @ Vector((a * 1.32, b * .9 + .3, 2.45))], .035, 6, 1, WOOD)
    K.grid('#D8892B', [[P @ Vector((x, y, 2.5 + .22 * (1 - abs(y - .3) / 1.5) - .05 * math.cos(x * 4.8))) for x in [i / 8 * 1.6 for i in range(-8, 9)]] for y in (-1.45, -1.40, -.6, .3, 1.2, 2.0)], CANVAS, solid=.01)
    sheet('tea', 2.5, .62, P @ T(0, -1.35, 1.85))
    box('#2C2B2B', 0, -1.325, 1.83, 2.56, .03, .66, 0, PAINT, P)
    lathe('#B9BDBF', [(0, 0), (.17, 0), (.20, .1), (.17, .24), (.08, .29), (.03, .31), (0, .33)], 18, METAL, mx=P @ T(-.75, 0, 1.06))      # kettle
    tube('#B9BDBF', [P @ Vector((-.60, 0, 1.16)), P @ Vector((-.46, 0, 1.24)), P @ Vector((-.40, 0, 1.36))], .022, 6, 2)
    box('#3A3B3D', -.75, 0, 1.0, .5, .42, .06, .01, METAL, P)
    for i in range(10):
        lathe('#C98A4B', [(0, 0), (.026, 0), (.036, .085), (.030, .085), (0, .06)], 8, GLASS if False else PLASTIC, mx=P @ T(-.15 + (i % 5) * .11, -.2 + (i // 5) * .16, 1.0))
    for i in range(3):
        lathe('#D9C9A6', [(0, 0), (.10, 0), (.11, .04), (.11, .24), (.08, .28), (0, .29)], 12, PLASTIC, mx=P @ T(.62 + i * .26, .1, 1.0))
    solid_in(P, 0, 0, 2.7, 1.1, 1.3)
    for x, y in ((14.3, -40.3), (13.6, -39.5), (18.7, -40.4), (19.3, -39.3)):
        put('stool', x, y, KERB, R.random() * 3)
    put('drum', 18.4, -38.9)


def city():
    streets()
    office()
    metro()
    park()
    S = lambda *a: a
    # main street, north side, either side of the office
    building(-44.4, 8.2, 0, 11.6, 9, 3, S('books', 'coffee', 'tailor'), WALLS[0], TRIMS[1])
    building(-32.4, 8.2, 0, 11.6, 9, 2, S('grocer', 'medical', 'fruit'), WALLS[4], TRIMS[0])
    building(-21.6, 8.2, 0, 8.6, 9, 4, S('bakery', 'flowers'), WALLS[7], TRIMS[3])
    building(12.6, 8.2, 0, 11.0, 9, 3, S('cycle', 'repairs', 'tea'), WALLS[6], TRIMS[4])
    building(24.0, 8.2, 0, 11.0, 9, 4, S('tiffin', 'books', 'coffee'), WALLS[8], TRIMS[0])
    building(34.4, 8.2, 0, 8.6, 9, 3, S('fruit', 'grocer'), WALLS[5], TRIMS[5])
    # north street, south side
    x = -45.2
    for i, (w, f) in enumerate(((10, 3), (12, 2), (10, 4), (11, 3), (12, 3), (10, 4), (12, 2), (8, 3))):
        building(x + w / 2 - .2, 46.8, math.pi, w - .3, 9, f, [S('tailor', 'tea'), S('flowers', 'medical', 'books'), (), S('coffee', 'repairs', 'fruit')][i % 4], WALLS[(i * 3 + 2) % 11], TRIMS[i % 6], detail=2 if i % 2 else 1)
        x += w
    # south centre block: faces main street, the lane by the park and the south street
    building(10.4, -8.2, math.pi, 12.6, 8.4, 3, S('tea', 'books', 'flowers'), WALLS[1], TRIMS[0])
    building(23.0, -8.2, math.pi, 11.6, 8.4, 2, S('medical', 'tailor', 'bakery'), WALLS[9], TRIMS[2])
    building(33.6, -8.2, math.pi, 8.6, 8.4, 4, S('coffee', 'cycle'), WALLS[2], TRIMS[1])
    building(10.4, -36.4, 0, 12.0, 8.4, 2, S('grocer', 'fruit', 'tiffin'), WALLS[3], TRIMS[5])
    building(22.8, -36.4, 0, 12.0, 8.4, 3, S('repairs', 'cycle', 'books'), WALLS[10], TRIMS[3])
    building(33.8, -36.4, 0, 8.8, 8.4, 3, S('bakery', 'tea'), WALLS[6], TRIMS[4])
    box('#E9E2D2', 4.0, -22.3, KERB, .3, 11, 4.2, 0, PLASTER)          # painted wall facing the park
    solid(4.0, -22.3, .3, 11, 4.2)
    sheet('arches', 8.0, 4.0, T(3.84, -22.3, KERB + .1, rz=-math.pi / 2))
    # outer rows
    for y0, y1, x, t in ((6, 50, 54.6, -math.pi / 2), (-40, -6, 54.6, -math.pi / 2), (6, 50, -63, math.pi / 2), (-40, -6, -63, math.pi / 2)):
        y = y0
        i = 0
        while y < y1 - 6:
            w = min(R.choice((10, 11.4, 12.6)), y1 - y)
            near = True
            building(x, y + w / 2, t, w - .3, 9, R.randint(2, 4), R.choice([S('tea', 'tailor'), S('grocer', 'coffee', 'cycle'), S('books', 'fruit', 'medical'), S('flowers', 'bakery')]), brick=x > 0 and y > 24, wall=R.choice(['#CC8560', '#D9977A', '#B8705A']) if x > 0 and y > 24 else None, detail=2 if i % 2 == 0 or y + w > y1 - 6 else 1)
            y += w
            i += 1
    for y, t, x0 in ((63.2, 0, -82), (-52.6, math.pi, -82)):
        x, i = x0, 0
        while x < 80:
            w = R.choice((10, 11.5, 13))
            building(x + w / 2, y, t, w - .3, 9, R.randint(2, 5), R.choice([S('tea', 'tailor'), S('grocer', 'coffee', 'cycle'), S('books', 'tiffin', 'medical'), S('flowers', 'repairs')]), detail=2 if i % 3 == 1 and abs(x) < 55 else 1)
            x += w
            i += 1
    for x, t in ((-78, math.pi / 2), (78, -math.pi / 2)):
        for y in (0, 55, -45):
            building(x, y, t, 12, 8, 3 + (y == 0), S('coffee', 'books', 'tea'), detail=1)
    fronts()
    # taller blocks behind, for the skyline
    for i in range(20):
        a = i / 20 * math.tau + .1
        building(math.cos(a) * 104, 8 + math.sin(a) * 90, a + math.pi / 2 + math.pi, 14, 10, R.randint(5, 9), detail=1)
    chai()
    wires(-49.6, 5.4, 38, 5.4, 6, 1)
    wires(4, -48.4, 60, -48.4, 4, 1)
    wires(-50, -48.4, 4, -48.4, 4, 1)
    for x in (-40, -30, 9, 20, 30):
        garland((x, 5.2, 6.4), (x + 2, -5.2, 6.4))
    garland((-15.5, 9.5, 6.6), (-19, -5.6, 4.6), 1.1)
    # street trees and furniture
    for x, y, k, s in ((-38.4, 6.0, 'pink', 1), (-27, 6.1, 'pink', .95), (18.4, 6.1, 'pink', 1.05), (29.4, 6.0, 'pink', .92), (16.8, -6.0, 'rain', .85), (28.8, -6.1, 'pink', 1), (-52, -47, 'none', 1), (-15.8, 8.0, 'palm', 1.0), (5.8, 8.2, 'palm', .92),
                       (-46, -9.4, 'rain', 1.25), (-29.5, -9.0, 'pink', 1.1), (-45.5, -23, 'pink', 1.0), (-31, -28, 'rain', 1.35), (-7.0, -9.4, 'rain', 1.15), (-7.2, -37, 'pink', 1.1), (-28, -37.0, 'palm', 1.05), (-13, -26.8, 'palm', 1.0), (-47, -37.4, 'palm', 1.1),
                       (52.7, -20, 'pink', 1), (52.7, 22, 'rain', .8), (-61.2, 23, 'rain', .85), (-61.2, -20, 'pink', 1), (-30, 60.8, 'rain', .9), (6, 60.8, 'pink', 1.05), (28, 60.6, 'palm', 1), (-12, -50.4, 'rain', .85), (24, -50.6, 'pink', 1), (-36, -50.4, 'pink', .95), (-22, 49.0, 'pink', .95), (13, 49, 'palm', 1), (5.2, -14.8, 'pink', .85), (5.4, -30, 'rain', .75)):
        if k == 'none':
            continue
        put(k, x, y, KERB, R.random() * 6.28, s)
        COL['cyls'].append([x, 1.2, -y, .28 * s, 1.2])
        if y > -6.5 or y < -41 or x > 0:
            for a in range(4):                               # a brick square round each street tree
                box('#9A5A3E', x + [0, .55, 0, -.55][a], y + [.55, 0, -.55, 0][a], KERB, [1.2, .1, 1.2, .1][a], [.1, 1.2, .1, 1.2][a], .12, .01, BRICK)
    for x, y, t in ((-41, 5.2, 0), (-20.5, 5.2, 0), (4.6, 5.2, 0), (27, 5.2, 0), (-35, -5.2, math.pi), (-9, -5.2, math.pi), (21, -5.2, math.pi), (-50.9, -20, math.pi / 2), (-50.9, 14, math.pi / 2), (-50.9, 34, math.pi / 2), (-30, -41.0 - .0, 0), (-8, -41.0, 0), (12, -40.4, 0), (30, -40.6, 0), (-30, 51.1, math.pi), (0, 51.1, math.pi), (30, 51.1, math.pi)):
        put('lamp', x, y, KERB, t)
        COL['cyls'].append([x, 1.5, -y, .1, 1.5])
        LAMPS.append((x, y, t))
    for x, y, t in ((-42.6, 3.7, .3), (-41.6, 3.7, .25), (-40.6, 3.7, .35), (14.2, 3.7, .3), (15.2, 3.7, .22), (10.4, -3.7, 2.8), (11.4, -3.7, 2.9), (9.6, -41.7, .3), (10.6, -41.7, .4), (-51.6, 24, 1.8), (-51.6, 25, 1.9)):
        put('scooter', x, y, 0, t)
        solid(x, y, .5, 1.6, 1.0, 0, t)
    for x, y, t in ((-33.5, 3.55, math.pi / 2), (31.8, 3.55, math.pi / 2), (4.7, -3.55, -math.pi / 2), (-58.3, -30, math.pi)):
        put('auto', x, y, 0, t)
        solid(x, y, 1.25, 2.6, 1.6, 0, t)
    put('cart', -17.2, 5.95, KERB, .05)
    solid(-17.2, 5.95, 1.9, 1.2, 1.2, KERB)
    for x, y, t in ((-43, -20, .1), (-28, -20, 0), (-43, -26, 3.1), (-8, 9.0, 0), (-1.5, 9.0, 0)):
        put('bench', x, y, KERB, t)
        solid(x, y, 1.7, .5, .8, KERB, t)
    for x, y in ((-48.6, 6.7), (18.2, 7.4), (-26.6, 7.4), (28.2, -7.6), (17.2, -8.0)):
        put('drum', x, y)
        COL['cyls'].append([x, .55, -y, .3, .45])
    # loose things to bump into: the game gives these bodies of their own
    for x, y in ((-33, -23.8), (-32.2, -23.2), (-32.6, -22.4), (9.4, 6.1), (10.2, 6.3), (28.4, -41.9), (29.2, -42.1), (-12, 53), (-11.2, 53.4)):
        put('_crate', x, y, .02 if y < -41 or y > 51 else KERB, R.random())
    for x, y in ((-20, -3.4), (-18.8, -3.0), (-17.4, -2.8), (-15.6, -2.8), (-14.2, -3.2), (38.6, -23), (38.6, -21), (38.6, -19), (-55, 40), (-54, 42)):
        put('_cone', x, y, 0, 0)
    for x, y in ((-19.4, 5.6), (-15.0, 5.6), (-19.2, 6.5)):
        put('_basket', x, y, KERB, 0)


LAMPS = []


# ------------------------------------------------------------------ light
def materials():
    m = bpy.data.materials.new('city'); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = .9
    c = n.new('ShaderNodeAttribute'); c.attribute_name = 'Col'
    l.new(c.outputs['Color'], b.inputs['Base Color'])
    e = n.new('ShaderNodeAttribute'); e.name = 'glow'; e.attribute_name = 'em_day'
    l.new(c.outputs['Color'], b.inputs['Emission Color'])
    l.new(e.outputs['Fac'], b.inputs['Emission Strength'])
    return m


def strip_hidden(o):
    """remove faces no one can ever see: undersides on the ground, and faces buried inside something solid"""
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    t = BVHTree.FromBMesh(bm)
    gone = []
    for f in bm.faces:
        n, c = f.normal, f.calc_center_median()
        if n.z < -.9 and c.z < KERB + .03:
            gone.append(f)
            continue
        u = n.orthogonal().normalized()
        w = n.cross(u)
        dirs = (n, (n + u * .7).normalized(), (n - u * .35 + w * .6).normalized(), (n - u * .35 - w * .6).normalized())
        hidden = True
        for p in [c] + [v.co.lerp(c, .06) for v in f.verts]:
            q = p + n * .003
            for d in dirs:
                h = t.ray_cast(q, d, 60)
                if h[0] is None or (h[1].dot(d) < 0 and h[3] > .012):
                    hidden = False
                    break
            if not hidden:
                break
        if hidden:
            gone.append(f)
    k = sum(len(f.verts) - 2 for f in gone)
    bmesh.ops.delete(bm, geom=gone, context='FACES')
    bm.to_mesh(o.data)
    bm.free()
    print('hidden triangles removed', k, 'left', sum(len(p.vertices) - 2 for p in o.data.polygons), flush=True)


def build():
    K.reset()
    import props
    helpers = {o.name: o for o in props.make()}
    K.FAST[0] = True
    clock('props')
    city()
    clock('modelled')
    m = materials()
    for o in PARTS:
        for k in ('em_day', 'em_night'):
            o[k] = o.get(k, 0.)
    stat = K.take('city')
    K.FAST[0] = False
    clock('joined')
    PARTS.extend(SHUT)
    shut = K.take('shutters')
    strip_hidden(stat)
    clock('stripped')
    me = stat.data
    me.materials.clear(); me.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); stat.select_set(True); bpy.context.view_layer.objects.active = stat
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='LM')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    clock('unwrapped')
    # give light where it is seen: less for far blocks, roofs and undersides, more for the office
    uv = me.uv_layers['LM'].uv
    U = np.empty(len(me.loops) * 2, np.float32); uv.foreach_get('vector', U); U = U.reshape(-1, 2)
    C = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('center', C); C = C.reshape(-1, 3)
    N = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', N); N = N.reshape(-1, 3)
    start = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', start)
    tot = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', tot)
    lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv)
    # islands: loops joined when they share a vertex and a UV
    key = np.unique(np.column_stack([lv, np.round(U * 262144)]).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
    par = np.arange(key.max() + 1)

    def find(a):
        while par[a] != a:
            par[a] = par[par[a]]; a = par[a]
        return a
    for s, t in zip(start, tot):
        r = find(key[s])
        for k in range(1, t):
            par[find(key[s + k])] = r
    root = np.array([find(i) for i in range(len(par))])
    isl = root[key]
    scale = np.ones(len(par), np.float32); cnt = np.zeros(len(par)); acc = np.zeros(len(par))
    for i in range(len(me.polygons)):
        x, y, z = C[i]
        inside = abs(x - OX) < 11.3 and 9 < y < 25.5 and z < 6.6
        far = max(abs(x) - 60, abs(y) - 62, 0)
        k = 1.9 if inside else .22 if far > 6 else .6 if z > 9 or N[i][2] < -.5 else 1.
        if abs(x) > 67 or y > 63.6 or y < -53:
            k = min(k, .5)
        q = isl[start[i]]; acc[q] += k; cnt[q] += 1
    scale = np.where(cnt > 0, acc / np.maximum(cnt, 1), 1)
    cen = np.zeros((len(par), 2)); n = np.bincount(isl, minlength=len(par))
    for a in (0, 1):
        cen[:, a] = np.bincount(isl, U[:, a], minlength=len(par)) / np.maximum(n, 1)
    U = cen[isl] + (U - cen[isl]) * scale[isl][:, None]
    uv.foreach_set('vector', U.astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=.0005, rotate=True, margin_method='FRACTION', shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    clock('packed')
    # trees and furniture stand in the scene as casters
    bpy.data.materials['city']
    for name, L in PLACE.items():
        parts = [name.strip('_'), name.strip('_') + '_leaf']
        if name in ('_puddle', '_ramp', '_crate', '_cone', '_basket', 'auto'):
            continue
        for q in parts:
            if q not in helpers:
                continue
            src = helpers[q]
            if not src.data.materials:
                for k in ('em_day', 'em_night'):
                    src.data.attributes.new(k, 'FLOAT', 'POINT')
                src.data.materials.append(m)
            for x, z, y, t, s in L:
                c = bpy.data.objects.new('cast', src.data); bpy.context.collection.objects.link(c)
                c.location = (x, -y, z); c.rotation_euler = (0, 0, t); c.scale = (s, s, s)
    for o in helpers.values():
        bpy.data.objects.remove(o)
    shut.hide_render = True
    bpy.context.scene['lamps'] = [v for q in LAMPS for v in q]
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/district.blend')
    # where the sun and the open sky reach, a metre above the ground
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    B = (-70., -60., 140., 130.)                              # x0, y0, width, depth
    W, H = 280, 260
    sc = bpy.context.scene
    sun, sky = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    dirs = [Vector((math.cos(i * 2.4) * math.sqrt(1 - z * z), math.sin(i * 2.4) * math.sqrt(1 - z * z), z)) for i in range(12) for z in [(i + .5) / 12]]
    for j in range(H):
        for i in range(W):
            x, y = B[0] + (i + .5) / W * B[2], B[1] + (j + .5) / H * B[3]
            for h in (.5, 1.3):
                sun[j, i] += .5 * (not sc.ray_cast(dg, (x, y, h), SUN)[0])
            if j % 2 == 0 and i % 2 == 0:
                s = sum(not sc.ray_cast(dg, (x, y, 1.), d)[0] for d in dirs) / len(dirs)
                sky[j:j + 2, i:i + 2] = s
    lamp = np.zeros((H, W), np.float32)                      # street lamps, for lighting whatever drives under them
    X, Y2 = np.meshgrid(B[0] + (np.arange(W) + .5) / W * B[2], B[1] + (np.arange(H) + .5) / H * B[3])
    for x, y, t in LAMPS:
        p = Vector((x, y, 0)) + Matrix.Rotation(t, 3, 'Z') @ Vector((0, -1.47, 0))
        d2 = (X - p.x) ** 2 + (Y2 - p.y) ** 2
        lamp += (5.8 ** 2 / (d2 + 5.8 ** 2)) ** 2.2
    for x in (-6, 0, 6):
        d2 = (X - OX - x) ** 2 + ((Y2 - OY - 5) * .8) ** 2
        lamp += .8 * (6. ** 2 / (d2 + 6. ** 2)) ** 2
    from PIL import Image, ImageFilter
    img = Image.merge('RGB', [Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)[::-1]) for a in (sun, sky, lamp)]).filter(ImageFilter.GaussianBlur(.8))
    img.save(f'{HERE}/../assets/probe.webp', lossless=True)
    clock('probe')
    # files for the game
    for k in ('em_day', 'em_night'):
        for o in (stat, shut):
            if k in o.data.attributes:
                o.data.attributes.remove(o.data.attributes[k])
    me.materials.clear()
    split(stat)
    K.export(f'{OUT}/shutters.glb', [shut])
    path = [T(OX, OY, KERB) @ p for p in slide_path()]
    g = lambda p: [round(p.x, 3), round(p.z, 3), round(-p.y, 3)]
    data = dict(probe=[B[0], -(B[1] + B[3]), B[2], B[3]], place=PLACE, col=COL, slide=[g(p) for p in path], rings=[g(T(OX, OY, KERB) @ Vector(r)) for r in RINGS],
                office=[OX, KERB, -OY], start=[-47., -(-46.2), math.pi / 2], stall=[16.5, KERB, 39.6])
    json.dump(data, open(f'{HERE}/../assets/district.json', 'w'), separators=(',', ':'))
    print('colliders', len(COL['boxes']), len(COL['cyls']), len(COL['meshes']))


def split(o):
    """cut the city into tiles, so the camera only pays for what it can see"""
    me = o.data
    C = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('center', C); C = C.reshape(-1, 3)
    tile = [(0, 0) if abs(x - OX) < 11.4 and 7 < y < 26 and z < 6.6 else (1 + int((x + 160) // 45), 1 + int((y + 160) // 45)) for x, y, z in C]
    names = {t: i for i, t in enumerate(sorted(set(tile)))}
    for i in range(len(names)):
        me.materials.append(bpy.data.materials.new(f't{i}'))
    me.polygons.foreach_set('material_index', [names[t] for t in tile])
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    L = [x for x in bpy.context.selected_objects if x.type == 'MESH']
    for i, x in enumerate(L):
        x.data.materials.clear(); x.name = x.data.name = f'city_{i}'
    near, rest = [], []
    for x in L:
        b = [x.matrix_world @ Vector(c) for c in x.bound_box]
        x0, x1, y0, y1 = min(p.x for p in b), max(p.x for p in b), min(p.y for p in b), max(p.y for p in b)
        d = math.hypot(max(x0 + 47, 0, -47 - x1), max(y0 + 43, 0, -43 - y1))      # metres from the start
        (near if d < 34 else rest).append(x)
    K.export(f'{OUT}/city.glb', L)
    K.export(f'{OUT}/city_a.glb', near)
    K.export(f'{OUT}/city_b.glb', rest)
    print('tiles', len(near), len(rest))


def bake(state, size, spp):
    bpy.ops.wm.open_mainfile(filepath=f'{OUT}/district.blend')
    sc = bpy.context.scene
    day, dark = state in ('awake', 'cloudy'), state in ('asleep', 'night')      # awake is sunny; night is awake after dark, shops lit
    bpy.data.materials['city'].node_tree.nodes['glow'].attribute_name = 'em_night' if state == 'asleep' else 'em_day'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    bg = next(x for x in n if x.type == 'BACKGROUND')
    tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); ramp = n.new('ShaderNodeValToRGB')
    l.new(tc.outputs['Generated'], sx.inputs[0]); l.new(sx.outputs['Z'], ramp.inputs[0]); l.new(ramp.outputs[0], bg.inputs[0])
    lo, hi = {'awake': ((1.0, .80, .60, 1), (.30, .52, .95, 1)), 'cloudy': ((.72, .77, .84, 1), (.92, .96, 1.0, 1)), 'asleep': ((.30, .32, .48, 1), (.08, .13, .32, 1)), 'night': ((.16, .15, .22, 1), (.035, .055, .14, 1))}[state]
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = lo, hi
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .0, .55
    bg.inputs[1].default_value = dict(awake=1.12, cloudy=.95, asleep=.62, night=.55)[state]
    if state == 'awake':
        q = bpy.data.lights.new('sun', 'SUN'); q.energy = 5.2; q.color = (1, .80, .56); q.angle = .02
        o = bpy.data.objects.new('sun', q); o.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
    elif dark:
        L = list(sc['lamps'])
        for i in range(0, len(L), 3):
            x, y, t = L[i:i + 3]
            q = bpy.data.lights.new('lamp', 'SPOT'); q.energy = 420; q.color = (1, .62, .28); q.spot_size = 2.4; q.spot_blend = .8; q.shadow_soft_size = .12
            o = bpy.data.objects.new('lamp', q); o.location = Vector((x, y, 5.85)) + Matrix.Rotation(t, 3, 'Z') @ Vector((0, -1.47, 0)); bpy.context.collection.objects.link(o)
    for x in (-6, 0, 6):                                      # the office is lit inside at all hours
        q = bpy.data.lights.new('room', 'AREA'); q.shape = 'RECTANGLE'; q.size, q.size_y = 5.5, 9; q.energy = 950 if day else 620; q.color = (1, .92, .80)
        o = bpy.data.objects.new('room', q); o.location = (OX + x, OY + 6.5, KERB + 5.1); bpy.context.collection.objects.link(o)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = False; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 4; sc.cycles.sample_clamp_indirect = 4
    img = bpy.data.images.new('lm', size, size, alpha=True, float_buffer=True); img.generated_color = (0, 0, 0, 0)
    nt = bpy.data.materials['city'].node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
    c = bpy.data.objects['city']; bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active = c
    b = sc.render.bake; b.use_pass_color = False; b.margin = 3
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=3, use_clear=False)
    p = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(p)
    a = p.reshape(size, size, 4)[::-1]
    np.save(f'{OUT}/lm_{state}.npy', a.astype(np.float16))
    v = a[a[..., 3] > 0][:, :3]
    print('baked', state, 'cover', round(len(v) / size / size, 2), np.percentile(v, [5, 50, 95, 99.5]).round(2))


def export_again():
    """write the game's files from the saved scene, without touching the light map layout. Drops road repairs that baked black."""
    bpy.ops.wm.open_mainfile(filepath=f'{OUT}/district.blend')
    a = np.load(f'{OUT}/lm_awake.npy').astype(np.float32)
    N = a.shape[0]
    o = bpy.data.objects['city']; me = o.data
    uv = me.uv_layers['LM'].uv
    gone = []
    for p in me.polygons:
        if .0015 < p.center.z < .0045 and p.normal.z > .9 and p.area > .5:
            u = sum((uv[i].vector for i in p.loop_indices), Vector((0, 0))) / len(p.loop_indices)
            if a[int((1 - u.y) * N), int(u.x * N), :3].mean() < .03:
                gone.append(p.index)
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in gone], context='FACES'); bm.to_mesh(me); bm.free()
    for k in ('em_day', 'em_night'):
        if k in me.attributes:
            me.attributes.remove(me.attributes[k])
    me.materials.clear()
    split(o)
    print('dropped', len(gone), 'black repairs')


if CMD == 'export':
    export_again()
elif CMD == 'build':
    build()
else:
    bake(sys.argv[3], int(sys.argv[4]), int(sys.argv[5]))

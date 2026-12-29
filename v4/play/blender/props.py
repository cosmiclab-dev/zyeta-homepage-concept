"""Things the city repeats: trees, lamps, scooters, crates. Modelled once, drawn many times.
Usage: python props.py OUT        writes OUT/props.glb. district.py also imports make().
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import kit as K
from kit import PAINT, RUBBER, CANVAS, METAL, GLASS, PLASTIC, LAMP, CONCRETE, WOOD, LEAF, CLOTH, EARTH, NEON
from kit import box, cyl, tube, ball, lathe, prism, T

rnd = random.Random(5)
DARK, STEEL = '#26272A', '#9A9FA3'


def leaves(blobs, count, size, cols, drop=.35, aspect=2.1, keep=.55):
    """leaves scattered through soft blobs. Each is a folded diamond of two triangles.
    Normals lean outwards from the blob, so a crown shades as one round mass."""
    items = []
    total = sum(b[3] ** 2 for b in blobs)
    for bx, by, bz, br, sq in blobs:
        for _ in range(int(count * br * br / total)):
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
            if d.z < -.35:
                d.z *= .4
            depth = keep + (1 - keep) * rnd.random() ** .5
            items.append((Vector((bx, by, bz)) + Vector((d.x, d.y, d.z * sq)) * br * depth, d, depth))
    rnd.shuffle(items)                       # so a phone can draw only the first half
    V, N, C, M, F = [], [], [], [], []
    top = max(p.z for p, _, _ in items)
    low = min(p.z for p, _, _ in items)
    for p, d, depth in items:
        s = size * rnd.uniform(.7, 1.3)
        out = (d + Vector((rnd.uniform(-.7, .7), rnd.uniform(-.7, .7), rnd.uniform(-.6, .5) - drop))).normalized()
        side = out.cross(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))).normalized()
        n = side.cross(out)
        c = K.lin(rnd.choice(cols))
        shade = (.25 + .75 * ((depth - keep) / (1 - keep)) ** .8) * (.62 + .38 * (p.z - low) / max(.1, top - low))
        i = len(V)
        q = [p, p + out * s * .5 + side * s / aspect + n * s * .08, p + out * s, p + out * s * .5 - side * s / aspect + n * s * .08]
        phase = rnd.random()
        for v in q:
            V.append(v)
            N.append((d * .8 + n * (.35 if n.dot(d) > 0 else -.35) + Vector((0, 0, .18))).normalized())
            C += [*c, shade]
            M += [(LEAF + .5) / 32, phase, 1.0]
        F.append((i, i + 1, i + 2))
        F.append((i, i + 2, i + 3))
    me = bpy.data.meshes.new('leaves')
    me.from_pydata(V, [], F)
    me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', C)
    me.attributes.new('_MAT', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', M)
    for p in me.polygons:
        p.use_smooth = True
    me.normals_split_custom_set_from_vertices(N)
    o = bpy.data.objects.new('leaves', me)
    bpy.context.collection.objects.link(o)
    return o


def plant_tree(name, trunk, blobs, count, size, cols, **k):
    """wood first, then leaves, as two meshes: name and name_leaf"""
    for t in trunk:
        tube('#6B5444', *t, mat=WOOD)
    w = K.take(name)
    K.vertex_ao(w, 12, 1.5)
    l = leaves(blobs, count, size, cols, **k)
    l.name = l.data.name = name + '_leaf'
    l['pivot'] = [0., 0., 0.]
    return [w, l]


def trees():
    O = []
    # rain tree: a wide umbrella, common on Bengaluru's older streets
    limbs = [([(0, 0, -.1), (.05, .02, 1.4), (-.05, 0, 2.7)], [.30, .21, .19], 9, 4)]
    blobs = []
    for i in range(6):
        a = i * 1.047 + rnd.uniform(-.25, .25)
        r = rnd.uniform(1.9, 2.7)
        z = rnd.uniform(4.3, 5.2)
        limbs.append(([(-.05, 0, 2.6), (math.cos(a) * r * .45, math.sin(a) * r * .45, 3.7), (math.cos(a) * r, math.sin(a) * r, z)], [.13, .08, .03], 6, 3))
        blobs.append((math.cos(a) * r, math.sin(a) * r, z + .25, rnd.uniform(1.35, 1.8), .60))
    blobs += [(0, 0, 5.4, 2.0, .6)]
    O += plant_tree('rain', limbs, blobs, 1750, .40, ['#3E6B2B', '#4F7F33', '#5F8F3C', '#35602A'])
    # tabebuia: bare limbs carrying pink flowers
    limbs = [([(0, 0, -.1), (.08, 0, 1.2), (0, .06, 2.4)], [.19, .13, .11], 8, 4)]
    blobs = []
    for i in range(5):
        a = i * 1.257 + .4
        r = rnd.uniform(1.0, 1.5)
        z = rnd.uniform(3.6, 4.5)
        limbs.append(([(0, .05, 2.3), (math.cos(a) * r * .5, math.sin(a) * r * .5, 3.1), (math.cos(a) * r, math.sin(a) * r, z)], [.075, .05, .02], 5, 3))
        blobs.append((math.cos(a) * r, math.sin(a) * r, z + .15, rnd.uniform(.85, 1.1), .8))
    blobs += [(0, 0, 4.7, 1.0, .8)]
    O += plant_tree('pink', limbs, blobs, 1050, .22, ['#E58FB4', '#F0A9C6', '#D9739F', '#F6C3D6', '#C95F8E'], aspect=1.5)
    # coconut palm
    trunk = [([(0, 0, -.1), (.22, 0, 2.2), (.35, .1, 4.4), (.25, .1, 6.6)], [.17, .13, .115, .10], 8, 5)]
    for t in trunk:
        tube('#8A7660', *t, mat=WOOD)
    for i in range(7):
        a = i * .9
        ball('#7A8B3A' if i % 2 else '#A06A32', .25 + math.cos(a) * .2, .1 + math.sin(a) * .2, 6.42, .12, (1, 1, 1.2), 1, WOOD)
    w = K.take('palm')
    K.vertex_ao(w, 12, 1.0)
    V, N, C, M, F = [], [], [], [], []
    for i in range(15):
        a, lift, L = i * 2.4, rnd.uniform(-.25, .95), rnd.uniform(2.3, 3.0)
        d = Vector((math.cos(a), math.sin(a), 0))
        s = Vector((-math.sin(a), math.cos(a), 0))
        pts = [Vector((.25, .1, 6.65)) + d * L * t + Vector((0, 0, lift * L * t - (1.0 + lift * .55) * L * t * t * .8)) for t in [j / 10 for j in range(11)]]
        for j in range(1, 11):
            t = j / 10
            w0 = math.sin(math.pi * min(1, t * .86 + .1)) ** .7 * .62
            for sg in (-1, 1):
                for h in (0, .5):
                    p = pts[j - 1].lerp(pts[j], h)
                    f = (pts[j] - pts[j - 1]).normalized()
                    tip = p + (s * sg * .82 + f * .55 + Vector((0, 0, -.42))).normalized() * w0
                    k = len(V)
                    V += [p, p + f * .085, tip]
                    n = (Vector((0, 0, 1)) + s * sg * .35 + d * .2).normalized()
                    N += [n] * 3
                    c = K.lin(rnd.choice(['#4C7A2E', '#5D8C36', '#3F6B2A', '#7A9A3C']))
                    C += [*c, .55, *c, .55, *c, 1.]
                    M += [(LEAF + .5) / 32, i / 15, 1.] * 3
                    F.append((k, k + 1, k + 2))
    me = bpy.data.meshes.new('palm_leaf')
    me.from_pydata(V, [], F)
    me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', C)
    me.attributes.new('_MAT', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', M)
    me.normals_split_custom_set_from_vertices(N)
    l = bpy.data.objects.new('palm_leaf', me)
    bpy.context.collection.objects.link(l)
    l['pivot'] = [0., 0., 0.]
    O += [w, l]
    # leafy planter filling: broad leaves on stalks
    V, N, C, M, F = [], [], [], [], []
    for i in range(46):
        a, r = rnd.random() * 6.28, rnd.random() ** .6 * .42
        b = Vector((math.cos(a) * r * .5, math.sin(a) * r * .5, 0))
        h = rnd.uniform(.25, .95) * (1.15 - r)
        d = Vector((math.cos(a + rnd.uniform(-.5, .5)), math.sin(a + rnd.uniform(-.5, .5)), 0))
        L = rnd.uniform(.20, .40)
        p = b + d * r * .6 + Vector((0, 0, h))
        s = Vector((-d.y, d.x, 0))
        droop = rnd.uniform(-.1, .5)
        c = K.lin(rnd.choice(['#2F6B34', '#3F8040', '#255A2E', '#62994A', '#79A83F']))
        k = len(V)
        q = [p, p + d * L * .35 + s * L * .34 + Vector((0, 0, .04)), p + d * L * .75 + s * L * .22 - Vector((0, 0, droop * L * .4)), p + d * L - Vector((0, 0, droop * L)), p + d * L * .75 - s * L * .22 - Vector((0, 0, droop * L * .4)), p + d * L * .35 - s * L * .34 + Vector((0, 0, .04))]
        V += q
        n = (Vector((0, 0, 1)) + d * .5).normalized()
        N += [n] * 6
        ao = .35 + .65 * min(1, h / .8)
        for _ in q:
            C += [*c, ao]
            M += [(LEAF + .5) / 32, rnd.random(), .25]
        F += [(k, k + 1, k + 5), (k + 1, k + 2, k + 4), (k + 1, k + 4, k + 5), (k + 2, k + 3, k + 4)]
    me = bpy.data.meshes.new('shrub_leaf')
    me.from_pydata(V, [], F)
    me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', C)
    me.attributes.new('_MAT', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', M)
    me.normals_split_custom_set_from_vertices(N)
    l = bpy.data.objects.new('shrub_leaf', me)
    bpy.context.collection.objects.link(l)
    l['pivot'] = [0., 0., 0.]
    return O + [l]


def lamp():
    cyl('#3C4146', 0, 0, 0, .10, .5, n=12, mat=METAL, bev=.02)
    tube('#3C4146', [(0, 0, .4), (0, 0, 5.2), (0, -.35, 5.75), (0, -1.25, 5.9)], .045, 8, 4)
    box('#3C4146', 0, -1.45, 5.82, .20, .55, .09, .03, METAL)
    box('#FFDFA8', 0, -1.47, 5.80, .14, .42, .03, .0, LAMP, extra=1)


def scooter():
    """the round-shouldered scooter every street has"""
    P = '#2E6E7E'
    for y in (-.62, .60):
        lathe('#1C1C1D', [(.12, -.045), (.20, -.05), (.23, -.02), (.23, .02), (.20, .05), (.12, .045)], 16, RUBBER, 'X', T(0, y, .23))
        cyl(STEEL, 0, y, .23, .12, .07, n=14, axis='X', mat=METAL)
    K.grid(P, [[(x * w, y, z) for x in (-1, -.6, 0, .6, 1)] for y, z, w in ((-.36, .22, .17), (-.40, .55, .19), (-.46, .82, .16), (-.50, .95, .11))], PAINT, solid=.03)
    prism(P, K.rounded([(-.36, .20), (.12, .20), (.12, .28), (-.36, .28)], .02), .30, .02, PAINT)
    prism(P, K.rounded([(.06, .30), (.20, .62), (.86, .62), (.90, .44), (.72, .30)], .09), .36, .07, PAINT)
    prism('#1F1F21', K.rounded([(.08, .62), (.10, .72), (.80, .74), (.84, .62)], .05), .27, .045, K.LEATHER)
    lathe(P, [(.15, -.05), (.26, -.05), (.27, 0), (.26, .05), (.15, .05)], 20, PAINT, 'X', T(0, -.62, .27))
    tube(DARK, [(0, -.62, .24), (0, -.52, .7), (0, -.46, 1.0)], .025, 8, 2)
    tube(DARK, [(-.30, -.34, 1.02), (-.12, -.42, 1.03), (.12, -.42, 1.03), (.30, -.34, 1.02)], .014, 6, 3)
    ball(P, 0, -.47, .98, .105, (1.1, 1, .9), 2, PAINT)
    cyl('#FFF1D0', 0, -.565, .98, .06, .03, n=14, axis='Y', mat=LAMP, extra=.2)
    box('#C61F1C', 0, .90, .50, .12, .03, .05, .01, LAMP, extra=.2)
    for s in (-1, 1):
        tube(DARK, [(s * .24, -.38, 1.02), (s * .33, -.40, 1.18)], .006, 5, 1)
        cyl(DARK, s * .34, -.40, 1.22, .05, .015, n=10, axis='Y')
    tube(DARK, [(.06, .1, .22), (.22, .16, .0)], .012, 5, 1)


def crate():
    c = '#B98A55'
    for z in (.02, .16, .30):
        for s in (-1, 1):
            box(c, 0, s * .23, z, .62, .018, .10, .004, WOOD)
            box(c, s * .30, 0, z, .018, .46, .10, .004, WOOD)
    for a in (-1, 1):
        for b in (-1, 1):
            box('#8E673C', a * .28, b * .21, 0, .035, .035, .41, 0, WOOD)
    box(c, 0, 0, .02, .58, .44, .02, 0, WOOD)
    r = random.Random(3)
    for i in range(15):
        ball(r.choice(['#E98A1C', '#F2A52E', '#D9701A']), -.22 + (i % 5) * .11, -.12 + (i // 5) * .12, .345 + r.uniform(0, .04), .064, sub=1, mat=PLASTIC)


def cone():
    box('#1D1D1F', 0, 0, 0, .36, .36, .035, .01, RUBBER)
    lathe('#E8501E', [(.13, .03), (.085, .25)], 18)
    lathe('#F4F0E4', [(.0855, .25), (.065, .36)], 18)
    lathe('#E8501E', [(.0655, .36), (.028, .56), (.02, .575), (0, .575)], 18)


def basket():
    lathe('#A9783F', [(0, .0), (.24, .0), (.30, .12), (.33, .22), (.315, .22), (.28, .1)], 20, WOOD)
    r = random.Random(9)
    for i in range(70):
        a, q = i * 2.4, math.sqrt(i / 70) * .30
        ball(r.choice(['#F28A0F', '#F8B81C', '#E8641E']), q * math.cos(a), q * math.sin(a), .21 + .13 * (1 - (q / .3) ** 2) + r.uniform(0, .02), .043, sub=1, mat=LEAF, extra=0)


def drum():
    lathe('#2C62A8', [(0, 0), (.27, 0), (.285, .02), (.285, .28), (.297, .30), (.285, .32), (.285, .58), (.297, .60), (.285, .62), (.285, .86), (.27, .88), (.255, .86), (0, .86)], 22, PLASTIC)


def stool():
    c = '#C43A2B'
    box(c, 0, 0, .41, .30, .30, .03, .012)
    for a in (-1, 1):
        for b in (-1, 1):
            tube(c, [(a * .12, b * .12, .42), (a * .16, b * .16, 0)], .018, 6, 1, PLASTIC)
    box(c, 0, 0, .18, .30, .02, .03, 0)
    box(c, 0, 0, .18, .02, .30, .03, 0)


def bench():
    for i in range(4):
        box('#9A6B3F', 0, -.18 + i * .115, .43, 1.7, .10, .035, .008, WOOD)
    for i in range(3):
        box('#9A6B3F', 0, .27 + i * .02, .56 + i * .13, 1.7, .03, .10, .008, WOOD)
    for s in (-1, 1):
        tube('#2B3B33', [(s * .68, -.2, 0), (s * .68, -.2, .43), (s * .68, .22, .43), (s * .68, .33, .92)], .022, 6, 2)
        tube('#2B3B33', [(s * .68, .24, 0), (s * .68, .22, .43)], .022, 6, 1)


def barricade():
    for s in (-1, 1):
        for y in (-.3, .3):
            tube('#C9CCCE', [(s * .85, 0, 1.02), (s * .85, y, 0)], .022, 6, 1)
    box('#F3BE22', 0, 0, .58, 2.0, .035, .46, .01, PAINT)
    for i in range(5):
        prism('#1B1C1E', [(-.92 + i * .4, .585), (-.76 + i * .4, .585), (-.60 + i * .4, 1.035), (-.76 + i * .4, 1.035)], .04, axis='Y')
    ball('#FF8A1F', -.8, 0, 1.12, .07, sub=2, mat=LAMP, extra=1)


def bollard():
    lathe('#2B2F33', [(.085, 0), (.075, .05), (.07, .72), (.085, .76), (.07, .84), (0, .86)], 14, METAL)
    lathe('#F0C22A', [(.073, .55), (.073, .64)], 14, PAINT)


def cart():
    """the marigold cart: a wooden bed on cycle wheels"""
    box('#8E5A33', 0, 0, .78, 1.9, 1.05, .07, .01, WOOD)
    for s in (-1, 1):
        box('#7A4A28', 0, s * .52, .80, 1.9, .03, .16, .005, WOOD)
        box('#7A4A28', s * .94, 0, .80, .03, 1.05, .16, .005, WOOD)
    for x in (-.62, .62):
        for s in (-1, 1):
            q = [(x + .36 * math.cos(t), s * .60, .37 + .36 * math.sin(t)) for t in [math.tau * i / 22 for i in range(22)]]
            tube('#1C1C1D', q, .018, 6, 1, RUBBER, closed=True)
            for i in range(8):
                a = i * math.pi / 4
                tube(STEEL, [(x, s * .60, .37), (x + .35 * math.cos(a), s * .60, .37 + .35 * math.sin(a))], .004, 3, 1)
        tube(DARK, [(x, -.62, .37), (x, .62, .37)], .015, 6, 1)
        box('#7A4A28', x, 0, .40, .08, .9, .38, 0, WOOD)
    r = random.Random(4)
    for k, (x, c) in enumerate(((-.62, ('#F28A0F', '#E8641E')), (0, ('#F8B81C', '#FFD23F')), (.62, ('#F7EFE2', '#F2C9D6')))):
        for i in range(46):
            a, q = i * 2.4, math.sqrt(i / 46)
            ball(r.choice(c), x + q * .29 * math.cos(a), q * .46 * math.sin(a), .86 + .22 * (1 - q * q), .060, sub=1, mat=LEAF, extra=0)
    for a in (-1, 1):
        for b in (-1, 1):
            tube('#8E5A33', [(a * .9, b * .48, .8), (a * .9, b * .48, 2.05)], .02, 6, 1, WOOD)
    K.grid('#C4372B', [[(x * 1.15, y, 2.06 + .16 * math.cos(x * 1.4) * math.cos(y * 1.5) - .02) for x in [i / 4 for i in range(-4, 5)]] for y in [i / 4 * .75 for i in range(-4, 5)]], CANVAS)
    for i in range(9):
        for j in range(5):
            ball(('#F28A0F', '#F8B81C')[j % 2], -.92 + i * .23, -.62, 1.98 - j * .085, .04, sub=1, mat=LEAF, extra=0)


def bat_wicket():
    for i in range(3):
        cyl('#D8B27A', -.11 + i * .11, 0, 0, .018, .72, n=8, mat=WOOD)
    box('#D8B27A', 0, 0, .72, .26, .02, .02, 0, WOOD)


def train():
    """one metro car, 19 m long, standing on the rail"""
    prof = K.rounded([(-1.42, .45), (1.42, .45), (1.45, 1.6), (1.36, 3.1), (.9, 3.65), (-.9, 3.65), (-1.36, 3.1), (-1.45, 1.6)], [.12, .12, .3, .5, .5, .5, .5, .3], 4)
    prism('#C9CDD2', prof, 18.8, .10, METAL, axis='Y', seg=2)
    for s in (-1, 1):
        box('#5B2E8C', s * 1.452, 0, 1.02, .03, 18.5, .42, .0, PAINT)
        box('#18222A', s * 1.425, 0, 1.92, .06, 18.0, .92, .02, PAINT)
        for i in range(4):
            box('#B9BEC4', s * 1.45, -6.9 + i * 4.6, .62, .05, 1.35, 2.35, .02, METAL)
            box('#18222A', s * 1.468, -6.9 + i * 4.6, 1.75, .03, 1.0, 1.05, .02, PAINT)
        box('#2A2C2F', 0, s * 5.6, .12, 2.3, 2.6, .5, .05, METAL)
        box('#18222A', 0, s * 9.40, 1.75, 2.2, .06, 1.25, .1, PAINT)
        for a in (-1, 1):
            ball('#FFF1D0', a * .95, s * 9.42, 1.05, .12, (1, .4, 1), 2, LAMP, extra=1)
    for y in (-5, 0, 5):
        box('#A9AEB4', 0, y, 3.6, 1.5, 3.0, .28, .06, METAL)


SMALL = dict(train=train, lamp=lamp, scooter=scooter, crate=crate, cone=cone, basket=basket, drum=drum, stool=stool, bench=bench, barricade=barricade, bollard=bollard, cart=cart, wicket=bat_wicket)


def make():
    O = trees()
    for n, f in SMALL.items():
        f()
        o = K.take(n)
        K.vertex_ao(o, 14, .6, n != 'train')
        O.append(o)
    far = O[[o.name for o in O].index('scooter')].copy()      # a simpler scooter for across the street
    far.data = far.data.copy()
    bpy.context.collection.objects.link(far)
    far.name = far.data.name = 'scooter_far'
    K.mods(far, ('DECIMATE', dict(ratio=.22)))
    O.append(far)
    return O


if __name__ == '__main__':
    K.reset()
    O = make()
    for o in O:
        if o.name.endswith('_leaf'):
            print(f'{o.name:14s} {len(o.data.polygons):6d} triangles')
    K.export(f'{sys.argv[1]}/props.glb', O)

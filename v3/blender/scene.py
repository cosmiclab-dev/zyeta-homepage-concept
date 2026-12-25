"""The floor, modelled in code. Builds the shell and the fit-out, tags every piece with how it arrives,
then (separately) lights, bakes and exports. Blender: Z up, windows on +Y, lift on -X."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
random.seed(27)
L, D, H = 24.0, 14.0, 3.6
MAT = dict(oak=0, fabA=1, fabB=2, white=3, dark=4, steel=5, carpet=6, leaf=7, lamp=8, screen=9, conc=10, rug=11, clay=12, stone=13, pot=14)
ALB = {0: (.42, .25, .13), 1: (.55, .16, .09), 2: (.10, .17, .34), 3: (.8, .79, .76), 4: (.03, .032, .036), 5: (.55, .56, .57), 6: (.16, .19, .25), 7: (.07, .16, .06), 8: (1, .9, .75), 9: (.02, .03, .05), 10: (.42, .41, .39), 11: (.5, .42, .33), 12: (.6, .52, .45), 13: (.6, .58, .54), 14: (.5, .47, .43)}
RISE, DROP, LAY, GROW = 1, 2, 3, 4
SHELL, FIT, PPL = [], [], []


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for l in (SHELL, FIT, PPL): l.clear()


def obj(bm, name, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o


def tag(o, mat, kind=0, delay=0.0, center=None, group=FIT):
    """Bake the transform in, then store centre / material / arrival on every vertex (in glTF axes)."""
    me = o.data; me.transform(o.matrix_basis); o.matrix_basis = Matrix()
    if center is None:
        vs = [v.co for v in me.vertices]; lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]
        center = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] if kind == RISE else (lo[2] + hi[2]) / 2)
    a = me.attributes.new('_CENTER', 'FLOAT_VECTOR', 'POINT'); b = me.attributes.new('_DATA', 'FLOAT_VECTOR', 'POINT')
    n = len(me.vertices)
    a.data.foreach_set('vector', [center[0], center[2], -center[1]] * n); b.data.foreach_set('vector', [float(MAT[mat]), float(kind), float(delay)] * n)
    o['mat'] = MAT[mat]; group.append(o); return o


def box(x, y, z, w, d, h, r=0.0, seg=2, rz=0.0, rx=0.0, ry=0.0, smooth=None):
    """x, y centre; z underside."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, .49 * min(w, d, h)), segments=seg, profile=.5, affect='EDGES')
    o = obj(bm, 'b', smooth if smooth is not None else r >= .03)
    o.matrix_basis = Matrix.Translation((x, y, z + h / 2)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Y'); return o


def cyl(x, y, z, r, h, r2=None, seg=24, axis='Z', cap=True, smooth=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = obj(bm, 'c'); me = o.data
    for p in me.polygons: p.use_smooth = smooth and abs(p.normal.z) < .9
    rot = {'Z': Matrix(), 'X': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'Y': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
    o.matrix_basis = Matrix.Translation((x, y, z + (h / 2 if axis == 'Z' else 0))) @ rot; return o


def join(objs):
    objs = [o for o in objs if o]
    for o in objs: o.data.transform(o.matrix_basis); o.matrix_basis = Matrix()
    bm = bmesh.new(); sm = []
    for o in objs:
        n = len(bm.faces); bm.from_mesh(o.data)
    r = obj(bm, 'j')
    for o in objs: bpy.data.objects.remove(o)
    return r


def place(o, x, y, rz=0, z=0): o.matrix_basis = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z'); return o


# ------------------------------------------------------------------ the shell
LIFT_Y = -2.0
def shell():
    S = lambda o, m='conc': tag(o, m, group=SHELL)
    S(box(0, 0, -.35, L + .6, D + .6, .35)); S(box(0, 0, H + .3, L + .6, D + .6, .3))
    for i in range(9): S(box(-12 + 1.5 + i * 2.625, 0, H - .06, .34, D, .36))       # ribs
    S(box(0, 3.4, H - .16, L, .5, .46))                                               # primary beam
    for x in (-9, -3, 3, 9): S(cyl(x, 3.4, 0, .33, H, seg=40))
    S(box(12.15, 0, 0, .3, D, H + .3))
    S(box(0, -7.15, 0, L + .6, .3, H + .3))
    # lift wall
    for a, b in ((-7, LIFT_Y - 1.1), (LIFT_Y + 1.1, 7)): S(box(-12.15, (a + b) / 2, 0, .3, b - a, H + .3))
    S(box(-12.15, LIFT_Y, 2.5, .3, 2.2, H + .3 - 2.5))
    for y in (LIFT_Y - 1.13, LIFT_Y + 1.13): S(box(-12.0, y, 0, .5, .06, 2.53), 'steel')
    S(box(-12.0, LIFT_Y, 2.5, .5, 2.32, .06), 'steel')
    for q in (-.55, .55): S(box(-12.1, LIFT_Y + q, 0, .06, 1.08, 2.5), 'steel')
    # facade
    for i in range(17): S(box(-12 + i * 1.5, 7.05, 0, .07, .22, H + .3), 'dark')
    for z in (0, .02 + 2.75, H - .02): S(box(0, 7.05, z, L, .16, .07), 'dark')


# ------------------------------------------------------------------ the fit-out
def shell_chair(x, y, rz, mat, dl, legs='oak', h=.46):
    bm = bmesh.new(); N, M_ = 10, 8; g = []
    prof = [(-.21, .03), (-.16, -.005), (-.05, -.025), (.06, -.02), (.15, .02), (.2, .1), (.225, .2), (.24, .3), (.25, .39), (.255, .43)]
    for i, (py, pz) in enumerate(prof):
        row = []; wid = .23 if i < 6 else .23 - (i - 5) * .008
        for j in range(M_ + 1):
            t = j / M_ * 2 - 1; row.append(bm.verts.new((t * wid, py - (abs(t) ** 2.4) * (.05 if i > 4 else 0), pz + h + (abs(t) ** 2.6) * (.05 if i <= 5 else .01))))
        g.append(row)
    for i in range(N - 1):
        for j in range(M_): bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.022)
    s = obj(bm, 's', True); place(s, x, y, rz); c = (x, y, .4); tag(s, mat, DROP, dl, c)
    ls = [box(sx * .17, sy * .16, 0, .028, .028, h, r=.008, rx=-sy * .1, ry=sx * .1) for sx in (-1, 1) for sy in (-1, 1)]
    tag(place(join(ls), x, y, rz), legs, DROP, dl, c)


def task_chair(x, y, rz, mat, dl):
    c = (x, y, .5); tag(place(box(0, 0, .44, .48, .46, .07, r=.032, seg=3), x, y, rz), mat, DROP, dl, c)
    tag(place(box(0, .23, .6, .44, .045, .5, r=.022, seg=3, rx=-.12), x, y, rz), mat, DROP, dl, c)
    k = [cyl(0, 0, .08, .03, .37, seg=12), box(0, .23, .42, .06, .03, .3)]
    for a in range(5): t = a * math.tau / 5; k.append(box(math.cos(t) * .15, math.sin(t) * .15, .05, .3, .035, .03, rz=t)); k.append(cyl(math.cos(t) * .29, math.sin(t) * .29, 0, .028, .05, seg=10))
    for sx in (-1, 1): k += [box(sx * .27, .02, .66, .05, .26, .025, r=.01), box(sx * .27, .06, .47, .03, .04, .19)]
    tag(place(join(k), x, y, rz), 'dark', DROP, dl, c)


def sofa(x, y, rz, w, mat, dl, arms=(1, 1)):
    c = (x, y, .3); P = []; n = max(1, round(w / .85)); cw = w / n
    P.append(box(0, 0, .1, w, .9, .2, r=.04, seg=3))
    for i in range(n):
        q = -w / 2 + cw * (i + .5); P.append(box(q, -.06, .29, cw - .015, .76, .17, r=.07, seg=5)); P.append(box(q, .33, .42, cw - .02, .2, .4, r=.085, seg=5, rx=-.16))
    for s, a in zip((-1, 1), arms):
        if a: P.append(box(s * (w / 2 + .07), 0, .1, .17, .92, .46, r=.06, seg=4))
    tag(place(join_smooth(P), x, y, rz), mat, DROP, dl, c)
    tag(place(join([box(sx * (w / 2 - .12), sy * .33, 0, .04, .04, .11) for sx in (-1, 1) for sy in (-1, 1)]), x, y, rz), 'dark', DROP, dl, c)


def join_smooth(P):
    o = join(P)
    for p in o.data.polygons: p.use_smooth = True
    return o


def plant(x, y, h, dl, leaves=58, z=0, pot=.24):
    c = (x, y, z); tag(cyl(x, y, z, pot * .8, pot * 1.7, r2=pot, seg=28), 'pot', RISE, dl, c)
    bm = bmesh.new()
    for i in range(leaves):
        t = i / leaves; a = i * 2.399 + random.random() * .5; hh = z + pot * 1.5 + (h - pot * 1.5) * (.18 + .82 * t ** .8); ln = (.2 + .16 * random.random()) * (1.05 - .45 * t) * (h / 1.5) ** .5; tilt = .95 * t + random.uniform(-.2, .3); r0 = .05 + .1 * (1 - t)
        ca, sa = math.cos(a), math.sin(a); rows = []
        for k in range(5):
            u = k / 4; wd = ln * .24 * math.sin(math.pi * min(1, .1 + u * .9)) ** .7 if k < 4 else .003; rr = r0 + ln * u * math.cos(tilt * .8) * (1 - .1 * u); zz = hh + ln * (u * math.sin(tilt) - .5 * u * u); fold = wd * .22
            rows.append([bm.verts.new((x + ca * rr - sa * q * wd, y + sa * rr + ca * q * wd, zz + abs(q) * fold)) for q in (-1, 0, 1)])
        for k in range(4):
            for j in range(2): bm.faces.new((rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]))
    tag(obj(bm, 'leaf', True), 'leaf', RISE, dl + .02, c)
    tag(cyl(x, y, z + pot, .018, (h - pot) * .9, r2=.008, seg=8), 'oak', RISE, dl, c)


def pendant(x, y, z, r, dl, kind='globe'):
    c = (x, y, z); tag(cyl(x, y, z, .006, H - .1 - z, seg=6), 'dark', DROP, dl, c)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=r); s = obj(bm, 'g', True); s.matrix_basis = Matrix.Translation((x, y, z)); tag(s, 'lamp', DROP, dl, c)


def fitout():
    f = lambda x: .5 + x / 48  # 0.25..0.75 along the floor, west to east
    # --- 0.00-0.22 partitions: they rise from their chalk lines
    # meeting room, east by the windows (x 6.4..12, y 1.4..7): oak frame, glass added in the browser
    for y in [1.4 + i * 1.4 for i in range(5)]: tag(box(6.4, min(y, 6.93), 0, .07, .07, 2.7), 'dark', RISE, .02 + y * .008)
    for x in [6.4 + i * 1.4 for i in range(1, 5)]: tag(box(min(x, 11.96), 1.4, 0, .07, .07, 2.7), 'dark', RISE, .05 + (x - 6) * .01)
    tag(box(6.4, 4.2, 2.7, .09, 5.6, .09), 'dark', RISE, .1); tag(box(9.2, 1.4, 2.7, 5.6, .09, .09), 'dark', RISE, .1)
    # slatted oak screen between lounge and desks
    for i in range(38): tag(box(-4.5, 2.3 + i * .122, 0, .13, .038, 2.95, r=.004, seg=1), 'oak', RISE, .06 + i * .0028)
    # kitchen block on the lift side, and the library wall at the east end of the walk
    tag(box(-11.55, 4.2, 0, .8, 4.8, 2.7), 'white', RISE, .08)
    for k in range(4): tag(box(11.8, -3.6 + 0, .5 + k * .62, .36, 5.2, .04), 'oak', RISE, .12 + k * .01)
    for k in range(6): tag(box(11.8, -6.2 + k * 1.04, 0, .38, .04, 2.75), 'oak', RISE, .1 + k * .008)
    for k in range(4):
        for i in range(17):
            if random.random() < .72: h = random.uniform(.2, .42); tag(box(11.8, -6.05 + i * .305 + random.uniform(-.03, .03), .54 + k * .62, .24, random.uniform(.05, .2), h), random.choice(['white', 'fabA', 'fabB', 'white', 'stone', 'oak']), DROP, .8 + random.random() * .08)
    # --- 0.22-0.42 services
    for y, r, z in ((.6, .24, 2.98), (5.4, .17, 3.1)):
        for i in range(8): tag(cyl(-10.2 + i * 2.9, y, z, r, 2.86, seg=28, axis='X'), 'steel', DROP, .22 + i * .015); tag(cyl(-8.75 + i * 2.9, y, z, r + .025, .06, seg=28, axis='X'), 'steel', DROP, .23 + i * .015)
    for i in range(6): tag(cyl(-9 + i * 3.6, -.75, 2.98, .12, 2.3, seg=20, axis='Y'), 'steel', DROP, .31 + i * .01); tag(cyl(-9 + i * 3.6, -1.95, 2.74, .2, .24, r2=.13, seg=24), 'steel', DROP, .33 + i * .01)
    for y in (-3.1, 2.2):
        tag(join([box(0, y + s * .15, 3.12, 23, .015, .07) for s in (-1, 1)] + [box(-11.3 + i * .55, y, 3.12, .03, .3, .012) for i in range(42)]), 'dark', DROP, .3)
        for q in (-.07, -.02, .04, .09): tag(cyl(0, y + q, 3.16, .018, 22.8, seg=8, axis='X'), 'fabB' if q < 0 else 'white', DROP, .34)
    # --- 0.42-0.55 ceilings and lights
    for i in range(30): tag(box(-8.4, 1.45 + i * .18, 2.78, 6.2, .045, .16), 'oak', DROP, .42 + i * .003)
    for i in range(22): tag(box(-2.6 + i * .4, 4.4, 2.86, .03, 4, .22), 'white', DROP, .43 + i * .004)
    for y in (3.05, 5.35): tag(box(1.4, y, 2.58, 6.6, .07, .05), 'lamp', DROP, .5)
    for i in range(7): tag(box(-10 + i * 3.3, -4.1, 3.02, 2.0, .06, .05), 'lamp', DROP, .47 + i * .008)
    tag(box(9.2, 4.2, 2.5, 3.2, .09, .06), 'lamp', DROP, .52); tag(join([cyl(x, 4.2, 2.55, .006, 1, seg=6) for x in (7.9, 10.5)]), 'dark', DROP, .52)
    # --- 0.56-0.70 floors: boards laid in a wave, carpet, rug
    bw, r = .22, 0
    y = .62
    while y < 6.95:
        x = -11.1 - (r % 3) * .6
        while x < -4.62:
            a, b = max(x, -11.14), min(x + 1.8, -4.62)
            if b - a > .05: tag(box((a + b) / 2, y, 0, b - a - .004, bw - .004, .02), 'oak', LAY, .56 + ((a + 11) * .008 + (y - .6) * .009))
            x += 1.8
        y += bw; r += 1
    for i in range(11):
        for j in range(5): tag(box(-3.9 + .45 + i * .92, 2.35 + j * .94, 0, .915, .935, .012), 'carpet', LAY, .6 + (i + j) * .006)
    tag(cyl(-8.2, 3.9, .021, 1.75, .016, seg=64), 'rug', GROW, .69)
    # --- 0.70-1.00 furniture
    sofa(-8.2, 5.65, 0, 2.7, 'fabA', .72); sofa(-10.2, 3.7, math.pi / 2, 1.75, 'fabA', .74, (1, 1))
    for x, y, a in ((-6.5, 3.2, -2.1), (-7.5, 2.3, -2.75)): sofa(x, y, a, .78, 'fabB', .76)
    tag(cyl(-8.3, 3.95, .036, .52, .3, seg=48), 'oak', DROP, .78); tag(cyl(-7.7, 3.35, .036, .3, .42, seg=40), 'stone', DROP, .79)
    tag(join([box(-8.45, 4.0, .336, .3, .22, .03, rz=.3), box(-8.44, 4.01, .366, .26, .19, .025, rz=.1)]), 'white', DROP, .83); tag(cyl(-8.1, 3.8, .336, .04, .08, seg=16), 'fabB', DROP, .84)
    # floor lamp: arc
    tag(join([cyl(-10.55, 5.9, 0, .17, .03, seg=32), cyl(-10.55, 5.9, 0, .012, 1.75, seg=10)]), 'dark', RISE, .8); pend = cyl(-10.55, 5.9, 1.52, .2, .28, r2=.13, seg=32); tag(pend, 'lamp', RISE, .8, (-10.55, 5.9, 0))
    # desks: three benches of four
    for bi, x in enumerate((-2.1, 1.0, 4.1)):
        dl = .73 + bi * .025
        for y in (3.35, 5.05):
            tag(box(x, y, .72, 2.6, 1.45, .03, r=.006, seg=1), 'oak', DROP, dl); tag(join([box(x + s * 1.24, y, 0, .04, 1.3, .04) for s in (-1, 1)] + [box(x + s * 1.24, y + t * .6, 0, .04, .04, .72) for s in (-1, 1) for t in (-1, 1)]), 'dark', DROP, dl)
            tag(box(x, y, .76, 2.5, .03, .32, r=.01), 'fabB', DROP, dl + .01)
            for sx in (-.64, .64):
                for t in (-1, 1):
                    tag(box(x + sx, y + t * .2, .96, .6, .018, .35, r=.005, seg=1), 'screen', DROP, dl + .03); tag(join([cyl(x + sx, y + t * .19, .75, .012, .24, seg=8), cyl(x + sx, y + t * .22, .75, .09, .01, seg=20)]), 'dark', DROP, dl + .03)
                    tag(box(x + sx, y + t * .5, .75, .4, .13, .012), 'white', DROP, dl + .04)
                    task_chair(x + sx + random.uniform(-.08, .08), y + t * (.95 + random.random() * .12), (0 if t > 0 else math.pi) + random.uniform(-.4, .4), 'fabB', dl + .04)
    # meeting table
    tag(box(9.2, 4.2, .72, 3.6, 1.25, .045, r=.02, seg=2), 'oak', DROP, .78); tag(join([box(9.2 + s * 1.1, 4.2, 0, .09, .7, .72) for s in (-1, 1)]), 'dark', DROP, .78)
    for i in range(4):
        for t in (-1, 1): shell_chair(7.85 + i * .9, 4.2 + t * .98, (0 if t > 0 else math.pi) + random.uniform(-.2, .2), 'fabA', .81 + i * .01, 'dark')
    tag(box(11.93, 4.2, 1.0, .05, 2.1, 1.2, r=.01), 'screen', DROP, .84)
    # island bar with stools and pendants
    tag(box(.6, -.55, 0, 4.6, .85, 1.02), 'stone', RISE, .72); tag(box(.6, -.55, 1.02, 4.9, 1.05, .05, r=.008, seg=1), 'oak', DROP, .76)
    for i in range(5):
        x = -1.2 + i * .9; c = (x, -1.4, .4); tag(cyl(x, -1.4, .7, .18, .055, seg=28), 'fabA', DROP, .82 + i * .008, c); tag(join([cyl(x, -1.4, 0, .19, .02, seg=28), cyl(x, -1.4, 0, .02, .7, seg=12), cyl(x, -1.4, .28, .14, .015, seg=24)]), 'dark', DROP, .82 + i * .008, c)
    for i in range(4): pendant(-1.0 + i * 1.07, -.55, 1.95, .15, .84 + i * .008)
    for i in range(3): tag(cyl(2.1 + i * .16, -.4 + (i % 2) * .1, 1.07, .04, .1, seg=16), ('white', 'fabB', 'white')[i], DROP, .9)
    # bench along the walk
    for x in (-6.6, 6.6): tag(box(x, -2.4, .4, 2.2, .5, .06, r=.015), 'oak', DROP, .86); tag(join([box(x + s * .9, -2.4, 0, .06, .42, .4) for s in (-1, 1)]), 'dark', DROP, .86)
    # planting
    for i, (x, y, h) in enumerate(((-11.2, 6.35, 0) , (-5.2, 6.4, 1.9), (-5.15, 1.25, 1.35), (-3.7, 6.5, 1.5), (5.75, 6.35, 1.9), (5.8, 1.6, 1.4), (11.5, 6.5, 1.7), (11.4, .2, 2.1), (-9.6, -.4, 1.7), (3.7, -.55, .95), (-4.4, -1.7, 1.2))):
        if h: plant(x, y, h, .87 + i * .009, z=1.07 if h < 1 else 0, pot=.13 if h < 1 else .15 + h * .07)


# ------------------------------------------------------------------ people: smooth clay figures, the way a model maker would
def person(x, y, rz, pose, dl, sc=1.0):
    mb = bpy.data.metaballs.new('p'); mb.resolution = .035; mb.threshold = .35; o = bpy.data.objects.new('p', mb); bpy.context.collection.objects.link(o)
    def limb(pts, rs):
        for (a, b), (ra, rb) in zip(zip(pts, pts[1:]), zip(rs, rs[1:])):
            a, b = Vector(a), Vector(b); n = max(2, int((b - a).length / .035))
            for i in range(n + 1): t = i / n; e = mb.elements.new(); e.co = a.lerp(b, t); e.radius = (ra + (rb - ra) * t) * 1.75
    if pose == 'sit': hip = .5; kn = ((-.09, -.42, .5), (.09, -.42, .5)); ft = ((-.1, -.44, .06), (.1, -.4, .06)); lean = .0
    elif pose == 'walk': hip = .92; kn = ((-.08, -.2, .5), (.08, .06, .47)); ft = ((-.08, -.3, .06), (.08, .36, .13)); lean = -.03
    else: hip = .92; kn = ((-.09, -.02, .48), (.1, .0, .48)); ft = ((-.1, 0, .05), (.12, .03, .05)); lean = 0
    ch = hip + .42; sh = hip + .52
    limb([(0, 0, hip + .02), (0, lean * .5, hip + .2), (0, lean, ch)], [.125, .115, .135]); limb([(-.12, lean, ch + .04), (.12, lean, ch + .04)], [.085, .085])
    limb([(0, lean, ch + .1), (0, lean - .01, sh + .1)], [.05, .048]); limb([(0, lean - .02, sh + .17), (0, lean - .025, sh + .26)], [.082, .088])
    for i, s in enumerate((-1, 1)):
        limb([(s * .085, 0, hip), kn[i], ft[i]], [.088, .062, .042]); f = Vector(ft[i]); limb([f, f + Vector((0, -.13, -.02))], [.042, .035])
    arm = dict(sit=(((-.24, -.08, ch - .22), (-.13, -.34, ch - .2)), ((.24, -.08, ch - .22), (.14, -.34, ch - .2))), walk=(((-.22, .12, ch - .22), (-.2, .02, ch - .42)), ((.22, -.1, ch - .22), (.2, -.28, ch - .32))), stand=(((-.23, .02, ch - .24), (-.2, -.06, ch - .48)), ((.23, -.02, ch - .24), (.06, -.26, ch - .1))))[pose]
    for s, (el, ha) in zip((-1, 1), arm): limb([(s * .18, lean, ch + .05), el, ha], [.052, .042, .034])
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    n = bpy.data.objects.new('person', me); bpy.context.collection.objects.link(n)
    for p in me.polygons: p.use_smooth = True
    n.matrix_basis = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(sc, 4); tag(n, 'clay', GROW, dl, (x, y, .8), PPL)


def people():
    P = [(-8.7, 5.45, .1, 'sit'), (-7.6, 5.45, -.3, 'sit'), (-6.6, 3.25, -2.1, 'sit'), (-2.74, 4.3, 0, 'sit'), (1.64, 2.4, math.pi, 'sit'), (.36, 5.98, 0, 'sit'), (4.74, 4.28, 0, 'sit'), (3.46, 2.42, math.pi, 'sit'), (8.75, 3.22, math.pi, 'sit'), (9.65, 5.18, 0, 'sit'), (10.55, 3.22, math.pi, 'sit'),
         (11.2, 4.9, 1.2, 'stand'), (2.6, .35, .3, 'stand'), (1.7, .4, -.4, 'stand'), (-9.9, -3.4, 1.9, 'walk'), (6.9, -5.4, 0, 'stand'), (7.6, -5.2, -.3, 'stand'), (-2.3, -5.1, -1.6, 'walk'), (-5.9, .1, 2.2, 'walk')]
    for i, (x, y, r, p) in enumerate(P): person(x, y, r, p, i / len(P) * .8, random.uniform(.96, 1.05))


def material(i, img=None):
    m = bpy.data.materials.new(f'm{i}'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*ALB[i], 1); b.inputs['Roughness'].default_value = {4: .4, 5: .35, 9: .25, 0: .5, 13: .5}.get(i, .85); b.inputs['Metallic'].default_value = 1 if i == 5 else 0
    if i == 8: b.inputs['Emission Color'].default_value = (1, .72, .42, 1); b.inputs['Emission Strength'].default_value = 0; m['lamp'] = 1
    return m


def build(ppl=True):
    reset(); shell(); fitout(); (people() if ppl else None); ms = {i: material(i) for i in ALB}
    for o in SHELL + FIT + PPL: o.data.materials.clear(); o.data.materials.append(ms[o['mat']])
    print('pieces', len(SHELL), len(FIT), len(PPL), 'tris', *[sum(len(p.vertices) - 2 for o in g for p in o.data.polygons) for g in (SHELL, FIT, PPL)]); return ms


def light(state):
    """state: 'dawn' (empty), 'open' (day, still empty), 'day', 'night'"""
    bare = state in ('dawn', 'open'); state = 'day' if state == 'open' else state
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    col, st = {'dawn': ((.55, .66, .95), 1.5), 'day': ((.80, .88, 1), 5.0), 'night': ((.09, .15, .38), .35)}[state]
    bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = st
    if state != 'night':
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 9 if state == 'dawn' else 11; l.color = (1, .62, .36) if state == 'dawn' else (1, .9, .76); l.angle = .012 if state == 'dawn' else .02
        o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o)
        d = Vector((-.62, -1, -.33)) if state == 'dawn' else Vector((.34, -1, -.56)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if state == 'day':  # what a photographer would bring: soft fill down the deep side of the floor
        for x, y, sx, sy, pw in ((-7, -4, 9, 5, 330), (2, -4, 9, 5, 330), (9, -3.5, 5, 6, 200), (0, 3.5, 20, 5, 330)):
            l = bpy.data.lights.new('fill', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = sx, sy; l.energy = pw; l.color = (1, .95, .88); o = bpy.data.objects.new('fill', l); o.location = (x, y, 2.45); bpy.context.collection.objects.link(o)
        l = bpy.data.lights.new('up', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = 22, 11; l.energy = 420; l.color = (1, .96, .9); o = bpy.data.objects.new('up', l); o.location = (0, -.5, 1.9); o.rotation_euler = (math.pi, 0, 0); bpy.context.collection.objects.link(o)
    for m in bpy.data.materials:
        if m.get('lamp'): next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = {'night': 26, 'day': 7}.get(state, 0)
    for o in FIT + PPL: o.hide_render = bare

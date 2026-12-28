"""The ride, modelled in code. Two halves: A is Bengaluru by day, B is the highway and Hyderabad from dusk to night.
Every piece carries a colour and a kind: 0 matte, 1 window, 2 lamp, 3 gloss, 4 wet road or water."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh; from mathutils import Vector, Matrix
random.seed(11); OBJ = {'A': [], 'B': []}; cur = 'A'; EM = {}
LEN = 352.0; STEP = .5
def heading(s): return .42 * math.sin(s / 34) + .20 * math.sin(s / 15 + 1)
C = [(0., 0.)]
for i in range(int(LEN / STEP) + 80): h = heading(i * STEP); C.append((C[-1][0] - math.sin(h) * STEP, C[-1][1] + math.cos(h) * STEP))
def T(x, y, z=0, rz=0, rx=0, ry=0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Y')
def fr(s): k = max(0, min(len(C) - 2, s / STEP)); i = int(k); f = k - i; return T(C[i][0] + (C[i + 1][0] - C[i][0]) * f, C[i][1] + (C[i + 1][1] - C[i][1]) * f, 0, heading(s))
def lin(h): h = h.lstrip('#'); return [(lambda x: x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]
def add(bm, col, kind=0, mx=None, smooth=True, em=0):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); (me.transform(mx) if mx else None)
    if mx and mx.determinant() < 0: me.flip_normals()
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); o['col'] = col; o['kind'] = kind; o['em'] = em; OBJ[cur].append(o); return o
def box(col, x, y, z, w, d, h, r=.05, P=None, rz=0, rx=0, ry=0, k=0, seg=2, em=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, .49 * min(w, d, h)), segments=seg, profile=.5, affect='EDGES')
    m = T(x, y, z + h / 2, rz, rx, ry); return add(bm, col, k, P @ m if P else m, bool(r), em)
def flat(col, x, y, z, w, h, P, k=0, em=0, axis='y'):  # a single quad facing -Y (or up)
    bm = bmesh.new(); v = [bm.verts.new(q) for q in (((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)) if axis == 'y' else ((-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)))]; bm.faces.new(v); return add(bm, col, k, P @ T(x, y, z), False, em)
def cyl(col, x, y, z, r, h, r2=None, seg=20, axis='Z', P=None, k=0, em=0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); R = {'Z': (0, 0), 'X': (0, math.pi / 2), 'Y': (math.pi / 2, 0)}[axis]; m = T(x, y, z + (h / 2 if axis == 'Z' else 0), 0, *R); o = add(bm, col, k, P @ m if P else m, True, em)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) < 6
    return o
def ball(col, x, y, z, r, s=(1, 1, 1), P=None, sub=2, k=0, em=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); m = Matrix.Translation((x, y, z)) @ Matrix.Diagonal((*s, 1)); return add(bm, col, k, P @ m if P else m, True, em)
def tube(col, pts, r, P=None, k=0, em=0, n=8, sm=6):
    pts = [Vector(p) for p in pts]; Q = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for t in [j / sm for j in range(sm)]: Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(pts[-1]); bm = bmesh.new(); R = []; up = Vector((.13, .21, 1)).normalized()
    for i, q in enumerate(Q):
        t = (Q[min(len(Q) - 1, i + 1)] - Q[max(0, i - 1)]).normalized(); u = t.cross(up); u = u.normalized() if u.length > .01 else Vector((1, 0, 0)); v = u.cross(t); R.append([bm.verts.new(q + (u * math.cos(a) + v * math.sin(a)) * r) for a in [math.tau * j / n for j in range(n)]])
    for a, b in zip(R, R[1:]):
        for j in range(n): bm.faces.new((a[j], b[j], b[(j + 1) % n], a[(j + 1) % n]))
    bm.faces.new(R[0]); bm.faces.new(R[-1][::-1]); return add(bm, col, k, P, True, em)
FONT = None
def text(col, body, x, y, z, size, P, k=0, em=0, ext=.05):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.extrude = ext; cu.align_x = 'CENTER'; cu.resolution_u = 3; cu.font = FONT or cu.font; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); return add(bm, col, k, P @ T(x, y, z, 0, math.pi / 2), False, em)

CREAM, WHITE, DARK, WOOD, INK = '#FBEBD3', '#FFFAF0', '#2C2A38', '#C48A55', '#1F1B2E'; LEAF = ['#4E8F5B', '#6BA85C', '#3B7A5E']; MG = ['#FF9A1F', '#FFC93C', '#E8412F']; LAMP = '#FFE7B8'
PAL = {'A': ['#F2B8A0', '#F6D77A', '#8FCBB4', '#E88E6E', '#A9C8E8', '#F4E3CC', '#D9728A', '#7FB08E'], 'B': ['#E3B98A', '#D98F5C', '#EBD6B0', '#B7C9A8', '#C97B63', '#8FA7C9', '#F0C878', '#D8A7A0']}
def strip(col, s0, s1, l0, l1, z, k=0, st=2.0, h=0):
    n = max(1, int((s1 - s0) / st)); bm = bmesh.new(); R = []
    for i in range(n + 1): F = fr(s0 + (s1 - s0) * i / n); R.append((bm.verts.new(F @ Vector((l0, 0, z))), bm.verts.new(F @ Vector((l1, 0, z)))))
    for a, b in zip(R, R[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
    if h:
        for side in (0, 1):
            L = [bm.verts.new(r[side].co - Vector((0, 0, h))) for r in R]
            for i in range(n): f = (R[i][side], R[i + 1][side], L[i + 1], L[i]); bm.faces.new(f if side == 0 else f[::-1])
    return add(bm, col, k, None, False)
def ground(s0, s1, pave=True):
    strip('#4F4D5C', s0, s1, -4.6, 4.6, .02, 4)
    for a in range(int(s0 / 5), int(s1 / 5)): strip('#FFF6E4', a * 5 + 1, a * 5 + 3, -.09, .09, .032, 0, 2)
    if pave:
        for sd in (-1, 1): a, b = sorted((sd * 4.6, sd * 7.6)); strip('#EBD9C3', s0, s1, a, b, .17, 0, 2, .2)
def zebra(s): F = fr(s); [flat('#FFF6E4', -3.9 + i * 1.12, 0, .034, .62, 2.4, F, axis='z') for i in range(8)]
def tree(s, l, k=1, bloom=None):
    P = fr(s) @ T(l, 0, .1, random.random() * 6); cyl('#7A5644', 0, 0, 0, .16 * k, 2.5 * k, r2=.1 * k, seg=8, P=P); c = bloom or LEAF
    for i in range(6): a = i * 1.05 + random.random(); r = (.35 + .75 * random.random()) * k; ball(random.choice(c), math.cos(a) * r, math.sin(a) * r, (2.9 + random.random() * 1.2) * k, (.8 + random.random() * .5) * k, (1, 1, .82), P=P)
def bush(P, x, y, z=0, k=1, n=4): [ball(LEAF[i % 3], x + random.uniform(-.4, .4) * k, y + random.uniform(-.3, .3) * k, z + (.3 + .22 * i) * k, (.42 - .03 * i) * k, P=P) for i in range(n)]
def lamp(s, sd): P = fr(s) @ T(sd * 5.1, 0, .1); cyl(DARK, 0, 0, 0, .06, 4.6, seg=8, P=P); box(DARK, -sd * .6, 0, 4.55, 1.3, .1, .08, 0, P=P); box(LAMP, -sd * 1.05, 0, 4.44, .5, .2, .1, .03, P=P, k=2, em=9)
def garland(s, z=6.2, w=8.2): F = fr(s); [ball(MG[i % 3], -w + 2 * w * i / 26, 0, z - 1.4 * math.sin(math.pi * i / 26), .16, P=F, sub=1) for i in range(27)]
def fill(s, sd, w, d, h, c, gap=0, shop=True, arch=False):
    """an ordinary building: only the sides you can see get windows"""
    P = fr(s) @ T(sd * (7.7 + gap + d / 2), 0, 0, -sd * math.pi / 2); box(c, 0, 0, 0, w, d, h, .16, P=P); box(WHITE, 0, 0, h - .05, w + .25, d + .25, .26, .08, P=P); n = max(2, int(w / 1.8)); fl = int((h - 3.3) / 2.6); fy = -d / 2 - .01
    for f in range(fl):
        z = 3.6 + f * 2.6
        for i in range(n):
            x = -w / 2 + (i + .5) * w / n; on = random.random() < .62; box(WHITE, x, fy, z - .1, 1.15, .14, 1.6, 0, P=P); flat('#A9D3E6', x, fy - .085, z, .92, 1.4, P, 1, 3.2 if on else 0)
            if arch: cyl(WHITE, x, fy, z + 1.5, .575, .14, seg=16, axis='Y', P=P)
            elif random.random() < .22: box(WHITE, x, fy - .45, z - .22, 1.5, .9, .1, .03, P=P); box(random.choice(PAL[cur]), x, fy - .86, z - .15, 1.5, .07, .6, .03, P=P)
        for sg in (-1, 1):
            for i in range(max(1, int(d / 2.4))): bm = None; flat('#A9D3E6', 0, 0, 0, .95, 1.4, P @ T(sg * (w / 2 + .02), -d / 2 + 1.3 + i * 2.3, z, sg * math.pi / 2), 1, 3.0 if random.random() < .5 else 0)
    if shop:
        k = max(1, int(w / 3.2))
        for i in range(k):
            x = -w / 2 + (i + .5) * w / k; c2 = random.choice(PAL[cur]); box(random.choice(['#3A4A63', '#6A4A3E', '#35594E']), x, fy, .2, w / k - .5, .14, 2.2, .03, P=P, k=1, em=1.6 if random.random() < .6 else 0); box(c2, x, fy - .55, 2.55, w / k - .25, 1.25, .1, .03, P=P, rx=.24)
    cyl(DARK, w * .25, d * .1, h + .5, .55, 1.0, seg=16, P=P); [cyl('#8A8796', w * .25 + a * .4, d * .1 + b * .4, h + .1, .04, .5, seg=5, P=P) for a in (-1, 1) for b in (-1, 1)]
def stall(s, sd, c): P = fr(s) @ T(sd * 6.7, 0, .17, -sd * math.pi / 2); box(c, 0, 0, 0, 2.0, 1.0, .95, .05, P=P); box('#E8412F', 0, -.15, 2.2, 2.7, 1.8, .1, .04, P=P, rx=.12); [cyl('#D8DBE2', a * .85, .3, .9, .03, 1.35, seg=6, P=P) for a in (-1, 1)]; [ball(random.choice(['#F58A1F', '#E8412F', '#7CB342']), -.75 + .25 * (i % 7), -.2 + .24 * (i // 7), 1.05, .12, sub=1, P=P) for i in range(14)]; ball(LAMP, 0, -.3, 2.05, .1, P=P, sub=1, k=2, em=14)

# ---------------------------------------------------------------- the open offices
W, D, H = 13.0, 7.0, 4.7
def office(s, sd, wall, fl1, fl2, sign, sc):
    P = fr(s) @ T(sd * (7.8 + D / 2), 0, .17, -sd * math.pi / 2)
    box(CREAM, 0, D / 2, 0, W, .3, H * 2 + .4, .06, P=P); [box(CREAM, a * W / 2, 0, 0, .34, D, H * 2 + .4, .07, P=P) for a in (-1, 1)]; [box(CREAM, 0, 0, z, W + .4, D + .3, .32, .08, P=P) for z in (-.02, H, H * 2 + .2)]
    [flat(c, 0, D / 2 - .17, z, W - .4, H - .35, P) for c, z in ((wall[0], .32), (wall[1], H + .34))]; [flat(c, 0, 0, z, W - .34, D - .3, P, axis='z') for c, z in ((fl1, .31), (fl2, H + .33))]
    text(sc, sign, 0, -D / 2 - .05, H * 2 + .75, 1.5, P, 2, 2.2, .1); return P
def sofa(P, x, y, z, w, c, rz=0): Q = P @ T(x, y, z, rz); box(c, 0, 0, .08, w, 1.0, .42, .12, P=Q, seg=3); box(c, 0, .42, .4, w, .28, .55, .12, P=Q, seg=3); [box(c, a * (w / 2 + .02), 0, .08, .24, 1.0, .62, .1, P=Q, seg=3) for a in (-1, 1)]
def desk(P, x, y, z, w=2.6, c=WOOD): box(c, x, y, z + .74, w, 1.1, .08, .03, P=P); [box(DARK, x + a * (w / 2 - .12), y, z, .08, .8, .76, 0, P=P) for a in (-1, 1)]; [box(DARK, x + a, y + .15, z + .95, .75, .06, .46, .02, P=P) for a in ([-.65, .65] if w > 2 else [0])]
def globe(P, x, y, z, r=.26, drop=1.2): cyl(DARK, x, y, z, .012, drop, seg=5, P=P); ball(LAMP, x, y, z, r, P=P, k=2, em=11)
def pot(P, x, y, z, k=1): cyl(WHITE, x, y, z, .24 * k, .46 * k, r2=.32 * k, seg=14, P=P); bush(P, x, y, z + .35 * k, k)
def archw(c, P, x, y, z, w, h, t=.1, k=0): box(c, x, y, z, w, t, h - w / 2, 0, P=P, k=k); cyl(c, x, y, z + h - w / 2, w / 2, t, seg=24, axis='Y', P=P, k=k)

def linkedin(s, sd):
    P = office(s, sd, ('#EBC9B0', '#E9D8C4'), '#D8C7B4', '#C99A72', 'LinkedIn', '#2B5FC4'); z = .32; u = H + .34; pat = ['#8E2F3A', '#D98A5B', '#4A3040', '#C24A3A']
    for i in range(9): x = -5.2 + i * 1.3; box(pat[i % 4], x, -1.5, 4.0, 1.24, .08, .72, .02, P=P); cyl(pat[i % 4], x, -1.5, 4.02, .62, .08, seg=20, axis='Y', P=P); [cyl(pat[(i + 1 + q) % 4], x + (q - 1) * .32, -1.55, 4.1, .1, .04, seg=8, axis='Y', P=P) for q in range(3)]
    for i in range(3): x = -4.6 + i * 2.1; archw('#2B4E96', P, x, 3.25, z, 1.8, 3.1); box('#E0A02A', x, 2.75, z, 1.6, .7, .5, .1, P=P, seg=3)
    cyl('#B5644A', -1.8, -.3, z, 2.3, .03, seg=40, P=P); [box('#A8422A', -2.9 + (i % 3) * 1.12, .3 - (i // 3) * 1.12, z + .03, 1.08, 1.08, .46, .14, P=P, seg=3) for i in (0, 1, 2, 3, 5)]; [box('#A8422A', -2.9 + i * 1.12, .72, z + .42, 1.08, .28, .5, .11, P=P, seg=3) for i in range(3)]
    [cyl(WOOD, 2.2 + i * .28, 2.9, z, .035, 3.6, seg=6, P=P) for i in range(13)]; box('#34455E', 3.8, .6, z, 3.4, .8, 1.05, .06, P=P); box(WHITE, 3.8, .6, z + 1.05, 3.6, 1.0, .08, .03, P=P); [globe(P, -4.8 + i * 1.55, -.2 + .8 * (i % 2), 3.1 + .3 * (i % 3)) for i in range(7)]
    [desk(P, -4.2 + i * 3.1, .3, u) for i in range(3)]; pot(P, 5.4, 2.3, u, 1.5); pot(P, 5.5, -2, z, 1.3); [globe(P, -4.2 + i * 3.1, -.6, u + 2.9, .22) for i in range(3)]; [cyl(c, 4.4, 3.3 - .03 * i, u + 2.4, r, .05, seg=28, axis='Y', P=P) for i, (c, r) in enumerate((('#8E2F3A', 1.2), ('#F0C878', .85), ('#2B4E96', .5)))]; return P
def playground(s, sd):
    P = office(s, sd, ('#2E5440', '#423C5C'), '#3A3A40', '#4B5147', '7-Eleven', '#E8412F'); z = .32; u = H + .34
    tube('#E03A2B', [(4.6, .4, u + .5), (4.6, -2.6, u + .2), (4.9, -4.5, 3.6), (3.6, -5.4, 2.4), (2.4, -4.6, 1.5), (2.6, -3.4, .9), (3.9, -3.6, .62)], .5, P=P, n=14)
    for i in range(3): x = -.9 + i * 1.5; cyl('#D8DBE2', x, .2, 2.05, .02, 2.6, seg=5, P=P); tube('#F0A48A', [(x + .55 * math.cos(a), .2, 1.45 + .55 * math.sin(a)) for a in [math.tau * q / 12 for q in range(13)]], .1, P=P, n=8, sm=2)
    for i in range(5): y = 2.9 - i * .62; tube('#39FF88', [(-4.4 + 1.35 * math.cos(a), y, z + 1.0 + 1.9 * math.sin(a) * .95) for a in [math.pi * q / 10 for q in range(11)]], .05, P=P, k=2, em=5, n=6, sm=2)
    [bush(P, -2.2 + i * .75, 2.7, z, 1.3, 5) for i in range(7)]; cols = ['#E8412F', '#FFB21A', '#2E6FD8', '#39B36B', '#FFFAF0']
    [cyl(random.choice(cols), random.uniform(-5.6, 5.6), 3.3 - .003 * i, u + random.uniform(.6, 3.8), random.uniform(.25, .9), .03, seg=18, axis='Y', P=P) for i in range(26)]; [desk(P, -4.3 + i * 2.9, .6, u, c='#E3C08E') for i in range(3)]; [box('#FF8A2B', -4 + i * 2.7, -.9, u + 3.3, 2.0, .06, .06, 0, P=P, k=2, em=8) for i in range(4)]; box('#E8412F', -5.0, -1.8, z, 1.3, 1.3, .5, .2, P=P, seg=3); return P
def car(P, c='#D11F1F'):
    box(c, 0, 0, .34, 1.75, 4.3, .5, .16, P=P, k=3, seg=3); box(c, 0, .25, .78, 1.5, 2.1, .46, .2, P=P, k=3, seg=3); box('#22303C', 0, .25, .84, 1.53, 1.7, .3, .1, P=P, k=3); [cyl(DARK, a * .82, b, .34, .34, .24, seg=18, axis='X', P=P) for a in (-1, 1) for b in (-1.35, 1.35)]; [cyl('#D8DBE2', a * .95, b, .34, .17, .03, seg=12, axis='X', P=P) for a in (-1, 1) for b in (-1.35, 1.35)]; [ball(LAMP, a * .6, -2.14, .62, .13, P=P, k=2, em=10) for a in (-1, 1)]; box('#D8DBE2', 0, -2.16, .38, 1.6, .08, .12, .03, P=P, k=3)
def mustang(s, sd):
    P = office(s, sd, ('#2A211B', '#7E0F14'), '#6E655C', '#A8231F', '7-Eleven', '#FFFAF0'); z = .32; u = H + .34; car(P @ T(-2.2, -.9, z, .5))
    box(WHITE, -2, 3.1, z, 7.4, .3, 3.2, .04, P=P); [box(c, -2, 2.9, z + 2.9 + i * .24, 7.6, .3, .22, .02, P=P, k=2, em=2.4) for i, c in enumerate(('#1E9E5A', '#FFFAF0', '#E8412F', '#FF8A2B'))]; [flat('#BFE6EE', -4.8 + i * 1.85, 2.93, z + .3, 1.6, 2.2, P, 1, 2.6) for i in range(4)]
    for k, c in enumerate(('#FF2A1E', '#1FE07A', '#FF9A2B')): tube(c, [(-6.2 + t * 1.25, -1.6 + k * .4 + .9 * math.sin(t * .8 + k), 4.1 + .25 * math.sin(t * 1.1 + k)) for t in range(11)], .05, P=P, k=2, em=7, n=6, sm=4)
    [box('#1D2A44', 3.0 + i * 1.5, .8, z, .9, 1.7, .6, .12, P=P) for i in range(2)]; [box('#6FD3FF', 3.0 + i * 1.5, 2.2, z + 1.1, 1.3, .06, .8, .02, P=P, k=2, em=3) for i in range(2)]
    box('#4A120F', 0, .2, u + .74, 6.4, 1.5, .12, .05, P=P); [box(DARK, -2.6 + i * 1.3, .2 + b * 1.15, u, .6, .55, 1.0, .12, P=P) for i in range(5) for b in (-1, 1)]; tube('#FFF4E2', [(3.1 * math.cos(a), .2 + 1.2 * math.sin(a), u + 3.5) for a in [math.tau * q / 20 for q in range(21)]], .07, P=P, k=2, em=10, n=6, sm=2); [bush(P, -5 + i * 1.1, 3.0, u, .9) for i in range(10)]; return P
def iff(s, sd):
    P = office(s, sd, ('#F1ECE3', '#B9573F'), '#E0D9CE', '#CFA57C', 'IFF', '#6FB6FF'); z = .32; u = H + .34
    for i in range(12): box(WOOD, -1.2 + i * .42, .2, z + i * .37, .46, 1.7, .1, .02, P=P)
    for y in (-.62, 1.02): tube('#1E4FD0', [(-1.4, y, z + 1.0), (3.6, y, z + 5.3)], .055, P=P, n=6, sm=1); [cyl('#1E4FD0', -1.2 + i * .84, y, z + i * .74, .025, 1.05, seg=5, P=P) for i in range(6)]
    [ball(random.choice(LEAF), random.uniform(-6, -2.6), 3.0 + random.uniform(-.1, .2), random.uniform(z + .3, 4.2), random.uniform(.25, .5), P=P) for i in range(46)]
    for i in range(2): x = -4.9 + i * 2.3; box('#C23B33', x, -.4, z, .5, 1.6, 1.1, .1, P=P, seg=3); box('#C23B33', x + 1.5, -.4, z, .5, 1.6, 1.1, .1, P=P, seg=3); box(WHITE, x + .75, -.4, z + .7, .6, 1.4, .07, .02, P=P); tube('#26242C', [(x - .2, -1.3, z), (x - .2, -1.3, z + 2.2), (x + .75, -1.3, z + 2.9), (x + 1.7, -1.3, z + 2.2), (x + 1.7, -1.3, z)], .035, P=P, n=6)
    box('#1E4FD0', 5.2, .5, z, 1.2, 3.6, 1.05, .08, P=P); box(WOOD, 5.2, .5, z + 1.05, 1.4, 3.8, .08, .03, P=P); [globe(P, 5.0, -.8 + i * 1.2, 3.2) for i in range(3)]
    cyl('#C98B54', -2.6, .4, u + .7, 1.5, .1, seg=36, P=P); [box('#F08A3C', -2.6 + 2.15 * math.cos(a), .4 + 2.0 * math.sin(a), u, .75, .75, .85, .16, P=P, seg=3) for a in [math.tau * i / 7 for i in range(7)]]; archw('#F3EADF', P, 1.9, 3.28, u + .6, 3.6, 2.6, .05); pot(P, 5.6, 2.2, u, 1.8); pot(P, -5.7, 2.4, u, 1.7); tube(LAMP, [(-2.6 + 1.2 * math.cos(a), .4 + 1.2 * math.sin(a), u + 3.2) for a in [math.tau * q / 16 for q in range(17)]], .06, P=P, k=2, em=11, n=6, sm=2); return P
def tdcx(s, sd):
    P = office(s, sd, ('#B25F3A', '#8A5238'), '#CDBFA6', '#7E6A54', 'TDCX', '#FF9A2B'); z = .32; u = H + .34
    [box('#9A4E2F' if (r + c) % 3 else '#C77245', -6 + c * .62 + (r % 2) * .3, 3.28, z + r * .3, .58, .08, .26, 0, P=P) for r in range(14) for c in range(20)]
    F = ['#1FA7A0', '#F2B632', '#3E7F4F', '#E8623A', '#F6E4C8']; [cyl(F[i % 5], -3.7 + 1.25 * math.cos(i * 1.26) * (i > 0), 3.2 - .012 * i, 2.5 + 1.1 * math.sin(i * 1.26) * (i > 0), 1.0 if i == 0 else .62, .05, seg=22, axis='Y', P=P) for i in range(6)]; ball('#8C5A3C', -3.7, 3.1, 2.45, .62, (1, .18, 1.2), P=P); ball(INK, -3.7, 3.13, 2.85, .66, (1.05, .16, .7), P=P)
    [sofa(P, -4.6 + i * 2.6, .2, z, 1.9, '#D9A021') for i in range(2)]; [sofa(P, 2.6 + i * 2.3, 1.6, u, 1.8, '#D9A021') for i in range(2)]; [pot(P, 1.2 + i * 1.7, 2.6, z, 1.4) for i in range(3)]; [globe(P, -5 + i * 2, -1 + (i % 2), 3.4, .24) for i in range(6)]; [desk(P, -4.6 + i * 2.9, .2, u, c='#C9A06E') for i in range(2)]
    for i, c in enumerate(('#FF2F6D', '#FF9A2B', '#3AD6FF')): tube(c, [(3.0 + t * .5, 3.2, 1.9 + i * .5 + .16 * math.sin(t * 2.1 + i)) for t in range(6)], .045, P=P, k=2, em=8, n=6)
    for i in range(6): a = math.tau * i / 6; cyl(F[i % 5], 4.6 + .75 * math.cos(a), 3.25, u + 2.3 + .75 * math.sin(a), .4, .04, seg=16, axis='Y', P=P)
    return P

def auto_static(P, body='#1E9E5A'):
    box(body, 0, .35, .42, 1.5, 2.1, .62, .14, P=P, k=3); box(body, 0, -1.05, .5, 1.12, .95, .62, .24, P=P, k=3); box('#FFC21A', 0, .42, 1.86, 1.5, 2.15, .3, .12, P=P, k=3); box('#FFC21A', 0, 1.38, .95, 1.46, .14, 1.05, .05, P=P, k=3)
    [cyl(DARK, a * .68, .95, .3, .3, .2, seg=14, axis='X', P=P) for a in (-1, 1)]; cyl(DARK, 0, -1.28, .3, .3, .18, seg=14, axis='X', P=P)

def cityA():
    global cur; cur = 'A'; ground(-14, 176); G = '#CFC2A6'
    strip(G, -14, 176, -60, -7.6, -.02, st=4); strip(G, -14, 176, 7.6, 60, -.02, st=4)
    # home street
    for s, sd, w, d, h, c in ((-9, -1, 9, 8, 9, 0), (-9, 1, 9, 8, 11.5, 4), (3, -1, 10, 8, 11.5, 1), (4, 1, 9, 8, 8.6, 6), (15, -1, 10, 8, 8.6, 2), (15.5, 1, 10, 8, 14, 3), (27, -1, 10, 8, 14, 5)): fill(s, sd, w, d, h, PAL['A'][c])
    for s, sd in ((-2, 1), (9.4, -1), (9.8, 1), (21, -1), (21.5, 1)): tree(s, sd * 6.3, 1.1)
    [lamp(s, 1 if i % 2 else -1) for i, s in enumerate((6, 24, 33.5, 63, 74, 85, 117.5, 131, 155, 167))]; [garland(s) for s in (12.5, 24.5, 78, 122, 153.5)]; stall(1.5, 1, '#2E6FD8'); stall(24.5, 1, '#E8904A')
    # 1 LinkedIn by the lake
    linkedin(46, -1); strip('#5FB3C9', 33, 62, 11, 40, .0, 4, 3); strip('#8DB36B', 31, 64, 7.6, 11.5, .1, 0, 3, .2); [tree(s, l, k, ['#E98BB0', '#F2A9C4', '#D96C9A']) for s, l, k in ((31.5, 9.6, 1.1), (62.5, 10, 1.15), (35.8, -6.3, .9), (56.3, -6.3, .95))]; [box(WOOD, 0, 0, .55, 1.8, .5, .08, .03, P=fr(s) @ T(8.8, 0, 0, math.pi / 2)) for s in (40, 52)]; zebra(39)
    for s, sd, w, d, h, c in ((68, -1, 11, 9, 14, 7), (69.5, 1, 9, 9, 11.5, 0), (79, -1, 9, 9, 9, 6), (80, 1, 10, 9, 16.6, 4)): fill(s, sd, w, d, h, PAL['A'][c])
    [tree(s, sd * 6.4, 1.1) for s, sd in ((74.4, -1), (74.8, 1), (85.5, -1))]
    # 2 the first 7-Eleven, across from a park; the metro goes over
    playground(97, 1); strip('#8DB36B', 86, 110, -40, -7.6, .1, 0, 3, .2); [tree(s, l, k) for s, l, k in ((88, -10, 1.3), (106, -9.6, 1.35), (92, -16, 1.5), (103, -17, 1.4))]; zebra(88.5); [tree(s, 6.4, .95) for s in (88, 106)]
    F = fr(114); [cyl('#C9C4BC', a * 9.2, 0, 0, .9, 8.2, seg=18, P=F) for a in (-1, 1)]; box('#D9D4CB', 0, 0, 8.1, 60, 3.4, .8, .1, P=F); [box('#EDE8DF', 0, a * 1.6, 8.8, 60, .2, .7, .04, P=F) for a in (-1, 1)]; [box(c, -8.5 + i * 8.7, 0, 9.0, 8.4, 2.3, 2.3, .35, P=F, k=3, seg=3) for i, c in enumerate(('#6B3FA0',) * 3)]; [flat('#CFE8F5', -8.5 + i * 8.7 + q * 1.5, -1.17, 10.0, 1.1, .8, F, 1, 2) for i in range(3) for q in (-2, -1, 0, 1, 2)]
    for s, sd, w, d, h, c in ((122, 1, 10, 9, 14, 1), (121, -1, 10, 9, 11.5, 3), (131.8, 1, 8, 9, 9, 5)): fill(s, sd, w, d, h, PAL['A'][c])
    # 3 the second 7-Eleven, opposite a market
    mustang(143, -1); zebra(134.5); strip('#E3CDA4', 135, 155, 7.6, 34, .1, 0, 3, .2); [stall(136.5 + i * 3.1, 1, c) for i, c in enumerate(('#2E6FD8', '#E8904A', '#39B36B', '#D9728A', '#2E6FD8'))]; [fill(138 + i * 11, 1, 10, 7, 9 + i * 3, PAL['A'][i + 2], gap=16) for i in range(2)]
    for s, sd, w, d, h, c in ((157, -1, 10, 9, 11.5, 2), (160, 1, 10, 9, 14, 0), (168.5, -1, 9, 9, 8.6, 1), (171, 1, 8, 9, 9, 7)): fill(s, sd, w, d, h, PAL['A'][c])
    [tree(s, sd * 6.4, 1.05) for s, sd in ((126.5, 1), (127, -1), (152, -1), (163, -1), (165.4, 1))]
    # the back rows
    for i in range(30): s = -8 + i * 6.1; sd = 1 if i % 2 else -1; (fill(s, sd, 9, 7, random.choice((11.5, 14, 16.6, 19.2)), random.choice(PAL['A']), gap=13 + random.random() * 3, shop=False) if not (30 < s < 64 and sd > 0) and not (84 < s < 111 and sd < 0) and not (133 < s < 156 and sd > 0) else None)
    for s, l in ((2.6, -3.3), (70, 3.2), (128, -3.2), (150, 3.3)): auto_static(fr(s) @ T(l, 0, 0, 0 if l > 0 else math.pi))

def boulder(P, x, y, r): c = random.choice(['#B98F70', '#A87E62', '#C9A183']); ball(c, x, y, r * .5, r, (1, random.uniform(.7, 1.1), random.uniform(.6, .85)), P=P, sub=2)
def cityB():
    global cur; cur = 'B'; ground(176, 219, False); ground(219, LEN); g = '#C98F5E'; strip(g, 176, 222, -110, -4.6, .0, st=4); strip(g, 176, 222, 4.6, 110, .0, st=4); strip('#B99C78', 222, LEN + 12, -60, -7.6, -.02, st=4); strip('#B99C78', 222, LEN + 12, 7.6, 60, -.02, st=4)
    for i in range(70): s = random.uniform(178, 220); l = random.choice((-1, 1)) * (7 + 46 * random.random() ** 1.6); P = fr(s); r = random.uniform(.5, 2.6) * (1 + abs(l) / 40); boulder(P, l, 0, r); (boulder(P @ T(l, 0, r * .8), r * .1, 0, r * .62) if random.random() < .35 else None)
    P = fr(186) @ T(5.7, 0, 0, 0); box(WHITE, 0, 0, 0, .7, .35, .9, .06, P=P); cyl('#FFC21A', 0, 0, .9, .35, .35, seg=20, axis='Y', P=P)
    P = fr(207) @ T(0, 0, 0); [cyl('#8A8796', a * 6.0, 0, 0, .12, 6.6, seg=10, P=P) for a in (-1, 1)]; box('#0B6B43', 0, 0, 5.2, 11.4, .16, 2.3, .06, P=P)
    [tree(s, l, k, ['#7E9A4C', '#94A858']) for s, l, k in ((180, 8, 1), (194, -9, 1.2), (203, 10, 1.1), (214, -8, 1))]; [cyl('#7A5644', l, 0, 0, .09, 5.4, seg=6, P=fr(s)) for s, l in ((183, -6.6), (197, -6.6), (211, -6.6))]
    A = PAL['B']
    for s, sd, w, d, h, c in ((225, -1, 9, 9, 11.5, 0), (226, 1, 9, 9, 9, 2), (252, -1, 10, 9, 9, 3), (253, 1, 10, 9, 14, 6)): fill(s, sd, w, d, h, A[c], arch=True)
    iff(239, 1); strip('#9DB36B', 230, 249, -36, -7.6, .1, 0, 3, .2); [tree(s, l, k) for s, l, k in ((232, -10, 1.3), (247, -9.6, 1.2), (239, -17, 1.6))]; zebra(231.5)
    # the gate with four towers
    F = fr(264); st = '#EBD6B0'
    for a in (-1, 1):
        for b in (-1, 1):
            P = F @ T(a * 7.0, b * 3.6); cyl(st, 0, 0, 0, 1.15, 14.5, r2=.92, seg=20, P=P); [cyl('#F6E8CC', 0, 0, z, 1.5, .35, seg=20, P=P) for z in (6.4, 9.4, 12.4)]; ball(st, 0, 0, 15.1, 1.0, (1, 1, 1.15), P=P); cyl('#FFC93C', 0, 0, 16.1, .08, 1.0, r2=.02, seg=6, P=P); [ball(LAMP, 1.55 * math.cos(q * 1.05), 1.55 * math.sin(q * 1.05), z + .45, .09, P=P, sub=1, k=2, em=12) for q in range(6) for z in (6.4, 9.4)]
    for b in (-1, 1):
        for i in range(41): t = -5.9 + i * .295; ah = 5.9 * (1 - (abs(t) / 5.95) ** 2.3) ** .55 if abs(t) < 5.9 else 0; box(st, t, b * 3.6, ah + .1, .3, .7, max(.4, 8.6 - ah), 0, P=F)
    box(st, 0, 0, 8.4, 14, 7.6, .5, .08, P=F); [box('#F6E8CC', -5.6 + i * 1.4, b * 3.75, 9.0, .9, .3, 1.5, .1, P=F) for i in range(9) for b in (-1, 1)]; box(st, 0, 0, 10.4, 13, 7, .35, .08, P=F)
    tdcx(287, -1); g1 = '#7FA35C'; strip('#D8C39A', 277, 297, 7.6, 30, .1, 0, 3, .2)
    P = fr(287) @ T(18, 0, .12); [box(g1, a * 4.2, b * 4.2, 0, 6.6, 6.6, .1, .03, P=P) for a in (-1, 1) for b in (-1, 1)]; [box('#4FA9C4', 0, 0, .02, w, d, .1, 0, P=P, k=4) for w, d in ((1.0, 16), (16, 1.0))]; cyl('#F6E8CC', 0, 0, 0, 1.6, .4, seg=24, P=P); cyl('#4FA9C4', 0, 0, .3, 1.35, .14, seg=24, P=P, k=4); [ball(LAMP, a * 4.2, b * 7.6, .5, .18, P=P, k=2, em=10) for a in (-1, 1) for b in (-1, 1)]; [bush(P, a * 6.6, b * 6.6, .1, 1.6) for a in (-1, 1) for b in (-1, 1)]; zebra(278.5)
    for s, sd, w, d, h, c in ((274, -1, 7, 9, 9, 1), (275.5, 1, 0, 0, 0, 0), (301, -1, 10, 9, 14, 7), (303.5, 1, 11, 9, 11.5, 4), (312, -1, 10, 9, 9, 2), (315.5, 1, 11, 9, 14, 5)):
        if w: fill(s, sd, w, d, h, A[c], arch=True)
    [garland(s) for s in (256.5, 273, 298, 309)]; [lamp(s, 1 if i % 2 else -1) for i, s in enumerate((224, 229, 250.5, 258, 271.5, 276.5, 298, 307, 320.5, 341))]; [stall(s, sd, c) for s, sd, c in ((256, -1, '#2E6FD8'), (270.5, 1, '#39B36B'), (299, 1, '#E8904A'), (308, -1, '#D9728A'))]; [tree(s, sd * 6.4, 1.05) for s, sd in ((257.6, 1), (296, -1), (309.6, 1), (319.5, -1))]
    # your plot
    P = fr(331) @ T(7.8 + 5.5, 0, .17, -math.pi / 2); box('#C9A27A', 0, 0, -.1, 15, 11, .14, .03, P=P); [cyl(WOOD, x, y, 0, .06, 1.0, seg=6, P=P) for x in [-7.5 + i * 1.5 for i in range(11)] for y in (5.5,)]; [box('#FFC21A', -6.75 + i * 1.5, 5.5, .62, 1.5, .05, .12, 0, P=P) for i in range(10)]
    [tube('#FFFAF0', p, .035, P=P, n=5, sm=1) for p in ([(-5.5, -3.5, .07), (5.5, -3.5, .07), (5.5, 3.2, .07), (-5.5, 3.2, .07), (-5.5, -3.5, .07)], [(-1, -3.5, .07), (-1, 3.2, .07)], [(-1, 0, .07), (5.5, 0, .07)])]
    [cyl(WOOD, a * 2.6, 2.2, 0, .1, 4.6, seg=8, P=P) for a in (-1, 1)]; box('#FFFAF0', 0, 2.1, 2.0, 6.6, .14, 2.7, .06, P=P); text(INK, 'your office here', 0, 2.02, 3.0, .78, P, ext=.02); [ball(MG[i % 3], -7.4 + i * .62, -5.2, 3.6 - 1.0 * math.sin(math.pi * (i % 12) / 12), .13, P=P, sub=1, k=2, em=5) for i in range(25)]; [cyl(WOOD, a, -5.2, 0, .06, 3.7, seg=6, P=P) for a in (-7.4, 0, 7.4)]; cyl(DARK, -5.6, 1.5, 0, .07, 4.8, seg=8, P=P); box(DARK, -5.0, 1.2, 4.75, 1.3, .1, .08, 0, P=P, rz=-.3); box(LAMP, -4.5, 1.05, 4.62, .6, .26, .12, .03, P=P, k=2, em=30); box('#E8412F', 3.9, -1.2, .05, 1.0, .7, .5, .06, P=P); [box('#C77245', 4.4 + (i % 3) * .35, 1.0 + (i % 2) * .02, .05 + (i // 3) * .2, .32, .16, .18, 0, P=P) for i in range(9)]
    for s, sd, w, d, h, c in ((323.5, -1, 11, 9, 11.5, 0), (335, -1, 11, 9, 14, 3), (346.5, -1, 11, 9, 9, 6), (346, 1, 10, 9, 14, 1)): fill(s, sd, w, d, h, A[c], arch=True)
    for i in range(22): s = 224 + i * 6; sd = 1 if i % 2 else -1; (fill(s, sd, 9, 7, random.choice((9, 11.5, 14, 16.6)), random.choice(A), gap=13 + random.random() * 4, shop=False) if not (228 < s < 251 and sd < 0) and not (275 < s < 299 and sd > 0) else None)
    F = fr(LEN + 6); box(A[4], 0, 4, 0, 18, 9, 14, .2, P=F); [auto_static(fr(s) @ T(l, 0, 0, 0 if l > 0 else math.pi)) for s, l in ((229, -3.3), (302, 3.3))]

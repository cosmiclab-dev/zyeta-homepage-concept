"""People, a dog, a cow and a pigeon, each one mesh with ten moving bones.

Every vertex knows its bone, a second bone with a weight (for skirts and knees), and a colour slot, so one
mesh can be many people. Joints go to assets/people.json.   Usage: python people.py OUT
"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import kit as K
from kit import CLOTH, SKIN, HAIR, METAL, LEATHER, PLASTIC, RUBBER

HERE = os.path.dirname(os.path.abspath(__file__))
FIX, TOP, LOW, SKN, HR, ACC = range(6)                  # colour slots
PEL, HEAD, UAL, LAL, UAR, LAR, THL, SHL, THR, SHR = range(10)
TAG = []                                                # (object, bone, slot, second bone, weight function)
JOINTS = {}


def tag(o, bone, slot=FIX, bone2=None, w=None):
    TAG.append((o, bone, slot, bone2 if bone2 is not None else bone, w))
    return o


def loft(rings, mat, n=12, cap=True, power=1.0, col='#FFFFFF'):
    """rings: (x, y, z, half width, half depth). power below 1 squares the section off."""
    if LOD[0]:
        n = min(n, 7)
        rings = [r for i, r in enumerate(rings) if i % 2 == 0 or i == len(rings) - 1]
    bm = bmesh.new()
    R = []
    for x, y, z, a, b in rings:
        r = []
        for i in range(n):
            t = math.tau * i / n
            c, s = math.cos(t), math.sin(t)
            r.append(bm.verts.new((x + a * math.copysign(abs(c) ** power, c), y + b * math.copysign(abs(s) ** power, s), z)))
        R.append(r)
    for p, q in zip(R, R[1:]):
        for i in range(n):
            bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    if cap:
        bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
    return K.obj(bm, col, mat, angle=75)


def limb(pts, mat, n=9, col='#FFFFFF'):
    """a tapering limb through (x, y, z, radius) points, with round ends"""
    P = [Vector(p[:3]) for p in pts]
    r = [p[3] for p in pts]
    a, b = (P[1] - P[0]).normalized(), (P[-1] - P[-2]).normalized()
    if LOD[0] and CUR in ('man', 'woman'):
        return K.tube(col, P, r, 5, 1, mat, angle=180)
    P = [P[0] - a * r[0] * .8, P[0] - a * r[0] * .4] + P + [P[-1] + b * r[-1] * .4, P[-1] + b * r[-1] * .8]
    r = [r[0] * .45, r[0] * .85] + r + [r[-1] * .85, r[-1] * .45]
    n = HQ(n, max(5, n - 3))
    return K.tube(col, P, r, n, 1, mat, angle=180)


def face(z, y, s=1., smile=1.):
    """eyes, brows, nose, mouth, ears"""
    if LOD[0]:
        return
    for a in (-1, 1):
        tag(K.ball('#F5EFE6', a * .034 * s, y - .083 * s, z + .012 * s, .0145 * s, (1.1, .6, .85), 1, SKIN), HEAD)
        tag(K.ball('#1A1210', a * .033 * s, y - .0905 * s, z + .011 * s, .0082 * s, (1, .6, 1.1), 1, PLASTIC), HEAD)
        tag(K.tube('#1D1512', [(a * .018 * s, y - .094 * s, z + .038 * s), (a * .036 * s, y - .091 * s, z + .044 * s), (a * .054 * s, y - .080 * s, z + .036 * s)], .0042 * s, 5, 2, HAIR), HEAD)
        tag(K.ball('#FFFFFF', a * .093 * s, y + .010 * s, z - .004 * s, .024 * s, (.45, .8, 1.25), 1, SKIN), HEAD, SKN)
    tag(K.ball('#FFFFFF', 0, y - .101 * s, z - .014 * s, .0165 * s, (.95, 1.1, 1.0), 2, SKIN), HEAD, SKN)
    tag(K.tube('#FFFFFF', [(0, y - .090 * s, z + .022 * s), (0, y - .104 * s, z - .010 * s)], [.007 * s, .012 * s], 6, 1, SKIN), HEAD, SKN)
    tag(K.tube('#7A3B32', [(-.026 * s, y - .084 * s, z - .044 * s + .006 * smile * s), (0, y - .094 * s, z - .051 * s), (.026 * s, y - .084 * s, z - .044 * s + .006 * smile * s)], .0042 * s, 5, 3, SKIN), HEAD)


def head(z, y, s=1.):
    """z: height of the eyes"""
    tag(loft([(0, y + .012, z - .150 * s, .042 * s, .045 * s), (0, y + .010, z - .100 * s, .044 * s, .050 * s)], SKIN), HEAD, SKN)          # neck
    r = [(-.098, -.030, .030, .034), (-.086, -.022, .052, .058), (-.060, -.012, .070, .078), (-.030, -.004, .081, .088), (.005, .002, .088, .093), (.040, .006, .090, .096), (.075, .010, .080, .088), (.100, .012, .056, .064), (.114, .013, .022, .026)]
    tag(loft([(0, y + b * s, z + a * s, c * s, d * s) for a, b, c, d in r], SKIN, HQ(18, 12)), HEAD, SKN)


def hair_short(z, y, s=1.):
    r = [(-.030, .040, .080, .060), (.0, .034, .0935, .072), (.040, .022, .0965, .088), (.062, .012, .0945, .099), (.090, .010, .076, .088), (.115, .012, .050, .060), (.128, .013, .014, .018)]
    tag(loft([(0, y + b * s, z + a * s, c * s, d * s) for a, b, c, d in r], HAIR, HQ(18, 12)), HEAD, HR)


def hair_long(z, y, s=1., bun=False):
    r = [(-.045, .046, .082, .056), (.0, .036, .0955, .074), (.045, .018, .0985, .096), (.068, .010, .0955, .104), (.095, .010, .077, .090), (.118, .012, .050, .060), (.130, .013, .014, .018)]
    tag(loft([(0, y + b * s, z + a * s, c * s, d * s) for a, b, c, d in r], HAIR, HQ(18, 12)), HEAD, HR)
    if bun:
        tag(K.ball('#FFFFFF', 0, y + .125 * s, z + .020 * s, .052 * s, (1.05, .85, 1), 2, HAIR), HEAD, HR)
        for i in range(9):
            a = math.tau * i / 9
            tag(K.ball('#FFFDF4', .046 * s * math.cos(a), y + .128 * s, z + .020 * s + .046 * s * math.sin(a), .012 * s, sub=1, mat=K.LEAF), HEAD)
    else:                                                # a plait
        for i in range(6):
            tag(K.ball('#FFFFFF', .008 * (-1) ** i, y + .108 * s + .006 * math.sin(i), z - .03 * s - i * .052 * s, .032 * s * (1 - i * .06), (1, .8, 1.15), 1, HAIR), HEAD if i < 3 else PEL, HR)


def arms(sh, el, wr, r=1., sleeve=.55, x=.182, y=.0):
    """sh, el, wr: shoulder, elbow and wrist heights"""
    for a, u, l in ((-1, UAL, LAL), (1, UAR, LAR)):
        S, E, W = Vector((a * x, y, sh)), Vector((a * (x + .040), y + .010, el)), Vector((a * (x + .048), y - .015, wr))
        M = S.lerp(E, sleeve) if sleeve < 1 else E
        if sleeve < 1:
            tag(limb([(*S.lerp(E, .3), .038 * r), (*E, .033 * r)], SKIN), u, SKN)
        tag(limb([(*S, .056 * r), (*S.lerp(M, .5), .052 * r), (*M, .048 * r)], CLOTH, 11), u, TOP)
        if sleeve >= 1.5:
            tag(limb([(*E, .044 * r), (*E.lerp(W, .85), .038 * r)], CLOTH, 10), l, TOP)
        tag(limb([(*E, .034 * r), (*E.lerp(W, .4), .033 * r), (*W, .024 * r)], SKIN), l, SKN)
        tag(K.ball('#FFFFFF', W.x, W.y - .004, W.z - .052, .036 * r, (.55, .95, 1.45), HQ(2, 1), SKIN), l, SKN)
        if not LOD[0]:
            tag(limb([(W.x - a * .010, W.y - .028, W.z - .030, .011 * r), (W.x - a * .014, W.y - .046, W.z - .062, .009 * r)], SKIN, 6), l, SKN)
    JOINTS[CUR].update({UAL: [PEL, -x, y, sh], LAL: [UAL, -(x + .040), y + .010, el], UAR: [PEL, x, y, sh], LAR: [UAR, x + .040, y + .010, el]})


def legs(hip, knee, ankle, r=1., mat=CLOTH, slot=LOW, x=.082, sandals=False):
    for a, t, s in ((-1, THL, SHL), (1, THR, SHR)):
        X = a * x
        tag(limb([(X, 0, hip, .088 * r), (X, -.004, (hip + knee) / 2, .074 * r), (X, -.006, knee, .058 * r)], mat, 11), t, slot)
        tag(limb([(X, -.004, knee, .058 * r), (X, .010, knee * .62 + ankle * .38, .056 * r), (X, .006, ankle, .050 * r)], mat, 11), s, slot)
        if sandals:
            tag(K.box('#4A2F22', X, -.040, .0, .078, .225, .018, .008, LEATHER), s)
            tag(K.ball('#FFFFFF', X, -.045, .038, .040, (.85, 2.2, .62), HQ(2, 1), SKIN), s, SKN)
            tag(K.box('#4A2F22', X, -.075, .044, .076, .030, .018, .006, LEATHER), s)
        else:
            tag(K.box('#F0EAE0', X, -.036, .0, .088, .255, .026, .010, RUBBER), s)
            tag(K.prism('#FFFFFF', K.rounded([(.088, .02), (.088, .098), (.02, .104), (-.075, .066), (-.158, .052), (-.158, .02)], .03, 3), .082, .022, LEATHER, K.T(X, 0, 0)), s, ACC)
        JOINTS[CUR].update({t: [PEL, X, 0, hip], s: [t, X, -.006, knee]})


CUR = None
LOD = [False]          # the same people again, simpler, for when they are far away
HQ = lambda a, b: a if CUR in ('ajji', 'cow', 'dog') else max(1 if a < 4 else 5, int(b * .55)) if LOD[0] else b      # the crowd is drawn many times, so its rings are coarser


def start(name, hip, neck):
    global CUR
    CUR = name
    JOINTS[name] = {PEL: [-1, 0, 0, hip], HEAD: [PEL, 0, .01, neck]}


def finish():
    """bones go into uv: (second bone, weight); the colour slot rides in the material attribute"""
    meta = []
    for o, b, slot, b2, w in TAG:
        me = o.data
        o['extra'] = 0.
        K.PER_VERTEX[o.name] = [((b + .5) / 16, (slot + .5) / 8)] * len(me.vertices)
        q = me.attributes.new('w2', 'FLOAT_VECTOR', 'POINT')
        v = []
        for p in me.vertices:
            v += [(b2 + .5) / 16, float(w(p.co)) if w else 0., 0.]
        q.data.foreach_set('vector', v)
    TAG.clear()
    o = K.take(CUR)
    me = o.data
    K.vertex_ao(o, 22, .35)
    uv = me.uv_layers.new(name='B')
    q = me.attributes['w2'].data
    for l in me.loops:
        v = q[l.vertex_index].vector
        uv.uv[l.index].vector = (v[0], 1 - v[1])                    # glTF flips v; this undoes it
    me.attributes.remove(me.attributes['w2'])
    return o


def man():
    start('man', .93, 1.44)
    tag(loft([(0, .0, .86, .135, .098), (0, .0, .93, .140, .102), (0, -.002, 1.05, .142, .104), (0, -.004, 1.18, .158, .110), (0, -.002, 1.30, .172, .108), (0, .004, 1.38, .160, .092), (0, .010, 1.43, .105, .070), (0, .012, 1.455, .058, .056)], CLOTH, HQ(18, 13)), PEL, TOP)
    tag(loft([(0, 0, .84, .128, .094), (0, 0, .90, .132, .098)], CLOTH, 16), PEL, LOW)
    for a in (-1, 1):                                    # open collar
        tag(K.prism('#FFFFFF', [(0, 0), (a * .062, .028), (a * .050, -.018), (a * .016, -.048)], .008, axis='Y', mx=K.T(0, -.052, 1.452, rx=-.55), mat=CLOTH), PEL, TOP)
    for i in range(0 if LOD[0] else 4):
        tag(K.ball('#F4EEE2', 0, -.105 + .004 * i * i / 2, 1.33 - i * .085, .007, sub=1), PEL)
    head(1.60, .0)
    hair_short(1.60, .0)
    face(1.60, .0)
    arms(1.375, 1.09, .845)
    legs(.88, .485, .115)
    return finish()


def woman():
    """kurta and leggings"""
    start('woman', .90, 1.38)
    sway = lambda c: max(0., min(.55, (.88 - c.z) * 1.7))
    for a, t in ((-1, THL), (1, THR)):                   # the skirt of the kurta follows each thigh a little
        bm = bmesh.new()
        R = []
        for z, w, d in ((.90, .148, .108), (.80, .160, .118), (.68, .168, .126), (.56, .176, .134)):
            R.append([bm.verts.new((a * w * math.sin(math.pi * i / 10), -d * math.cos(math.pi * i / 10), z)) for i in range(11)])
        for p, q in zip(R, R[1:]):
            for i in range(10):
                bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
        o = K.obj(bm, '#FFFFFF', CLOTH, angle=80)
        tag(o, PEL, TOP, t, sway)
    tag(loft([(0, 0, .88, .148, .108), (0, 0, .98, .132, .098), (0, -.004, 1.08, .126, .096), (0, -.012, 1.20, .142, .112), (0, -.004, 1.29, .148, .098), (0, .004, 1.345, .128, .078), (0, .010, 1.385, .076, .060), (0, .012, 1.40, .050, .052)], CLOTH, HQ(18, 13)), PEL, TOP)
    # a dupatta over one shoulder
    rows = []
    for i in range(12):
        t = i / 11
        p = Vector((-.110 + .015 * math.sin(t * 6), -.118 + .02 * t, .84 + .56 * t)) if t < .92 else Vector((-.105, -.05, 1.405))
        rows.append([p + Vector((x, -.012 * math.cos(x * 60), 0)) for x in (-.045, -.02, .005, .03)])
    rows += [[Vector((-.105 + x, .06, 1.375)) for x in (-.045, -.02, .005, .03)], [Vector((-.105 + x, .118, 1.20)) for x in (-.045, -.02, .005, .03)], [Vector((-.11 + x, .130, .80)) for x in (-.05, -.02, .01, .04)]]
    tag(K.grid('#FFFFFF', rows, CLOTH, solid=.006, angle=80), PEL, ACC)
    head(1.535, .0, .96)
    hair_long(1.535, .0, .96)
    face(1.535, .0, .96)
    tag(K.ball('#A3142A', 0, -.0905, 1.578, .0062, (1, .5, 1), 1), HEAD)
    arms(1.315, 1.045, .815, .86, 1.0, .160)
    legs(.85, .47, .105, .84, sandals=True)
    return finish()


def ajji():
    """a grandmother in a sari, with a steel tiffin"""
    start('ajji', .80, 1.22)
    sway = lambda c: max(0., min(.8, (.80 - c.z) * 1.5))
    for a, t in ((-1, THL), (1, THR)):
        bm = bmesh.new()
        R = []
        for k, (z, w, d) in enumerate(((.82, .168, .138), (.70, .178, .150), (.50, .176, .148), (.28, .182, .152), (.07, .196, .166))):
            R.append([bm.verts.new((a * (w + .006 * math.sin(i * 2.4) * k / 2) * math.sin(math.pi * i / 14), -(d + .008 * math.sin(i * 2.4) * k / 2) * math.cos(math.pi * i / 14), z)) for i in range(15)])
        for p, q in zip(R, R[1:]):
            for i in range(14):
                bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
        o = K.obj(bm, '#FFFFFF', CLOTH, angle=80)
        tag(o, PEL, LOW, t, sway)
        o = K.grid('#FFFFFF', [[Vector((a * w * math.sin(math.pi * i / 14), -d * math.cos(math.pi * i / 14), z)) for i in range(15)] for z, w, d in ((.115, .200, .170), (.066, .203, .173))], CLOTH, angle=80)
        tag(o, PEL, ACC, t, sway)
    tag(loft([(0, 0, .80, .168, .138), (0, -.004, .90, .160, .134), (0, -.010, 1.00, .158, .134), (0, -.012, 1.09, .160, .128), (0, .004, 1.16, .146, .104), (0, .012, 1.205, .100, .078), (0, .012, 1.235, .050, .054)], CLOTH, HQ(18, 13)), PEL, TOP)
    # the sari's fall, across the front and down the back
    rows = []
    for x, y, z in ((.150, -.105, .84), (.075, -.156, .92), (-.005, -.160, 1.02), (-.080, -.142, 1.12), (-.118, -.075, 1.205), (-.120, .02, 1.225), (-.118, .100, 1.16), (-.116, .150, .98), (-.112, .165, .74), (-.108, .172, .52)):
        d = Vector((.62, 0, .78)) if y < -.1 else Vector((1, 0, .1))
        rows.append([Vector((x, y - .004 * (j % 2), z)) + d * (j - 2) * .034 for j in range(5)])
    tag(K.grid('#FFFFFF', rows, CLOTH, solid=.007, angle=80), PEL, LOW)
    tag(K.tube('#FFFFFF', [r[4] for r in rows], .007, 5, 2, CLOTH), PEL, ACC)
    head(1.355, -.012, .94)
    hair_long(1.355, -.012, .94, True)
    face(1.355, -.012, .94)
    tag(K.ball('#A3142A', 0, -.1015, 1.395, .0078, (1, .5, 1), 1), HEAD)
    for a in (-1, 1):                                    # round spectacles
        q = [(a * .033 + .021 * math.cos(t), -.108, 1.366 + .020 * math.sin(t)) for t in [math.tau * i / 14 for i in range(14)]]
        tag(K.tube('#2A2420', q, .0026, 5, 1, METAL, closed=True), HEAD)
        tag(K.tube('#2A2420', [(a * .054, -.106, 1.368), (a * .088, -.02, 1.366)], .0024, 5, 1), HEAD)
        tag(K.ball('#E8B23A', a * .090, -.004, 1.322, .009, sub=1, mat=METAL), HEAD)
    tag(K.tube('#2A2420', [(-.012, -.108, 1.369), (.012, -.108, 1.369)], .0024, 5, 1), HEAD)
    arms(1.145, .895, .700, .92, .7, .172)
    for i in range(3):                                   # bangles
        for a, l in ((-1, LAL), (1, LAR)):
            tag(K.lathe(['#C8322A', '#E8B23A', '#2F7A45'][i], [(.029, -.004), (.034, 0), (.029, .004)], 14, METAL, mx=K.T(a * .220, -.012, .728 + i * .012)), l)
    legs(.76, .42, .09, .8, SKIN, SKN, .078, True)
    # tiffin carrier in the right hand
    for i in range(3):
        tag(K.lathe('#C4C8CA', [(0, 0), (.058, 0), (.062, .006), (.062, .060), (.065, .064), (0, .066)], 20, METAL, mx=K.T(.222, -.018, .365 + i * .068)), LAR)
    tag(K.tube('#C4C8CA', [(.158, -.018, .37), (.158, -.018, .60), (.190, -.018, .640), (.254, -.018, .640), (.286, -.018, .60), (.286, -.018, .37)], .006, 6, 2), LAR)
    return finish()


def loft_y(rings, mat, n=14, col='#FFFFFF'):
    """rings along the body: (y, z, half width, half height)"""
    if len(rings) > 4 and CUR != 'pigeon':                                   # round the outline between the rings given
        q = K.smooth_path([Vector((y, z, a)) for y, z, a, b in rings], 3)
        h = K.smooth_path([Vector((b, 0, 0)) for y, z, a, b in rings], 3)
        rings = [(p.x, p.y, max(.004, p.z), max(.004, k.x)) for p, k in zip(q, h)]
    bm = bmesh.new()
    R = [[bm.verts.new((a * math.cos(math.tau * i / n), y, z + b * math.sin(math.tau * i / n))) for i in range(n)] for y, z, a, b in rings]
    for p, q in zip(R, R[1:]):
        for i in range(n):
            bm.faces.new((p[i], q[i], q[(i + 1) % n], p[(i + 1) % n]))
    bm.faces.new(R[0]); bm.faces.new(R[-1][::-1])
    return K.obj(bm, col, mat, angle=180)


def four_legs(front, back, z, r, w, slot=TOP):
    """bones: 2,3 and 4,5 are the front legs, 6,7 and 8,9 the back ones"""
    for a, i in ((-1, 0), (1, 1)):
        for y, up, lo in ((front, UAL + 2 * i, LAL + 2 * i), (back, THL + 2 * i, SHL + 2 * i)):
            b = .10 * z if y == back else 0
            tag(limb([(a * w, y, z, r * 1.7), (a * w, y - b * .4, z * .55, r * 1.05)], SKIN, 8), up, slot)
            tag(limb([(a * w, y - b * .4, z * .55, r), (a * w, y + b * .5, z * .20, r * .72), (a * w, y, .03, r * .8)], SKIN, 8), lo, slot)
            tag(K.ball('#FFFFFF', a * w, y - r * .5, r * .55, r * 1.05, (.95, 1.4, .6), 1, SKIN), lo, ACC)
            JOINTS[CUR].update({up: [PEL, a * w, y, z], lo: [up, a * w, y - b * .4, z * .55]})


def dog():
    start('dog', .44, .56)
    tag(loft_y([(-.30, .50, .045, .055), (-.25, .49, .082, .105), (-.12, .47, .094, .118), (.05, .48, .080, .088), (.18, .49, .082, .086), (.27, .50, .055, .062), (.31, .51, .02, .03)], SKIN), PEL, TOP)
    tag(limb([(0, -.26, .53, .062), (0, -.35, .66, .050)], SKIN), PEL, TOP)
    tag(loft_y([(-.335, .70, .040, .045), (-.37, .705, .058, .060), (-.43, .70, .054, .054), (-.475, .685, .034, .034), (-.54, .675, .026, .024), (-.565, .675, .014, .014)], SKIN), HEAD, TOP)
    tag(K.ball('#14100E', 0, -.568, .684, .014, sub=1), HEAD)
    for a in (-1, 1):
        tag(K.ball('#14100E', a * .036, -.462, .716, .009, sub=1), HEAD)
        tag(K.prism('#FFFFFF', [(-.024, 0), (.026, 0), (a * .012, .075)], .012, .004, SKIN, K.T(a * .042, -.375, .745, ry=a * .5), axis='Y'), HEAD, ACC)
    JOINTS['dog'][HEAD] = [PEL, 0, -.33, .64]
    tag(limb([(0, .29, .53, .022), (0, .37, .62, .020), (0, .385, .68, .018), (0, .36, .73, .015), (0, .32, .765, .012), (0, .28, .77, .008)], SKIN, 7), PEL, ACC)
    four_legs(-.19, .20, .42, .026, .055)
    return finish()


def cow():
    start('cow', 1.05, 1.25)
    tag(loft_y([(-.80, 1.12, .12, .20), (-.66, 1.08, .24, .34), (-.40, 1.05, .30, .38), (0, 1.02, .34, .38), (.40, 1.06, .32, .34), (.70, 1.10, .26, .28), (.86, 1.12, .12, .16)], SKIN, 18), PEL, TOP)
    tag(K.ball('#FFFFFF', 0, -.52, 1.42, .17, (.8, 1.25, .8), 2, SKIN), PEL, TOP)                    # hump
    tag(limb([(0, -.72, 1.16, .19), (0, -.98, 1.34, .15)], SKIN, 12), PEL, TOP)
    tag(K.grid('#FFFFFF', [[Vector((s * .05 * (1 - t), -.70 - .22 * u, 1.05 + .16 * u - t * (.26 - .12 * u))) for t in (0, .5, 1)] for u in (0, .5, 1) for s in (1,)], SKIN, solid=.02), PEL, TOP)
    tag(loft_y([(-.93, 1.42, .10, .12), (-1.02, 1.42, .125, .135), (-1.14, 1.38, .110, .115), (-1.28, 1.30, .075, .080), (-1.39, 1.25, .078, .070), (-1.43, 1.245, .05, .045)], SKIN, 14), HEAD, TOP)
    tag(loft_y([(-1.36, 1.25, .082, .073), (-1.43, 1.24, .070, .058), (-1.45, 1.24, .03, .03)], SKIN, 14), HEAD, ACC)
    for a in (-1, 1):
        tag(K.ball('#120E0C', a * .108, -1.12, 1.425, .021, sub=2), HEAD)
        tag(limb([(a * .13, -1.0, 1.43, .032), (a * .24, -.98, 1.40, .040), (a * .30, -.97, 1.37, .018)], SKIN, 7), HEAD, ACC)
        tag(K.tube(['#D8552A', '#2E6FA8'][a > 0], [(a * .070, -1.02, 1.53), (a * .13, -1.02, 1.64), (a * .12, -1.06, 1.80)], [.030, .022, .008], 8, 4, HAIR), HEAD)
    JOINTS['cow'][HEAD] = [PEL, 0, -.92, 1.36]
    tag(limb([(0, .86, 1.18, .035), (0, .93, .95, .025), (0, .92, .62, .018)], SKIN, 7), PEL, TOP)
    tag(K.ball('#FFFFFF', 0, .92, .54, .045, (1, 1, 2), 1, HAIR), PEL, HR)
    for i in range(16):                                  # a marigold garland
        t = math.tau * i / 16
        tag(K.ball(['#F28A0F', '#F8B81C'][i % 2], .19 * math.cos(t), -.86 - .06 * math.sin(t), 1.22 + .205 * math.sin(t), .034, sub=1, mat=K.LEAF), PEL)
    four_legs(-.52, .60, .90, .062, .17)
    return finish()


def pigeon():
    start('pigeon', .12, .2)
    tag(loft_y([(-.10, .150, .020, .024), (-.075, .135, .042, .046), (-.02, .118, .055, .056), (.05, .112, .040, .038), (.10, .112, .022, .016), (.17, .112, .030, .006), (.19, .112, .026, .004)], SKIN, 10), PEL, TOP)
    tag(limb([(0, -.078, .150, .032), (0, -.092, .195, .024)], SKIN, 8), HEAD, ACC)
    tag(K.ball('#FFFFFF', 0, -.100, .218, .026, sub=1, mat=SKIN), HEAD, ACC)
    tag(K.prism('#D9A58C', [(-.125, .212), (-.150, .206), (-.125, .204)], .008), HEAD)
    for a, b in ((-1, UAL), (1, UAR)):
        tag(K.grid('#FFFFFF', [[Vector((a * (.045 + .20 * u), -.055 + .10 * v + .05 * u * (1 if v > .5 else .4), .142 + .008 * math.sin(v * 3))) for v in (0, .5, 1)] for u in (0, .35, .7, 1)], SKIN, solid=.004), b, LOW)
        tag(K.tube('#C8553C', [(a * .018, .0, .075), (a * .018, -.004, .004)], .004, 4, 1), THL if a < 0 else THR)
        JOINTS['pigeon'][b] = [PEL, a * .042, 0, .142]
        JOINTS['pigeon'][THL if a < 0 else THR] = [PEL, a * .018, 0, .08]
    JOINTS['pigeon'][HEAD] = [PEL, 0, -.07, .15]
    return finish()


if __name__ == '__main__':
    K.reset()
    O = [f() for f in (man, woman, ajji, dog, cow, pigeon)]
    LOD[0] = True
    for f in (man, woman):
        o = f()
        o.name = o.data.name = f.__name__ + '_far'
        O.append(o)
    K.export(f'{sys.argv[1]}/people.glb', O)
    g = {n: [[j.get(i, [0, 0, 0, 0])[0], *(round(v, 4) for v in (lambda p: (p[1], p[3], -p[2]))(j.get(i, [0, 0, 0, 0])))] for i in range(10)] for n, j in JOINTS.items()}
    json.dump(g, open(f'{HERE}/../assets/people.json', 'w'), separators=(',', ':'))

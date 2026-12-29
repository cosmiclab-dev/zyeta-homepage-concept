"""Two cars with four wheels: an SUV with the size and shape of a BMW X3 (2024 on), and a saloon with those of a Tesla Model S.

Sizes are the published ones. Shapes are drawn from the outline: side, plan and cross-section. No maker's badge is used:
the plates carry the owner's first name in plain letters.
Usage: python cars.py OUT x3|models        writes OUT/car_<name>.glb with the parts body and wheel
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Matrix, Vector
import kit as K
from kit import PAINT, RUBBER, METAL, GLASS, PLASTIC, LEATHER, LAMP
OUT, WHO = sys.argv[1], sys.argv[2]
FONT = os.path.join(OUT, 'baloo.ttf'); FONT = FONT if os.path.exists(FONT) else None
BODY, BLACK, DARK, CHROME, GLASSC, SEAT = '#12804A', '#121316', '#24262A', '#C9CDD0', '#1C2328', '#3A2C26'      # the body green is recoloured in the game

# every outline is a list of (distance from the front bumper, value), smoothed between the points. Metres
SPEC = {
    'x3': dict(L=4.755, W=1.920, H=1.660, base=2.865, front=.880, R=.370, wide=.245, name='AMIT', bow=.20, tail=.13, lean=.115,
               low=[(0, .34), (.10, .28), (.5, .265), (2, .265), (4.2, .28), (4.6, .36), (4.755, .44)],
               half=[(0, .72), (.10, .82), (.35, .905), (.9, .95), (1.6, .955), (3.2, .955), (4.0, .945), (4.5, .90), (4.755, .84)],
               belt=[(0, .97), (.07, 1.04), (.4, 1.085), (1.2, 1.125), (2.4, 1.150), (3.6, 1.185), (4.4, 1.215), (4.66, 1.20), (4.755, 1.15)],
               hood=[(0, .99), (.07, 1.075), (.4, 1.135), (1.26, 1.190)],
               cowl=1.26, head=1.98, tailtop=4.46, tailbase=4.67,
               roof=[(1.98, 1.600), (2.3, 1.648), (2.7, 1.660), (3.4, 1.658), (4.0, 1.640), (4.46, 1.612)], top=[(1.98, .675), (2.7, .705), (3.6, .700), (4.46, .665)],
               deck=[(4.67, 1.205), (4.71, 1.19), (4.755, 1.12)], a=(1.42, 2.12), pillars=[(2.60, .10), (3.52, .11)], side_end=(4.44, 4.30)),
    'models': dict(L=5.020, W=1.964, H=1.440, base=2.960, front=.945, R=.352, wide=.250, name='SHILPA', bow=.26, tail=.16, lean=.20,
                   low=[(0, .26), (.12, .18), (.6, .15), (2, .145), (4.3, .16), (4.8, .28), (5.02, .38)],
                   half=[(0, .60), (.10, .76), (.35, .885), (.9, .955), (1.6, .965), (3.0, .965), (4.0, .975), (4.6, .925), (5.02, .80)],
                   belt=[(0, .60), (.12, .68), (.5, .79), (.95, .87), (1.5, .915), (2.6, .945), (3.9, 1.005), (4.6, 1.01), (5.02, .97)],
                   hood=[(0, .61), (.12, .70), (.5, .82), (.95, .905), (1.46, .985)],
                   cowl=1.42, head=2.36, tailtop=3.62, tailbase=4.62,
                   roof=[(2.36, 1.375), (2.65, 1.425), (2.95, 1.440), (3.3, 1.415), (3.62, 1.355)], top=[(2.36, .60), (2.9, .625), (3.62, .575)],
                   deck=[(4.62, 1.055), (4.86, 1.075), (4.95, 1.06), (5.02, .97)], a=(1.62, 2.55), pillars=[(2.92, .07)], side_end=(4.10, 3.56)),
}
C = SPEC[WHO]; L, X3 = C['L'], WHO == 'x3'
MID = C['front'] + C['base'] / 2                       # the origin sits halfway between the axles, on the ground
Yb = lambda s: s - MID                                  # front towards -Y


def curve(pts, soft=.09):
    """a smooth line through the points"""
    s = np.linspace(-.6, 6, 1321); x, y = zip(*pts); v = np.interp(s, x, y); lo = v[0] + (s - x[0]) * (y[1] - y[0]) / (x[1] - x[0]); hi = v[-1] + (s - x[-1]) * (y[-1] - y[-2]) / (x[-1] - x[-2])
    v = np.where(s < x[0], lo, np.where(s > x[-1], hi, v)); n = max(1, int(soft / .005)); k = np.hanning(2 * n + 1); k /= k.sum(); v = np.convolve(np.pad(v, n, mode='edge'), k, 'valid')
    return lambda q: float(np.interp(q, s, v))


low, half, belt = curve(C['low'], .10), curve(C['half'], .12), curve(C['belt'], .16)
hood, roof, top, deck = curve(C['hood'], .12), curve(C['roof'], .22), curve(C['top'], .2), curve(C['deck'], .05)


def bow(s, x):
    """seen from above the nose and the tail are curved"""
    k = (abs(x) / (C['W'] / 2)) ** 2.4; f = max(0, 1 - s / 1.1) ** 1.5; b = max(0, 1 - (L - s) / .9) ** 1.5
    q = .05 if X3 else .075; return (C['bow'] * k + q) * f - (C['tail'] * k + q) * b


def P(s, x, z): return Vector((x, Yb(s) + bow(s, x), z))


# side of the body as fractions: (share of the half width, share of the way from the lower edge to the belt)
SIDE = [(.80, .0), (.93, .012), (.972, .06), (.982, .20), (.988, .40), (1.0, .60), (.998, .72), (.985, .82), (.968, .885), (.955, .94), (.930, .985), (.905, 1.0)] if X3 else \
       [(.78, .0), (.92, .015), (.965, .07), (.968, .22), (.980, .42), (.998, .62), (1.0, .72), (.990, .81), (.968, .89), (.940, .95), (.915, .985), (.890, 1.0)]


def flare(s, z):
    """the wings swell over the wheels"""
    o = 0
    for a in (C['front'], C['front'] + C['base']):
        d = math.hypot((s - a) / .62, (z - C['R']) / .62); o += .022 * max(0, 1 - d) ** .7 * (1.5 if s > 2.5 else 1)
    return o


def side(s, j):
    w, v = SIDE[j]; z = low(s) + (belt(s) - low(s)) * v; return half(s) * w + (flare(s, z) if 1 < j < 9 else 0), z


ST = sorted(set([0, .02, .05, .09, .14, .20, .28, .37, .48, .60, .72, .85, .98, 1.1, 1.22, 1.36, 1.5] + [round(1.6 + i * .12, 3) for i in range(int((L - 2.2) / .12))] + [L - .62, L - .5, L - .39, L - .29, L - .21, L - .14, L - .09, L - .05, L - .02, L]))


def shell():
    parts = []
    for g in (-1, 1):
        o = K.grid(BODY, [[P(s, g * side(s, j)[0], side(s, j)[1]) for j in range(len(SIDE))] for s in ST], PAINT, solid=.016, angle=34); parts.append(o)
    # nose and tail close the two sides
    n = 24
    for s, e in ((0, -1), (L, 1)):
        rows = []
        for j in range(len(SIDE)):
            w, z = side(s, j); push = math.sin(min(1, SIDE[j][1] * 1.02) * math.pi) * (.05 if X3 else .075); rows.append([P(s, w * (-1 + 2 * i / n), z) + Vector((0, e * push * (1 - abs(-1 + 2 * i / n) ** 3), 0)) for i in range(n + 1)])
        parts.append(K.grid(BODY, rows, PAINT, solid=.012, angle=34))
    # bonnet: from wing to wing, slightly domed
    W0 = SIDE[-1][0]; S = [s for s in ST if s <= C['cowl']] + [C['cowl'] + .06]
    def lid(s, u, crown): w = half(s) * W0; return P(s, w * u, belt(s) + (crown(s) - belt(s)) * (1 - abs(u) ** 2.6))
    K.grid(BODY, [[lid(s, -1 + i / 10, hood) for i in range(21)] for s in S], PAINT, angle=30)
    S = [s for s in ST if s >= C['tailbase']]; K.grid(BODY, [[lid(s, -1 + i / 10, deck) for i in range(21)] for s in [C['tailbase'] - .03] + S], PAINT, angle=30)
    # wheel arches cut through, with a dark well behind
    cuts = lambda: [K.cyl('#000000', g * .95, Yb(a), C['R'], C['R'] + .052, .9, n=44, axis='X', keep=False) for a in (C['front'], C['front'] + C['base']) for g in (-1, 1)]
    for o in parts[:2]: K.cut(o, *cuts())
    for a in (C['front'], C['front'] + C['base']):
        for g in (-1, 1):
            R = C['R'] + .056; pts = [(math.cos(t) * R, math.sin(t) * R) for t in np.linspace(-.28, math.pi + .28, 26)]
            K.grid('#0B0C0D', [[Vector((g * x, Yb(a) + y, C['R'] + z)) for y, z in pts] for x in (.50, .93)], PLASTIC, solid=.004)
            K.grid('#0B0C0D', [[Vector((g * .52, Yb(a) + y, C['R'] + z)) for y, z in pts], [Vector((g * .52, Yb(a), C['R'])) for _ in pts]], PLASTIC, solid=.004)
            # the lip of the arch
            rim = [];
            for t in np.linspace(.02 if X3 else .1, math.pi - (.02 if X3 else .1), 22):
                y, z = math.cos(t) * (R + .012), C['R'] + math.sin(t) * (R + .012); s = a + y; v = (z - low(s)) / (belt(s) - low(s)); w = float(np.interp(v, [q[1] for q in SIDE], [q[0] for q in SIDE])) * half(s) + flare(s, z); rim.append(P(s, g * (w + .001), z))
            K.tube(BLACK if X3 else BODY, rim, .030 if X3 else .009, 6, 1, PLASTIC if X3 else PAINT)


def on_side(g, s, z, out=.0):
    v = (z - low(s)) / (belt(s) - low(s)); w = float(np.interp(v, [q[1] for q in SIDE], [q[0] for q in SIDE])) * half(s) + flare(s, z); return P(s, g * (w + out), z)


def house():
    """glass and roof"""
    W0 = SIDE[-1][0]; r0, r1 = C['head'], C['tailtop']; base = lambda s: half(s) * W0 - .012
    n = 18; u = lambda i: -1 + 2 * i / n
    arc = lambda s, q, crown: P(s, top(s) * q, roof(s) - (1 - math.sqrt(max(0, 1 - (abs(q) * .985) ** 2.8))) * crown)
    RS = np.linspace(r0, r1, 16); K.grid(BODY if X3 else BLACK, [[arc(s, u(i), .07) for i in range(n + 1)] for s in RS], PAINT, solid=.012, angle=40)
    if X3: K.grid('#0E1013', [[arc(s, q, .07) + Vector((0, 0, .004)) for q in np.linspace(-.72, .72, 9)] for s in np.linspace(r0 + .10, r1 - .55, 9)], PAINT)      # glass roof
    # windscreen and rear window: straight glass between the body and the roof, bowed in plan
    def screen(s0, z0, w0, s1, col, out, belly, a=0., b=1.):
        rows = []
        for k in np.linspace(a, b, 8):
            row = []
            for i in range(n + 1):
                q = u(i); p0 = P(s0, w0 * q, z0(q)) + Vector((0, belly * abs(q) ** 2.2, 0)); p1 = arc(s1, q, .07); p = p0.lerp(p1, k); p.z += math.sin(k * math.pi) * .022; p.y += out * math.sin(k * math.pi) * .02; row.append(p)
            rows.append(row)
        return rows
    c = C['cowl']; wz = lambda q: belt(c) + (hood(c) - belt(c)) * (1 - abs(q) ** 2.6); front = screen(c, wz, base(c) - .02, r0, GLASSC, -1, .16)
    inner = lambda rows, m, lo, hi: [r[m:-m] for r in rows[lo:hi]]
    K.grid(GLASSC, front, GLASS, solid=.006); K.tube(BLACK, [r[0] for r in front], .026, 8, 1, PLASTIC); K.tube(BLACK, [r[-1] for r in front], .026, 8, 1, PLASTIC); K.tube(BLACK, front[0], .020, 6, 1, PLASTIC)
    t = C['tailbase']; tz = lambda q: belt(t) + (deck(t) - belt(t)) * (1 - abs(q) ** 2.6); back = screen(t, tz, base(t) - .03, r1, GLASSC, 1, -.12)
    K.grid(GLASSC, back, GLASS, solid=.006)
    # side: pillars and glass between the belt and the edge of the roof
    a0, a1 = C['a']; e0, e1 = C['side_end']
    for g in (-1, 1):
        line0 = lambda s: P(s, g * base(s), belt(s) + .004); line1 = lambda s: arc(s, g * 1.0, .07) + Vector((0, 0, -.004))
        N = 40; S0 = np.linspace(c + .02, t, N); S1 = np.linspace(r0, r1, N)
        def at(q, k):
            p = line0(np.interp(q, [0, 1], [c + .02, t])).lerp(line1(np.interp(q, [0, 1], [r0, r1])), k); p.x += g * math.sin(k * math.pi) * .022; return p
        ks = np.linspace(0, 1, 7); full = lambda q0, q1, m: [[at(q, k) for k in ks] for q in np.linspace(q0, q1, m)]
        qb = lambda s: (s - c - .02) / (t - c - .02)                       # a place along the belt as a share
        rear = qb(e0); glass0 = .055
        K.grid(BODY, full(0, glass0, 4), PAINT, solid=.010); K.grid(GLASSC, full(glass0, rear, 34), GLASS, solid=.006); K.grid(BODY if X3 else BODY, full(rear, 1, 10), PAINT, solid=.010, angle=50)
        for s, w in C['pillars']: q = qb(s); K.grid(BLACK, [[at(q + d, k) + Vector((g * .006, 0, 0)) for k in ks] for d in np.linspace(-w / 2 / (t - c), w / 2 / (t - c), 3)], PLASTIC, solid=.004)
        trim = BLACK if X3 else CHROME; K.tube(trim, [at(q, 0) + Vector((g * .006, 0, .004)) for q in np.linspace(glass0, rear, 26)], .008, 5, 1, METAL); K.tube(trim, [at(q, 1) + Vector((g * .004, 0, -.006)) for q in np.linspace(glass0, rear, 26)], .008, 5, 1, METAL); K.tube(trim, [at(rear, k) + Vector((g * .006, 0, 0)) for k in ks], .010, 5, 1, METAL)
        if X3: K.tube('#8E9296', [arc(s, g * .90, .07) + Vector((0, 0, .030 if .04 < i / 15 < .96 else .0)) for i, s in enumerate(np.linspace(r0 + .22, r1 - .10, 16))], .013, 6, 1, METAL)
        # door gaps, handles, mirror
        cutline = [2.0, 2.98, 3.72] if X3 else [1.94, 3.02, 3.86]
        for i, s in enumerate(cutline):
            zs = np.linspace(low(s) + .12, belt(s) - .01, 12); K.tube('#0A0B0C', [on_side(g, s - .55 * max(0, (z - .9)) * (i == 0) + (.18 * max(0, .62 - z) if i == 2 else 0), z, .0005) for z in zs], .0035, 4, 1, PLASTIC)
        K.tube('#0A0B0C', [on_side(g, s, low(s) + .13, .0005) for s in np.linspace(cutline[0], cutline[2] + .06, 20)], .0035, 4, 1, PLASTIC)
        for s in (cutline[1] - .20, cutline[2] - .16):
            p = on_side(g, s, belt(s) - .085, .004); K.box(BODY if X3 else CHROME, p.x, p.y, p.z, .014, .20, .022, .007, PAINT if X3 else METAL, seg=2)
        m = P(a0 + (.32 if X3 else .28), g * (base(a0) + .13), belt(a0) + .09); K.tube(BLACK, [m + Vector((-g * .15, .01, -.07)), m + Vector((-g * .05, 0, -.05))], .017, 6, 1); K.box(BODY, m.x, m.y, m.z - .055, .20, .13, .13, .045, PAINT, seg=4); K.box('#9FB0B8', m.x, m.y + .064, m.z - .038, .16, .006, .095, .002, METAL)
        # sill
        if X3:
            K.grid(BLACK, [[on_side(g, s, low(s) + z, o) for z, o in ((.0, .0), (.03, .012), (.17, .014), (.19, .0))] for s in np.linspace(C['front'] + .44, C['front'] + C['base'] - .44, 14)], PLASTIC)
        else: K.tube(BLACK, [on_side(g, s, low(s) + .035, .002) for s in np.linspace(C['front'] + .42, C['front'] + C['base'] - .42, 14)], .014, 6, 1, PLASTIC)


def nose(x, z, out=0., s=0.):
    """a place on the front (s = 0) or, with s = L, on the back"""
    e = -1 if s < 1 else 1; v = (z - low(s)) / (belt(s) - low(s)); w = float(np.interp(v, [q[1] for q in SIDE], [q[0] for q in SIDE])) * half(s); k = min(1, abs(x) / w); push = math.sin(min(1, max(0, v) * 1.02) * math.pi) * (.05 if X3 else .075)
    if abs(x) > w:       # past the corner: along the side
        d = abs(x) - w; q = s + (d if s < 1 else -d) * 1.0; p = on_side(math.copysign(1, x), q, z, out); return p + Vector((0, e * out * max(0, 1 - d / .05), 0))
    return P(s, x, z) + Vector((math.copysign(1, x) * out * max(0, 1 - (w - abs(x)) / .05), e * (push * (1 - k ** 3) + out), 0))


def panel(col, mat, xs, lo, hi, out, s=0., n=14, m=4, solid=.0, **k):
    """a piece laid on the front or the back: between two lines over x"""
    X = np.linspace(xs[0][0], xs[-1][0], n + 1) if not isinstance(xs[0], (int, float)) else np.linspace(xs[0], xs[1], n + 1)
    f = lambda pts, x: float(np.interp(x, [p[0] for p in pts], [p[1] for p in pts]))
    return K.grid(col, [[nose(x, f(lo, x) + (f(hi, x) - f(lo, x)) * j / m, out, s) for j in range(m + 1)] for x in X], mat, solid=solid, **k)


def mirror(fn):
    for g in (-1, 1): fn(g)


def sx(g, pts): return sorted([(g * x, z) for x, z in pts])


def face_x3():
    F = Vector
    # two upright kidneys side by side, dark, with slanted bars and a bright frame
    def kid(g):
        o = [(.022, .56), (.022, .88), (.05, .935), (.30, .945), (.375, .90), (.385, .74), (.33, .605), (.26, .545), (.05, .535)]; q = K.rounded([(g * x, z) for x, z in o], .035, 4); K.tube(CHROME, [nose(x, z, .022) for x, z in q], .012, 6, 1, METAL, closed=True)
        xs = np.linspace(.024, .38, 16); up = [(.022, .88), (.05, .935), (.30, .945), (.375, .90), (.385, .78)]; dn = [(.022, .56), (.05, .535), (.26, .545), (.33, .605), (.385, .74)]
        panel('#090A0B', PLASTIC, (g * .024, g * .382) if g > 0 else (-.382, -.024), sx(g, dn), sx(g, up), .012, n=12)
        for i in range(8): x = .055 + i * .042; hi, lo = np.interp(x, *zip(*up)), np.interp(x, *zip(*dn)); K.tube('#4A4E53', [nose(g * x, lo + .015, .018), nose(g * (x + .012), hi - .015, .020)], .006, 5, 1, METAL)
        # slim lamp wrapped round the corner, with two bright hooks
        lo, hi = [(.44, .845), (.62, .835), (.80, .855), (.98, .890)], [(.44, .925), (.62, .935), (.80, .945), (.98, .958)]
        panel('#0C0D0F', PLASTIC, (g * .44, g * .98) if g > 0 else (-.98, -.44), sx(g, lo), sx(g, hi), .014, n=22)
        for x0 in (.50, .68): K.tube('#FFFFFF', [nose(g * x0, .922, .020), nose(g * (x0 + .12), .928, .020), nose(g * (x0 + .125), .885, .020), nose(g * (x0 + .03), .865, .020)], .009, 6, 1, LAMP, extra=1.0)
        # lower intakes
        panel('#0C0D0F', PLASTIC, (g * .42, g * .86) if g > 0 else (-.86, -.42), sx(g, [(.42, .45), (.86, .49)]), sx(g, [(.42, .58), (.70, .67), (.86, .74)]), .008, n=8)
    mirror(kid); panel(BLACK, PLASTIC, (-.40, .40), [(-.4, .375), (.4, .375)], [(-.4, .50), (.4, .50)], .008); panel('#8E9296', METAL, (-.52, .52), [(-.52, .325), (.52, .325)], [(-.52, .362), (.52, .362)], .012)
    # back: lamps with a lying bar, a dark lower half
    def tail(g):
        lo, hi = [(.36, .96), (.60, .945), (1.02, .935)], [(.36, 1.025), (.60, 1.06), (.84, 1.08), (1.02, 1.06)]
        panel('#5C0F10', LAMP, (g * .36, g * 1.02) if g > 0 else (-1.02, -.36), sx(g, lo), sx(g, hi), .020, s=L, n=22, extra=.15); K.tube('#FF3B2A', [nose(g * .40, .995, .032, L), nose(g * .62, 1.003, .032, L), nose(g * .80, 1.005, .032, L)], .010, 6, 2, LAMP, extra=1.0); K.tube('#FF3B2A', [nose(g * .62, .965, .032, L), nose(g * .62, 1.045, .032, L)], .008, 6, 1, LAMP, extra=1.0)
    mirror(tail); panel(BLACK, PLASTIC, (-.80, .80), [(-.8, .455), (.8, .455)], [(-.8, .66), (.8, .66)], .010, s=L); panel('#8E9296', METAL, (-.50, .50), [(-.5, .46), (.5, .46)], [(-.5, .50), (.5, .50)], .016, s=L)
    plate(.79, .34); K.box(BODY, 0, Yb(C['tailtop'] + .06), 1.588, 1.24, .17, .030, .014, PAINT)
    for z in (.745,): K.tube('#0A0B0C', [nose(x, z - .20 + .20, .001, L) for x in (-.60, .60)], .003, 4, 1, PLASTIC)


def face_s():
    def eye(g):
        lo, hi = [(.42, .535), (.62, .575), (.84, .635), (.99, .695)], [(.42, .575), (.62, .640), (.84, .700), (.99, .735)]
        panel('#101214', PLASTIC, (g * .42, g * .99) if g > 0 else (-.99, -.42), sx(g, lo), sx(g, hi), .013, n=24); K.tube('#FFFFFF', [nose(g * x, np.interp(x, *zip(*lo)) + .012, .017) for x in np.linspace(.45, .95, 9)], .007, 6, 1, LAMP, extra=1.0); K.tube('#FFFFFF', [nose(g * .72, .618, .017), nose(g * .80, .645, .017)], .013, 8, 1, LAMP, extra=.9)
        panel('#0D0E10', PLASTIC, (g * .60, g * .84) if g > 0 else (-.84, -.60), sx(g, [(.60, .27), (.84, .31)]), sx(g, [(.60, .37), (.84, .45)]), .006, n=6)
    mirror(eye); panel('#0D0E10', PLASTIC, (-.52, .52), [(-.52, .235), (.52, .235)], [(-.52, .345), (0, .365), (.52, .345)], .006); K.tube(CHROME, [nose(x, .548 - .010 * (x / .3) ** 2, .010) for x in np.linspace(-.30, .30, 9)], .005, 5, 1, METAL)
    def tail(g):
        lo, hi = [(.34, .835), (.60, .815), (1.05, .800)], [(.34, .865), (.60, .905), (.85, .925), (1.05, .905)]
        panel('#6A1112', LAMP, (g * .34, g * 1.05) if g > 0 else (-1.05, -.34), sx(g, lo), sx(g, hi), .020, s=L, n=24, extra=.15); K.tube('#FF3B2A', [nose(g * x, np.interp(x, *zip(*lo)) + .014, .030, L) for x in np.linspace(.40, .78, 9)] + [nose(g * .78, .895, .030, L), nose(g * .66, .895, .030, L)], .009, 6, 1, LAMP, extra=1.0)
    mirror(tail); K.tube(CHROME, [nose(x, .850, .012, L) for x in np.linspace(-.34, .34, 7)], .010, 6, 1, METAL); panel(BLACK, PLASTIC, (-.72, .72), [(-.72, .39), (.72, .39)], [(-.72, .50), (0, .52), (.72, .50)], .010, s=L); plate(.70, .30); K.tube(BODY, [P(4.90, x, deck(4.90) - .004 - .05 * abs(x / .8) ** 3) for x in np.linspace(-.72, .72, 13)], .016, 6, 1, PAINT)


def plate(zb, zf):
    for s, z, r in ((0, zf + (.075 if X3 else .10), 0), (L, zb, math.pi)):
        e = -1 if s < 1 else 1; p = nose(0, z, .022, s); M = K.T(0, p.y, p.z, rz=r); K.box('#F6F6F2', 0, 0, -.055, .50, .014, .11, .008, PLASTIC, M); K.text('#121316', C['name'], .088, M @ K.T(0, -.0085, .0), PAINT, .0015, FONT, 3)


def cabin():
    b = .34 if X3 else .22; h = .62 if X3 else .42
    K.box('#0D0E10', 0, Yb(2.75), b, 1.60, 2.9, .10, .02, LEATHER)
    K.box('#17181B', 0, Yb(C['cowl'] + .42), h + .12, 1.52, .42, .22, .07, PLASTIC, seg=3); K.box('#07080A', -.02, Yb(C['cowl'] + .60), h + .36, .52, .03, .20, .01, PLASTIC)
    for y, xs in ((2.32 if X3 else 2.50, (-.38, .38)), (3.25 if X3 else 3.42, (-.40, 0, .40))):
        for x in xs: K.box(SEAT, x, Yb(y), h - .16, .48, .52, .20, .06, LEATHER, seg=3); K.box(SEAT, x, Yb(y + .27), h - .02, .46, .15, .60, .06, LEATHER, rx=.20, seg=3); K.box(SEAT, x, Yb(y + .38), h + .58, .24, .09, .17, .04, LEATHER, seg=3)
    M = K.T(-.38, Yb(C['cowl'] + .70), h + .26, rx=1.15); K.tube('#0D0E10', [(math.cos(a) * .18, math.sin(a) * .18, 0) for a in np.linspace(0, math.tau, 21)[:-1]], .015, 6, 1, LEATHER, M, closed=True); K.box('#0D0E10', 0, 0, -.02, .30, .05, .03, .01, PLASTIC, M)
    K.box('#0A0B0C', 0, Yb(L / 2), (.20 if X3 else .125), 1.40, L - 2.1, .06, 0, PLASTIC)


def wheel():
    """the outside of the wheel is towards +X"""
    R, w = C['R'], C['wide']; r = .245 if X3 else .243; h = w / 2
    K.lathe('#161719', [(r - .004, -h + .02), (r + .02, -h + .004), (R - .045, -h), (R - .012, -h + .018), (R, -h + .05), (R - .006, -h * .35), (R, -h * .30), (R, h * .30), (R - .006, h * .35), (R, h - .05), (R - .012, h - .018), (R - .045, h), (r + .02, h - .004), (r - .004, h - .02)], 48, RUBBER, axis='X')
    rim = '#8D9297' if X3 else '#A8ADB1'
    K.lathe(rim, [(r, h - .018), (r + .010, h - .010), (r - .010, h - .012), (r - .022, h - .05), (r - .030, -h + .04)], 48, METAL, axis='X'); K.lathe('#2C2E31', [(0, -h + .05), (r - .03, -h + .05)], 32, METAL, axis='X')
    K.lathe('#777B7F', [(0, .02), (.155, .02), (.155, .034), (0, .034)], 32, METAL, axis='X')      # brake disc
    n = 5 if X3 else 10
    for i in range(n):
        a = math.tau * i / n; M = Matrix.Rotation(a, 4, 'X')
        if X3:
            for d in (-.17, .17): K.prism(rim, [(-.022 - d * .10, .03), (.022 - d * .10, .03), (d * .62 + .017, r - .010), (d * .62 - .017, r - .010)], .032, .004, METAL, M @ K.T(h - .046, 0, 0))
        else: K.prism(rim, [(-.020, .03), (.020, .03), (.052 if i % 2 else .030, r - .008), (.028 if i % 2 else .002, r - .008)], .028, .003, METAL, M @ K.T(h - .040, 0, 0))
    K.lathe('#3A3D40', [(0, h - .018), (.042, h - .022), (.050, h - .045)], 24, METAL, axis='X')


K.reset(); 
shell(); house(); (face_x3 if X3 else face_s)(); cabin(); body = K.take('body'); K.vertex_ao(body, 22, .55)
wheel(); wh = K.take('wheel'); K.vertex_ao(wh, 14, .25, ground=False)
print(WHO, 'triangles', sum(len(p.vertices) - 2 for p in body.data.polygons), sum(len(p.vertices) - 2 for p in wh.data.polygons), 'size', [round(v, 3) for v in body.dimensions])
K.export(f'{OUT}/car_{WHO}.glb')

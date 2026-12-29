"""The auto-rickshaw: one wheel in front, two behind.

Measured from Bajaj's published figures for the RE (2.635 m long, 1.30 wide, 1.70 high, 2.00 between axles, 4.00-8 tyres)
and from product photographs of the side and three-quarter views. No maker's badge is used.
Usage: python auto.py OUT        writes OUT/auto.glb and OUT/auto_ao.png
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Matrix, Vector
import kit as K
from kit import PAINT, RUBBER, CANVAS, METAL, GLASS, PLASTIC, LEATHER, LAMP

OUT = sys.argv[1]
GREEN, YELLOW, BLACK, DARK = '#12804A', '#F2B51D', '#17181A', '#2A2B2E'
STEEL, SEAT, TRIM = '#9A9FA3', '#5B2F26', '#0E0F10'
F0 = 1.0                                   # the origin sits halfway between the axles


def Y(f):
    """distance ahead of the rear axle -> Blender Y"""
    return F0 - f


def side(pts):
    return [(Y(f), z) for f, z in pts]


FONT = os.path.join(OUT, 'baloo.ttf')
FONT = FONT if os.path.exists(FONT) else None


# ------------------------------------------------------------------ wheels
def wheel(dark):
    """4.00-8: a 203 mm rim inside a 420 mm tyre, 105 mm wide. Lies along X, centred on the hub."""
    import bmesh
    R, W, n = .210, .052, 108
    # half the tyre's outline from bead to crown, then mirrored. Three grooves run round the tread.
    half = [(.106, .040), (.116, .046), (.140, .0515), (.165, .0525), (.186, .049), (.199, .0425), (.2065, .034),
            (.2085, .0262), (.2015, .0245), (.2015, .0195), (.2095, .0178), (R, .0065), (.2030, .0048)]
    prof = half + [(r, -x) for r, x in half[::-1]]
    bm = bmesh.new()
    rings = []
    for i in range(n):
        a = math.tau * i / n
        ring = []
        for j, (r, x) in enumerate(prof):
            shoulder = 5 <= j <= 7 or len(prof) - 8 <= j <= len(prof) - 6
            zig = .0018 * math.sin(i * math.tau / 6) if r > .2 else 0          # grooves zigzag
            if shoulder and i % 6 < 2:                                  # cuts across the shoulder
                r -= .0016
            ring.append(bm.verts.new((x + zig, r * math.cos(a), r * math.sin(a))))
        rings.append(ring)
    for i in range(n):
        a, b = rings[i], rings[(i + 1) % n]
        for j in range(len(prof) - 1):
            bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    K.obj(bm, '#1C1C1D', RUBBER, angle=32)
    rim = '#7E8387' if not dark else '#2B2C2F'
    for s in (-1, 1):                                                     # a pressed steel rim, set back inside the tyre
        K.lathe(rim, [(.108, .038 * s), (.110, .043 * s), (.104, .0445 * s), (.099, .040 * s), (.095, .024 * s), (.088, .017 * s)], 36, METAL, 'X')
    # the wheel disc, dished, with four slots
    disc = K.lathe(rim, [(.092, .018), (.078, .024), (.060, .026), (.050, .020), (.036, .019), (.0, .019), (.0, .012), (.036, .012), (.050, .013), (.060, .018), (.078, .016), (.092, .010)], 36, METAL, 'X')
    slots = []
    for i in range(4):
        a = math.tau * (i + .5) / 4
        slots.append(K.box(DARK, 0, 0, -.007, .09, .034, .014, .0065, mx=T_rot(a) @ K.T(.02, 0, .074), keep=False))
    K.cut(disc, *slots)
    K.cyl(DARK, -.004, 0, 0, .050, .055, n=24, axis='X', bev=.006, mat=METAL)       # brake drum behind the disc
    K.cyl(DARK, .024, 0, 0, .019, .016, n=16, axis='X', bev=.004, mat=METAL)        # hub cap
    for i in range(4):
        a = math.tau * i / 4
        K.cyl('#5C6063', .022, .035 * math.cos(a), .035 * math.sin(a), .0062, .012, n=6, axis='X', mat=METAL)
    K.cyl(DARK, .044, .0, -.099, .0028, .02, n=6, axis='X', mat=RUBBER)             # valve


def T_rot(a):
    return Matrix.Rotation(a, 4, 'X')


# ------------------------------------------------------------------ front cowl
def cowl_w(z):          # half width at the door edge, by height
    return float(np.interp(z, [.24, .40, .60, .85, 1.10, 1.35, 1.60, 1.68], [.545, .575, .60, .612, .608, .585, .535, .49]))


def cowl_f(z):          # how far forward the nose reaches, by height
    return float(np.interp(z, [.24, .30, .40, .50, .62, .75, .90, 1.02, 1.10, 1.35, 1.58, 1.68], [1.80, 1.83, 1.87, 1.905, 1.945, 1.968, 1.972, 1.945, 1.905, 1.775, 1.645, 1.60]))


def cowl_point(z, a, out=0.0):
    """a runs from -1 (left door edge) to 1 (right door edge)"""
    t = a * math.pi / 2
    w, d, e = cowl_w(z), cowl_f(z) - 1.52, float(np.interp(z, [.24, .6, 1.0, 1.7], [1.0, .72, .52, .42]))
    x = (w + out) * math.copysign(abs(math.sin(t)) ** e, t)
    f = 1.52 + (d + out) * abs(math.cos(t)) ** (e * 1.05)
    return Vector((x, Y(f), z))


def patch(z0, z1, a0, a1, col, mat, out, solid=.012, n=16, m=8, round_=0.0):
    """a panel that follows the cowl. round_ softens its corners."""
    rows = []
    for j in range(m + 1):
        v = j / m
        inset = 0
        if round_:
            d = min(v, 1 - v) * (z1 - z0)
            inset = round_ - math.sqrt(max(0, round_ ** 2 - (round_ - d) ** 2)) if d < round_ else 0
        z = z0 + (z1 - z0) * v
        k = inset / max(.2, cowl_w(z))
        rows.append([cowl_point(z, (a0 + k) + (a1 - a0 - 2 * k) * i / n, out) for i in range(n + 1)])
    return K.grid(col, rows, mat, solid=solid, angle=40)


def front():
    zs = [.24, .27, .32, .40, .50, .60, .70, .80, .90, .98, 1.04, 1.10, 1.20, 1.32, 1.44, 1.56, 1.62, 1.645]
    shell = K.grid(GREEN, [[cowl_point(z, -1 + 2 * i / 44) for i in range(45)] for z in zs], PAINT, solid=.022, angle=50)
    # windscreen
    win = K.prism(BLACK, K.rounded([(-.505, 1.135), (.505, 1.135), (.465, 1.60), (-.465, 1.60)], .075), 1.0, axis='Y', mx=K.T(0, Y(2.0), 0), keep=False)
    K.cut(shell, win)

    def rim_path(inset, out):
        q = K.rounded([(-.505 + inset, 1.135 + inset), (.505 - inset, 1.135 + inset), (.465 - inset, 1.60 - inset), (-.465 + inset, 1.60 - inset)], .075, 6)
        return [on_cowl(x, z, out) for x, z in q]
    K.tube(TRIM, rim_path(-.004, .004), .013, 6, 1, RUBBER, closed=True)
    K.grid('#BFD6D8', [[on_cowl(x * (.5 - .045 * v), 1.14 + .455 * v, -.004) for x in np.linspace(-1, 1, 15)] for v in np.linspace(0, 1, 6)], GLASS, solid=.004)
    K.tube(TRIM, [on_cowl(.12, 1.125, .02), on_cowl(.02, 1.25, .012), on_cowl(-.10, 1.40, .012)], .006, 5, 4, METAL)      # wiper
    K.cyl(TRIM, *on_cowl(.12, 1.115, .012), .014, .02, n=10, axis='Y')
    # swage line under the glass
    K.tube('#0D5E36', [cowl_point(1.035, a, .001) for a in np.linspace(-.98, .98, 30)], .005, 5, 1, PAINT)
    # black lamp mask with two round lamps, and the centre grille
    patch(.72, .945, -.80, .80, BLACK, PLASTIC, .012, n=40, m=8, round_=.05)
    patch(.52, .74, -.235, .235, BLACK, PLASTIC, .013, n=12, m=6, round_=.03)
    for i in range(4):
        z = .60 + i * .03
        K.tube('#3A3C40', [cowl_point(z, a, .016) for a in np.linspace(-.13, .13, 7)], .005, 5, 1)
    for s in (-1, 1):
        p = cowl_point(.845, s * .43, .012)
        d = (cowl_point(.845, s * .43, .2) - p).normalized()
        d = (d * .35 + Vector((0, -1, 0)) * .65).normalized()
        q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        M = Matrix.Translation(p) @ q
        K.lathe('#C9CDD0', [(.074, -.05), (.076, .012), (.070, .020), (.064, .014)], 28, METAL, mx=M)
        K.lathe('#FFF4DC', [(.066, .010), (.055, .022), (.030, .031), (0, .034)], 24, LAMP, mx=M, extra=1.0)
        # indicator
        patch(1.055, 1.10, s * .40 if s > 0 else -.62, s * .62 if s > 0 else -.40, '#F07A12', LAMP, .010, n=6, m=3, round_=.01).__setitem__('extra', .45)
        # mirrors
        a = on_door(s, 1.34)
        K.tube(TRIM, [a, a + Vector((s * .07, -.03, .02)), a + Vector((s * .10, -.04, .07))], .008, 6, 4)
        K.box(BLACK, a.x + s * .115, a.y - .045, a.z + .03, .085, .045, .155, .02, seg=3)
        K.box('#AFC3CC', a.x + s * .115, a.y - .021, a.z + .045, .066, .004, .125, .0, mat=GLASS)
    # number plate and small badge
    c = on_cowl(0, .985, .012)
    K.box('#F3C22B', 0, c.y - .003, .955, .30, .008, .058, .003, mat=PAINT)
    K.text(BLACK, 'ZY 04 A 1', .052, K.T(0, c.y - .0085, .984), ext=.0008, font=FONT, res=2)
    K.text('#D5D8DA', 'ZY', .07, K.T(0, cowl_point(.80, 0, .024).y, .80), METAL, ext=.004, font=FONT)


def on_cowl(x, z, out=0.0):
    """the point of the cowl straight ahead of (x, z)"""
    lo, hi = -1.0, 1.0
    for _ in range(26):
        m = (lo + hi) / 2
        if cowl_point(z, m, out).x < x:
            lo = m
        else:
            hi = m
    return cowl_point(z, (lo + hi) / 2, out)


def on_door(s, z):
    return cowl_point(z, s * .97, .0)


# ------------------------------------------------------------------ body and roof
def tub():
    """rear body: side panels with a scooped front edge, wheel arches cut out"""
    prof = K.rounded(side([(-.345, .30), (-.345, .60), (-.325, .925), (.36, .925), (.44, .80), (.50, .60), (.60, .42), (.92, .40), (.92, .235), (.42, .235), (.36, .30)]), [.03, 0, .04, .05, .12, .1, .08, .01, .02, .04, .02], 4)
    body = K.prism(GREEN, prof, 1.20, .035, PAINT, angle=35)
    inner = K.prism(GREEN, side([(-.285, .345), (-.285, 1.2), (.7, 1.2), (.95, .43), (.40, .43)]), 1.12, .02, keep=False)
    K.cut(body, inner)
    for s in (-1, 1):
        K.cut(body, K.cyl(GREEN, s * .60, Y(0), .215, .262, .42, n=40, axis='X', keep=False))
        # arch: a flared mudguard round the wheel, with a lip
        rows = []
        for x, r in ((.594, .345), (.603, .330), (.618, .312), (.638, .294), (.648, .276), (.646, .264), (.632, .257), (.44, .257)):     # grows out of the side panel, rolls over, runs in under it
            rows.append([Vector((s * x, Y(-math.cos(a) * r), .215 + math.sin(a) * r)) for a in np.linspace(.30, math.pi - .30, 34)])
        K.grid(GREEN, rows, PAINT, solid=.008 * s, angle=50)
        K.box(BLACK, s * .585, Y(-.305), .10, .15, .008, .20, .003, mat=RUBBER)               # mud flap
        # raised crease along the side
        K.tube(GREEN, [Vector((s * .601, Y(f), z)) for f, z in ((-.30, .70), (0, .715), (.25, .70), (.40, .63), (.47, .54))], .007, 6, 5, PAINT)
        K.tube(TRIM, [Vector((s * .596, Y(f), z)) for f, z in ((-.31, .925), (.0, .927), (.345, .925))], .007, 6, 1, RUBBER)
        # tail lamps
        K.box('#1D1D1F', s * .515, Y(-.343), .645, .13, .03, .165, .01)
        K.box('#C61F1C', s * .515, Y(-.358), .73, .108, .02, .068, .008, mat=LAMP, extra=.5)
        K.box('#E98316', s * .515, Y(-.358), .657, .108, .02, .06, .008, mat=LAMP, extra=.35)
    # floor pan, step mat, driver's floor, sills
    K.box(GREEN, 0, Y(1.23), .225, 1.11, .78, .03, .01, mat=PAINT)
    K.box('#26272A', 0, Y(.76), .405, 1.12, .36, .02, .004, mat=RUBBER)
    for i in range(9):
        K.box('#303135', 0, Y(.62 + i * .035), .424, 1.08, .012, .006, .002, mat=RUBBER)
    K.box('#222326', 0, Y(1.36), .254, 1.02, .40, .012, .003, mat=RUBBER)
    # the low wall between driver and passengers
    wall = K.prism(GREEN, K.rounded([(-.60, .235), (.60, .235), (.60, .70), (.565, .76), (-.565, .76), (-.60, .70)], .03), .055, .012, PAINT, axis='Y', mx=K.T(0, Y(.985), 0))
    for x in (-.3, .3):
        K.box('#0F6E40', x, Y(.957), .45, .44, .006, .23, .003, mat=PAINT)
    # bumper, engine, exhaust, plate
    K.tube('#1E1F21', [(-.52, Y(-.33), .33), (-.50, Y(-.385), .33), (.50, Y(-.385), .33), (.52, Y(-.33), .33)], .018, 8, 3)
    K.box('#2D2E31', 0, Y(-.10), .235, .52, .42, .20, .03, mat=METAL)
    for i in range(5):
        K.box('#3B3D41', 0, Y(-.318), .26 + i * .03, .44, .012, .012, .002, mat=METAL)
    K.tube('#6C6A66', [(.22, Y(-.18), .21), (.24, Y(-.32), .20), (.24, Y(-.41), .205)], .021, 10, 3)
    K.box('#F3C22B', 0, Y(-.350), .655, .36, .01, .115, .005, mat=PAINT)
    K.text(BLACK, 'ZY 04 A 1', .078, K.T(0, Y(-.350) + .0065, .712, rz=math.pi), ext=.0008, font=FONT, res=2)
    K.tube('#26272A', [(-.60, Y(0), .215), (.60, Y(0), .215)], .022, 10, 1)                  # axle
    for s in (-1, 1):
        K.tube('#2B2C2F', [(s * .34, Y(.42), .28), (s * .42, Y(.0), .215)], .025, 8, 1)       # trailing arms


RIBS = (-.10, .36, .985, 1.50)


def lift(x, f, z):
    """how much the stretched canvas rises above the flat outline"""
    if z < 1.50:
        return 0.
    side = max(0., 1 - (x / .53) ** 2)
    a = max([r for r in RIBS if r <= f] or [RIBS[0] - .3]); b = min([r for r in RIBS if r > f] or [RIBS[-1] + .25])
    t = (f - a) / (b - a)
    ends = min(1., max(0., (f + .22) / .30)) * min(1., max(0., (1.70 - f) / .16))
    return ends * ((.046 - .013 * math.sin(math.pi * min(1., max(0., t)))) * side ** .8) * min(1., (z - 1.50) / .12)


def roof():
    """canvas hood on a pipe frame; the sides are open beside the passengers"""
    prof = K.rounded(side([(-.360, .70), (-.250, 1.42), (-.13, 1.625), (.12, 1.685), (.85, 1.712), (1.52, 1.690), (1.70, 1.625), (1.70, .70)]), [.0, .12, .12, .15, .2, .12, .05, 0], 5)
    hood = K.prism(YELLOW, prof, 1.215, .085, CANVAS, seg=5, angle=32)
    inside = K.prism(YELLOW, side([(-.36, .50), (-.341, .70), (-.225, 1.405), (-.085, 1.575), (.13, 1.652), (.85, 1.690), (1.52, 1.668), (1.683, 1.60), (1.683, .50)]), 1.185, .075, seg=5, keep=False)
    K.cut(hood, inside)
    gap = K.prism(YELLOW, K.rounded(side([(.375, .50), (.355, 1.30), (.44, 1.50), (.80, 1.545), (1.95, 1.535), (1.95, .50)]), [0, .1, .1, .05, 0, 0], 5), 2.0, keep=False)
    K.cut(hood, gap)
    # side windows and the back window, each with a sewn edge
    for s in (-1, 1):
        q = K.rounded(side([(-.02, 1.06), (.23, 1.02), (.24, 1.34), (.05, 1.36)]), .06, 5)
        K.cut(hood, K.prism(YELLOW, q, .2, mx=K.T(s * .6), keep=False))
        K.tube('#C98F10', [Vector((s * .609, a, b)) for a, b in q], .008, 6, 1, CANVAS, closed=True)
        K.prism('#C9D4D2', q, .003, mat=GLASS, mx=K.T(s * .602))
        # piping along the open edge
        K.tube('#FFF3CF', [Vector((s * .609, Y(f), z)) for f, z in ((.372, .90), (.356, 1.28), (.372, 1.40), (.44, 1.492), (.56, 1.522), (.80, 1.543), (1.60, 1.536))], .007, 6, 3, CANVAS)
    bw = [(-.30, 1.02), (.30, 1.02), (.28, 1.28), (-.28, 1.28)]
    lean = math.atan2(.11, .72)
    yb = lambda z: Y(-.360 + (z - .70) * .11 / .72)
    K.cut(hood, K.prism(YELLOW, K.rounded(bw, .06, 5), .3, axis='Y', mx=K.T(0, Y(-.29), 0), keep=False))
    # stretched over ribs: a crown across the width, a slight sag between the ribs, soft pulls at the edges
    import bmesh
    bm = bmesh.new(); bm.from_mesh(hood.data)
    for x in np.linspace(-.50, .50, 13):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
    for f in np.linspace(-.24, 1.62, 32):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, Y(f), 0), plane_no=(0, 1, 0))
    for v in bm.verts:
        v.co.z += lift(v.co.x, F0 - v.co.y, v.co.z)
    bm.to_mesh(hood.data); bm.free()
    K.trim(hood, .895)                  # level hem, last: the cutter needs a closed solid
    K.tube('#C98F10', [Vector((x, yb(z) + .002, z)) for x, z in K.rounded(bw, .06, 5)], .008, 6, 1, CANVAS, closed=True)
    K.prism('#C9D4D2', [(x, z - 1.15) for x, z in K.rounded(bw, .06, 5)], .003, axis='Y', mat=GLASS, mx=K.T(0, yb(1.15) - .006, 1.15, rx=lean))
    # painted words across the back, as autos have
    K.text('#1C1412', 'worth the commute', .128, K.T(0, yb(1.385) + .0015, 1.385, rx=-lean, rz=math.pi), PLASTIC, ext=.0016, font=FONT, res=4)
    # seams over the roof
    for f, z in ((.36, 1.700), (.98, 1.714), (1.50, 1.694)):
        K.tube('#D79A12', [Vector((x, Y(f), z + .0035 + lift(x, f, z) - max(0, abs(x) - .52) ** 2 * 7)) for x in np.linspace(-.575, .575, 19)], .0065, 5, 1, CANVAS)
    # pipe frame
    for s in (-1, 1):
        x = s * .565
        K.tube(DARK, [(x, Y(.985), .72), (x, Y(.985), 1.57), (x * .92, Y(.985), 1.655)], .014, 8, 4)
        K.tube(DARK, [(x, Y(.40), .90), (x, Y(.38), 1.45), (x * .94, Y(.30), 1.62)], .012, 8, 4)
        K.tube(DARK, [(x, Y(.33), 1.515), (x, Y(1.60), 1.515)], .011, 8, 1)
        K.tube(DARK, [(x, Y(.38), 1.10), (x * .96, Y(.12), 1.40), (x * .86, Y(-.10), 1.56)], .010, 8, 4)
    for f, z in ((.30, 1.625), (.985, 1.655), (1.50, 1.628)):
        K.tube(DARK, [(-.52, Y(f), z - .03), (-.42, Y(f), z), (.42, Y(f), z), (.52, Y(f), z - .03)], .011, 8, 3)
    K.tube(STEEL, [(-.54, Y(.955), 1.06), (.54, Y(.955), 1.06)], .013, 10, 1)                    # passengers' grab rail


def cabin():
    # passenger bench and backrest, piped
    K.box(SEAT, 0, Y(.42), .665, 1.06, .42, .115, .045, mat=LEATHER, seg=4)
    K.box('#3E1F19', 0, Y(.42), .60, 1.04, .38, .07, .01)
    K.box(SEAT, 0, Y(.21), .76, 1.06, .115, .36, .045, mat=LEATHER, rx=.20, seg=4)
    for x in (-.18, .18):
        K.box('#4B261F', x, Y(.424), .776, .008, .36, .006, .002, mat=LEATHER)
    # driver
    K.box(SEAT, 0, Y(1.20), .635, .78, .42, .10, .04, mat=LEATHER, seg=4)
    K.lathe('#1B1C1E', [(.0, .25), (.20, .25), (.215, .45), (.235, .60), (.22, .64), (0, .64)], 24, PLASTIC, mx=K.T(0, Y(1.22), 0))
    K.box(SEAT, 0, Y(.965), .93, .70, .055, .23, .026, mat=LEATHER, seg=3)
    # dashboard, handlebar, fare meter
    dash = K.grid('#8D7F6C', [[Vector((x * w, Y(f), z)) for x in np.linspace(-1, 1, 13)] for f, z, w in ((1.80, 1.12, .50), (1.68, 1.10, .53), (1.60, 1.04, .54), (1.585, .92, .535), (1.63, .72, .51), (1.70, .50, .47))], PLASTIC, solid=.015, angle=50)
    K.box('#141517', 0, Y(1.635), 1.075, .30, .10, .075, .025, rx=.35, seg=3)
    K.box('#ECE6D2', -.055, Y(1.583), 1.10, .085, .004, .042, .003, mat=LAMP, extra=.12, rx=.35)
    K.box('#D1281F', .40, Y(1.60), 1.10, .13, .10, .13, .02, mat=PAINT, seg=3)                 # the meter
    K.box('#101112', .40, Y(1.548), 1.145, .10, .005, .05, .002)
    K.text('#FF5A36', '0.00', .036, K.T(.40, Y(1.548) + .0035, 1.170, rz=math.pi), LAMP, ext=.0006, extra=.8, res=1)
    # marigolds along the top of the windscreen
    for i in range(19):
        t = i / 18 * 2 - 1
        K.ball(['#F28A0F', '#F8B81C'][i % 2], t * .43, Y(1.64) + .02, 1.565 - .055 * (1 - t * t), .021, sub=1, mat=K.LEAF)


# ------------------------------------------------------------------ what steers
def fork():
    """fork, spring and front mudguard: turns with the bars. Pivot at the front axle, ground level."""
    rows = []
    for i, x in enumerate(np.linspace(-1, 1, 11)):
        r = .262 - .050 * abs(x) ** 2.4
        rows.append([Vector((x * .098, Y(2.0 + math.cos(a) * (r + .012)), .215 + math.sin(a) * (r + .025))) for a in np.linspace(.42, 2.62, 22)])
    K.grid(GREEN, rows, PAINT, solid=.007, angle=60)
    K.tube(DARK, [(0, Y(1.87), .70), (0, Y(1.915), .47)], .03, 12, 1)
    for s in (-1,):
        K.tube('#232427', [(s * .0, Y(1.90), .49), (s * .085, Y(1.905), .45), (s * .088, Y(1.90), .30), (s * .088, Y(1.93), .235)], .019, 10, 4)
        K.tube('#2F3033', [(s * .088, Y(1.92), .245), (s * .088, Y(2.0), .213)], .020, 10, 1)
        coil = [(s * .098 + .022 * math.cos(t), Y(1.955 + .010 * t / 8) + .022 * math.sin(t), .245 + t * .0052) for t in np.linspace(0, math.tau * 6, 60)]
        K.tube('#3E4044', coil, .0045, 5, 1)
        K.tube('#6A6E72', [(s * .098, Y(1.955), .24), (s * .098, Y(1.95), .46)], .009, 8, 1)
        K.cyl('#8B9094', s * .108, Y(2.0), .213, .014, .02, n=6, axis='X', mat=METAL)


def bars():
    """pivot on the steering head"""
    K.tube('#17181A', [(0, Y(1.60), .60), (0, Y(1.54), .98)], .02, 10, 1)
    K.box('#17181A', 0, Y(1.53), .955, .13, .12, .055, .02, seg=3)
    K.tube('#17181A', [(-.33, Y(1.44), 1.00), (-.17, Y(1.49), .99), (0, Y(1.53), .985), (.17, Y(1.49), .99), (.33, Y(1.44), 1.00)], .013, 10, 4)
    for s in (-1, 1):
        K.tube('#101112', [(s * .235, Y(1.468), .996), (s * .355, Y(1.432), 1.002)], .019, 10, 1, RUBBER)
        K.tube(STEEL, [(s * .20, Y(1.50), .985), (s * .32, Y(1.475), .985)], .005, 6, 1)


K.reset()
wheel(False)
wr = K.take('wheel_rear')
wheel(True)
wf = K.take('wheel_front')
front(); tub(); roof(); cabin()
body = K.take('body')
fork()
fk = K.take('fork', (0, Y(2.0), 0))
bars()
br = K.take('bars', (0, Y(1.56), .9))

# ------------------------------------------------------------------ contact shade, worked out once with the wheels in place
P = [(wf, (0, Y(2.0), .210)), (wr, (.565, Y(0), .210))]
twin = wr.copy(); twin.data = wr.data; bpy.context.collection.objects.link(twin); twin.location = (-.565, Y(0), .21); twin.rotation_euler = (0, 0, math.pi)
for o, p in P:
    o.location = p
ground = K.box('#888888', 0, 0, -.05, 12, 12, .05, keep=False)
O = [body, fk, br, wf, wr]
bpy.ops.object.select_all(action='DESELECT')
for o in O:
    o.select_set(True)
    o.data.uv_layers.new(name='AO')
bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.0008)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(margin=.0011, rotate=True, margin_method='FRACTION', shape_method='AABB')
bpy.ops.object.mode_set(mode='OBJECT')
S = 1024
img = bpy.data.images.new('ao', S, S, float_buffer=True)
m = bpy.data.materials.new('ao'); m.use_nodes = True
nt = m.node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img; nt.nodes.active = tex
for o in O:
    o.data.materials.clear(); o.data.materials.append(m)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 100
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 1.2
sc.render.bake.margin = 3
bpy.ops.object.bake(type='AO')
img.filepath_raw = f'{OUT}/auto_ao.png'; img.file_format = 'PNG'; img.save()
for o in O:
    o.data.materials.clear()
bpy.data.objects.remove(twin); bpy.data.objects.remove(ground)
# a light copy for parked and passing autos: everything joined, a fifth of the triangles
lite = []
for o, p in [(body, body.location), (fk, fk.location), (br, br.location), (wf, (0, Y(2.0), .210)), (wr, (.565, Y(0), .210)), (wr, (-.565, Y(0), .210))]:
    c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); c.location = p
    if p[0] < 0: c.rotation_euler = (0, 0, math.pi)
    lite.append(c)
bpy.ops.object.select_all(action='DESELECT')
for c in lite: c.select_set(True)
bpy.context.view_layer.objects.active = lite[0]; bpy.ops.object.join(); lt = lite[0]; lt.name = 'lite'; lt['pivot'] = [0., 0., 0.]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)
K.mods(lt, ('DECIMATE', dict(ratio=.10))); print('lite', sum(len(p.vertices) - 2 for p in lt.data.polygons), 'triangles')
wf.location = wr.location = (0, 0, 0)
K.export(f'{OUT}/auto_lite.glb', [lt])
# the hero for phones: same parts, same shade map, under half the triangles
small = []
for o in O:
    c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c)
    K.mods(c, ('DECIMATE', dict(ratio=.42 if o is not body else .46)))
    keep = o.name; o.name = keep + '_big'; o.data.name = keep + '_big'; c.name = c.data.name = keep
    small.append((o, c, keep))
K.export(f'{OUT}/auto_s.glb', [c for _, c, _ in small])
for o, c, keep in small:
    bpy.data.objects.remove(c); o.name = keep; o.data.name = keep
K.export(f'{OUT}/auto.glb', O)
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/auto.blend')

"""Four real offices you can drive up to, modelled from their photographs. Each is an open-fronted room, 9.4 wide, 8.4 deep,
facing -Y, with its own file, loaded when you come near.   Usage: python offices.py OUT [name]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, Matrix
from PIL import Image
import kit as K
from kit import *
OUT = sys.argv[1]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../media/img'))
R = random.Random(5)
W, D, H = 9.4, 8.4, 4.7
FL = .12
F = f'{OUT}/baloo.ttf'


def photo(name, quad, nx, ny):
    """colours read from a photograph, straightened: rows from the top"""
    im = Image.open(f'{ROOT}/{name}.webp').convert('RGB').transform((nx * 4, ny * 4), Image.QUAD, [c for p in quad for c in p], Image.BICUBIC).resize((nx, ny), Image.LANCZOS)
    return [['#%02x%02x%02x' % im.getpixel((x, y)) for x in range(nx)] for y in range(ny)]


def sheet(col, o, u, v, nu, nv, mat=PLASTER, th=0):
    """a flat wall in small squares, so shade can fall softly across it"""
    o, u, v = Vector(o), Vector(u), Vector(v)
    grid(col, [[o + u * (i / nu) + v * (j / nv) for i in range(nu + 1)] for j in range(nv + 1)], mat, solid=th)


def shell(floor, wall, ceil, left=None, right=None, fm=CONCRETE, wm=PLASTER, sign=None, face='#24282B', sc='#FFFFFF'):
    box('#8E9296', 0, D / 2, 0, W, D, FL - .02, .01, CONCRETE)
    sheet(floor, (-W / 2, 0, FL), (W, 0, 0), (0, D, 0), 14, 12, fm)
    sheet(wall, (-W / 2, D, FL), (W, 0, 0), (0, 0, H - FL), 12, 7, wm)
    sheet(left or wall, (-W / 2, 0, FL), (0, D, 0), (0, 0, H - FL), 11, 7, wm)
    sheet(right or wall, (W / 2, D, FL), (0, -D, 0), (0, 0, H - FL), 11, 7, wm)
    sheet(ceil, (-W / 2, D, H), (W, 0, 0), (0, -D, 0), 12, 11, PLASTER)
    box(face, 0, D / 2 + .1, H + .03, W + .5, D + .5, .14, .02, PAINT)                  # roof
    box(face, 0, -.10, H - .12, W + .5, .34, .95, .03, PAINT)                      # the sign board over the front
    for s in (-1, 1):
        box(face, s * (W / 2 + .10), .02, 0, .30, .40, H, .02, PAINT)
        box(face, s * (W / 2 + .14), D / 2, 0, .06, D, H, 0, PAINT)
    box(face, 0, D + .06, 0, W + .3, .06, H, 0, PAINT)
    box('#D9D5CB', 0, -.35, 0, W * .62, .5, .07, .015, CONCRETE)
    if sign: text(sc, sign, .74, T(0, -.30, H + .14), NEON, .03, F, 4, extra=.7)


def stool(x, y, seat, leg='#23262A', h=.68, rz=0):
    P = T(x, y, FL, rz=rz)
    box(seat, 0, 0, h, .40, .38, .06, .025, PLASTIC, P)
    box(seat, 0, .18, h + .05, .38, .04, .30, .02, PLASTIC, P, rx=-.12)
    for a in (-1, 1):
        for b in (-1, 1): tube(leg, [P @ Vector((a * .15, b * .14, h)), P @ Vector((a * .20, b * .20, 0))], .012, 5, 1)
    tube(leg, [P @ Vector((a * .185, b * .18, .25)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], .009, 5, 1)


def table(x, y, w, d, h=.74, top='#C99A64', leg='#2A2D30', rz=0):
    P = T(x, y, FL, rz=rz)
    box(top, 0, 0, h - .045, w, d, .05, .015, WOOD, P)
    for a in (-1, 1):
        for b in (-1, 1): box(leg, a * (w / 2 - .06), b * (d / 2 - .06), 0, .045, .045, h - .04, 0, METAL, P)


def round_table(x, y, r, h=.72, top='#C99A64', leg='#2A2D30'):
    cyl(top, x, y, FL + h, r, .035, n=28, mat=WOOD); cyl(leg, x, y, FL, .03, h, mat=METAL, n=10); cyl(leg, x, y, FL, r * .55, .02, n=22, mat=METAL)


def booth(x, y, w, col, rz=0, back=.62, ribs=9, d=.62):
    """an upholstered bench with an upright, stitched back"""
    P = T(x, y, FL, rz=rz)
    box('#2B2422', 0, 0, 0, w, d - .08, .14, 0, PAINT, P); box(col, 0, 0, .13, w, d, .32, .07, CLOTH, P, seg=3)
    for i in range(ribs): box(col, -w / 2 + (i + .5) * w / ribs, d / 2 - .08, .40, w / ribs - .012, .17, back, .055, CLOTH, P, seg=3)


def leafy(x, y, z, w, d, h, n, cols=('#2F6B34', '#3F8040', '#4F8F45', '#79A83F')):
    for i in range(n):
        a = R.random() * 6.28; p = Vector((x + R.uniform(-w / 2, w / 2), y + R.uniform(-d / 2, d / 2), z)); k = R.uniform(.55, 1) * h; q = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-q.y, q.x, 0)) * R.uniform(.05, .10); c = R.choice(cols)
        grid(c, [[p - s * .3, p + s * .3], [p + q * k * .35 - s * 1.2 + Vector((0, 0, k * .7)), p + q * k * .35 + s * 1.2 + Vector((0, 0, k * .7))], [p + q * k * .75 + Vector((0, 0, k * .85))] * 2], LEAF)


def planter(x, y, w, d, h, col, n, lh=.55): box(col, x, y, FL, w, d, h, .02, PAINT); box('#33261E', x, y, FL + h - .01, w - .06, d - .06, .02, 0, EARTH); leafy(x, y, FL + h, w * .9, d * .8, lh, n)


def pot(x, y, col, r=.26, h=.45, lh=1.3, n=26):
    lathe(col, [(r * .7, 0), (r, h * .7), (r * .92, h), (r * .8, h), (0, h - .06)], 22, CONCRETE, mx=T(x, y, FL)); leafy(x, y, FL + h - .05, r, r, lh, n)


def globe(x, y, z, r=.17, drop=None):
    ball('#FFF1D8', x, y, z, r, sub=3, mat=NEON, extra=.75); tube('#3A3027', [(x, y, z + r), (x, y, H if drop is None else z + drop)], .006, 4, 1); cyl('#B98A4B', x, y, z + r - .02, .05, .05, n=10, mat=METAL)


def neon(col, pts, r=.022, extra=.95, sm=4, closed=False): tube(col, pts, r, 7, sm, NEON, closed=closed, extra=extra)


# ------------------------------------------------------------------------------------------------ LinkedIn, Bengaluru
def linkedin():
    shell('#B9B4AC', '#F1EDE4', '#E9E4DA', left='#D9B27C', right='#EFEAE0', sign='LinkedIn', face='#1D3A57')
    # the scalloped canopy: printed cloth, folk pattern, one scallop hung for every connection in the game
    for r in range(3):
        y = 2.0 + r * 1.9
        for i in range(5):
            x0 = -W / 2 + .15 + i * (W - .3) / 5; w = (W - .3) / 5; nx, nz = 16, 7; rows = []
            for j in range(nz + 1):
                row = []
                for k in range(nx + 1):
                    t = k / nx; arch = .34 + .62 * (abs(t - .5) * 2) ** 2.4; row.append(Vector((x0 + w * t, y + .10 * math.sin(t * math.pi), H - .12 - arch * j / nz)))
                rows.append(row)
            for j in range(nz):
                for k in range(nx):
                    m = (k * 3 + j * 5 + i + r) % 9; c = '#5B1D2B' if (k + j) % 2 else '#6A2430'
                    if m in (1, 4): c = ['#C88B4C', '#E2C79C', '#2F6470', '#B8463A'][(k + j * 2 + i) % 4]
                    if j == nz - 1: c = '#D9A45C'
                    grid(c, [[rows[j][k], rows[j][k + 1]], [rows[j + 1][k], rows[j + 1][k + 1]]], CLOTH)
        for i in range(6): tube('#C08A45', [(-W / 2 + .15 + i * (W - .3) / 5, y, H - .05), (-W / 2 + .15 + i * (W - .3) / 5, y + 1.9 if r < 2 else y + .2, H - .05)], .028, 6, 1, WOOD)
    for x, y, z in ((-3.2, 1.6, 3.0), (-1.7, 2.6, 3.3), (0, 1.3, 2.85), (1.5, 2.9, 3.25), (3.1, 1.8, 3.05), (-2.4, 4.4, 3.2), (.8, 4.7, 3.0), (2.7, 4.5, 3.3), (-.7, 3.5, 3.45)): globe(x, y, z, .19)
    # reception desk and the wall of circles
    box('#4A5B6C', .5, 6.7, FL, 5.4, .75, 1.05, .03, PAINT); box('#EDEAE2', .5, 6.62, FL + 1.05, 5.6, .95, .05, .015, PLASTIC)
    for i in range(27): box('#5B6D7F', -2.1 + i * .2, 6.31, FL + .08, .07, .03, .9, .01, PAINT)
    sheet('#FBFAF6', (-2.7, 8.28, FL), (6.2, 0, 0), (0, 0, 3.1), 8, 5)
    for i in range(12):
        for j in range(5):
            if j == 3 and 3 < i < 8: continue
            x, z = -2.4 + i * .52, .75 + j * .52
            tube('#8C939A', [(x + .2 * math.cos(a * .5236), 8.24, z + .2 * math.sin(a * .5236)) for a in range(13)], .009, 4, 1, METAL); tube('#B9BEC3', [(x - .14, 8.24, z - .14), (x + .14, 8.24, z + .14)], .006, 4, 1, METAL); tube('#B9BEC3', [(x - .14, 8.24, z + .14), (x + .14, 8.24, z - .14)], .006, 4, 1, METAL)
    text('#1F62B4', 'LinkedIn', .46, T(.42, 8.20, 2.18), PAINT, .03, F, 4)
    # a woven cane screen on the timber wall. Clients' logos are never copied: names appear in plain letters only
    box('#B98448', -W / 2 + .09, 2.6, 1.0, .06, 2.2, .07, 0, WOOD); box('#B98448', -W / 2 + .09, 2.6, 3.13, .06, 2.2, .07, 0, WOOD)
    for i in range(12): tube('#D9B476', [(-W / 2 + .10, 1.55 + i * .19, 1.05), (-W / 2 + .10, 1.55 + i * .19, 3.13)], .014, 5, 1, WOOD); tube('#E6C78E', [(-W / 2 + .115, 1.5, 1.12 + i * .175), (-W / 2 + .115, 3.7, 1.12 + i * .175)], .014, 5, 1, WOOD)
    for i in range(8): box('#A97B45', -W / 2 + .04, .4 + i * 1.1, FL, .05, .06, H - .3, 0, WOOD)
    # the sofa island on its woven rug
    sheet('#8B4A3E', (-2.6, 1.0, FL + .012), (5.0, 0, 0), (0, 3.6, 0), 10, 8, CLOTH)
    for i in range(17): box(['#A5695A', '#74392F'][i % 2], -.1, 1.1 + i * .213, FL + .014, 4.9, .05, .006, 0, CLOTH)
    C = '#8E3322'
    for x, y, w, d, h in ((-1.35, 2.2, 1.15, 1.9, .36), (1.15, 2.2, 1.15, 1.9, .36), (-.1, 2.8, 1.25, .95, .36), (-1.35, 3.2, 1.15, .42, .68), (1.15, 3.2, 1.15, .42, .68), (-.1, 3.35, 1.25, .40, .68), (-2.05, 2.5, .34, 1.4, .56), (1.85, 2.5, .34, 1.4, .56)): box(C, x, y, FL + .05, w - .03, d - .03, h, .13, CLOTH, seg=4)
    # arched booths down the right side, and the words from the lounge wall
    for i in range(3):
        y = 1.5 + i * 1.75; P = T(W / 2 - .75, y, FL)
        pr = [(-.86, 0), (-.72, 0)] + [(-.72 + .0, 1.9)] + [(.72 * -math.cos(a * math.pi / 14), 1.9 + .72 * math.sin(a * math.pi / 14)) for a in range(1, 14)] + [(.72, 1.9), (.72, 0), (.86, 0), (.86, 2.95), (-.86, 2.95)]
        prism('#5F6166', pr, .8, 0, PLASTER, P @ Matrix.Rotation(math.pi / 2, 4, 'Z'), axis='Y')
        booth(W / 2 - .50, y + .42, .75, '#B0643F', rz=0, ribs=3, d=.42, back=.42); booth(W / 2 - .50, y - .42, .75, '#B0643F', rz=math.pi, ribs=3, d=.42, back=.42); box('#E8DCC8', W / 2 - .52, y, FL + .70, .8, .40, .035, .01, WOOD)
        lathe('#E3B777', [(.03, .18), (.15, .05), (.14, 0), (.12, 0)], 14, LAMP, mx=T(W / 2 - .6, y, FL + 2.1), extra=.7)


# ------------------------------------------------------------------------------------- 7-Eleven, the second, Bengaluru
def seven2():
    shell('#8F8C84', '#1C1D1F', '#141517', left='#B51F1C', right='#B98F62', sign='7-Eleven', face='#15512F')
    # the storefront across the back, lit from inside
    for i in range(7): box('#2A2D2F', -3.6 + i * 1.2, 7.7, FL, .06, .08, 2.7, 0, METAL)
    sheet('#FFF6E2', (-3.6, 8.2, FL), (7.2, 0, 0), (0, 0, 2.7), 6, 3, NEON); box('#F4F1EA', 0, 7.62, FL + 2.7, 7.6, .16, .62, .02, PAINT)
    for z, c in ((2.86, '#E8702A'), (3.02, '#2D8A4E'), (3.18, '#C9302B')): box(c, 0, 7.53, z, 7.6, .02, .10, 0, NEON, extra=.35)
    for s in range(4):
        z = FL + .35 + s * .55; box('#D8D4C8', 0, 8.0, z, 7.0, .26, .03, 0, METAL)
        for i in range(34): box(R.choice(['#D9442F', '#F2A51A', '#2D8A4E', '#3B78B5', '#F4EFE2', '#8A3B7A']), -3.35 + i * .2, 7.98, z + .03, R.uniform(.09, .16), .12, R.uniform(.16, .36), .008, PLASTIC)
    # neon route lines along the ceiling
    for k, (c, off) in enumerate((('#FF4B3A', 0), ('#38E07A', .5), ('#FF8A2E', 1.0))): neon(c, [(-3.9 + off, .3, H - .35), (-3.0 + off * 1.1, 2.0, H - .55 - .1 * k), (-1.2 + off, 3.4, H - .42), (-.4 + off * 1.5, 5.2, H - .60 + .1 * k), (1.2 + off * .8, 6.6, H - .45), (1.4 + off, 7.5, H - .5)], .026, .35, 6)
    neon('#FFF3DC', [(1.7 * math.cos(a * .2618), 5.0 + 1.0 * math.sin(a * .2618), H - .75) for a in range(24)], .035, .9, 1, True)
    for i in range(9): box('#0E0F10', -4.2 + i * 1.05, D / 2, H - .20, .05, D - .3, .14, 0, METAL)
    # red wall with its banquette, and yellow chairs
    booth(-4.25, 3.2, 4.6, '#B5201D', rz=-math.pi / 2 + math.pi, ribs=11, back=.7)
    text('#FFE9D8', 'Think Seven!', .50, T(-W / 2 + .06, 3.3, 2.2, rz=math.pi / 2), NEON, .012, F, 3, extra=.5)
    for y in (1.7, 3.3, 4.9): round_table(-3.35, y, .34, .70, '#C9C5BB'); stool(-2.75, y, '#E9A81E', h=.46, rz=-math.pi / 2)
    # two racing seats on their plinths
    for i, y in enumerate((2.2, 4.9)):
        P = T(3.35, y, FL, rz=math.pi / 2); box('#1E5C37', 0, 0, 0, 1.0, 1.9, .22, .03, PAINT, P); box('#E8702A', 0, -.96, .08, .98, .02, .05, 0, PAINT, P); box('#C9302B', 0, -.96, .14, .98, .02, .04, 0, PAINT, P)
        box('#17181A', 0, .35, .30, .52, .50, .16, .06, LEATHER, P, seg=3); box('#17181A', 0, .66, .40, .52, .16, .85, .07, LEATHER, P, seg=3, rx=-.22)
        for s in (-1, 1): box('#C9302B', s * .25, .60, .48, .08, .20, .62, .035, LEATHER, P, seg=3, rx=-.22)
        tube('#2C2F33', [P @ Vector((0, -.35, .22)), P @ Vector((0, -.25, .62)), P @ Vector((0, -.12, .72))], .035, 8, 3); tube('#101113', [P @ Vector((.17 * math.cos(a * .5236), -.08 + .06 * math.sin(a * .5236), .74 + .16 * math.sin(a * .5236))) for a in range(12)], .018, 6, 1, RUBBER, closed=True)
        box('#0E0F11', 0, -.72, .78, 1.25, .06, .56, .02, PLASTIC, P, rx=.05); box('#46B4E8', 0, -.685, .81, 1.18, .01, .50, 0, NEON, P, rx=.05, extra=.35)
    for x, y in ((2.2, 1.0), (2.3, 6.3)): prism('#C9302B', [(-.24, 0), (.24, 0), (.16, .46), (-.16, .46)], .40, .02, PLASTIC, T(x, y, FL))
    planter(3.9, 6.9, 1.1, .9, .55, '#1C1D1F', 60, .8); planter(-3.9, 6.9, 1.1, .9, .55, '#1C1D1F', 60, .8)


def mustang():
    """a 1960s fastback, red, a third smaller than life. Front towards -Y"""
    RED = '#C4201C'; L = 3.5; secs = []      # along its length: half width, lower edge, waist, roof half width, roof height
    prof = [(-1.72, .60, .30, .50, .55, .52), (-1.66, .70, .22, .56, .62, .62), (-1.30, .75, .20, .60, .66, .68), (-.55, .78, .19, .64, .68, .73), (-.28, .78, .19, .66, .66, .77), (.12, .78, .19, .67, .56, 1.05), (.45, .78, .19, .67, .54, 1.09), (.95, .77, .20, .68, .53, .98), (1.45, .75, .22, .68, .58, .76), (1.68, .70, .26, .64, .62, .70), (1.74, .62, .36, .60, .56, .62)]
    for y, w, lo, wa, rw, rh in prof: secs.append([Vector((x, y, z)) for x, z in ((-w * .9, lo), (-w, lo + .10), (-w * 1.0, wa - .10), (-w * .95, wa), (-rw, (wa + rh) / 2 if rh > wa + .12 else wa + .02), (-rw * .86, rh), (0, rh + .015), (rw * .86, rh), (rw, (wa + rh) / 2 if rh > wa + .12 else wa + .02), (w * .95, wa), (w, wa - .10), (w, lo + .10), (w * .9, lo))])
    grid(RED, secs, PAINT); grid(RED, [secs[0], [Vector((v.x * .2, v.y - .02, .42)) for v in secs[0]]], PAINT); grid(RED, [[Vector((v.x * .2, v.y + .02, .5)) for v in secs[-1]], secs[-1]], PAINT); box('#141416', 0, 0, .17, 1.4, 3.2, .06, 0, METAL)
    G = '#20262B'
    grid(G, [[Vector((-.50, -.30, .775)), Vector((.50, -.30, .775))], [Vector((-.42, .05, 1.035)), Vector((.42, .05, 1.035))]], GLASS, solid=.012); grid(G, [[Vector((-.40, .62, 1.085)), Vector((.40, .62, 1.085))], [Vector((-.46, 1.42, .80)), Vector((.46, 1.42, .80))]], GLASS, solid=.012)
    for s in (-1, 1): grid(G, [[Vector((s * .70, -.12, .74)), Vector((s * .705, .80, .74))], [Vector((s * .575, .16, .99)), Vector((s * .57, .62, 1.0))]], GLASS, solid=.012); box('#D9DCDE', s * .735, -.45, .60, .04, .10, .07, .02, METAL); tube('#D9DCDE', [(s * .775, -1.2, .34), (s * .79, 1.2, .34)], .012, 5, 1); prism(RED, [(-.32, 0), (.30, 0), (.02, .10)], .02, 0, PAINT, T(s * .785, .95, .52))
    box('#101113', 0, -1.735, .38, .84, .03, .17, .02, METAL); box('#E8EAEC', 0, -1.755, .44, .12, .02, .06, .01, METAL); tube('#D9DCDE', [(-.68, -1.72, .30), (0, -1.79, .30), (.68, -1.72, .30)], .03, 8, 3); tube('#D9DCDE', [(-.68, 1.74, .34), (0, 1.80, .34), (.68, 1.74, .34)], .03, 8, 3)
    for s in (-1, 1): cyl('#D9DCDE', s * .54, -1.72, .47, .10, .06, n=18, axis='Y', mat=METAL); cyl('#FFF3D2', s * .54, -1.755, .47, .08, .02, n=18, axis='Y', mat=LAMP, extra=.8); [box('#E33224', s * (.36 + i * .10), 1.775, .52, .055, .02, .13, .01, LAMP, extra=.5) for i in range(3)]
    for x in (-.14, .14): grid('#F6F1E6', [[p + Vector((0, 0, .008)) for p in (Vector((x - .07, y, z)), Vector((x + .07, y, z)))] for y, z in ((-1.66, .636), (-1.30, .696), (-.55, .746), (-.30, .782))], PAINT)


def wheel():
    lathe('#161719', [(.19, -.10), (.29, -.09), (.30, 0), (.29, .09), (.19, .10)], 26, RUBBER, axis='X'); lathe('#C9CDD0', [(0, .06), (.05, .07), (.19, .085), (.195, .05), (.12, .03), (0, .03)], 22, METAL, axis='X'); lathe('#C9CDD0', [(0, -.06), (.05, -.07), (.19, -.085), (.195, -.05), (.12, -.03), (0, -.03)], 22, METAL, axis='X')
    for i in range(5):
        a = i * 1.2566
        for s in (-1, 1): box('#3A3D40', s * .078, 0, .06, .012, .05, .11, .005, METAL, Matrix.Rotation(a, 4, 'X'))


# ------------------------------------------------------------------------------------------------------- IFF, Hyderabad
def iff():
    shell('#E4DED2', '#F5F2EA', '#EFEBE2', left='#F3EFE6', right='#C9744F', sign='iff', face='#1C57A5')
    # the blue steel and timber stair, up to a gallery
    n = 13
    for i in range(n): box('#C08C54', -2.7 + i * .30, 6.5, FL + .24 * (i + 1) - .06, .34, 1.35, .06, .01, WOOD); box('#1C57A5', -2.72 + i * .30, 6.5, FL + .24 * i, .03, 1.30, .22, 0, PAINT)
    for y in (5.80, 7.20): tube('#1C57A5', [(-2.9, y, FL + .05), (1.25, y, FL + 3.18)], .10, 4, 1, PAINT); tube('#1C57A5', [(-2.75, y, FL + 1.05), (1.2, y, FL + 4.08), (1.9, y, FL + 4.08)], .03, 8, 1, PAINT); [tube('#1C57A5', [(-2.6 + i * .60, y, FL + .20 + i * .48), (-2.6 + i * .60, y, FL + 1.18 + i * .465)], .014, 6, 1, PAINT) for i in range(7)]
    box('#1C57A5', 2.95, 6.6, FL + 3.0, 3.4, 3.2, .22, .01, PAINT); box('#EFEAE0', 2.95, 6.6, FL + 3.22, 3.3, 3.1, .03, 0, WOOD)
    # the letters, standing in planting
    for i, (t, x) in enumerate((('i', 2.0), ('f', 2.55), ('f', 3.15))): text('#1F6BD0', t, 1.75, T(x + .3, 5.05, FL + 3.24), PAINT, .16, F, 5)
    planter(2.7, 5.25, 2.4, .5, .26, '#B98755', 70, .55); planter(-4.2, 5.3, .7, 2.6, .5, '#B98755', 90, .8)
    # hanging green over the cafe bar, fluted in blue
    for i in range(36): box('#1C57A5', 2.0 + i * .062, 1.68, FL + .04, .036, .05, .98, .01, PAINT)
    box('#184A8E', 3.1, 2.05, FL, 2.25, .66, 1.02, .02, PAINT); box('#F7F5EF', 3.1, 2.0, FL + 1.02, 2.4, .9, .06, .02, PLASTIC)
    for x in (2.3, 3.0, 3.7): stool(x, 1.25, '#E08A3C', h=.72, rz=math.pi)
    box('#7A5A3A', 3.1, 2.1, H - .62, 2.5, 1.0, .10, 0, WOOD)
    for i in range(190):
        x, y = R.uniform(1.9, 4.3), R.uniform(1.6, 2.6); l = R.uniform(.25, .95); s = Vector((R.uniform(-.08, .08), R.uniform(-.08, .08), 0)); c = R.choice(['#2F6B34', '#3F8040', '#62994A', '#79A83F']); p = Vector((x, y, H - .60)); grid(c, [[p - s * .4, p + s * .4], [p + Vector((R.uniform(-.1, .1), -.05, -l * .6)) - s, p + Vector((0, -.05, -l * .6)) + s], [p + Vector((0, 0, -l))] * 2], LEAF)
    # red booths under black arches
    for i in range(2):
        y = 1.55 + i * 1.95; booth(-3.6, y + .72, 1.7, '#BC2320', ribs=7, back=.56); booth(-3.6, y - .72, 1.7, '#BC2320', rz=math.pi, ribs=7, back=.56); table(-3.55, y, 1.5, .62, .72, '#D9B98C')
        tube('#17181A', [(-2.55, y - .95, FL), (-2.55, y - .95, 1.9)] + [(-2.55, y - .95 * math.cos(a * math.pi / 10), 1.9 + .95 * math.sin(a * math.pi / 10)) for a in range(1, 10)] + [(-2.55, y + .95, 1.9), (-2.55, y + .95, FL)], .022, 6, 1, METAL); globe(-3.5, y, 2.35, .16)
    # terracotta wall with its white board
    sheet('#F4F1E8', (W / 2 - .03, 6.9, 1.2), (0, -1.6, 0), (0, 0, 1.1), 3, 2, PLASTIC)
    for i in range(3): box('#B3282A', -3.4 + i * 2.7, D / 2, H - .28, .06, D - .2, .06, 0, METAL)
    for x in (-1.0, 1.1): neon('#FFFFFF', [(x + .55 * math.cos(a * .3927), 3.0 + .55 * math.sin(a * .3927), H - .9) for a in range(16)], .03, .85, 1, True)
    pot(1.5, 4.9, '#D9D6CC', lh=1.5); pot(-1.9, 7.7, '#D9D6CC', lh=1.6)


def flask():
    """the glass vessel for the blend; the liquid is drawn by the game"""
    P = [(.10, 0), (.50, 0), (.56, .06), (.56, 1.36), (.48, 1.52), (.17, 1.66), (.17, 1.92), (.22, 1.95), (.22, 2.0)]
    lathe('#CFE4E6', P, 34, GLASS); cyl('#1C57A5', 0, 0, -.44, .68, .44, n=34, mat=PAINT); cyl('#F7F5EF', 0, 0, -.02, .72, .04, n=34, mat=PLASTIC)
    for i in range(1, 10): box('#FFFFFF', 0, -.565, i * .14, .16 if i % 5 == 0 else .09, .006, .012, 0, PAINT)


# ------------------------------------------------------------------------------------------------------ TDCX, Hyderabad
def tdcx():
    shell('#CFC8BA', '#4A4744', '#2A2B2D', left='#B0502B', right='#C9C1B4', sign='TDCX', face='#26282C', sc='#FF8A2E')
    # steel beams, dark and close together, with ducts
    for i in range(8): box('#17181A', 0, .5 + i * 1.08, H - .34, W - .1, .07, .26, 0, METAL); box('#17181A', -4.1 + i * 1.17, D / 2, H - .28, .05, D - .2, .14, 0, METAL)
    tube('#6F7477', [(2.2, .5, H - .75), (2.2, D - .2, H - .75)], .22, 18, 1, METAL)
    # counter in brick, benches in plum, booths in mustard
    box('#A9502E', 2.9, 5.3, FL, 2.6, .8, 1.0, .02, BRICK); box('#D9C7A4', 2.9, 5.25, FL + 1.0, 2.8, 1.0, .07, .02, WOOD)
    for i in range(13):
        for j in range(6): box(['#B85A34', '#A54A28', '#C46B41'][(i * 3 + j) % 3], 1.71 + i * .2 + (j % 2) * .1, 4.885, FL + .03 + j * .16, .185, .03, .135, .006, BRICK)
    for y in (1.5, 3.4): booth(3.7, y + .62, 1.6, '#E2A81F', ribs=8, back=.62); booth(3.7, y - .62, 1.6, '#E2A81F', rz=math.pi, ribs=8, back=.62); table(3.7, y, 1.45, .56, .72, '#F0E6D2')
    planter(2.75, 2.45, .34, 3.4, .62, '#8E8A82', 110, .55)
    booth(-1.0, 7.85, 4.4, '#6E3A5F', ribs=15, back=.72); booth(-3.7, 6.3, 2.4, '#6E3A5F', rz=math.pi / 2, ribs=9, back=.72)
    for x in (-2.0, 0): round_table(x, 7.0, .36, .70, '#C99A64'); stool(x, 6.25, '#1FA39A', '#1FA39A', .46)
    sheet('#26436B', (-2.9, 2.2, FL + .012), (3.4, 0, 0), (0, 2.5, 0), 12, 9, CLOTH)
    for i in range(90): box(R.choice(['#8FA8C8', '#C9B48E', '#17294A', '#4F6E9C']), R.uniform(-2.8, .4), R.uniform(2.3, 4.6), FL + .014, R.uniform(.06, .3), R.uniform(.04, .16), .005, 0, CLOTH)
    for x, y, c, r in ((-2.4, 2.9, '#E2C11F', .5), (-.1, 3.4, '#7A7430', -1.3)):
        P = T(x, y, FL, rz=r); box(c, 0, 0, .18, .78, .74, .24, .09, CLOTH, P, seg=3); box(c, 0, .30, .36, .78, .18, .48, .08, CLOTH, P, seg=3); [box(c, s * .36, 0, .22, .14, .70, .34, .06, CLOTH, P, seg=3) for s in (-1, 1)]
    table(-1.25, 3.0, .5, .5, .42)
    # neon welcome on the back wall
    neon('#59D8FF', [(-3.0 + 3.6 * i / 40, 8.2, 2.05 + .05 * math.sin(i * 1.3)) for i in range(41)], .012, .8, 1); text('#59D8FF', 'Welcome home', .46, T(-1.2, 8.2, 2.22), NEON, .012, F, 4, extra=.8); text('#FF7A2A', 'TDCX', .95, T(-1.2, 8.2, 2.85), NEON, .05, F, 4, extra=.65)
    for x, y in ((-2.6, 1.5), (-.4, 1.9), (1.4, 3.6), (-1.6, 5.2)): lathe('#E2B04A', [(.03, .20), (.30, .05), (.31, 0), (.28, 0)], 22, LAMP, mx=T(x, y, 3.05), extra=.75); tube('#17181A', [(x, y, 3.25), (x, y, H - .1)], .008, 4, 1)


def mural():
    """the painted wall, one brick at a time, in the colours of the photograph of the real one"""
    nx, ny = 44, 30; C = photo('tdcxasiasleadingdigitaltransformat-2', ((0, 0), (0, 850), (690, 612), (690, 252)), nx, ny); bw, bh = (D - .5) / nx, (H - .9) / ny
    for j in range(ny):
        for i in range(nx):
            box(C[j][i], -W / 2 + .05, .22 + (i + .5 + (.5 if j % 2 else 0)) * bw, FL + .12 + (ny - 1 - j) * bh, .05, bw - .012, bh - .012, 0, BRICK, extra=i / nx)


def goods():
    """what goes down the slide: a cold cup, a packet, a bun, a coffee"""
    lathe('#E8412F', [(.10, 0), (.15, .30), (.155, .31), (0, .31)], 18, PLASTIC); lathe('#F6F1E6', [(.158, .31), (.12, .39), (0, .42)], 18, PLASTIC); tube('#1E9E5A', [(.02, 0, .30), (.05, 0, .62)], .014, 6, 1, PLASTIC); K_take('cup')
    grid('#F2A51A', [[Vector((x * .15, (1 - abs(x) ** 3) * .055 * s, z)) for x in (-1, -.5, 0, .5, 1)] for s, z in ((0, 0), (1, .06), (1, .30), (0, .37))], PLASTIC); grid('#F2A51A', [[Vector((x * .15, -(1 - abs(x) ** 3) * .055 * s, z)) for x in (-1, -.5, 0, .5, 1)] for s, z in ((0, 0), (1, .06), (1, .30), (0, .37))], PLASTIC); cyl('#C9302B', 0, -.062, .18, .075, .012, n=16, axis='Y', mat=PLASTIC); K_take('crisps')
    lathe('#D08A3E', [(0, 0), (.16, .01), (.20, .08), (.15, .19), (0, .23)], 20, CLOTH); lathe('#8A3B22', [(.198, .06), (.212, .09), (.198, .12)], 20, CLOTH); [ball('#F6E7C2', .09 * math.cos(i * 1.1), .09 * math.sin(i * 1.1), .205, .012, sub=1) for i in range(6)]; K_take('bun')
    lathe('#F6F1E6', [(.085, 0), (.12, .28), (0, .28)], 18, PLASTIC); lathe('#6B4226', [(.099, .08), (.116, .19), (.112, .19), (.095, .08)], 18, CLOTH); lathe('#2A2D30', [(.128, .27), (.128, .31), (.10, .34), (0, .34)], 18, PLASTIC); K_take('coffee')


O = []


def K_take(n, ao=.9, rays=14, ground=False): o = K.take(n); K.vertex_ao(o, rays, ao, ground); O.append(o)


SETS = {'linkedin': [linkedin], 'seven2': [seven2, mustang, wheel], 'iff': [iff, flask], 'tdcx': [tdcx, mural], 'goods': [goods]}
for name, fs in SETS.items():
    if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
    K.reset(); K.FONT.clear(); O.clear()
    for f in fs:
        f()
        if f is not goods: K_take(f.__name__, 1.5 if f is fs[0] else .7, 26 if f is fs[0] else 14)
    K.export(f'{OUT}/office_{name}.glb', list(O))

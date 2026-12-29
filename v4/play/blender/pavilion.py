"""The building site in the park: a small pavilion in seven steps, one for each stage of a Zyeta project.
Each step is one mesh, s1 to s7, facing -Y.   Usage: python pavilion.py OUT"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import kit as K
from kit import *

R = random.Random(12)
W, D, H = 7.0, 5.6, 3.1
DARK, STEEL, TIMBER = '#26292C', '#9BA1A5', '#B98755'


def s1():
    """strategy and space planning: pegs, string, the plan drawn on the ground at full size, a level on its legs"""
    for x in (-W / 2, 0, W / 2):
        for y in (-D / 2, D / 2):
            prism('#C9A06A', [(-.03, 0), (.03, 0), (.03, .42), (0, .5), (-.03, .42)], .06, 0, WOOD, T(x, y, 0))
            box('#D8452E', x, y, .36, .07, .07, .06, 0, PAINT)
    for a, b in (((-W / 2, -D / 2), (W / 2, -D / 2)), ((W / 2, -D / 2), (W / 2, D / 2)), ((W / 2, D / 2), (-W / 2, D / 2)), ((-W / 2, D / 2), (-W / 2, -D / 2)), ((0, -D / 2), (0, D / 2))):
        tube('#F4F0E4', [(*a, .38), (*b, .38)], .006, 4, 1, CLOTH)
    for x, y, w, d in ((0, -1.2, 5.6, .06), (-1.4, .5, .06, 3.3), (1.6, .9, .06, 2.4), (0, 2.1, 5.6, .06), (-2.8, .45, .06, 3.3), (2.8, .45, .06, 3.3)):
        box('#F7F3E8', x, y, 0, w, d, .015, 0, CONCRETE)
    for i in range(6):
        box(['#E8A21F', '#1E7A4C', '#C8402E'][i % 3], -2.2 + i * .85, .2 + (i % 2) * .9, 0, .5, .5, .016, 0, PAINT)
    P = T(2.7, -2.0, 0)
    for i in range(3):
        a = i * 2.094 + .5
        tube('#D9A441', [P @ Vector((.42 * math.cos(a), .42 * math.sin(a), 0)), P @ Vector((.05 * math.cos(a), .05 * math.sin(a), 1.25))], .022, 6, 1, WOOD)
    cyl(DARK, 0, 0, 1.25, .09, .05, mat=METAL, mx=P)
    box('#E8B21F', 0, 0, 1.30, .16, .30, .15, .03, PAINT, P)
    cyl(DARK, 0, -.18, 1.375, .045, .08, axis='Y', mat=GLASS if False else METAL, mx=P)


def s2():
    """design: a drawing table with a scale model, sample boards, and full-size frames to walk through"""
    P = T(-2.4, -2.0, 0, rz=.25)
    for a in (-1, 1):
        prism(TIMBER, [(-.40, 0), (-.34, 0), (.03, .86), (-.03, .86)], .05, 0, WOOD, P @ T(a * .75, 0, 0))
        prism(TIMBER, [(.40, 0), (.34, 0), (-.03, .86), (.03, .86)], .05, 0, WOOD, P @ T(a * .75, 0, 0))
    box('#E9DFC9', 0, 0, .86, 1.8, 1.0, .04, .006, WOOD, P)
    box('#FBF7EC', -.35, 0, .90, .95, .75, .006, 0, CLOTH, P)
    box('#F6F2E6', .55, .05, .90, .58, .46, .02, 0, WOOD, P)
    for x, y, w, d, h, c in ((.45, .15, .3, .2, .16, '#F1E7D2'), (.68, .0, .16, .3, .10, '#1E7A4C'), (.42, -.08, .2, .12, .07, '#E07B54')):
        box(c, x, y, .92, w, d, h, .004, WOOD, P)
    for i in range(3):
        cyl('#F4EFE0', -.6 + i * .10, .36, .93, .035, .8, n=10, axis='X', mat=CLOTH, mx=P @ T(.1, 0, 0))
    for i in range(4):
        x = -1.6 + i * 1.25
        for a in (-.42, .42):
            box('#F2EBDB', x + a, 1.1 + .3 * (i % 2), 0, .06, .06, 2.25, .004, WOOD)
        box('#F2EBDB', x, 1.1 + .3 * (i % 2), 2.25, .90, .06, .06, .004, WOOD)
    cols = ['#C8402E', '#1E7A4C', '#E8A21F', '#2E5E8C', '#D9C3A0', '#7A2F5B', '#E07B54', '#8FA9A0', '#3C4046']
    Q = T(1.6, -2.1, 0, rx=-.16, rz=-.3)
    box('#F4EEE0', 0, 0, .25, 1.15, .04, 1.25, .01, WOOD, Q)
    for i, c in enumerate(cols):
        box(c, -.36 + (i % 3) * .36, -.03, .36 + (i // 3) * .37, .30, .03, .30, .006, [CLOTH, WOOD, PAINT][i % 3], Q)
    for a in (-1, 1):
        tube(TIMBER, [Q @ Vector((a * .5, .03, 1.45)), Q @ Vector((a * .5, .62, .02))], .018, 5, 1, WOOD)


def s3():
    """MEP and networking: posts, and overhead the air, power and data"""
    for x in (-W / 2 + .3, 0, W / 2 - .3):
        for y in (-D / 2 + .3, D / 2 - .3):
            box('#2F3438', x, y, 0, .14, .14, H - .1, .01, PAINT)
            box('#2F3438', x, y, 0, .34, .34, .03, 0, METAL)
    for y in (-D / 2 + .3, D / 2 - .3):
        box('#2F3438', 0, y, H - .22, W - .46, .10, .18, .01, PAINT)
    for x in (-W / 2 + .3, 0, W / 2 - .3):
        box('#2F3438', x, 0, H - .22, .10, D - .46, .18, .01, PAINT)
    tube('#B9BEC2', [(-W / 2 + .4, .7, H - .50), (W / 2 - .5, .7, H - .50)], .20, 16, 1, METAL)
    for i in range(7):
        x = -W / 2 + .7 + i * .95
        lathe('#A4AAAE', [(.205, -.02), (.222, 0), (.205, .02)], 16, METAL, 'X', T(x, .7, H - .50))
    for i in range(3):
        cyl('#2A2D30', -2 + i * 2, .7, H - .86, .14, .16, r2=.19, mat=PLASTIC)
    for a in (-.16, .16):
        box('#C9CDD0', 0, -.9 + a, H - .42, W - .8, .02, .07, 0, METAL)
    for i in range(22):
        box('#C9CDD0', -W / 2 + .5 + i * .29, -.9, H - .42, .02, .32, .015, 0, METAL)
    for i, c in enumerate(('#2E6FD8', '#E8A21F', '#D8452E', '#1E9E5A', '#2E6FD8', '#F0EDE4')):
        tube(c, [(-W / 2 + .5, -1.02 + i * .048, H - .39), (-1, -1.02 + i * .048 + .02, H - .39), (1.2, -1.02 + i * .048 - .015, H - .39), (W / 2 - .5, -1.02 + i * .048, H - .39)], .017, 6, 3, RUBBER)
    tube('#B5271E', [(-W / 2 + .4, 1.5, H - .36), (W / 2 - .4, 1.5, H - .36)], .03, 8, 1, PAINT)
    box('#D9DCDC', W / 2 - .48, 1.2, .9, .08, .5, .7, .02, PAINT)


def s4():
    """build: deck, roof, a green wall, timber screen and glass"""
    box('#8E8A82', 0, 0, 0, W + .5, D + .5, .10, .02, CONCRETE)
    n = 28
    for i in range(n):
        box(['#B98755', '#C4935F', '#AE7C4B'][i % 3], -W / 2 + W * (i + .5) / n, 0, .10, W / n - .012, D, .04, .004, WOOD)
    for i in range(3):
        box('#A39E94', 0, -D / 2 - .42 - i * 0, 0, 2.2, .36, .07, .01, CONCRETE)
    box('#F2ECDF', 0, -.1, H, W + 1.3, D + 1.5, .26, .06, PLASTER, seg=3)
    box('#24282B', 0, -.1, H + .26, W + 1.1, D + 1.3, .03, 0, METAL)
    box('#1E6B47', 0, D / 2 - .06, .14, W - .1, .14, H - .16, .01, PLASTER)
    for i in range(24):
        box('#C08B56', -W / 2 + .06, -D / 2 + .35 + i * .22, .14, .05, .10, H - .16, .008, WOOD)
    for i in range(4):
        x = W / 2 - .02
        y = -D / 2 + .65 + i * 1.4
        box('#24282B', x, y - .68, .14, .05, .05, H - .16, 0, PAINT)
        quad_glass(x, y, 1.32)
    box('#24282B', W / 2 - .02, 0, H - .08, .06, D - .2, .08, 0, PAINT)


def quad_glass(x, y, w):
    box('#B9D3D3', x, y, .18, .012, w, H - .28, 0, GLASS)


def s5():
    """furniture: different settings for different work"""
    z = .14
    C = '#D9694A'
    P = T(-2.0, 1.55, z)
    box(C, 0, 0, .10, 2.2, .85, .32, .12, CLOTH, P, seg=4)
    box(C, 0, .34, .34, 2.2, .24, .48, .11, CLOTH, P, seg=4)
    for s in (-1, 1):
        box(C, s * 1.05, 0, .10, .22, .85, .50, .10, CLOTH, P, seg=4)
        box(['#E8A21F', '#2E5E8C'][s > 0], s * .62, .14, .44, .42, .14, .38, .07, CLOTH, P, rx=-.25)
    cyl('#3A3D40', -2.0, .45, z + .34, .42, .03, n=28, mat=PAINT)
    cyl('#3A3D40', -2.0, .45, z, .03, .34, mat=METAL)
    cyl('#3A3D40', -2.0, .45, z, .24, .02, n=24, mat=METAL)
    lathe('#1E7A4C', [(.05, 0), (.06, .09), (.05, .09), (0, .02)], 14, PLASTIC, mx=T(-1.9, .5, z + .37))
    box('#C99A64', 1.5, .2, z + .72, 2.5, 1.0, .045, .015, WOOD)
    for a in (-1, 1):
        for b in (-1, 1):
            box('#2F3438', 1.5 + a * 1.12, .2 + b * .40, z, .05, .05, .72, 0, METAL)
    for i in range(3):
        for b in (-1, 1):
            Q = T(.7 + i * .8, .2 + b * .88, z, rz=0 if b < 0 else math.pi)
            c = ['#E8A21F', '#1E7A4C', '#E9E2D2'][(i + (b > 0)) % 3]
            box(c, 0, 0, .43, .44, .44, .05, .02, PLASTIC, Q)
            box(c, 0, -.20, .52, .42, .04, .34, .018, PLASTIC, Q, rx=.12)
            for u in (-1, 1):
                for v in (-1, 1):
                    tube('#2F3438', [Q @ Vector((u * .17, v * .17, .44)), Q @ Vector((u * .21, v * .21, 0))], .011, 5, 1)
    for i in range(3):
        box('#2A2D30', .75 + i * .75, .2, z + .765, .34, .24, .015, .004, METAL)
        box('#8FB6C4', .75 + i * .75, .31, z + .78, .34, .012, .22, .004, METAL, rx=-.2)
    lathe('#C94B6B', [(.03, .0), (.55, .0), (.62, .008), (.55, .014), (0, .014)], 30, CLOTH, mx=T(-2.0, .5, z) @ Matrix.Scale(2.1, 4, (1, 0, 0)))


def s6():
    """commissioning: every light on, air moving"""
    for i in range(3):
        x = .7 + i * .8
        cyl('#1C1E20', x, .2, H - 1.02, .006, .70, n=5, mat=METAL)
        lathe('#E8A21F', [(.03, .20), (.05, .18), (.17, .02), (.175, 0), (.16, 0), (.04, .16)], 20, PAINT, mx=T(x, .2, H - 1.22))
        ball('#FFE3B0', x, .2, H - 1.20, .055, sub=2, mat=NEON, extra=1)
    for y in (-1.7, 2.0):
        box('#FFEFD2', 0, y, H - .06, W - 1.2, .06, .03, 0, NEON, extra=1)
    for s in (-1, 1):
        box('#FFD9A0', s * (W / 2 + .55), -.1, H + .02, .03, D + 1.2, .05, 0, NEON, extra=.8)
    box('#FFD9A0', 0, -D / 2 - .80, H + .02, W + 1.1, .03, .05, 0, NEON, extra=.8)
    tube('#1C1E20', [(-2.9, 2.2, .14), (-2.9, 2.2, 1.75), (-2.6, 1.9, 1.95)], .014, 6, 4)
    lathe('#F2E3C4', [(.13, .24), (.21, 0), (.20, 0), (.12, .23)], 18, LAMP, mx=T(-2.55, 1.85, 1.74), extra=.8)
    text('#35F08A', 'open', .62, T(-1.0, D / 2 - .16, 1.95), NEON, .012, f'{OUT}/baloo.ttf', 4, extra=.95)


def s7():
    """handover: planting, bunting and a ribbon to drive through"""
    for x, w in ((-2.55, 1.7), (2.55, 1.7)):
        box('#2A2E30', x, -D / 2 - .45, 0, w, .5, .42, .02, PAINT)
        box('#3A2C22', x, -D / 2 - .45, .41, w - .08, .42, .02, 0, EARTH)
        for i in range(34):
            a = R.random() * 6.28
            px, py = x + R.uniform(-.72, .72), -D / 2 - .45 + R.uniform(-.15, .15)
            h = R.uniform(.25, .6)
            d = Vector((math.cos(a), math.sin(a), 0)) * R.uniform(.14, .26)
            c = R.choice(['#2F6B34', '#3F8040', '#62994A', '#79A83F'])
            grid(c, [[Vector((px, py, .43)), Vector((px, py, .43))], [Vector((px, py, .43 + h)) + d * .5 + Vector((-d.y, d.x, 0)) * .28, Vector((px, py, .43 + h)) + d * .5 - Vector((-d.y, d.x, 0)) * .28], [Vector((px, py, .43 + h * .86)) + d * 1.25] * 2], LEAF, solid=.004)
        for i in range(5):
            ball(['#F28A0F', '#F8B81C', '#E75A8C'][i % 3], x - .6 + i * .3, -D / 2 - .62, .50 + .06 * (i % 2), .06, sub=1, mat=LEAF)
    for s in (-1, 1):
        pts = [Vector((s * (W / 2 + .5), -D / 2 - .7, H - .05)).lerp(Vector((0, -D / 2 - .7, H + .9)), i / 12) - Vector((0, 0, .35 * 4 * (i / 12) * (1 - i / 12))) for i in range(13)]
        tube('#F4F0E4', pts, .008, 4, 1, CLOTH)
        for i, p in enumerate(pts[1:-1]):
            c = ['#C8402E', '#E8A21F', '#1E7A4C', '#2E5E8C', '#E75A8C'][i % 5]
            prism(c, [(-.12, 0), (.12, 0), (0, -.26)], .006, 0, CLOTH, T(*p), axis='Y')
    tube('#8A8F93', [(0, -D / 2 - .7, H + .2), (0, -D / 2 - .7, H + 1.7)], .025, 8, 1)
    grid('#0B6B43', [[Vector((x * 1.05, -D / 2 - .7 + .05 * math.sin(x * 7), H + 1.05 + z * .6)) for x in [i / 8 for i in range(9)]] for z in (0, .5, 1)], CLOTH, solid=.008)
    text('#FFFFFF', 'zyeta', .34, T(.52, -D / 2 - .79, H + 1.36), PAINT, .004, f'{OUT}/baloo.ttf', 3)


OUT = sys.argv[1]
K.reset()
O = []
for i, f in enumerate((s1, s2, s3, s4, s5, s6, s7)):
    f()
    o = K.take(f's{i + 1}')
    K.vertex_ao(o, 16, .8, False)
    O.append(o)
# a billboard for the other real offices; the photograph is put in by the game
for x in (-2.1, 2.1):
    tube('#3A3F43', [(x, .12, 0), (x, .12, 4.6)], .07, 10, 1)
    tube('#3A3F43', [(x, 1.1, 0), (x, .15, 2.4)], .04, 8, 1)
box('#2A2E30', 0, .06, 1.72, 5.3, .10, 3.06, .02, PAINT)
box('#F2ECDF', 0, .02, 1.78, 5.18, .06, 2.94, .01, PAINT)
for x in (-1.6, 0, 1.6):
    tube('#2A2E30', [(x, .05, 4.78), (x, -.35, 5.02), (x, -.62, 4.96)], .016, 6, 3)
    box('#2A2E30', x, -.66, 4.88, .34, .14, .07, .02, METAL)
    box('#FFE2AE', x, -.66, 4.872, .28, .10, .01, 0, LAMP, extra=.9)
b = K.take('board')
K.vertex_ao(b, 14, .6)
O.append(b)
K.export(f'{OUT}/pavilion.glb', O)

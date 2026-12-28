"""Small modelling kit shared by every model in the game.

Units are metres. Blender's -Y is forward, which becomes +Z in glTF.
Every piece carries a colour and a material id. The ids are read by src/shaders.js.
"""
import math
import bpy, bmesh
from mathutils import Matrix, Vector

# material ids, in step with MAT in src/shaders.js
PAINT, RUBBER, CANVAS, METAL, GLASS, PLASTIC, LEATHER, LAMP = range(8)
PLASTER, ASPHALT, PAVING, CONCRETE, WOOD, LEAF, EARTH, CLOTH, SKIN, HAIR, WINDOW, NEON, BRICK, WATER, MURAL, SHUTTER = range(8, 24)

PER_VERTEX = {}
PARTS = []          # pieces made since the last take()


def lin(h):
    """'#RRGGBB' in sRGB to linear floats"""
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return [f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    PARTS.clear()


def T(x=0, y=0, z=0, rx=0, ry=0, rz=0):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')


FAST = [False]      # a city has tens of thousands of pieces: keep the plain ones as lists, not as Blender objects


class Piece(dict):
    __slots__ = ('verts', 'faces', 'yz')


def piece(bm, col, mat, mx=None, angle=38, extra=0.0):
    p = Piece(col=col, mat=mat, extra=float(extra), angle=angle)
    bm.verts.index_update()
    flip = mx and mx.determinant() < 0
    p.verts = [tuple(mx @ v.co) if mx else tuple(v.co) for v in bm.verts]
    p.faces = [[v.index for v in f.verts][::-1 if flip else 1] for f in bm.faces]
    p.yz = None
    bm.free()
    PARTS.append(p)
    return p


def gather():
    """turn the light pieces into a few real meshes, one per edge angle"""
    P = [p for p in PARTS if isinstance(p, Piece)]
    PARTS[:] = [p for p in PARTS if not isinstance(p, Piece)]
    out = []
    for ang in sorted({p['angle'] for p in P}):
        V, F, C, M, D, N = [], [], [], [], [], []
        for p in P:
            if p['angle'] != ang:
                continue
            b, n = len(V), len(p.verts)
            V += p.verts
            F += [[i + b for i in f] for f in p.faces]
            C += (lin(p['col']) + [1.0]) * n
            for i in range(n):
                M += [(p['mat'] + .5) / 32, *(p.yz[i] if p.yz else (p['extra'], 0.0))]
            D += [float(p.get('em_day', 0))] * n
            N += [float(p.get('em_night', 0))] * n
        me = bpy.data.meshes.new('m')
        me.from_pydata(V, [], F)
        me.polygons.foreach_set('use_smooth', [True] * len(F))
        me.set_sharp_from_angle(angle=math.radians(ang))
        me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', C)
        me.attributes.new('_MAT', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', M)
        me.attributes.new('em_day', 'FLOAT', 'POINT').data.foreach_set('value', D)
        me.attributes.new('em_night', 'FLOAT', 'POINT').data.foreach_set('value', N)
        o = bpy.data.objects.new('o', me)
        bpy.context.collection.objects.link(o)
        out.append(o)
    return out


def obj(bm, col='#888888', mat=PLASTIC, mx=None, angle=38, extra=0.0, keep=True, real=False):
    """bmesh -> object. angle: edges sharper than this stay crisp. extra: free value per piece (glow, limb, phase)."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if FAST[0] and keep and not real:
        return piece(bm, col, mat, mx, angle, extra)
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    if mx:
        me.transform(mx)
        if mx.determinant() < 0:
            me.flip_normals()
    o = bpy.data.objects.new('o', me)
    bpy.context.collection.objects.link(o)
    o['col'], o['mat'], o['extra'], o['angle'] = col, mat, float(extra), angle
    if keep:
        PARTS.append(o)
    return o


def mods(o, *defs):
    """apply modifiers given as (type, dict)"""
    for t, kw in defs:
        m = o.modifiers.new('m', t)
        for k, v in kw.items():
            setattr(m, k, v)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    return o


def cut(o, *cutters, op='DIFFERENCE'):
    for c in cutters:
        mods(o, ('BOOLEAN', dict(object=c, operation=op, solver='EXACT')))
        if c in PARTS:
            PARTS.remove(c)
        bpy.data.objects.remove(c)
    return o


def trim(o, z):
    """cut away everything below a height"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(o.data)
    bm.free()
    return o


def box(col, x, y, z, w, d, h, r=.0, mat=PLASTIC, mx=None, rx=0, ry=0, rz=0, seg=2, **k):
    """z is the bottom of the box"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if r:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, .49 * min(w, d, h)), segments=seg, profile=.5, affect='EDGES')
    m = T(x, y, z + h / 2, rx, ry, rz)
    return obj(bm, col, mat, mx @ m if mx else m, **k)


def lathe(col, prof, n=32, mat=PLASTIC, axis='Z', mx=None, close=False, **k):
    """spin a profile of (radius, height) round an axis"""
    bm = bmesh.new()
    rings = []
    for r, h in prof:
        rings.append([bm.verts.new((r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n), h)) for i in range(n)] if r > 1e-5 else [bm.verts.new((0, 0, h))])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if close else [])
    for a, b in pairs:
        for i in range(n):
            j = (i + 1) % n
            f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            f = list(dict.fromkeys(f))
            if len(f) > 2:
                bm.faces.new(f)
    m = {'Z': T(), 'X': T(ry=math.pi / 2), 'Y': T(rx=math.pi / 2)}[axis]
    return obj(bm, col, mat, mx @ m if mx else m, **k)


def cyl(col, x, y, z, r, h, r2=None, n=20, mat=PLASTIC, axis='Z', mx=None, bev=0, **k):
    """centred on (x, y, z), except that Z cylinders stand on z"""
    r2 = r if r2 is None else r2
    b = min(bev, h * .45, r * .9, r2 * .9) if bev else 0
    p = [(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2), (0, h / 2)] if b else [(0, -h / 2), (r, -h / 2), (r2, h / 2), (0, h / 2)]
    m = T(x, y, z + (h / 2 if axis == 'Z' else 0))
    return lathe(col, p, n, mat, axis, mx @ m if mx else m, **k)


def ball(col, x, y, z, r, s=(1, 1, 1), sub=2, mat=PLASTIC, mx=None, **k):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    m = Matrix.Translation((x, y, z)) @ Matrix.Diagonal((*s, 1))
    return obj(bm, col, mat, mx @ m if mx else m, angle=180, **k)


def smooth_path(pts, sm):
    pts = [Vector(p) for p in pts]
    if sm <= 1 or len(pts) < 3:
        return pts
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for j in range(sm):
            t = j / sm
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [pts[-1]]


def tube(col, pts, r, n=8, sm=4, mat=METAL, mx=None, closed=False, **k):
    """a pipe along a smooth path; r may be a list, one radius per point given"""
    Q = smooth_path(pts, sm)
    R = [r] * len(Q) if not isinstance(r, (list, tuple)) else [r[min(len(r) - 1, int(i / max(1, len(Q) - 1) * (len(r) - 1)))] + (r[min(len(r) - 1, int(i / max(1, len(Q) - 1) * (len(r) - 1)) + 1)] - r[min(len(r) - 1, int(i / max(1, len(Q) - 1) * (len(r) - 1)))]) * (i / max(1, len(Q) - 1) * (len(r) - 1) % 1) for i in range(len(Q))]
    bm = bmesh.new()
    rings = []
    u = None
    for i, q in enumerate(Q):
        if closed:
            t = Q[(i + 1) % len(Q)] - Q[i - 1]
        else:
            t = Q[min(len(Q) - 1, i + 1)] - Q[max(0, i - 1)]
        t.normalize()
        if u is None:
            u = t.orthogonal().normalized()
        u = (u - t * u.dot(t)).normalized()      # carry the frame along, so pipes never twist
        v = t.cross(u)
        rings.append([bm.verts.new(q + (u * math.cos(math.tau * j / n) + v * math.sin(math.tau * j / n)) * R[i]) for j in range(n)])
    for a, b in list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else []):
        for j in range(n):
            bm.faces.new((a[j], b[j], b[(j + 1) % n], a[(j + 1) % n]))
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1][::-1])
    k.setdefault('angle', 60)
    return obj(bm, col, mat, mx, **k)


def prism(col, prof, w, r=0, mat=PAINT, mx=None, seg=3, axis='X', **k):
    """a flat outline pushed out sideways: prof is (y, z) when axis is X, (x, z) for Y, (x, y) for Z"""
    bm = bmesh.new()
    P = {'X': lambda a, b, s: (s, a, b), 'Y': lambda a, b, s: (a, s, b), 'Z': lambda a, b, s: (a, b, s)}[axis]
    A = [bm.verts.new(P(a, b, -w / 2)) for a, b in prof]
    B = [bm.verts.new(P(a, b, w / 2)) for a, b in prof]
    n = len(prof)
    fa, fb = bm.faces.new(A), bm.faces.new(B[::-1])
    for i in range(n):
        bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    if r:
        e = [x for x in bm.edges if (x.verts[0] in A) == (x.verts[1] in A)]
        bmesh.ops.bevel(bm, geom=e, offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return obj(bm, col, mat, mx, **k)


def grid(col, rows, mat=PAINT, mx=None, solid=0, keep_open=True, **k):
    """a sheet through rows of points; solid gives it thickness inwards"""
    bm = bmesh.new()
    R = [[bm.verts.new(p) for p in r] for r in rows]
    for a, b in zip(R, R[1:]):
        for i in range(len(a) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    o = obj(bm, col, mat, mx, real=bool(solid), **k)
    if solid:
        mods(o, ('SOLIDIFY', dict(thickness=solid, offset=-1)))
    return o


def rounded(pts, r, n=5):
    """round the corners of a polygon of 2D points"""
    out = []
    for i, p in enumerate(pts):
        a, b, c = Vector(pts[i - 1]), Vector(p), Vector(pts[(i + 1) % len(pts)])
        rr = r[i] if isinstance(r, (list, tuple)) else r
        if not rr:
            out.append(tuple(b))
            continue
        u, v = (a - b), (c - b)
        q = min(rr, u.length * .48, v.length * .48)
        s, e = b + u.normalized() * q, b + v.normalized() * q
        for j in range(n + 1):
            t = j / n
            out.append(tuple(s * (1 - t) ** 2 + b * 2 * t * (1 - t) + e * t * t))
    return out


FONT = {}


def text(col, body, size, mx, mat=PAINT, ext=.002, font=None, res=3, align='CENTER', **k):
    """letters standing up, facing -Y, before mx"""
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.size, cu.extrude, cu.align_x, cu.align_y, cu.resolution_u = body, size, ext, align, 'CENTER', res
    if font:
        FONT.setdefault(font, bpy.data.fonts.load(font))
        cu.font = FONT[font]
    o = bpy.data.objects.new('t', cu)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o)
    bpy.data.objects.remove(o)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return obj(bm, col, mat, mx @ T(rx=math.pi / 2), angle=20, **k)


def stamp(o):
    """write colour, material and extra into the mesh, and mark crisp edges"""
    me = o.data
    n = len(me.vertices)
    me.set_sharp_from_angle(angle=math.radians(o['angle']))
    c = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', (lin(o['col']) + [1.0]) * n)
    a = me.attributes.new('_MAT', 'FLOAT_VECTOR', 'POINT')
    yz = PER_VERTEX.pop(o.name, None)          # two free numbers per vertex: atlas position, or how high up a shutter
    v = []
    for i in range(n):
        v += [(o['mat'] + .5) / 32, *(yz[i] if yz else (o['extra'], 0.0))]
    a.data.foreach_set('vector', v)
    for key in ('em_day', 'em_night'):         # glow used only while baking light
        if key in o:
            e = me.attributes.new(key, 'FLOAT', 'POINT')
            e.data.foreach_set('value', [float(o[key])] * n)


def take(name, origin=(0, 0, 0)):
    """join everything made since the last call into one named mesh, with its pivot at origin"""
    G = gather() if FAST[0] else []
    O = PARTS[:]
    PARTS.clear()
    for o in O:
        stamp(o)
    O += G
    bpy.ops.object.select_all(action='DESELECT')
    for o in O:
        o.select_set(True)
    bpy.context.view_layer.objects.active = O[0]
    if len(O) > 1:
        bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active
    j.name = j.data.name = name
    j.data.validate()
    j.data.transform(Matrix.Translation(-Vector(origin)))
    j.location = origin
    j['pivot'] = [float(origin[0]), float(origin[2]), float(-origin[1])]    # in glTF axes
    tris = sum(len(p.vertices) - 2 for p in j.data.polygons)
    print(f'{name:14s} {tris:6d} triangles')
    return j


def vertex_ao(o, rays=20, dist=1.0, ground=True):
    """contact shade per vertex, kept in the colour's alpha"""
    from mathutils.bvhtree import BVHTree
    me = o.data
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons])
    dirs = []
    for i in range(rays):
        z = 1 - (i + .5) / rays
        a = i * 2.39996
        dirs.append(Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)))
    col = me.attributes['Col'].data
    for v in me.vertices:
        q = v.normal.to_track_quat('Z', 'Y')
        p = v.co + v.normal * .006
        hit = 0
        for d in dirs:
            w = q @ d
            if ground and w.z < 0 and p.z + w.z * dist < 0:
                hit += .7
            else:
                r = bvh.ray_cast(p, w, dist)
                if r[0]:
                    hit += 1 - .5 * r[3] / dist
        c = col[v.index].color
        col[v.index].color = (c[0], c[1], c[2], max(.06, 1 - hit / rays))


def export(path, objs=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs or [o for o in bpy.data.objects if o.type == 'MESH']:
        o.select_set(True)
        me = o.data
        me.attributes.active_color = me.attributes['Col']
        me.color_attributes.render_color_index = me.color_attributes.find('Col')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_attributes=True, export_materials='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_yup=True, export_extras=True)

"""Writes floor.glb: two meshes to light, and the hidden-line drawing of the same pieces. usage: export.py OUT"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene as S, bpy, bmesh, math
out = sys.argv[-1]; bpy.ops.wm.open_mainfile(filepath=f'{out}/floor.blend')
G = {n: [o for o in bpy.data.objects if o.get('grp') == n] for n in ('shell', 'fit')}
V, E, C, DT = [], [], [], []
for n, objs in G.items():
    for o in objs:
        if o['mat'] == 7 and False: continue
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        c = o.data.attributes['_CENTER'].data[0].vector[:]; d = o.data.attributes['_DATA'].data[0].vector[:]; seen = {}
        # bevels are for light, not for drawing: keep one line per edge
        lim = .5 if len(bm.faces) < 12 else .34
        for e in bm.edges:
            sharp = len(e.link_faces) < 2 or e.calc_face_angle(0) > lim
            if not sharp: continue
            if o['mat'] in (1, 2, 12) and len(bm.faces) > 60 and e.calc_length() < .1: continue
            k = []
            for v in e.verts:
                if v.index not in seen: seen[v.index] = len(V); V.append(v.co[:]); C.append(c); DT.append((n == 'shell' and -1 or d[0], d[1], d[2]))
                k.append(seen[v.index])
            E.append(k)
        bm.free()
me = bpy.data.meshes.new('lines'); me.from_pydata(V, E, []); lo = bpy.data.objects.new('lines', me); bpy.context.collection.objects.link(lo)
a = me.attributes.new('_CENTER', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [x for c in C for x in c]); b = me.attributes.new('_DATA', 'FLOAT_VECTOR', 'POINT'); b.data.foreach_set('vector', [x for c in DT for x in c])
print('lines', len(E))
for n, objs in G.items():
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.name = n; j.data.materials.clear()
bpy.ops.export_scene.gltf(filepath=f'{out}/floor.glb', export_format='GLB', export_attributes=True, export_materials='NONE', export_normals=True, use_mesh_edges=True, export_vertex_color='NONE')

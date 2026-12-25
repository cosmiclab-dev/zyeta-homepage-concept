"""Path-traces light onto the floor and saves it as lightmaps.  usage: bake.py OUT GROUP STATE SIZE SAMPLES
   and once: bake.py OUT export"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene as S, bpy, numpy as np
a = sys.argv[sys.argv.index('bake.py') + 1:] if 'bake.py' in sys.argv else sys.argv[1:]
out = a[0]; blend = f'{out}/floor.blend'


def sel(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def unwrap(objs, margin):
    for o in objs:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='LM')
    sel(objs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margin, rotate=True, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')


if a[1] == 'export':
    S.build(ppl=False); unwrap(S.SHELL, .0025); unwrap(S.FIT, .0009)
    for g, n in ((S.SHELL, 'shell'), (S.FIT, 'fit')):
        for o in g: o['grp'] = n
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    for g, n in ((S.SHELL, 'shell'), (S.FIT, 'fit')):
        sel(g); bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.name = n; j.data.materials.clear()
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{out}/floor.glb', export_format='GLB', export_attributes=True, export_materials='NONE', export_normals=True, export_apply=False)
    sys.exit()

grp, state, size, spp = a[1], a[2], int(a[3]), int(a[4])
bpy.ops.wm.open_mainfile(filepath=blend)
S.SHELL[:] = [o for o in bpy.data.objects if o.get('grp') == 'shell']; S.FIT[:] = [o for o in bpy.data.objects if o.get('grp') == 'fit']; S.PPL[:] = []
S.light(state); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = False; sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 6; sc.cycles.sample_clamp_indirect = 6; sc.cycles.caustics_reflective = False
img = bpy.data.images.new('lm', size, size, alpha=True, float_buffer=True); img.generated_color = (0, 0, 0, 0)
for m in bpy.data.materials:
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; n.select = True
objs = [o for o in (S.SHELL if grp == 'shell' else S.FIT)]
for o in objs: o.hide_render = False
sel(objs); bpy.ops.object.join(); objs = [bpy.context.view_layer.objects.active]; sel(objs)  # one object: the scene is only built once
t = time.time(); b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=False)
px = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(px); np.save(f'{out}/{grp}_{state}.npy', px.reshape(size, size, 4)[::-1].astype(np.float16)); v = px.reshape(-1, 4); v = v[v[:, 3] > 0][:, :3]
print('BAKED', grp, state, round(time.time() - t), 's; cover', round(len(v) / size / size, 2), 'p50/99/max', np.percentile(v, [50, 99, 99.9]).round(2))

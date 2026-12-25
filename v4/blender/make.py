"""make.py OUT build A|B           -> geometry, unwrap, GLB
   make.py OUT bake A|B STATE SIZE SAMPLES   STATE: day, dusk, night
   make.py OUT look STATE S SIDE   -> a quick test picture"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, city as K, math; from mathutils import Vector
a = sys.argv[1:]; out, cmd = a[0], a[1]
def sel(o): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; bpy.context.view_layer.objects.active = o[0]
def material():
    m = bpy.data.materials.new('all'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .85
    c = n.new('ShaderNodeAttribute'); c.attribute_name = 'Col'; l.new(c.outputs['Color'], b.inputs['Base Color']); e = n.new('ShaderNodeAttribute'); e.attribute_name = 'Em'; mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.name = 'glow'; l.new(e.outputs['Fac'], mu.inputs[0]); ec = n.new('ShaderNodeAttribute'); ec.attribute_name = 'Ec'; l.new(ec.outputs['Color'], b.inputs['Emission Color']); l.new(mu.outputs[0], b.inputs['Emission Strength']); return m
def light(st):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); col, s = {'day': ((.52, .74, 1), 1.05), 'dusk': ((.62, .42, .62), .75), 'night': ((.10, .12, .34), .30)}[st]; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = s
    if st != 'night': d, e, c, an = {'day': ((-.55, .42, -.78), 4.4, (1, .85, .66), .03), 'dusk': ((.80, .38, -.34), 3.4, (1, .52, .26), .04)}[st]; q = bpy.data.lights.new('s', 'SUN'); q.energy = e; q.color = c; q.angle = an; o = bpy.data.objects.new('s', q); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
    bpy.data.materials['all'].node_tree.nodes['glow'].inputs[1].default_value = {'day': .12, 'dusk': .55, 'night': 1.0}[st]
    for s, sd, half in ((46, -1, 'A'), (97, 1, 'A'), (143, -1, 'A'), (239, 1, 'B'), (287, -1, 'B')):   # each open office is lit from inside, on both floors
        P = K.fr(s) @ K.T(sd * (7.8 + K.D / 2), 0, .17, -sd * math.pi / 2)
        for z in (4.3, 9.0): q = bpy.data.lights.new('r', 'AREA'); q.shape = 'RECTANGLE'; q.size, q.size_y = 11, 4; q.energy = {'day': 300, 'dusk': 330, 'night': 300}[st]; q.color = (1, .80, .58) if st != 'day' else (1, .92, .80); o = bpy.data.objects.new('r', q); o.matrix_world = P @ K.T(0, -1.2, z); bpy.context.collection.objects.link(o)
    P = K.fr(331) @ K.T(12.5, 0, 6.2, -math.pi / 2); q = bpy.data.lights.new('p', 'AREA'); q.shape = 'RECTANGLE'; q.size, q.size_y = 9, 6; q.energy = 700 if st == 'night' else 0; q.color = (1, .74, .45); o = bpy.data.objects.new('p', q); o.matrix_world = P; bpy.context.collection.objects.link(o)
if cmd == 'build':
    h = a[2]; bpy.ops.wm.read_factory_settings(use_empty=True); f = os.path.join(out, 'baloo.ttf'); K.FONT = bpy.data.fonts.load(f) if os.path.exists(f) else None; t = time.time(); (K.cityA if h == 'A' else K.cityB)(); O = K.OBJ[h]; m = material()
    for o in O:
        me = o.data; c = K.lin(o['col']); n = len(me.vertices); q = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', (c + [o['kind'] / 8 + .02]) * n); q = me.attributes.new('Em', 'FLOAT', 'POINT'); q.data.foreach_set('value', [float(o['em'])] * n); q = me.attributes.new('Ec', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', ((K.lin('#FFBE68') if o['kind'] == 1 and o['em'] else c) + [1.]) * n); me.materials.append(m)
    sel(O); bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.name = 'city' + h; me = j.data; print('pieces', len(O), 'tris', sum(len(p.vertices) - 2 for p in me.polygons), round(time.time() - t))
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='LM'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0006, rotate=True, margin_method='FRACTION', shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); print('unwrapped', round(time.time() - t))
    bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{h}.blend'); me.materials.clear(); me.attributes.active_color = me.attributes['Col']; me.color_attributes.render_color_index = 0
    e = me.attributes['Em']; v = np.empty(len(me.vertices), np.float32); e.data.foreach_get('value', v); q = me.attributes.new('_EM', 'FLOAT', 'POINT'); q.data.foreach_set('value', v); me.attributes.remove(me.attributes['Em']); me.attributes.remove(me.attributes['Ec'])
    bpy.ops.export_scene.gltf(filepath=f'{out}/city{h}.glb', export_format='GLB', export_attributes=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True)
elif cmd == 'bake':
    h, st, size, spp = a[2], a[3], int(a[4]), int(a[5]); bpy.ops.wm.open_mainfile(filepath=f'{out}/{h}.blend'); light(st); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = False; sc.cycles.max_bounces = 4; sc.cycles.sample_clamp_indirect = 5; img = bpy.data.images.new('lm', size, size, alpha=True, float_buffer=True); img.generated_color = (0, 0, 0, 0)
    m = bpy.data.materials['all']; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; n.select = True; j = next(o for o in bpy.data.objects if o.type == 'MESH'); sel([j]); t = time.time(); b = sc.render.bake; b.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4, use_clear=False)
    p = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(p); np.save(f'{out}/{h}_{st}.npy', p.reshape(size, size, 4)[::-1].astype(np.float16)); v = p.reshape(-1, 4); v = v[v[:, 3] > 0][:, :3]; print('BAKED', h, st, round(time.time() - t), 's cover', round(len(v) / size / size, 2), np.percentile(v, [50, 95, 99.5]).round(2))
else:
    st = a[2]; h = a[3]; bpy.ops.wm.open_mainfile(filepath=f'{out}/{h}.blend'); light(st); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.resolution_x, sc.render.resolution_y = 800, 450; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = {'day': -.3, 'dusk': .0, 'night': .5}[st]; c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(co); sc.camera = co; c.lens = 26; c.clip_end = 900
    for q in a[4:]:
        n, s, l, z, s2, l2, z2 = q.split(','); p = K.fr(float(s)) @ Vector((float(l), 0, float(z))); t = K.fr(float(s2)) @ Vector((float(l2), 0, float(z2))); co.location = p; co.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{out}/look_{n}.png'; bpy.ops.render.render(write_still=True)

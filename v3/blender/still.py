import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene as S, bpy; from mathutils import Vector
ms = S.build(); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 800, 450
sc.view_settings.view_transform = 'AgX'; out = sys.argv[-1]
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
for name, st, p, t, fov in (('s1', 'dawn', (-11, -2, 1.6), (4, 2.6, 1.5), 62), ('s4', 'day', (-4.9, -.3, 1.55), (-9, 5.6, .9), 62), ('s5', 'night', (-6.5, -3.5, 1.6), (4, 3.4, 1.4), 65), ('s6', 'day', (5.6, -2.2, 1.7), (-2, 5, 1.1), 65)):
    S.light(st); co.location = p; co.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.angle = fov * .01745; sc.view_settings.exposure = {'dawn': 1.2, 'day': .3, 'night': .6}[st]
    sc.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)

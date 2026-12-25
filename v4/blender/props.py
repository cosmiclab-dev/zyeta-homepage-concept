"""Things that move: the auto-rickshaw, people, a pigeon. Colours are per slot so one mesh can be many people. usage: props.py OUT"""
import sys, os, math, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, city as K
from mathutils import Matrix, Vector
out = sys.argv[-1]; bpy.ops.wm.read_factory_settings(use_empty=True); L = []
def take(name, part, slot=0):
    """everything made since the last call becomes one mesh; part says which limb, slot which colour"""
    O = K.OBJ['A'][:]; K.OBJ['A'].clear()
    for o in O: me = o.data; n = len(me.vertices); q = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', (K.lin(o['col']) + [o['kind'] / 8 + .02]) * n); q = me.attributes.new('_PART', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', [float(o.get('part', part)), float(o.get('slot', slot)), float(o['em'])] * n)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; (bpy.ops.object.join() if len(O) > 1 else None); j = bpy.context.view_layer.objects.active; j.name = name; me = j.data; me.attributes.active_color = me.attributes['Col']; me.color_attributes.render_color_index = 0; L.append(name)
def tag(o, part, slot): o['part'] = part; o['slot'] = slot; return o
B, DARK = K.box, K.DARK; g, y = '#1E9E5A', '#FFC21A'
b = [B(g, 0, .35, .42, 1.5, 2.1, .62, .15, k=3, seg=3), B(g, 0, -1.05, .5, 1.12, .95, .62, .27, k=3, seg=4)]; [tag(o, 0, 1) for o in b]
B(y, 0, .42, 1.86, 1.5, 2.15, .3, .13, k=3, seg=3); B(y, 0, 1.38, .95, 1.46, .14, 1.05, .05, k=3); B(y, 0, -.72, 1.74, 1.34, .6, .24, .1, k=3, seg=3); B('#BFE0EE', 0, -.98, 1.12, 1.16, .05, .66, .01, rx=-.22, k=3)
for s in (-1, 1): B(DARK, s * .62, -.92, 1.06, .06, .06, .8, .01, rx=-.22); B(DARK, s * .7, .4, 1.0, .05, .06, .9, .01); K.cyl('#D8DBE2', s * .72, -.98, 1.42, .09, .03, seg=12, axis='Y', k=3); B('#E8412F', s * .55, 1.46, .72, .2, .04, .12, .02, k=2, em=2)
B('#7A2E2A', 0, .75, .95, 1.2, .5, .2, .07); B('#7A2E2A', 0, 1.1, 1.1, 1.2, .16, .55, .07); B(DARK, 0, -.42, .95, .55, .42, .14, .05); K.cyl('#FFF0C8', 0, -1.55, .86, .13, .08, seg=16, axis='Y', k=2, em=5); B('#E8412F', 0, -1.545, .55, .34, .02, .14, 0); B(y, 0, -1.3, .52, .3, .5, .1, .04, k=3); K.tube(DARK, [(-.42, -.74, 1.12), (0, -.8, 1.16), (.42, -.74, 1.12)], .03, n=6, sm=2)
[K.ball(K.MG[i % 3], -.6 + i * .12, -1.04, 1.78 - .16 * math.sin(math.pi * i / 10), .055, sub=1) for i in range(11)]; K.text(K.INK, 'ZY 04 A 1', 0, -1.56, .57, .1, Matrix(), ext=.002); take('auto', 0)
for n, x, yy in (('wf', 0, -1.28), ('wl', -.68, .95), ('wr', .68, .95)): K.cyl(DARK, 0, 0, 0, .3, .2, seg=18, axis='X'); K.cyl('#D8DBE2', 0, 0, 0, .13, .23, seg=10, axis='X', k=3); [B('#D8DBE2', math.cos(a) * 0, 0, 0, .21, .05, .4, 0, rx=a) for a in (0,)]; take(n, 0)
def body(hz): o = K.ball('#FFFFFF', 0, 0, hz + .3, .27, (.86, .62, 1.32)); tag(o, 0, 1); o = K.ball('#FFFFFF', 0, -.02, hz + .86, .2, (1, 1, 1.05)); tag(o, 0, 3); o = K.ball('#FFFFFF', 0, .045, hz + .93, .205, (1.04, .95, .92)); tag(o, 0, 4); [tag(K.ball(K.INK, a * .075, -.205, hz + .88, .024, sub=1), 0, 0) for a in (-1, 1)]
def limb(p, r, part, slot): tag(K.tube('#FFFFFF', p, r, n=8, sm=3), part, slot); tag(K.ball('#FFFFFF', *p[-1], r, sub=1), part, slot)
hz = .88; body(hz)
for i, a in enumerate((-1, 1)): limb([(a * .1, 0, hz), (a * .1, 0, .5), (a * .1, 0, .12)], .085, 1 + i, 2); tag(B(K.INK, a * .1, -.06, 0, .13, .27, .1, .04), 1 + i, 0); limb([(a * .2, 0, hz + .46), (a * .28, -.03, hz + .2)], .068, 3 + i, 1); limb([(a * .28, -.03, hz + .2), (a * .25, -.12, hz - .02)], .054, 3 + i, 3)
take('person', 0); hz = .5; body(hz)
for i, a in enumerate((-1, 1)): limb([(a * .1, 0, hz), (a * .1, -.38, hz), (a * .1, -.42, .1)], .085, 0, 2); tag(B(K.INK, a * .1, -.48, 0, .13, .27, .1, .04), 0, 0); limb([(a * .2, 0, hz + .46), (a * .28, -.05, hz + .2)], .068, 0, 1); limb([(a * .28, -.05, hz + .2), (a * .16, -.34, hz + .22)], .054, 0, 3)
take('sitter', 0); K.ball('#8E93A6', 0, 0, 0, .13, (.8, 1.35, .8), sub=2); K.ball('#6C7188', 0, -.17, .1, .07, sub=1)
for a, p in ((-1, 1), (1, 2)): tag(B('#A9AEC0', a * .16, .02, .03, .26, .16, .02, 0), p, 0)
take('bird', 0)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f'{out}/props.glb', export_format='GLB', export_attributes=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
json.dump(dict(step=1, pts=[[round(K.fr(s).translation.x, 3), round(-K.fr(s).translation.y, 3), round(K.heading(s), 4)] for s in range(0, 375)]), open(f'{out}/route.json', 'w'), separators=(',', ':')); print('ok', L)

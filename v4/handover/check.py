"""Checks a model from a handover task. Needs nothing but Python 3.
usage: python3 v4/handover/check.py 02-street v4/handover/work/02-street/street.glb"""
import json, os, struct, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
task, path = sys.argv[1], sys.argv[2]
B = json.load(open(f'{HERE}/budgets.json'))[task]
bad = []


def ok(name, value, note=''):
    print('ok  ' if value else 'FAIL', name, note)
    if not value:
        bad.append(name)


if not os.path.exists(path):
    ok('file exists', False, path)
    sys.exit(1)
raw = open(path, 'rb').read()
ok('is a GLB file', raw[:4] == b'glTF')
n = struct.unpack('<I', raw[12:16])[0]
g = json.loads(raw[20:20 + n])
blob = raw[20 + n + 8:]
ok('file size', len(raw) <= B['kb'] * 1024 * 3, f"{len(raw) // 1024} KB raw, limit {B['kb'] * 3} KB raw (about {B['kb']} KB once packed)")
ok('no image textures', not g.get('images') and not g.get('textures'))
nodes = {x.get('name'): x for x in g['nodes'] if 'mesh' in x}
extra = sorted(set(nodes) - set(B['meshes']))
ok('no extra meshes', not extra, ', '.join(map(str, extra)))
for name, lim in B['meshes'].items():
    if name not in nodes:
        ok(name, False, 'missing')
        continue
    prims = g['meshes'][nodes[name]['mesh']]['primitives']
    tris, lo, hi = 0, [1e9] * 3, [-1e9] * 3
    need = {'POSITION', 'NORMAL', 'COLOR_0', '_MAT'}
    have = set.intersection(*[set(p['attributes']) for p in prims])
    t = nodes[name].get('translation', [0, 0, 0])
    for p in prims:
        a = g['accessors'][p['attributes']['POSITION']]
        tris += g['accessors'][p['indices']]['count'] // 3 if 'indices' in p else a['count'] // 3
        lo = [min(x, y + o) for x, y, o in zip(lo, a['min'], t)]
        hi = [max(x, y + o) for x, y, o in zip(hi, a['max'], t)]
    size = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]]          # width, depth, height
    ok(f'{name}: triangles', 0 < tris <= lim['tris'], f"{tris} of {lim['tris']}")
    ok(f'{name}: made with the kit', need <= have, 'missing ' + ', '.join(sorted(need - have)) if need - have else '')
    ok(f'{name}: real size', all(a * .98 <= s <= b * 1.02 for a, s, b in zip(lim['min'], size, lim['max'])), 'width %.2f depth %.2f height %.2f m' % tuple(size))
    ok(f'{name}: stands on the ground', -.12 <= lo[1] <= .08, f'lowest point {lo[1]:.3f} m')
    ok(f'{name}: centred', abs(lo[0] + hi[0]) / 2 < .25 * size[0] + .05 and (task[:2] in ('03', '04', '05', '06') or abs(lo[2] + hi[2]) / 2 < .35 * size[1] + .3))
    if B.get('bones'):
        ok(f'{name}: carries bones', 'TEXCOORD_0' in have)
if B.get('bones'):
    j = os.path.join(os.path.dirname(path), 'joints.json')
    J = json.load(open(j)) if os.path.exists(j) else {}
    ok('joints.json covers everyone with ten bones', all(len(J.get(k, [])) == 10 for k in B['meshes']))
try:                                                             # only the task's own folder may change
    base = subprocess.run(['git', 'merge-base', 'HEAD', 'origin/v4-game'], capture_output=True, text=True, cwd=HERE).stdout.strip()
    files = subprocess.run(['git', 'diff', '--name-only', base], capture_output=True, text=True, cwd=HERE).stdout.split() if base else []
    out = [f for f in files if not f.startswith(f'v4/handover/work/{task}/')]
    branch = subprocess.run(['git', 'branch', '--show-current'], capture_output=True, text=True, cwd=HERE).stdout.strip()
    if branch.startswith('zcode/'):
        ok('only this task\'s files changed', not out, ', '.join(out[:5]))
except OSError:
    pass
print('\nPASS' if not bad else f'\n{len(bad)} to fix')
sys.exit(1 if bad else 0)

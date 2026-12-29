# Handover to zcode

Eight pieces of work for the game in `v4/play/`. Each is well defined, stands alone, and has a check that passes or fails.

**What stays here:** the auto, how it drives, the light, the colours, the camera, the story and all words. Please do not touch those.

## How a task works
1. Work on a branch called `zcode/<task>`, for example `zcode/01-buildings`, started from `v4-game`.
2. Read the task file. It lists the only files you may add or change.
3. Look at the finished example it names and match it.
4. Run the check until it passes.
5. Push the branch and stop. Do not merge and do not edit `v4/play/`. The work is reviewed first, like any code from outside.

## Set up once
```sh
python3.13 -m venv .venv && .venv/bin/pip install bpy pillow numpy      # Blender 5.3 as a Python module, needs Python 3.13
npm i playwright && npx playwright install chromium                     # only for task 08
```

## The kit
Models are written in Python with `v4/play/blender/kit.py`. Import it, never edit it.
```python
import sys; sys.path.insert(0, 'v4/play/blender')
import kit as K
K.reset()
K.box('#B98A55', 0, 0, 0, .6, .4, .3, .01, K.WOOD)      # colour, x, y, z of the underside, width, depth, height, rounded edge, material
crate = K.take('crate')                                   # everything since the last take() becomes one mesh
K.vertex_ao(crate, 14, .6)                                # soft contact shade
K.export('v4/handover/work/02-street/street.glb', [crate])
```
- Metres. The front faces -Y. The model stands on z = 0, centred on x = 0, y = 0.
- Colour and material belong to each piece. There are no image textures.
- Pick materials from the names at the top of `kit.py`. They decide how the surface is lit.
- Finished examples: `scooter()`, `cart()` and `lamp()` in `props.py`, `building()` and `office()` in `district.py`, `ajji()` in `people.py`.

## Looks right when
- Edges are slightly rounded where a hand or a tyre would touch them.
- It has the parts a real one has: hinges, brackets, a drip line, a repair.
- Colours are a little dusty. Nothing is pure white, pure black or fully saturated.
- You can tell what it is from 30 metres by outline alone.

Pictures of the finished stretch are in `pictures/`.

## Never
- Invent a fact, a name, a sign or a claim about Zyeta or a client.
- Copy a client's logo or artwork. Client names appear as plain letters only.
- Add a package, a downloaded model or a downloaded sound.
- Raise a budget to make the check pass.

## Tasks
| | Task | Size |
|---|---|---|
| 01 | [Six building types](01-buildings.md) | large |
| 02 | [Street furniture](02-street.md) | medium |
| 03 | [LinkedIn interior](03-linkedin.md) | medium |
| 04 | [7-Eleven, the second, interior](04-mustang.md) | medium |
| 05 | [IFF interior](05-iff.md) | medium |
| 06 | [TDCX interior](06-tdcx.md) | medium |
| 07 | [Seven passengers](07-passengers.md) | large |
| 08 | [Street sounds, made in code](08-sounds.md) | small |

Do 02 first. It is the quickest way to learn the kit.

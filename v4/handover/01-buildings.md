# 01. Six building types

**Goal.** The city needs more kinds of ordinary building, so no two streets look alike.

**You may add or change only**
- `v4/handover/work/01-buildings/model.py`
- `v4/handover/work/01-buildings/buildings.glb`

**Read first**
- `building()`, `shop()`, `window()` and `railing()` in `v4/play/blender/district.py`
- `pictures/street-sunny.jpg`

**Make**
One mesh each, named exactly:
- `apartment`: four floors, a balcony per flat, washing, a stair tower at one side.
- `old_house`: two floors, a tiled sloping roof, a deep veranda on wooden posts.
- `bank`: three floors, a grey stone base, metal window grilles, a heavy sliding gate. No name.
- `hotel`: five floors, a rounded corner, a roof terrace with string lights. No name.
- `workshop`: one tall floor, a wide shutter half open, tyres, a workbench.
- `temple_shop`: one floor of flower and lamp stalls under a carved stone lintel. No figures of gods.

Leave a flat panel 0.75 m high over each shopfront for a painted sign. Signs come later.

**Budget**
- 9,000 triangles each
- 900 KB for the GLB file
- No face that can never be seen: no undersides on the ground, no backs of things on shelves

**Check**
```sh
python3 v4/handover/check.py 01-buildings v4/handover/work/01-buildings/buildings.glb
```

**Done when**
- The check passes.
- Each has a different roofline.
- A picture of all six side by side is saved as `work/01-buildings/look.png`.

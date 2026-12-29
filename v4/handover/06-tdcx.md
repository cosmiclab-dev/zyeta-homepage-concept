# 06. TDCX interior

**Goal.** The open-fronted floor for TDCX, ready for its toy. A toy version of the real place, never a guess at things that are not in the photographs.

**You may add or change only**
- `v4/handover/work/06-tdcx/model.py`
- `v4/handover/work/06-tdcx/tdcx.glb`

**Read first**
- `office()` in `v4/play/blender/district.py`. Same shell: 22 m wide, 13 m deep, 5.8 m high, open towards -Y
- The real photographs: `media/img/tdcxasiasleadingdigitaltransformat-1.webp` to `-5.webp`
- `pictures/slide.jpg`

**Make**
One mesh called `tdcx`: floor, ceiling, three walls and everything standing in the room.

It must have:
- A painted white brick wall, 9 m by 3.5 m, left plain
- Mustard booths behind planters
- Teal chairs at small tables
- Purple benches
- Neon lines, no words

**Keep clear for the toy:** 3 m in front of the brick wall. The player paints it.

**Budget**
- 38,000 triangles
- 1,100 KB for the GLB file
- No trees or potted plants as geometry. Leave empty planters. The game fills them

**Check**
```sh
python3 v4/handover/check.py 06-tdcx v4/handover/work/06-tdcx/tdcx.glb
```

**Done when**
- The check passes.
- Someone who knows the real floor would recognise it from the doorway.
- Colours are picked from the photographs, not from memory.

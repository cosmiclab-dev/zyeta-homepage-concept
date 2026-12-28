# 04. 7-Eleven, the second, interior

**Goal.** The open-fronted floor for 7-Eleven, the second,, ready for its toy. A toy version of the real place, never a guess at things that are not in the photographs.

**You may add or change only**
- `v4/handover/work/04-mustang/model.py`
- `v4/handover/work/04-mustang/mustang.glb`

**Read first**
- `office()` in `v4/play/blender/district.py`. Same shell: 22 m wide, 13 m deep, 5.8 m high, open towards -Y
- The real photographs: `media/img/7elevenphase2-1.webp` to `-7.webp`
- `pictures/slide.jpg`

**Make**
One mesh called `mustang`: floor, ceiling, three walls and everything standing in the room.

It must have:
- A red car in the shape of a classic fastback, no badge
- A small storefront with three stripes over it
- Three lines of neon along the ceiling, like a route
- A black and timber reception counter
- Two racing seats with screens

**Keep clear for the toy:** a lane 4 m wide from the open front to the storefront. Model the car at the left wall, as its own group of pieces built last.

**Budget**
- 38,000 triangles
- 1,100 KB for the GLB file
- No trees or potted plants as geometry. Leave empty planters. The game fills them

**Check**
```sh
python3 v4/handover/check.py 04-mustang v4/handover/work/04-mustang/mustang.glb
```

**Done when**
- The check passes.
- Someone who knows the real floor would recognise it from the doorway.
- Colours are picked from the photographs, not from memory.

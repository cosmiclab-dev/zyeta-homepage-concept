# 05. IFF interior

**Goal.** The open-fronted floor for IFF, ready for its toy. A toy version of the real place, never a guess at things that are not in the photographs.

**You may add or change only**
- `v4/handover/work/05-iff/model.py`
- `v4/handover/work/05-iff/iff.glb`

**Read first**
- `office()` in `v4/play/blender/district.py`. Same shell: 22 m wide, 13 m deep, 5.8 m high, open towards -Y
- The real photographs: `media/img/iffhyderabad-1.webp` to `-6.webp`
- `pictures/slide.jpg`

**Make**
One mesh called `iff`: floor, ceiling, three walls and everything standing in the room.

It must have:
- The blue steel and timber stair
- Planted storage walls (empty planters, shelves)
- Red booths under dark frames
- A blue bar with timber stools
- A terracotta corner with orange chairs

**Keep clear for the toy:** the stair and a landing 3 m by 3 m at its foot.

**Budget**
- 38,000 triangles
- 1,100 KB for the GLB file
- No trees or potted plants as geometry. Leave empty planters. The game fills them

**Check**
```sh
python3 v4/handover/check.py 05-iff v4/handover/work/05-iff/iff.glb
```

**Done when**
- The check passes.
- Someone who knows the real floor would recognise it from the doorway.
- Colours are picked from the photographs, not from memory.

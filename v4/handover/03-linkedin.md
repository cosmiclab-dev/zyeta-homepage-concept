# 03. LinkedIn interior

**Goal.** The open-fronted floor for LinkedIn, ready for its toy. A toy version of the real place, never a guess at things that are not in the photographs.

**You may add or change only**
- `v4/handover/work/03-linkedin/model.py`
- `v4/handover/work/03-linkedin/linkedin.glb`

**Read first**
- `office()` in `v4/play/blender/district.py`. Same shell: 22 m wide, 13 m deep, 5.8 m high, open towards -Y
- The real photographs: `media/img/linkedinbengaluruworkplacedesign-1.webp` to `-5.webp`
- `pictures/slide.jpg`

**Make**
One mesh called `linkedin`: floor, ceiling, three walls and everything standing in the room.

It must have:
- The scalloped canopy of printed textile over reception, as separate scallops
- Cane screens
- Arched booths under globe lamps
- A rust sofa on a contour-line rug
- A painted wall of flowers

**Keep clear for the toy:** a strip 12 m wide and 3 m deep under the canopy. Hang only the two end scallops. The player hangs the rest.

**Budget**
- 38,000 triangles
- 1,100 KB for the GLB file
- No trees or potted plants as geometry. Leave empty planters. The game fills them

**Check**
```sh
python3 v4/handover/check.py 03-linkedin v4/handover/work/03-linkedin/linkedin.glb
```

**Done when**
- The check passes.
- Someone who knows the real floor would recognise it from the doorway.
- Colours are picked from the photographs, not from memory.

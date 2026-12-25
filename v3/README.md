# Version 3: The line

One idea: every floor has a line. Left of it, the floor is drawn. Right of it, the floor is built.
The storyboard, user journey and visual design are in `docs/DESIGN.md`.

## Build
Pages (needs Pillow):

    python3 v3/build/build.py

3D bundle, after changing anything in `v3/src/`:

    npm i --prefix /tmp/zy three esbuild
    NODE_MODULES=/tmp/zy/node_modules sh v3/build/bundle.sh

Words live in `build/content3.py`, plus shared facts in `../build/content.py`.

## The 3D floor
Modelled in code with Blender 5.3 (`pip install bpy`, plus `scipy` and `pyoidn` for the light).
1. `blender/bake.py OUT export` builds and unwraps the model.
2. `blender/bake.py OUT GROUP STATE SIZE SAMPLES` path-traces the light: `shell` for dawn, open, day and night, `fit` for day and night.
3. `blender/lightmap.py` denoises each bake and writes the texture.
4. `blender/export.py OUT` writes the model and its line drawing, then `gltf-transform meshopt` compresses it.

`drawn/` holds line drawings made from the project photographs.

## Credits
Special Gothic, SIL Open Font License (`fonts/OFL.txt`). three.js, MIT. Lenis, MIT.

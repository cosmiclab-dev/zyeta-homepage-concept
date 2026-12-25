# Version 4: Worth the commute

Ride an auto-rickshaw through a small toy India, from a Bengaluru morning to a Hyderabad night, and get off at five real Zyeta offices. The storyboard and visual design are in [docs/DESIGN.md](docs/DESIGN.md).

This is an unofficial design concept. The city is a model. Each open building is a toy version of a real project, and the project pages show the real photographs.

## What is where
- `src/home.js`: the ride: scrolling, driving, cameras, sound, the project sheet. `src/world.js`: the city, traffic, people, pigeons, time of day.
- `js/site.js`: menu, plan sketch, filters, form. `css/site.css`: everything visual.
- `build/`: page builder and words. `blender/`: the city, modelled and lit in code.

## Rebuild
```sh
python3 v4/build/build.py                                        # pages (needs Pillow)
NODE_MODULES=/path/to/node_modules sh v4/build/bundle.sh          # 3D (needs three and esbuild)
```
The city, only if it changes (needs the `bpy` module, `OUT` is any folder with Baloo 2 ExtraBold saved as `baloo.ttf`):
```sh
python v4/blender/make.py OUT build A                # and B
python v4/blender/make.py OUT bake A day 4096 20     # and: B dusk 3072 18, B night 3072 24
python v4/blender/islands.py OUT A 4096              # and: B 3072
python v4/blender/encode.py OUT v4/assets A_day      # and B_dusk B_night
python v4/blender/props.py OUT                       # auto, people, pigeon, route
gltf-transform meshopt OUT/cityA.glb v4/assets/cityA.glb --quantize-position 16 --quantize-texcoord 16   # and cityB, props
```

Fonts: Baloo 2 and Anek by Ek Type, under the SIL Open Font License (see `fonts/`).

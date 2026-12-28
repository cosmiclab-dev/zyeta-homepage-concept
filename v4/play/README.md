# The first playable stretch

The playground quarter, built around the first 7-Eleven office. Open `index.html` through any web server.

The design is in [../docs/GAME.md](../docs/GAME.md). Work for others is in [../handover](../handover).

## What is where
| | |
|---|---|
| `src/main.js` | The story, input, cameras, people, traffic, page buttons |
| `src/world.js` | Loads and draws everything |
| `src/drive.js` | The auto's physics: three springs, tyres, balance |
| `src/toy.js` | The slide |
| `src/sky.js` | Bengaluru's time, sun and weather |
| `src/shaders.js` | All materials and light |
| `src/people.js` | Figures and their poses |
| `src/sound.js` | Every sound and the music |
| `blender/` | Models: `auto.py`, `district.py`, `props.py`, `people.py`, sharing `kit.py` |
| `build/` | Page builder, bundler, tests, recorder |

## Light
Each state of the street is worked out ahead of time in Blender and saved as a picture: `asleep`, `awake` (sunny), `cloudy` and `night`. A visitor downloads `asleep` and the one that matches Bengaluru at that moment. Rain uses `cloudy` with wet ground added in the shader. Files ending `_s` are for phones.

## Rebuild
Needs Python 3.13 with `bpy`, `pillow` and `numpy`, and Node with `three`, `@dimforge/rapier3d-compat`, `esbuild`, `@gltf-transform/cli` and `playwright`. `OUT` is any scratch folder holding Baloo 2 ExtraBold as `baloo.ttf`.
```sh
export PY=python NODE_MODULES=/path/to/node_modules
sh build/model.sh OUT auto && sh build/pack.sh OUT auto_lite      # also: props, people
python blender/district.py OUT build && sh build/pack.sh OUT city shutters
python blender/district.py OUT bake awake 3072 20                 # also: asleep, cloudy, night
python blender/encode.py OUT assets awake
python build/page.py && node build/bundle.mjs
```
Rebuilding the district changes the light map layout, so bake all four again.

## Test
```sh
node build/test.js http://localhost:8123/v4/play/        # plays the whole loop, touch, page sizes, weather
node build/record.js URL OUT film                         # also: posters, stats
```
`build/drive.test.mjs` checks the driving with no pictures.

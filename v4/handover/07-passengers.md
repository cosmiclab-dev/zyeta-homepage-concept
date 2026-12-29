# 07. Seven passengers

**Goal.** Seven people you can tell apart by outline alone. One already exists: the grandmother, `ajji()`.

**You may add or change only**
- `v4/handover/work/07-passengers/model.py`
- `v4/handover/work/07-passengers/passengers.glb`
- `v4/handover/work/07-passengers/joints.json`

**Read first**
- All of `v4/play/blender/people.py`. Import `loft`, `limb`, `head`, `face`, `arms`, `legs`, `tag`, `start` and `finish` from it
- `pictures/ajji.jpg`

**Make**
One mesh each, named exactly, on the same ten bones:
- `cellist`: tall, thin, a cello case on the back
- `cricketer`: pads, gloves, a bat under one arm
- `flower_seller`: broad, a wide flat basket of marigolds on the head
- `student`: short, a huge backpack, a rolled chart
- `plumber`: stocky, a coil of pipe over one shoulder
- `twins`: two children holding hands, as one mesh
- `dancer`: folk dress with a wide skirt and a tall headpiece

They have no names and no employer. Nobody is a joke.

**Budget**
- 6,500 triangles each
- 900 KB for the GLB file
- Ten bones, numbered as in `people.py`

**Check**
```sh
python3 v4/handover/check.py 07-passengers v4/handover/work/07-passengers/passengers.glb
```

**Done when**
- The check passes.
- In flat black, each one is still recognisable.
- Knees and elbows bend without holes: test a sitting pose and a walking pose, and save both as pictures.

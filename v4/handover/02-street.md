# 02. Street furniture

**Goal.** Small things that make a pavement feel used.

**You may add or change only**
- `v4/handover/work/02-street/model.py`
- `v4/handover/work/02-street/street.glb`

**Read first**
- `scooter()`, `cart()`, `crate()`, `drum()` in `v4/play/blender/props.py`
- `pictures/chai-stall.jpg`

**Make**
One mesh each, named exactly: `water_cooler`, `newspaper_stand`, `tender_coconut_cart`, `bicycle`, `hand_pump`, `bus_shelter`, `sugarcane_press`, `kite` (on a short string), `milk_crates` (a stack of three).

No readable words on anything.

**Budget**
- Triangles per mesh are in `budgets.json`, from 200 to 3,500
- 450 KB for the GLB file

**Check**
```sh
python3 v4/handover/check.py 02-street v4/handover/work/02-street/street.glb
```

**Done when**
- The check passes.
- A person 1.65 m tall could use each one: handles, seats and counters are at real heights.

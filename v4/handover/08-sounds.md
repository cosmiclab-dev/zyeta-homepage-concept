# 08. Street sounds, made in code

**Goal.** More life in the street, with no audio files.

**You may add or change only**
- `v4/handover/work/08-sounds/sounds.js`

**Read first**
- `v4/play/src/sound.js`, for the style and the helpers it uses

**Make**
One ES module with this shape:
```js
export const sounds = { name: { seconds: 1.2, play(ctx, to, t) { /* build Web Audio nodes, connect them to `to`, start at time t */ } } };
```
Eight sounds, named exactly: `bat_hits_ball`, `tea_poured`, `cycle_bell`, `pressure_cooker`, `temple_bell`, `koel_bird`, `shutter_rolls_up`, `crowd_cheers`.

**Budget**
- 14 KB of source for all eight
- Each at most 4 seconds, peak level between 0.05 and 0.9
- No clicks at the start or the end

**Check**
```sh
node v4/handover/check_sound.mjs v4/handover/work/08-sounds/sounds.js
```

**Done when**
- The check passes.
- Someone who has not read the list can name at least six of the eight.

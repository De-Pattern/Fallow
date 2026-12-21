# F0. The seam

Branch `island/f0-seam`, test `tools/play53.mjs` and `tools/test-seam.mjs`. Read `README.md` here first.
**This chunk goes first and every other leans on it.** It is small and must be exact: it builds what
section 4 of the README promises, and changes nothing a player on the mainland can see or hear inside
255 m of camp.

This chunk may edit `src/world/land.js`, `src/main.js` (two places only, named below), `src/game/save.js`
(one hook), `src/world/assets.js` (only if `model()` cannot be built without it) and create
`src/island/index.js`.

## Build

### `src/world/land.js` (pure; read it all first: `baseH`, `groundH`, `groundKind`, `SITES`, the waters)

1. Export `SEA_Y = -2.2`, `ISLE = { x: 0, z: 970, r: 260 }`, `DOCKS = { main: [0, 292], isle: [0, 706] }`,
   `MAIN_R = 290`.
2. `groundH(x, z)`: **unchanged to the last digit wherever `max(|x|, |z|) <= 255`** (test this over a grid
   against the function as it is on `main` before you touch it: keep a copy in the test). Outside that, the
   mainland's own height carried outward falls smoothly, over the band from 255 to about 290 (an uneven
   shoreline: push the 290 in and out by up to 14 m with the file's own noise, never nearer than 268), to
   0.6 m below `SEA_Y` at the shore and on down to a sea bed 34 m below `SEA_Y` by 60 m out. The island
   rises from the same bed: a low dome, shore at `ISLE.r` (uneven by up to 12 m), 1.2 to 3 m above the sea
   across the suburb, a gentle rise of 6 m to the forest's middle, with the file's own small roughness; flat
   within 1 cm across a 30 m disc at `DOCKS.isle` and a 14 m ramp down to the water there, and the same at
   `DOCKS.main`.
3. `region(x, z)`: `'main'` where the mainland's ground is above `SEA_Y`, `'isle'` where the island's is,
   else `'sea'`. `depth(x, z)`: metres of water, 0 on land.
4. `groundKind(x, z)`: unchanged inside 255. In the shore band: `'mud'`, `'shingle'` or `'reed'` by noise
   and height. On the island a default of `'lawn'` in the ring and `'litter'` (forest floor) within 110 m
   of its centre; other chunks refine it by registering with `kindHook(fn)` (export it: the first hook that
   returns a string wins). Whatever reads `groundKind` for footsteps must get a kind it knows: map new
   kinds onto existing footstep grounds in one table here (`STEP_AS`), so nothing rings wrongly.

### `src/main.js`

1. The limit in `collide()` (`P.x = clamp(P.x, -255, 255)` and the same for z): replace with the seam's
   `bound(P)`: on foot the walker cannot enter water deeper than 0.9 m (pushed back along the slope to
   where it is 0.9 m: wading the shallows is allowed, as in the mere; read how `mere.js` handles wading and
   do not double it) and cannot leave the square of 1,300 m round the midpoint between camp and island;
   while `afloat()` the walker's place is the boat's and `collide` is skipped.
2. One call each to `island.init(scene, ...)` after the world is built and `island.frame(dt, t)` in the
   loop, placed beside the calls of the modules most like it. Nothing else.

### The mainland's ground beyond 255 m

The terrain mesh in `src/world/ground.js` covers a square of its own size (`TW`): read it. If it already
reaches 300 m, nothing is needed. If not, **do not resize it** (that would change the look and the cost of
the whole mainland): `index.js` builds a skirt, a ring mesh from the terrain's edge out to 60 m past the
shore, using the same ground material with the shore's kinds, so there is no seam to see where they meet
(same heights along the join, same normals: take both from `groundH`). The island's own ground is built by
the streets chunk, not here; put a plain ground mesh of the island's shape under `part('isle-ground')` only
as a stand-in it will replace, behind `TAKEN`.

### `src/island/index.js`

`init`, `frame`, `part`, `model`, `node`, `keep`, `afloat`, `setAfloat(v, boat)`, `on`, `emit`, `bound`,
`TAKEN` (a set of stand-in names other chunks claim), exactly as the README describes.

- `part`: awake within `r + 150` m of the walker (or boat), asleep beyond `r + 220` (the gap stops
  flicker). At most one `build` a frame, nearest first. Building may take long: spread it by letting
  `build` be an async function and awaiting it without blocking the loop. Sleep hides the group; after
  90 s asleep its geometries, materials and textures are disposed (only those not shared: mark shared ones
  as the game's loaders do) and it is built again on waking. Mainland modules are not parts and are not
  touched, **but** export `far()`: true when the walker is more than 420 m from camp, which later chunks
  may use to rest mainland work; do not wire that yourself.
- `model(name, size)`: read `src/world/assets.js` (`prop`, `parts`, `model`, `lateModels`) and
  `src/game/dress.js` (how made models are fitted after the game is up). Return at once a group holding the
  labelled box; when `made_<name>.glb` is found (now or loaded late) put the model in the group and remove
  the box, scaled so its bounding box matches `size` only if it differs by more than 5% (and say so in the
  console once: a model of the wrong size is a fault in the model). Models for the island load only when
  first asked for, never at the game's start. The label: the name, drawn on a small canvas texture shared
  by all boxes of that name.
- `keep(name, get, set)`: read `src/game/save.js` (`MORE`, `pack`, `unpack`): add the island's fields
  through the hook the file already has for modules (if `MORE` is that hook, use it; one line there if a
  registration is needed). An old kept game without the fields must load as before.
- `on` / `emit`: a plain synchronous bus; an event with no listener is dropped; a listener that throws is
  caught, logged once, and does not stop the others.

## Checks

`node tools/test-seam.mjs` (pure, in node):
- `groundH` equals the old function at 40,000 points inside 255 to within 1e-9.
- Along 72 rays from camp outward the height never rises between 255 and the shore by more than 0.3 m, is below `SEA_Y` by 300 m, and the shore lies between 268 and 304 m.
- `region` is `'main'` at camp, `'sea'` at `[0, 500]`, `'isle'` at `[0, 970]` and at `[0, 720]`; `depth` is 0 on land and over 25 at `[0, 500]`.
- Both dock discs are flat within 1 cm; the island's ring is between 1.2 and 3 m above `SEA_Y` at 200 points.
- Every kind `groundKind` can return anywhere has an entry in `STEP_AS` or is one the footsteps already know.

`tools/play53.mjs`:
- A new game starts and plays as before: `tools/play37.mjs` and `tools/play7.mjs` also pass.
- Walking south from `[0, 250]` the walker stops where the water is 0.9 m deep and can go no further; `region` there is `'sea'` or the last of `'main'`.
- A test part registered at `[0, 970]` is not built at camp, is built when `P` is set to `[0, 760]`, sleeps when `P` returns to camp, and after 90 s its geometries are disposed (`renderer.info.memory` falls back to within 2 of before).
- `model('nothing_by_this_name', [1, 2, 3])` gives a box 1 by 2 by 3 standing on the ground; `model('made thing that exists', ...)` (use one the mainland has, such as `boulder`) gives that model.
- A game kept before this change (make one from `main` first and store it in the test) loads; a game kept after it loads with a `keep` field restored.
- Frame time and draw calls at camp, on low and on high, are within 2% of `main`'s on the same machine in the same minute (run each three times, alternating).
- From `[0, 254]` looking south at noon in clear weather, no gap, step or change of colour shows where the terrain meets the skirt (a picture, looked at).

## Pictures (`docs/island/shots/f0-seam.jpg`)

The south shore from `[0, 250]`; the join of terrain and skirt close, from 3 m up; the shore from the west
side; a stand-in box with its label; camp, before and after, side by side (they must be the same).

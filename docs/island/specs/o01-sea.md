# O1. Sea and shore

Branch `island/o01-sea`, worktree `../Fallow-o01-sea`, test `tools/play39.mjs`. Read `README.md` here first.

## Build (`src/island/sea.js`)

1. **The sea.** One water surface at `land.SEA_Y` wherever `land.region` is `'sea'`, out to the fog. Use the
   game's own water material and `wavy` from `src/world/ripples.js` (read how `mere.js` gives the shallow
   water its surface and rings), so a thing dropped in it rings it as it does the mere. It follows the
   walker (a large plane recentred in steps of its grid, so the pattern does not swim). No visible edge at
   any quality.
2. **The mainland's shore.** Between 255 m and about 290 m from camp the ground now falls to the sea (the
   seam's `groundH` already does this). Dress that band all the way round: reed clumps, mud, shingle, a tide
   line of weed and small debris, instanced, thinning on low. Nothing here may cover or move anything that
   exists inside 255 m.
3. **Standing things.** From `island.model('water_stakes', ...)`'s five nodes, scatter about 60 near each
   shore (fixed seed), thinning to none 120 m out. Each is an `addObj` thing (wood or steel) with
   `isle: 'stake'` and so on.
4. **Three clear places** on the crossing, at `[-60, 420]`, `[45, 520]`, `[-20, 615]`, each about 70 m
   across: the surface there turns clear over a smooth edge of 15 m (less reflection, a dark teal depth
   colour), and 30 m down stands one of `island.model('drowned_tree_a' | '_b' | '_c', [30, 38, 30])`, drawn
   darkened and softened by depth (fog by depth in its material; no post-processing), unlit by lamps. The sea
   bed is not seen. Export `clearAt(x, z)` giving 0 to 1, for the boat and the engine to read later.
5. The existing fish (`fauna.js`, `mere.js`: read, do not edit) are not moved; add a small school of the
   same fish models near each dock in `sea.js`, swimming slow loops under the surface.

## Checks (`play39`)

- At `[0, 300]` and `[300, 0]` `land.region` is `'sea'` and a water mesh is under the camera; at `[0, 0]` none of your meshes is visible.
- Walking from `[0, 250]` south, ground height falls monotonically to below `SEA_Y` by z 292.
- `clearAt` is above 0.9 at each centre and 0 at 60 m from it; a drowned tree is in the scene below each.
- A stone's `ring` (call what `mere.js` calls) at the sea makes a ring there.
- No console errors; frame time at `[0, 300]` on low within 15% of the same view of the mere.

## Pictures (`docs/island/shots/o01-sea.jpg`)

The south shore from land; the sea from 2 m up at `[0, 400]`; a clear place from 2 m up looking down at 40
degrees; the same on low; the stakes near shore in fog.

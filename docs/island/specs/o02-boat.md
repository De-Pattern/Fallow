# O2. Dock and boat

Branch `island/o02-boat`, worktree `../Fallow-o02-boat`, test `tools/play40.mjs`. Read `README.md` here first.

## Build (`src/island/boat.js`)

1. **Docks.** `island.model('dock_timber', [1.6, 1.4, 14])` at `land.DOCKS.main`, running south into the
   sea; `island.model('dock_concrete', [3, 1.6, 16])` at `land.DOCKS.isle`, running north. Decks are walkable
   (read how `places.js` makes a floor the walker stands on). A trodden path from the mast site
   (`land.SITES.mast`) to the timber dock: dress only, in your own file.
2. **The boat.** `island.model('boat', [1.7, 0.7, 5.5])` with parts `oar_left`, `oar_right`. It floats at
   `SEA_Y`, bobs a little, lies at the dock last used. Its hull is an `addObj` thing (wood, `isle: 'boat hull'`).
3. **Aboard.** Looking at it from a dock or from shallow water offers `E` step in. Aboard, the walker is
   seated on the thwart (`G.afloat = true`; the walker's own movement is off, the view turns freely with the
   mouse through 360 degrees and the boat does **not** turn with the view). `E` at a dock, or where the
   depth under the bow is under 0.6 m, steps out onto the nearest standing ground.
4. **Rowing with the walking keys** (read `src/game/input.js` for how movement is read, including the stick
   on a pad and the touch stick; use the same values, do not read keys yourself): forward and back are a
   stroke ahead or astern, left and right turn her. She has mass: speed goes toward 3.2 m/s (5 with the run
   key) with a time constant of about 2.5 s, turns at up to 35 degrees a second, drifts to rest in about
   8 s, and slides a little sideways in a turn. Each stroke is a real stroke: the oars swing through a cycle
   of 1.6 s while a key is held, the push comes in the middle third, and each catch calls the sea's `ring`
   at the blade and a drop splash. Export `stroke` events (`boat.on('catch' | 'release' | 'knock', fn)`) for
   sound to be hung on later; use the existing water-splash sound the mere uses for now.
5. She cannot leave `'sea'`: against land or a dock she stops softly with a `knock`. She cannot be lost:
   if the walker is ashore and more than 400 m from her, she is at the dock nearest the walker.
6. **Seats.** Export `seats()`: five world positions and facings on the benches and one in the bow, updated
   each frame, for passengers to be put on by other chunks. The dog (`src/game/dog.js`: read, do not edit;
   it exposes its position) takes the bow place when the walker boards within 6 m of it: do this by the
   hook `dog.js` already has for being carried or placed, and if it has none, leave the dog ashore and say
   so in your report.
7. The recorder can be held and used aboard exactly as ashore. `island.save('boat', ...)` keeps where she
   lies and whether the walker is aboard.

## Checks (`play40`)

- Boarding at the timber dock sets `G.afloat`; holding forward for 20 s moves her more than 40 m south and under 5 m east or west; releasing, speed falls under 0.2 m/s within 12 s.
- Left for 3 s turns her between 60 and 110 degrees; the camera's yaw is unchanged by it.
- Driven at the island dock, `E` puts the walker on the dock, standing, `G.afloat` false.
- Driven at the mainland shore away from a dock she stops and does not enter `'main'`.
- A kept game made aboard mid-sea loads aboard at the same place.
- `seats()` returns six places inside the hull's box.

## Pictures (`docs/island/shots/o02-boat.jpg`)

The timber dock with the boat tied; aboard looking over the bow; aboard looking back at the oars
mid-stroke; the island dock; the same four on low.

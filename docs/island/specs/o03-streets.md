# O3. Island ground and streets

Branch `island/o03-streets`, worktree `../Fallow-o03-streets`, test `tools/play41.mjs`. Read `README.md` here first.

## Build (`src/island/layout.js` pure data and arithmetic, no three.js; `src/island/streets.js`)

1. **`layout.js`** is the one table every later chunk reads. Island centre `C = [0, 970]`. It exports:
   - `ROADS`: the shore road from the dock (`[0, 706]`) south to `[0, 800]`; four streets off it forming a
     loose grid between z 760 and z 880, x −200 to 200, named LINDEN, 4TH, ALDER, 2ND; a road east to the
     office at `[70, 800]`; a long cracked road round the forest's west side to the mall's car park at
     `[-170, 1090]`. Each a polyline with a width (6 m streets, 7 m main road).
   - `LOTS`: about 26 house lots along the streets, each `{ at, face, kind }` with `kind` one of `ranch`,
     `split`, `twostorey` (exactly one of each is `enter: true`, on different streets) and `shut_a/b/c` for
     the rest; the school at `[-120, 830]`; `OFFICE = { at: [70, 800], face }`; `MALL = { at: [-170, 1090], face }`;
     `CLEARING = [0, 975]`; `CAVE = [20, 1065]`; `FOREST = { at: C, r: 110 }`.
   - `POLES`: a utility pole every 38 m along one side of each street, with which have lamps (every second).
   - `roadDist(x, z)`, `lotAt(x, z)`, `onLawn(x, z)`.
   Node tests for these go in `tools/test.js`'s pattern in a new file `tools/test-island.mjs` (do not edit
   `tools/test.js`).
2. **`streets.js`** draws it: tarmac with cracks and a faded centre line, concrete kerbs and pavements,
   driveways, lawns gone to seed (instanced grass like the mainland's, read `flora.js`, with dock and
   seedheads), `island.model('streetlight_sodium', [0.4, 9, 2.5])` at each pole with wires sagging between
   (a tube or line mesh, one draw call a street), the yard things from `island.model` scattered by a fixed
   seed (mailbox at every lot, a hoop at five, bins, the stop and street signs at corners, the bus shelter
   and phone kiosk by the dock, cars in a third of the driveways, two bicycles on lawns), and the shut houses
   and the school. The three `enter: true` lots and the office and mall are left empty: mark each with a
   stand-in box so pictures show where they go, behind a flag another chunk turns off
   (`layout.TAKEN.add(name)`).
3. **Sodium light.** Lamps come on when the game's hour says dusk (read `sky.js` for the hour) and stay on
   till dawn; in fog by day they are on too. Each lit lamp is a glow sprite at the head, a soft cone mesh
   below it (additive, faded by fog density from `uniforms.js`), and an orange pool on the ground (a decal
   or a term in your ground material by distance to the nearest lamp; no real lights). On high only, the
   nearest two lamps may be real spot lights. One lamp in six flickers; one is dead.
4. Every yard thing and every car, pole, sign, bin and mailbox is an `addObj` thing with a nearest present
   material and an `isle:` field. Mailbox doors and flags, bin lids, car doors and swings move when used
   (`E`), on their named parts.

## Checks (`play41`)

- `node tools/test-island.mjs`: every lot is at least 4 m from a road edge and inside the island; no two lots overlap; exactly three are `enter`; all of `OFFICE`, `MALL`, `CLEARING`, `CAVE` are in `'isle'`.
- Standing at `[0, 760]` at dusk: at least six lit lamp sprites visible; at noon in clear weather none.
- Walking the shore road from the dock to z 800 the ground under the walker is `'road'` throughout.
- A mailbox within reach can be struck (a voice starts) and its door opened.
- Draw calls added when awake on low: report the number; it must be under 220.

## Pictures (`docs/island/shots/o03-streets.jpg`)

From the dock looking inland at dusk; LINDEN street at dusk down its length; the same at noon in fog; a
lawn and mailbox close; a top-down view of the whole layout from 400 m (fog off) with the stand-ins showing.

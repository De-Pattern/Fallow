# O14. The whole crossing, measured

Branch `island/o14-check`, worktree `../Fallow-o14-check`, tests `tools/play51.mjs` and `tools/play52.mjs`.
Read `README.md` here first. Runs last, when everything else is on `main`. It adds tests and a report and
changes no game code; if it finds a fault it describes it and stops.

## Build

### `tools/play51.mjs`: one play-through, start to end, in a new game

Driven by the game's own keys and state through `tools/lib.mjs`, moving the walker in steps where walking
would take minutes (as `tools/play36.mjs` and `play37.mjs` do), each stage a check:

1. Camp to the timber dock; step in; row to the first clear place; `clearAt` above 0.9 and a drowned tree below.
2. On to the island dock; the picture's grade is on by then (read its strength from the module) and was off at the mainland dock.
3. Step out; walk to LINDEN street; a lamp is lit at dusk; a mailbox sounds.
4. Into each of the three houses, the office (all three floors) and the mall (both floors); in each, one named thing sounds and one part moves.
5. Into the forest; `depth` high at the clearing; a green lamp lit at noon.
6. Down the cave; take the three tools; lean in to the wall; a scalpel stroke changes its data, a voice sounds from the wall while the hand rests on it, and the wall's picture differs before and after.
7. To a first being; a hand laid on it changes its surface there and a voice sounds from that place.
8. To the five; ask; find one of each half; give; ask them to come; lead them to the dock; all five seated; row home; lead them to camp; all five seated at the fire.
9. Lean in to the composer; set four notes in each of two lanes; arm a third, record, play three notes from the keyboard; save.
10. Lean out; have them play; over 10 s voices start for at least three lanes at the notes' times within 20 ms on the engine's clock; stop.
11. With the recorder running through 10, a take is kept, it is not silent, and it appears on a pad of the sampler.
12. Keep the game, begin again from it: the five are at the fire, the arrangement is there, the wall is as carved.

### `tools/play52.mjs`: what it costs

- At six places (camp, the timber dock, mid-sea over a clear place, LINDEN street at dusk, the mall's
  atrium, the forest clearing) on low, medium and high: frame time as the mean and the worst of 300 frames
  after 5 s of standing still, draw calls, triangles, textures and geometries in memory
  (`renderer.info`). Print a fixed-width table. Compare camp's numbers with the same build with the island
  never visited, and with the tag `v0.20` built beside it (a worktree of the tag): camp must not be more
  than 5% slower.
- On an emulated phone on low: the same at camp, mid-sea and LINDEN street, and the time from opening the
  page to the door being offered.
- After a round trip (camp, island, camp): textures and geometries in memory at camp, compared with before
  leaving. The island's must have been let go (within 10% of before).
- Sizes: `dist/` in megabytes, `public/scan/models/` in megabytes, and how much of each is the island's.

### `docs/island/MEASURED.md`

The two tests' output as run, the date, the machine's processor and graphics card as the tools report them,
what else was running if the processor was busy (measure and say; do not stop anything you did not start),
and a short list of anything over budget: more than 33 ms mean on low at any place on the desktop, more
than 300 draw calls anywhere on low, camp slower than 0.20 by more than 5%, memory not let go.

## Checks

- `play51` prints `ALL PASSED`, or every failing stage is listed in the report with what was seen.
- `play52` completes and its table is in `MEASURED.md`.
- `npm test`, `node tools/test-arr.mjs`, `node tools/test-island.mjs` pass.
- Nothing in `src/` differs from `main`.

## Say plainly in the report

That nothing here was heard by ear; which stages were stepped past and not walked; and that an emulated
phone is not a phone.

# The island: who builds what

Changed 21 December 2026 on the owner's word: **Opus sessions build every chunk.** This session (Fable)
wrote the specs, reads each finished branch against its spec, merges it or sends it back, and does the
release. That keeps the costly model to reading and deciding.

The handoff an Opus session needs is `specs/README.md` (the rules, the seam's interface, and the bar: what
the owner likes and what he has sent back) plus one spec file. Nothing else has to be explained to it.

## How a chunk is run

1. Say here "start f0" (or any chunk whose needs are merged) and this session starts an Opus session for
   it in its own worktree. Or open a new session yourself on the Opus model in this folder and say:
   *"Build docs/island/specs/f0-seam.md. Read docs/island/specs/README.md first, all of it."*
2. It works only on its own branch, pushes nothing, and ends with a report.
3. Say here "f0 is done". This session reads the diff against the spec, runs its tests and the engine's,
   looks at its pictures for the nine faults in the README, and merges it into `main`, or says exactly why
   not. A refused branch is thrown away and the chunk run again from the spec (corrected, if the spec was
   at fault). Branches are not patched by hand.
4. Chunks in one wave can run at the same time. Three at once is a sensible most on this computer: the
   play tests need the graphics card and time each other.

## The list

| # | Chunk | Spec | Needs | What it is |
|---|---|---|---|---|
| F0 | The seam | `f0-seam.md` | nothing | Sea level and the island's ground in `land.js`, the walk limit, `src/island/index.js` (parts that wake and sleep, stand-in models, the bus, the save). First; everything leans on it. |
| F1a | The deep engine: design | `f1-deep.md`, stage A | nothing | Reads the owner's four synthesizer repositories and writes `DEEP-DESIGN.md`. Stops for the design to be read. |
| O11 | The composer | `o11-composer.md` | nothing | The arrangement as data (`arrcore.js`) and the field computer's screen: five tracks, the drum's six rows of 16 steps, note grids, transport, SAVE. Silent. |
| O1 | Sea and shore | `o01-sea.md` | F0 | The sea to the horizon, the mainland's shore, things standing in the water, the clear places and the drowned trees. |
| O2 | Dock and boat | `o02-boat.md` | F0 | Both docks, the boat, stepping in and out, rowing with the walking keys, seats. |
| F7 | The tape grade | `f7-grade.md` | F0 | The island's picture, faint, faded in on the crossing. |
| O7 | The forest | `o07-forest.md` | F0 | Trees, roots, big leaves, green lamps, the clearing. |
| O8 | The cave | `o08-cave.md` | F0 | Mouth, passage, chamber, the hollow left for the wall, the tools. |
| O12 | Models in | `o12-models.md` | F0 | Each batch of models from the generator checked against its brief, processed, photographed. Run again for every batch. |
| F1b | The deep engine: build | `f1-deep.md`, stage B | F1a accepted | `src/deep.js`: formant FM, strike and the physical models, carved tables, the drum voices; three hooks in the engine. |
| O3 | Island ground and streets | `o03-streets.md` | F0, O1 | The layout every building reads, roads, lawns, poles, sodium lamps, yards. |
| O4 | Three houses | `o04-houses.md` | O3 | The entered houses and everything in them. |
| O5 | The office | `o05-office.md` | O3 | Corridors, tube light, carpet, the machines, the lift, the lit screen. |
| O6 | The mall | `o06-mall.md` | O3 | Outside and in, the atrium, neon, rain through the roof. |
| O9 | The island's animals | `o09-fauna.md` | O3, O7 | Three birds, the glider, lamp insects, the frog. Silent until F5. |
| O10 | The five who follow | `o10-five.md` | O2, O7 | The consort: meeting, the two halves, following, the boat, the fire. Silent. |
| F4 | The five instruments | `f4-instruments.md` | F1b | The consort's voices, each with its own fixed echo and room. |
| F2 | The crystal wall | `f2-wall.md` | F1b, O8 | One table of heights that is both the mesh and the sound; the tools; playing it. |
| F3 | The lustres | `f3-beings.md` | F1b, F2, O7 | The oil-film skin, impressions that stay and travel, the skin as a table. |
| F5 | The island's voices | `f5-voices.md` | F1b, O3 to O9 | Every `isle:` thing, machine, lamp and bird given its real voice; the island's weather. |
| F6 | The performance | `f6-performance.md` | F4, O10, O11 | The composer playing on the engine's clock, playing in from the keyboard, the five playing with their hands on their notes, the file at the bedroll. |
| O13 | Fingers, pad, manual | `o13-controls.md` | O2, O11, F2 | The boat, the wall and the composer on a phone and a pad; the manual and the `H` list. |
| O14 | The whole crossing, measured | `o14-check.md` | everything | One play-through from camp to the performance; frame times, memory and sizes. |
| R | Release | this session | everything | The numbered release to the web, Windows, Android, the store and the iPhone file. |

**Waves. 1:** F0, F1a, O11. **2:** O1, O2, F7, O7, O8, O12, F1b. **3:** O3, then O4, O5, O6, O9, O10, F4, F2.
**4:** F3, F5, F6, O13. **5:** O14, R.

**A first release without the island** after F0, O1, O2 (and F5's boat sounds, or the stand-in splash): the
sea, the dock, the boat and the clear places, with fog where the island will be.

## What can go wrong, and what guards against it

- **The engine.** Every sound in the game runs through one file. The new engine is a separate file joined
  at three lines, and the test demands the old engine render bit for bit the same with and without it.
- **Sound nobody has heard.** No session can hear. Each sound spec says what to measure, and every number
  that shapes an instrument sits in one table so it can be turned when the owner has listened. Expect
  rounds of listening on F4 and F5.
- **Look.** Each spec asks for pictures beside the mainland's nearest equal, and a pass over the nine
  faults the owner has sent back before. This session looks at every sheet before merging.
- **Fourteen branches colliding.** Each chunk has its own files; shared files are named in the spec or
  forbidden.
- **Models not arrived.** Every chunk builds against labelled stand-in boxes of the right size, so nothing
  waits and nothing rough is left in by mistake.

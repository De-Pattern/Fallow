# The island: who builds what

Nothing starts until the owner has read `PROPOSAL.md` and said go.

**Fable** (this session) is the architect: it builds the seam everything hangs from, the deep engine, the
carving, the beings' skin, the instruments' voices and the performance, and it reviews and merges every
other branch. **Opus** (separate sessions) builds the chunks marked Opus from the spec files in `specs/`,
each on its own branch in its own worktree, touching only the files its spec names.

## How a chunk is run

1. Fable merges `island/f0-seam` into `main` first. No Opus chunk starts before that.
2. For a chunk, open a new session on the Opus model in this folder and say:
   *"Build docs/island/specs/o01-sea.md. Read docs/island/specs/README.md first."*
   The spec tells it to make its own worktree and branch, so it never touches this session's files.
   (Or say "start o01" here, and this session starts that Opus session itself.)
3. When it reports done, tell Fable: *"o01 is done."* Fable reads the diff against the spec, runs its test
   and the engine tests, looks at its pictures, and either merges it into `main` or says exactly why not.
   A refused branch is thrown away and the chunk run again from the spec (corrected if the spec was at
   fault); branches are not patched up by hand.
4. Chunks in the same wave below can run at the same time. A later wave waits for the earlier one's merges.

## The list

| # | Chunk | Who | Branch | Needs | What it is |
|---|---|---|---|---|---|
| F0 | The seam | Fable | `island/f0-seam` | nothing | Sea level, the island's place and ground in `land.js`, the walk limit moved out, `src/island/index.js` (parts that build when near and sleep when far), stand-in shapes for models not yet made, the save's new fields. Small, and everything else leans on it. |
| O1 | Sea and shore | Opus | `island/o01-sea` | F0 | The sea to the horizon, the mainland's new shore, things standing out of the water, the clear places and the drowned trees. |
| O2 | Dock and boat | Opus | `island/o02-boat` | F0 | Both docks, the boat, stepping in and out, rowing with the walking keys, passengers' seats, the dog. |
| O12 | Models in | Opus | `island/o12-models` | F0 | The manifest, `tools/made.mjs` and `dress.js` taught the island's files; contact sheets of each as it arrives. Runs again whenever new models come. |
| O3 | Island ground and streets | Opus | `island/o03-streets` | F0, O1 | The island's layout table: roads, kerbs, lawns, poles and wires, sodium lamps, where every building stands. |
| O7 | The forest | Opus | `island/o07-forest` | F0 | Trees, hanging roots, ground plants, fungus, green lamps, the clearing with its cold fire ring. |
| O8 | The cave | Opus | `island/o08-cave` | F0 | The mouth, the passage down, the chamber with an empty hollow for the wall. |
| F1 | The deep engine | Fable | `island/f1-deep` | owner's sources | Formant FM, carved tables and the drum voices beside the present engine; render tests; `listen` files. |
| O4 | Three houses | Opus | `island/o04-houses` | O3 | The entered houses: rooms, doors, furniture, everything in them a thing that sounds (stand-in voices). |
| O5 | The office | Opus | `island/o05-office` | O3 | Three floors of corridor and rooms, tube light, carpet, the machines as things, the lift, the lit screen. |
| O6 | The mall | Opus | `island/o06-mall` | O3 | Outside and inside, the atrium, neon, escalators, the rain through the skylight, everything a thing. |
| O9 | The island's animals | Opus | `island/o09-fauna` | O3, O7 | The three birds, the glider, the lamp insects, the frog, the fish: where they are and how they move. Silent until F5. |
| F7 | The tape grade | Fable | `island/f7-grade` | F0 | The island's picture: bleed, lifted blacks, grain, drift, faded in on the crossing. |
| F2 | The crystal wall | Fable | `island/f2-wall` | F1, O8 | The carved surface, its tools, its look following its sound, playing it, saving it. |
| F3 | The first beings | Fable | `island/f3-beings` | F1, O7 | The oil-film skin, impressions that stay and travel, the skin as a carved table, their slow behaviour. |
| F5 | The island's voices | Fable | `island/f5-voices` | F1, O4 to O9 | The wrong birdsong, the lamps' hum, the new materials, every machine in the office and the mall given its real voice in place of the stand-ins. |
| O10 | The five who follow | Opus | `island/o10-five` | O2, O7 | Meeting them, the two halves to find, following in a line, seats in the boat, sitting at the fire. No sound. |
| O11 | The composer's slate | Opus | `island/o11-slate` | F0 | The arrangement as plain data (`arrcore.js`, tested in node), the slate close-up: lanes, grid of notes, transport, arm, save, eight arrangements. Plays nothing yet. |
| F4 | The five instruments | Fable | `island/f4-instruments` | F1 | The five voices, each playable from the keyboard the game has. |
| F6 | The performance | Fable | `island/f6-performance` | F4, O10, O11 | The slate playing on the engine's clock, recording from the keyboard into a lane, the five playing an arrangement with their hands on their notes, heard from where you stand. |
| O13 | Fingers, pad, manual | Opus | `island/o13-controls` | O2, O11, F2 | The boat, the wall's tools and the slate on a phone and a gamepad; `MANUAL.md`, the `H` list, the table's guide. |
| O14 | The whole crossing, measured | Opus | `island/o14-check` | everything | One driven play-through from camp to the fire with the five, frame times on low, medium and high at six places, the download's size. |
| F8 | Review and release | Fable | `main` | everything | Each merge above, then the numbered release to the web, Windows, Android, the store and the iPhone file. |

Waves: **1** F0. **2** O1, O2, O12, O7, O8, O11, F1, F7. **3** O3, then O4, O5, O6, O9, O10, F2, F3, F4. **4** F5, F6, O13.
**5** O14, F8.

**A first release without the island** is possible after F0, O1 and O2 alone: the sea, the dock, the boat and
the clear places, with fog where the island will be. Proposed in `PROPOSAL.md`, question 4.

## What Fable keeps and why

The parts where a wrong decision is expensive or where the result is judged by ear and eye: one shared seam
(so fourteen branches do not collide), the engine (it is one class that everything depends on and a slip in
it breaks every sound in the game), the wall and the skin (their whole worth is that look and sound are the
same data), the instruments, and the performance's timing. Everything else is laid out by a spec with a
test, so it can be built without this session's context.

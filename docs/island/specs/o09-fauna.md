# O9. The island's animals

Branch `island/o09-fauna`, worktree `../Fallow-o09-fauna`, test `tools/play47.mjs`. Read `README.md` here
first. Needs O3 and O7 merged.

How the mainland's animals are made and moved is in `src/game/fauna.js`, `creature.js` and `moor.js` (clips
kept in time with how fast the game moves the animal): read them and build in that manner. Do not edit them.
No mainland animal may appear on the island, and none of these on the mainland.

**They are silent in this chunk.** Wherever an animal would call, it plays its `call` clip and emits an
event (`fauna2.on('call', { kind, at, size, mood })`); the calls are synthesized later by someone else from
those events. Do not start any voice for a call.

## Build (`src/island/fauna2.js`)

1. **`bird_streetlamp`**: flocks of 5 to 9 on the wires and lamp arms of the suburb. They perch facing the
   same way, shuffle along the wire, call one at a time (never two at once in a flock: one calls, then after
   0.4 to 0.6 s the **same** bird calls again), lift off together when the walker comes within 9 m, wheel
   once and settle two poles on. At dusk they gather on the wires nearest the dock.
2. **`bird_wader`**: four on the island: two in the shallows by the dock, one on a car roof, one in the
   mall's fountain when it holds water. They stand for minutes, take three slow steps, and stretch the neck
   straight up to call. They do not flee; at 4 m they turn the head to the walker and hold.
3. **`bird_canopy`**: six in the forest's crown. Mostly heard (events) and seen as a shape crossing a gap:
   every 40 to 120 s one flies a straight heavy line between two giants above the walker.
4. **`glider`**: about ten on trunks in the forest. One clings head-down, leaps when the walker is within
   6 m or at random every few minutes, glides a falling line to another trunk 12 to 25 m off, lands, climbs.
5. **`lamp_swarm`** round every lit lamp on the island (the forest's nine are placed by the forest chunk: do
   not double them; add the suburb's): slow irregular orbits that tighten when the lamp flickers.
6. **`frog_glass`**: on big leaves in the forest and, wrongly, a few indoors: on an office desk, on the
   mall's kiosk. They pulse; they call in turn round the walker in a ring (events), and all stop at once
   when the walker moves quickly, starting again one at a time.
7. **`pool_fish`** are placed by the mall and cave chunks; add none.
8. Each animal is also a thing with `isle:` so it can be brushed or blown at like the mainland's (read
   `breath.js`: animals take the word "brush its coat", never "blow on it"; birds take "its feathers").
9. Animals sleep with their part of the island (`island.part`), and counts halve on low.

## Checks (`play47`)

- On LINDEN street at least one flock of 5 or more is perched on a wire, all within 15 degrees of one heading; approaching to 8 m makes every bird of it airborne within 2 s, and all are perched again within 30 s.
- Over 60 s a flock emits `call` events and no two overlap; at least one pair comes from the same bird 0.4 to 0.6 s apart.
- A glider's flight starts and ends on a trunk and loses height throughout.
- Frogs' events stop within 0.5 s of the walker running and resume within 20 s of stopping.
- No animal of the mainland's kinds exists within the island's radius; none of these within the mainland's.
- No voice is started by this file for any call.

## Pictures (`docs/island/shots/o09-fauna.jpg`)

A flock on a wire at dusk; the flock in the air; a wader on a car roof; a glider mid-glide; a frog on a
desk; insects round a sodium lamp.

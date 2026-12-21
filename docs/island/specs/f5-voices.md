# F5. The island's voices

Branch `island/f5-voices`, tests `tools/test-voices.mjs` and `tools/play57.mjs`. Read `README.md` here
first (section 5, faults 5 and 6, are about exactly this chunk), `CLAUDE.md`'s "Sound model",
`docs/island/DEEP-DESIGN.md`, and how the mainland already does each kind of thing: `MATS` and `bird` in
`src/engine.js`, `caw` in `src/game/fauna.js` (after it was made rarer and more varied: that is the
standard), `src/game/weather.js`, `src/game/space.js`, `src/game/radio.js` (a machine with a synthesized
voice). Needs F1 merged, and as many of O3 to O9 as are on `main`: voice what is there, list what was not.

Every island thing was made with a stand-in material and a field `isle: '<what it is>'`, and every animal
call and machine action is an event with no sound. This chunk gives each its real voice. It may edit
`src/engine.js` **only** to add entries to `MATS` (new materials are data) and may add to `src/deep.js`
only presets (data), not code; anything more goes in the report as a request.

## Build (`src/island/voices.js`, and data in the engine files as allowed)

1. **The table.** `grep` every `isle:` on `main` and every event the island chunks emit; write them all in
   `docs/island/VOICES.md` with what each will be, before building. Nothing may be left on its stand-in
   without a line saying why.
2. **New materials** in `MATS` (modes, damping, brightness by size, as the existing ones are made; read
   how a mainland thing of similar stuff is tuned and measure its render before choosing numbers): vinyl
   siding (dull, short, a papery rattle), sheet aluminium (the mailbox, the bus shelter: thin, bright,
   quick), hollow moulded plastic (the slide, the bin: a low boxy thud), laminate on chipboard (desks),
   mineral ceiling tile (almost dead), carpet (dead; footsteps on it: add the ground to `STEP_AS`'s
   target or a foley preset: soft, no top at all), plate glass (large, low, long), neon tube (thin glass:
   high, short, with a faint electrical buzz if lit), wet broad leaf (a slap with a spray of drips),
   buttress (a hollow wooden wall: low, drum-like, long; the best drum on the island, make it so), aerial
   root and liana (rope-like: a dull twang), bracket fungus (a soft knock), crystal (between glass and
   ice, sweeter, long), concrete panel, hollow steel pole, chain-link (a rattle that runs along the
   fence), brick, tarmac, asphalt shingle.
3. **Machines**, each from its events, each a small synthesized mechanism and not a tone (the formant FM
   and `strike` voices are for this): the dot-matrix printer (`line`: the head's buzz as a burst train at a
   few hundred hertz through a small plastic body, the carriage return's thump, the platen's ratchet, the
   paper's tear), the fax (`send`: a handshake of warbling tones that is **not** any real protocol's,
   then the feed motor), the desk phones (a ring that is two detuned FM bells with a beat, used rarely:
   see 6; line buttons click; the handset's hook), the photocopier (the lamp's pass: a rising whirr and a
   clunk), the computer that is on (fan, a disk's seek chatter, a soft high whine kept under −40 dB), the
   typewriter, the shredder, the water cooler's glug, the clock that runs (a tick at exactly one a second,
   very quiet), the adding machine, the lift (`call`, `open`, `move`, `arrive`: a chime that is slightly
   flat on arrival), the failing tube (`flicker`: the ballast's hum at mains frequency and its harmonics,
   a plink at each restrike), the fridge's hum with a compressor that cuts in and out every few minutes,
   the television's snow, the escalators (silent: they are stopped; the handrail squeaks when pushed), the
   kiddie ride (a wheezing motor and one bar of a tune that is no real tune, slowing and flat), the
   arcade cabinet (dead; its buttons and stick clack), the gumball crank, the payphones (a dial tone
   that is a slightly wrong interval), neon (`buzz`).
4. **Lamps.** Each lit sodium lamp hums: a low mains hum with a slow beating, very quiet, heard only when very close (it begins at about 5 m and
   is still soft at the foot of the pole: see "The owner on how each place sounds" at the end), and a
   warm-up when it comes on at dusk (a rising buzz over 20 s, a tick). The green lamps hum a fourth higher
   and steadier, and their hums are **in tune with each other** across the forest, so walking between
   them is walking through a slow chord. The lamps' hum carries on the island's warm wind (see 7).
5. **The wrong birds** (`fauna2`'s `call` events; no sample, no real species, nothing shrill): built on the
   formant FM voice.
   - `streetlamp` bird: a phrase of 7 to 13 notes, too many for a bird, pitched **between** the notes of
     any scale (step sizes drawn from 130 to 170 cents), falling where a bird's would rise; the same bird's
     second call half a second later is the same phrase a quarter tone lower. Weight between 1.5 and
     4 kHz, never above 5.
   - `wader`: one long note that bends down a fifth and is joined halfway by a second voice a slightly
     wrong octave below, like two throats; rare.
   - `canopy` bird: a low hollow double knock and a rising formant sweep, nearer a voice than a bird;
     heard far off through the trees with the forest's reverberation.
   - frogs: a ring of single clicks with a pitched formant, each frog fixed on its own pitch, the ring
     making a slow pattern that never repeats exactly; all stopping at once.
   - glider: nothing but a soft flap of skin and the landing's pat.
   - Each kind: the standard set by the crows after they were sent back: one call in a long while per
     animal, the gap varied widely, never two of a kind overlapping, every call different in pitch, length
     and count, quiet enough to be background.
6. **Rarity of the uncanny.** A phone rings in the office once in a long while (20 to 50 minutes of time
   spent on the island), once, from a floor the walker is not on, and stops as the walker reaches the
   room. The fax starts by itself about as often. Never both in one visit to the building.
7. **Weather** (`weather.js`: read; this file may register with it through the hook it has for a place's
   weather if there is one, and must ask for one in the report if not): on the island, more still fog,
   finer rain (the rain's grains smaller and brighter on leaves, duller on roofs: each roof material
   answers rain as itself: shingle, flat felt, the mall's skylight glass, the office's panels, car roofs),
   a warm steady wind, thunder rarer and further. Rain on broad leaves in the forest is the island's
   signature sound: a slow heavy patter of large single drops (`forest2`'s `drop` events), each a wet slap
   with its own pitch by leaf size.
8. **Rooms** are already given to `space.js` by the building chunks; here, check each sounds as it should
   (the atrium long and wide, the corridor a flutter, the cave chamber long and dark, a carpeted office
   nearly dead) by rendering a strike in each and measuring its decay, and correct the surfaces' absorption
   where `space.js` lets a room declare it.
9. **The boat** (`boat` events `catch`, `release`, `knock`): the oar's catch (water, the engine's own
   pouring and splash grains), the rowlock's creak (friction, wood on iron, different every stroke), water
   along the planks rising with speed, the knock of hull on dock; over a clear place (`sea.clearAt`) the
   top of all of it is rolled off and the wind drops.

## Checks

`node tools/test-voices.mjs`:
- Every new material: a strike renders, is not silent, decays within its expected time, and its spectral weight sits where the table in `VOICES.md` says; the buttress has the lowest fundamental and the longest decay of the woods; ceiling tile and carpet are the shortest.
- No incidental voice (materials struck at normal force, footsteps on every island ground, every machine, every lamp) has its spectral weight above 4 kHz or a single partial standing more than 12 dB proud above 3 kHz.
- Each bird call: 200 renders with different seeds are all different, none has weight above 5 kHz, the streetlamp bird's steps fall between 130 and 170 cents, and the second call of a pair is 40 to 60 cents below the first.
- Over a simulated hour with every animal present, no two calls of one kind overlap, and the mean gap per animal is over 40 s.
- The green lamps' hums are within 3 cents of a just chord; the sodium lamps are not in tune with them.
- The fax's tones match no standard signalling frequencies within 15 Hz (list those you checked against).
- Rain on each roof material renders differently (pairwise spectral distance over a threshold).

`play57`: in the built game every `isle:` thing present on `main` starts its real voice when struck (none
still on a stand-in unless listed), each machine's action makes sound, a lit lamp hums at 2 m, is inaudible (under −60 dBFS at the ear) at 8 m, and with rain on, standing in the forest, drop sounds arrive.

## Report as the README says, and add

`docs/island/VOICES.md` complete; every thing left on a stand-in and why; the measurements; and that none
of it was heard.

## The owner on how each place sounds (21 December 2026; these outrank anything above that disagrees)

- **The suburb is an eerie quiet.** What you hear is your own footsteps on the road, ordinary human
  footsteps on tarmac and pavement (plain, dry or wet by the weather, nothing added, nothing tonal), and
  under them an ambient air that is "not fully obvious": a very low, wide bed, barely there (far wind in
  wires, the faintest room tone of an empty town), 12 dB or more under the mainland's outdoor bed, with
  long stretches where nothing happens at all. Birds on the wires call seldom. No constant sound may
  draw the ear. Measure the suburb's bed with the walker standing still at noon in dry weather and
  report its level against the camp's.
- **The streetlights**: "the very slight subtle not loud low hum of the streetlights buzzing only as you
  get very close to them". Low (the weight under 250 Hz, a little buzz above it), quiet, and gone by a
  few metres. It must never be heard as a drone over the street.
- **The boat has the sound of water underneath it**: always, while afloat, a soft slap and gurgle of water
  against and under the hull (the engine's water grains through the hull's own wooden body, so it is heard
  as coming from below and through the planks), slow at rest, quickening and brightening a little with
  speed, with the odd hollow knock of a wavelet; the oars' catch and the rowlocks over it. At rest in fog
  this is nearly the only sound.
- **The forest is more alive**: the densest sound on the island. Constant drip and heavy single drops on
  broad leaves, the frogs' ring, the canopy bird far off, the gliders, insects round the green lamps, the
  lamps' slow chord, small movements in the litter, standing water answering drops. Alive, never loud: it
  is many quiet things, each seldom, not a wall of noise.
- **The crystal cave is where the sound design should shine**: "crystalline... cold sparkly massive
  ethereal reverb, not overwhelming, just spacious and airy. glassy/icy, shimmery". The chamber's
  reverberation is very long (6 to 9 s at mid frequencies), bright and cold (the top decays slower than
  in any other room in the game, with a gentle high shimmer: a little of the tail fed back an octave up,
  as the tacky lyre's send does, kept quiet), wide and diffuse with a long pre-delay so the dry sound
  stays clear in front of it, and thin in the low end so it is airy and never muddy or overwhelming: the
  reverberant level sits well under the direct sound. Drips, the crystal clusters when struck (glassy,
  icy, sweet, long), the wall itself and the walker's own steps all ring into it. The passage down
  narrows the sound and then the chamber opens it. Give `space.js` what it needs for this room, or build
  the cave's reverberation as its own send in `src/deep.js`'s consort effects if `space.js` cannot be
  that long and bright; say which you did. Measure decay time by band and report it.

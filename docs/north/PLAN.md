# Under the north water

The owner's handoff is `HANDOFF.md`, word for word. This file is how it is built and what was decided where the handoff left a choice. What was decided for the owner to overrule is in `TODO-OWNER.md`. The checklist is in `docs/PROGRESS.md`.

## Where it is

- **The way in.** A trodden path leaves the camp's north path and runs down to the north shore at x = 0. In a lane 18 m wide there the walker is let past wading depth. With the head under, the water goes dark and murky over about three seconds while the bed still falls away underfoot; in the dark the walker is moved, and the murk clears as they walk up out of a pool in the ice. Walking down into that pool is the way back. No cut, no words on the screen.
- **The place** is its own piece of ground a long way north in the code's own numbers: middle `NORTH = (0, -1500)`, 250 m to the wall, its ice at y = -60. `land.js` knows it as the region `north` (`groundH`, `region`, `waterAt`, `stepKind`), so walking, footsteps, the watch and saving work there as anywhere. It is never seen from the mainland and the mainland never from it.
- **Plan** (north is -z; the pool is at the south end, the one that makes the sky at the north):

| what | where from the middle | |
|---|---|---|
| the pool (way in and out) | 0, +215 | ramp of ice up to the north |
| the camp of the survey | 30, +150 | tent, sledge, case, the television on its stand, the first tapes |
| ice chunks, a field of them | -60..80, +40..+140 | the main thing to strike |
| the long cracks | three, across the middle | struck: a chirp runs along them |
| breathing holes | a: -90,+90; b: 20,+10; c: -40,-60; d: 110,-40; more, scaled | blown |
| kelp and urchin | -120,-20 and 95,+70 | slid along |
| the ring of the Congregation | -30,-110 | nine low hooded ones round an offering bowl |
| Keepers, three | walking between the slabs and the shrine | they carve |
| rune slabs, reel shrine, garlands | on the way north | |
| the corridor of masts, horns and lamps | 0,-120 to 0,-200 | wind out of loudspeakers |
| the Projector | 0,-232, against the wall | the sky comes out of its face |
| the Fathom | under all of it | a shadow in the ice |

## How each thing is made

- **Ground**: one disc of ice following `northH` (drifts, a rise to the wall hidden in haze), its own material: snow, cloudy ice, clear patches, cracks, old footprints, drawn once into maps; the Fathom's shadow is one more map laid under the ice (below).
- **Sky**: a dome that is the wall. One shader at low resolution: two slow layers of noise for the curtains, a still map of stars with a few drawn apart that breathe; drawn into a small target a few times a second and blended. Its whole picture is turned by one small matrix, which is the Projector's head. Birds that peck it leave a flicker.
- **Light**: no sun. The hemisphere light takes the aurora's colour and strength (so the whole place shifts with the sky); green lamps and the television are `island/lamps.js` lamps.
- **Weather**: snow, held while the walker is there (cold, a light fall, little wind), whatever the mainland is doing; the mainland's weather is given back on leaving.
- **The Fathom's shadow**: the model swims under the floor and is never drawn into the picture. A camera looking straight down draws it a few times a second into a small map (dark body, lighter frills, how deep in a third channel); the ice reads that map, more blurred and paler the deeper it is, less through snow and cracks than through clear ice.
- **Sound** is `src/cold.js`, the third engine: ice as skin and body, the crack's chirp (bending waves: the high arrive first), the holes (jet, cavity, bubbles; the bag with water in it), the rods over water, the spine (FM, AM, a small frequency shift), static, the tape (band, flutter, hiss), the answer from under the ice (what was just heard, stretched and far lower, from somewhere else), the Keepers' wrong copy. Every one has a place and is recorded like anything else.
- **The tapes**: each clip is a small scene drawn by the game into 320 by 240 at 12 to 15 pictures a second, put through a tape shader, with its sound made by the engines and put through the tape. The two of YOU are a replay of the log of what the walker did, through a small camera, with the real hands.
- **Models**: 58, listed in `MODELS-IN.md` with what was done to each. Nothing more was asked for.

## What goes out

The island's fixes are 0.22 and are released on their own. This is 0.23. The owner said on 22 December not to wait for him: it is released too, and the store keeps the 0.22 files beside it, the two sets marked old and new.

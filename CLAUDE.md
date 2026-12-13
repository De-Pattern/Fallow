# Fallow (working title)

A musique concrète game that runs in the browser: a wet, grey, post-collapse country, slightly wrong in the way of the film Annihilation. The owner (public name De-Pattern; keep any real name out of this repo) walks it, makes everything sound, gathers materials, builds instruments, records to a handheld recorder, and assembles it all at a camp.

## How to work
- Do not stop to ask on long builds: make the call and say what was decided.
- Measure, don't eyeball. Always say plainly what was not checked by ear or by eye.
- Readouts are fixed width so numbers never push their neighbours.
- Commit as De-Pattern.
- Test runs must never hold the mouse: a hidden test browser that takes the pointer confines the real cursor to a box at the top left of the screen. Everything in `tools/` opens the game through `tools/lib.mjs`, which adds `?nograb=1` and closes its browser however the run ends; the game also refuses the pointer whenever it is being driven (`navigator.webdriver`). Keep it that way, and open any one-off script through `lib.mjs` too.
- `docs/PLAN.md` is the job and `docs/PROGRESS.md` is its checklist. Never end a turn while a box there is empty: start the next one. If you are resumed with "continue", read PROGRESS.md and carry on from the first empty box.

## Layout
- `src/engine.js`: the sound engine. One class (and beside it `Patch`, the modules and cables of the patch forest and the voice), no imports; runs as an AudioWorklet, or on the page through a ScriptProcessor if worklets are refused, or in node for tests. Nothing is sampled.
- `src/core/`: `util.js` (dice, noise), `audio.js` (starts the engine, `post`, `ask`, the level readout `A.viz`).
- `src/world/`: `land.js` (sites, ground height, paths, what the ground is made of), `assets.js` (loads the scanned CC0 picture assets; `pbr`, `prop`, `parts`), `uniforms.js` (shared shader numbers, the weather patch), `gfx.js` (renderer, fog, materials, helpers), `sky.js`, `ground.js`, `flora.js`, `precip.js`, `things.js` (every object that sounds: `addObj`), `sites.js` (the buildings and what is in them), `places.js` (the twelve M6 places).
- `assets/manifest.json` names the scanned assets, `tools/assets.mjs` fetches and processes them into `public/scan/`, `assets/CREDITS.md` lists every file. `src/core/quality.js`: low, medium, high.
- `src/game/`: `state.js` (the shared state `G`, the walker `P`, the bag), `recorder.js` (the handheld recorder: the object, its screen and keys, its takes), `space.js` (walls for the ear, first reflections from the geometry, kept rooms and things, the found loudspeaker), `deck.js` (the cassette four-track you sit at: its controls, cassettes, meters), `seqcore.js` (the arithmetic of the outdoor sequencers: lines and runners, the rill, the web's round, mycelium pulses, loopers; no imports, runs in node), `stones.js` (stones in the hand: throwing, binding takes), `field.js` (the drawing, the rill, webs, mycelium, tape loops round pegs), `rigcore.js` (what a part sounds like from what it is: strings, bars, tubes, skins, vessels; joints, tools, remembered passages; no imports, runs in node), `table.js` (the table at camp: parts laid out and joined by hand, built things standing in the world and played where you look), `hands.js`, `build.js`, `acts.js` (M6 verbs and events: rolling, crumpling, the tower, organ, rails and train, power, thaw, storms, edge tones and hum), `fauna.js` (hares, heron, fish, dogs, cattle, moths, crows, the glass, the antler, the tendril, what the dead give), `creature.js` (bodies: a skin lofted along a spine, legs with a knee; the hare, dog, heron, crow, owl, spider, the dark figures, bones; eyes that follow), `bones.js` (skeletons grown through, bones to take), `owl.js`, `under.js` (the hole and the cave), `woods.js` (the house in the woods), `drift.js` (the country shifting by the day), `forest.js` (the patch forest: old trees as modules; E leans in to a close-up face with knobs, rings and a plate that changes the kind of tree; ropes as cables), `voice.js` (the walker singing, and what he eats), `spectral.js` (takes worked on at the fire; swells), `arm.js` (the right arm, seen doing what is done), `third.js` (shaken birches whose leaves land as notes, the pen and its deer, the dead deer and the mandolin, striking and throwing with what is held, the four cairns), `wire.js` (patch cables between things, drivers from wind, fire, rill and engine, the reel-to-reel and the barrel), `real.js` (stones, pots and branches given real shapes; struck things rock, swing and shake; the fire's flames, sparks and smoke; footprints), `mere.js` (the shallow water: wading, jellyfish, lantern fish, the hands on water, the vessels afloat that answer a stroke when its ring reaches them, the drummers), `dog.js` (Oliver, who follows), `bench.js` (soldering by hand on a board, and the devices it makes), `first.js` (the first minutes), `settings.js` (F1: keys moved by exchange, looking, quality), `pad.js` (gamepad), `keys.js` (the backquote key: the keyboard as a chromatic or percussive instrument for what you look at; MIDI), `touch.js` (a phone or tablet: a stick, taps, options as buttons, a round menu button), `menu.js` (Esc: kept games, a file, begin again), `photo.js` (F4), `camp.js`, `beings.js`, `weather.js`, `circuit.js`, `panels.js`, `input.js`, `postfx.js`, `save.js`.
- `src/main.js`: the frame loop. `index.html`: page and styles. Vite builds to `dist/`; three.js comes from npm.
- `tools/test.js`: engine render tests (`npm test`). `tools/play.mjs`: a driven play-through of the built game, and `tools/play7.mjs`: a second one in a new game for the first minutes, keys, gamepad and photo mode and `tools/play8.mjs`, `tools/play9.mjs` for the second list (the menu and kept games; an emulated phone) (`npm run test:play` runs all four). `tools/listen.mjs` (`npm run listen`): renders sounds to WAV files in `listen/` and prints measurements of them. `tools/look.mjs`: photographs model files. `tools/made.mjs` (`npm run made`): splits and compresses models made outside the game (`assets/in/`, not in the repository) into `public/scan/models/made_*.glb`. `tools/shot.mjs`: headless screenshots on the GPU. `tools/sheet.mjs`: several screenshots on one contact sheet.
- `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/BLOCKED.md`: where the build stands, what was decided, what could not be done.
- `fallow-0.1.html`: the first playable, kept as the reference for the look.

## Sound model
Everything that rings is a bank of up to 10 modes chosen by material and size (`MATS` in engine.js), optionally heard through a second body. Everything that makes it ring is an exciter: strike, scrape, bow, breath, rain, wind. Every sound has a place in the world; the ears and the recorder's two capsules each hear it from where they are (`hear`, `pose` in engine.js). The recorder always keeps the last 30 s it heard and offers each distinct sound once it has rung out (`hark`, `keep`). The recorder writes takes (files); takes go onto the four-track's cassette (`tm`, `runDeck`, `deckCmd` in engine.js) and become grain clouds. Outdoors, sounds are started on the exact sample by `at` messages; bound stones are `shot`s, webs are coupled strings (`web`, `pluck`), tape loops round pegs are `oloop`. A part built on the table brings its own modes (`d.modes`), and parts joined on it pull on each other through `rig` joints (`runJoints`: stable for any pair, loose ones rattle). Sources of ideas: Farnell, Designing Sound (rain, wind, fire, water, birds, footsteps); Roads, Microsound (grain clouds); Wakefield and Taylor (ramps, chance); the owner's own exciter-and-body voices.

## What the owner said about 0.1
He likes the look and feel, the sound and the weather. He wants:
- more realism in the picture (his references are Unreal Engine scenes: dense vegetation, wet ground, haze);
- more happening, more to do, more places to go;
- more beings and more materials to interact with;
- much more diverse sounds.

He then added (all of it is specified in `docs/PLAN.md`, which is the job):
- the four-track should be a close-up skeuomorphic machine with real knobs, faders, keys and meters, not sliders;
- the handheld recorder should be an object you hold, aim, set down and manage files on, with binaural and sound-field recording;
- play tapes back through pipes, objects and rooms and record them again; keep the response of a place as a space to use later, with no sampled material;
- instruments must really be assembled, by hand, in a way that is tactile and new.
- sequencing and looping should be organic and outdoors: thrown stones, stones bound to takes, a stick-drawn score in the dirt, the river, spiderwebs, a grown circuit, tape loops strung between pegs (M4b in the plan).

## Known gaps in 0.1
- All geometry and textures are drawn in code; buildings and animals are simple shapes. With network access, free scanned assets (CC0) would lift this most.
- Never run on a real GPU: frame rate and feel are unknown. Nothing checked by ear.
- In the headless play-through the first click-strike did not register a voice; direct calls and other clicks did. Unresolved.
- Living animals cannot be caught. One drone box only. Vessels fill only from the bag. No saving.

## Wanted and not yet built
Gesture recording on the old kind of instrument (built things have it: O), splitting a part along its length, more circuit types, more creature kinds and behaviours, interiors with more to find, more exciters (friction, rolling, pouring, tearing, electricity), more instrument forms.

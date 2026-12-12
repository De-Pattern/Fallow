# Fallow (working title)

A musique concrète game that runs in the browser: a wet, grey, post-collapse country, slightly wrong in the way of the film Annihilation. The owner (public name De-Pattern; keep any real name out of this repo) walks it, makes everything sound, gathers materials, builds instruments, records to a handheld recorder, and assembles it all at a camp.

## How to work
- Do not stop to ask on long builds: make the call and say what was decided.
- Measure, don't eyeball. Always say plainly what was not checked by ear or by eye.
- Readouts are fixed width so numbers never push their neighbours.
- Commit as De-Pattern.
- `docs/PLAN.md` is the job and `docs/PROGRESS.md` is its checklist. The first run is seven hours with a budget per milestone (`docs/KICKOFF.md`): do not end a turn before the time is up, and keep main playable throughout. If you are resumed with "continue", read PROGRESS.md and carry on from the first empty box.

## Layout
- `src/engine.js`: the sound engine. One class; runs as an AudioWorklet, or on the page through a ScriptProcessor if worklets are refused, or in node for tests. Nothing is sampled.
- `src/world.js`: ground, sky, weather particles, buildings, and every object that sounds (`addObj`).
- `src/game.js`: walker, hands, bag and building, recorder, camp, creatures, panels, post-processing, the frame loop.
- `src/index.html`: page and styles. `tools/build.py` inlines everything into `dist/fallow.html` (three.js r128 from cdnjs).
- `tools/test.js`: engine render tests (`node tools/test.js`). `tools/shot.py`: headless screenshots. `tools/play.py`: a driven play-through.

## Sound model
Everything that rings is a bank of up to 10 modes chosen by material and size (`MATS` in engine.js), optionally heard through a second body. Everything that makes it ring is an exciter: strike, scrape, bow, breath, rain, wind. Recordings become tapes; tapes become loops and grain clouds. Sources of ideas: Farnell, Designing Sound (rain, wind, fire, water, birds, footsteps); Roads, Microsound (grain clouds); Wakefield and Taylor (ramps, chance); the owner's own exciter-and-body voices.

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
Gesture recording on instruments (as on Whimsical Raps' Atrium), more circuit types, more creature kinds and behaviours, interiors with more to find, more exciters (friction, rolling, pouring, tearing, electricity), more instrument forms.

# Progress

The job is not finished while any box below is empty. Do not end a turn while one is. When every box is ticked, go back to the milestone whose checks are weakest and improve it; add what you did under it.

Tick a box only when its check in `docs/PLAN.md` has been run and passed. Under each, write what was built, what was measured, and what was not checked by ear or on what hardware.

- [x] M0. Project, tests, play link, saving
- [x] M1. The picture
- [ ] M2. The recorder as an object
- [ ] M3. Binaural hearing, worldizing, kept spaces
- [ ] M4. The four-track as a machine
- [ ] M4b. Throwing, bound stones, the drawing, the river, the web, the mycelium, tape loops in the open
- [ ] M5. Building instruments by hand
- [ ] M6. More places, beings, materials, sounds, circuits, events
- [ ] M7. Finish

Build machine for all measurements unless said otherwise: Windows 11 laptop, NVIDIA GeForce RTX 4070 Laptop GPU, headless Chromium (Playwright 1.66) through ANGLE/D3D11. Nothing in this file was checked by ear.

## M0. Turn the prototype into a project

Built
- Vite project, three.js 0.187 from npm, `src/` split into 22 ES modules; the engine is still one file that runs as a worklet, on the page, or in node. `npm run dev`, `npm run build`, `npm test`, `npm run test:play`, `npm run shots`, `npm run lint`.
- `tools/play.mjs`: the old play-through ported to Playwright in JS. It drives the built page: gather, build (through the real bag panel), set down, sequence, summon, record, loop, solder, then save, reload and compare.
- The first click-strike: cause found and fixed (see `DECISIONS.md`). It was a stale level readout read after a fixed sleep, not a missing voice.
- GitHub Pages workflow (`.github/workflows/pages.yml`): test, build, publish on every push to `main`. Play link at the top of `README.md`.
- Save and load to IndexedDB, with autosave: bag, instruments, tapes and loops as audio, camp circle, ghosts, drone box, sequencer, weather, hour, what was taken from the world.
- F3 shows the measured frame time.

Measured
- `npm test`: all engine render tests pass (every material × strike, scrape, bow, blow bounded and audible; weather, events, birds, creature, drone box, tape, grains, loops, sequencer, ghosts).
- `npm run test:play`: 47 of 47 checks pass on the GPU, no page errors. This includes the first click-strike ringing, and after reload: the same bag, 8 instruments (7 in the circle, 1 carried), 1 ghost, the drone box, tape 1 at 6.0 s, two loops with their state, length and direction, the hour and the weather.
- Frame time at 1920×1080, uncapped, five sites (camp, warehouse, house, growth, pond): 1.1 to 1.8 ms, about 610 000 triangles, 160 to 515 draw calls.

Not checked
- Nothing was listened to. The tests show that voices start, levels move and stay bounded; they say nothing about how it sounds.
- The picture was compared with 0.1 by reading screenshots at the camp, the warehouse and the growth, by day and at the fire at night. It is close, not identical: lighting is now computed in linear light.
- The Pages deployment itself (whether the repository has Pages switched on) is checked after the first push; see `BLOCKED.md` if it is not.
- `npm run dev` was not driven by the play-through; the play-through runs against `npm run build` output.
- Only this one GPU. No integrated-graphics or mid-range laptop measurement yet.

## M1. The picture

Built
- Scanned CC0 ground (mud, mud with leaves, wet leaves, forest floor, gravel, snow) blended by a splat map and by height; mud paths from the camp to every site; puddles that fill when it rains and dry afterwards, with rain rings; footprints in wet mud and in snow.
- Six scanned skies blended by hour and weather, used both as the sky and as the light; height fog in the low ground; a sun that is dimmed by cloud and fog; sun shafts.
- About 580 trees at medium quality: spruce, dead spruce and broadleaf built limb by limb with scanned bark and baked needle and leaf cards; scanned rocks (420), stumps, logs and root plates; undergrowth of scanned ferns, nettles, sorrel, weeds, shrubs, moss, bark, dead branches and saplings; grass, reeds and brambles grown in code; all of it moved by the wind and whitened by snow.
- Warehouse, house and lab rebuilt in scanned brick, plaster, concrete, slate and corrugated iron, with window frames and broken glass, roofs with holes, rubble, stains, and scanned furniture and junk inside and out. The camp has a scanned fire pit, crate, log, lamp and bucket.
- Rain streaks, splashes, drips from eaves and through roof holes, snow that settles and melts.
- Post chain: ambient occlusion, bloom, sun shafts, depth of field behind panels, a quieter shimmer near the growth (refraction, second image, prismatic edges), the 0.1 grade.
- Quality setting low / medium / high on the title screen. A loading count on the title screen while 104 files load.
- Footsteps on mud, gravel and leaves in the engine, with a test.

Measured
- `npm test`: all pass, including the three new footstep grounds (bounded, audible).
- `npm run test:play`: 47 of 47 on the GPU, no page errors, on the new world.
- Frame time at 1920×1080, uncapped, camp / wood / lab: low 4.2 / 4.4 / 8.0 ms, medium 5.3 / 5.4 / 8.2 ms, high 8.5 / 10.1 / 10.3 ms. Triangles drawn: 10.6, 17.0 and 22.4 million. The lab figure is set by about 2100 draw calls (the scrap heap), not by the GPU.
- Screenshots were taken and read at the camp, warehouse (outside and in), house (outside and in), lab (outside and in), pond, growth, stones, carcass and open wood, in rain, fog, snow, dusk and night, and on a clear day. What was fixed from reading them is in `DECISIONS.md`.
- `public/scan` is 56 MB (limit for the repo: about 400 MB). Every file is in `assets/CREDITS.md`.

Not checked
- Judged against the Unreal references only by my reading of still screenshots; nobody has looked at it in motion. Wind sway, rain, drips and the shimmer were not watched moving.
- Only the RTX 4070 laptop GPU. The 60 fps target on a mid-range laptop GPU is an estimate from these numbers (about 2.5 times slower would still hold 60 at medium), not a measurement.
- Weak points I can see: interiors are flatly lit; puddles reflect only the sky; no separate distant hills; plants cast no shadows; some plants stand tall close to the camp.
- Nothing was listened to.

## For the owner to judge (cannot be ticked by the builder)
After each milestone, add here: the play link, three screenshots, and one line each on what to try. Only the owner can say whether it is what he had in mind.

### M0
- Play link: https://de-pattern.github.io/Fallow/ (only once Pages is switched on for the repository).
- Try: walk, strike something, build an instrument, record a tape, reload the page: everything should come back as you left it. "begin again" on the title screen wipes the save.
- Try: F3 shows the frame time.

### M1
- Screenshots: `docs/shots/m1-camp-rain.jpg`, `docs/shots/m1-pond-rain.jpg`, `docs/shots/m1-camp-dusk.jpg`, `docs/shots/m1-lab.jpg`.
- Try: walk the mud path from the camp to the warehouse in rain and look back at your footprints; stand under the hole in the warehouse roof.
- Try: wait for snow (or a clear dusk) at the pond. Go to the growth and watch the air.
- Try: the picture setting on the title screen, and F3 for the frame time on your machine.

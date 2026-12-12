# Progress

The job is not finished while any box below is empty. Do not end a turn while one is. When every box is ticked, go back to the milestone whose checks are weakest and improve it; add what you did under it.

Tick a box only when its check in `docs/PLAN.md` has been run and passed. Under each, write what was built, what was measured, and what was not checked by ear or on what hardware.

- [x] M0. Project, tests, play link, saving
- [ ] M1. The picture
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

## For the owner to judge (cannot be ticked by the builder)
After each milestone, add here: the play link, three screenshots, and one line each on what to try. Only the owner can say whether it is what he had in mind.

### M0
- Play link: https://de-pattern.github.io/Fallow/ (only once Pages is switched on for the repository).
- Try: walk, strike something, build an instrument, record a tape, reload the page: everything should come back as you left it. "begin again" on the title screen wipes the save.
- Try: F3 shows the frame time.

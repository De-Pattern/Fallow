# Decisions

Calls made during the build, newest milestone last. Each says what was chosen and why.

## M0
- **three 0.187 from npm, Vite 8.** The picture is now lit in linear light and colour-managed: canvas textures are tagged sRGB, the scene renders to a half-float target, and the post pass converts to display values and then applies the 0.1 grade unchanged. Light intensities were converted from 0.1's legacy units (sun and sky ×π; point lights matched at 2–4 m). Exposure 0.8 and linearised ground vertex colours bring it back to the 0.1 look; judged against 0.1 screenshots taken on the same GPU.
- **Module layout.** `src/core` (util, audio), `src/world` (land, gfx, sky, ground, flora, precip, things, sites), `src/game` (state, camp, beings, hands, build, weather, circuit, panels, input, postfx, save), `src/main.js` (frame loop). State that several modules change lives on one object, `G`, in `game/state.js`. The world modules are imported first and in a fixed order because the seeded dice depend on it.
- **The engine stays one file** (`src/engine.js`) with no imports. The page gets its URL from Vite (`?url`) and hands it to `audioWorklet.addModule`; if worklets are refused the same file is loaded as a script and run through a ScriptProcessor. In node the tests import it and read the class off `globalThis`.
- **Messages sent before the engine exists are queued**, not dropped.
- **The first click-strike that "registered no voice" in the old headless run** was not a missing strike. Reproduced on `fallow-0.1.html`: under software rendering the engine's level readout reached the page late (voice count 0 at 60 ms after the click, 1 at 190 ms), and the old test read it once after a fixed sleep. Fix: the engine counts strikes (`viz.hits`), the play-through waits on that counter and on a voice sounding rather than sleeping, and messages are queued until the engine is up.
- **Play-through** is `tools/play.mjs` (Playwright, plain node script, `npm run test:play`). It serves `dist/`, runs Chromium headless on the discrete GPU (`--use-angle=d3d11 --force_high_performance_gpu`), and ends with save, reload, compare.
- **Saving.** IndexedDB database `fallow`, one key-value store. `state` holds the bag, instruments (parts, place, slot), taken and changed world objects (as differences from the freshly built world), sequencer, ghosts, drone box, weather, hour, player. Each tape and loop is its own key holding a Float32Array; the engine counts a generation per tape and loop and only changed ones are written. Autosave every 20 s and when the tab is hidden. "begin again" on the title wipes it.
- **A boulder stood inside the warehouse** (rocks were not kept out of sites) and pushed the walker off the bench in the play-through; big rocks are now shrunk inside site radii without disturbing the dice.
- **Dropped:** `tools/build.py`, `tools/play.py`, `tools/shot.py` (replaced by Vite and the `.mjs` tools). `fallow-0.1.html` stays in the repo as the reference for the look.
- **ESLint** (`no-undef` and friends) added as a dev tool; it caught the missing imports after the split.
- **F3** shows measured frame time, draw calls, triangles and voices at fixed width.
- This machine's `~/.npmrc` has a cache path with its backslashes eaten; npm is run with `npm_config_cache` set instead. The file itself was left alone.

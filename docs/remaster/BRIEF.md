# The remaster: brief for everyone working on it

The owner (public name De-Pattern) asked on 23 December 2026 for the whole game to look, move and sound like a modern one: "mind blowing realism", "realism on the verge of uncanny and just slightly off", with **the same palette, light and mood as now**. Everything it does today it must still do. Read `CLAUDE.md` first; its rules hold (no real light added on the island; `fog: false` on sprites; no `//` comment inside a one-line statement; nothing sampled, every sound synthesized; no brand names in the picture).

## Decided
- It stays the browser game (three.js). Unreal cannot make a web page, and Higgsfield is not connected here. Blender is used as a Python module: `C:/Users/<you>/blender-py/.venv/Scripts/python.exe script.py` (Cycles on the graphics card works). See `tools/blender/hands.py`, `recorder.py`, `boughs.py` for how: model and paint by arithmetic, bake colour, normal, roughness, export GLB, pack with meshopt and WebP (`tools/hands-pack.mjs`), put under `public/scan/grown/`.
- Assets must be made here or openly licensed (CC0, MIT); say where each came from in `assets/CREDITS.md`.
- The owner likes, and wants kept as they are: the gloves, hands and coat sleeve; the recorder; Oliver's look and markings.

## What is there already (branch `remaster`)
- `src/game/lightpass.js`: ambient dark from depth, reflections in anything that writes alpha below 1 (0 is a full mirror), mist lit by the fire (`LU.fireP`, `LU.fireI`), temporal anti-aliasing. A moving thing needs no velocity; anything nearer than 0.62 m is taken as held.
- `src/game/postfx.js` `premake`: every program is compiled at once before the first picture. A new material must exist by then or be warmed as `far.js` does.
- `src/game/handrig.js` (`makeHand`, `lay`, `POSE`) and `src/game/arm.js`: jointed hands; an action is `AR.act` with a pose and a place.
- `src/world/flora.js` `floraFrame`: undergrowth drawn only where looked at.

## Rules of work
- Work only in your own folder and branch, on your own files. Do not touch another area's files unless a line must change to make yours work; keep that change small and say so in your report. Do not edit CLAUDE.md, `docs/VERSIONS.md` or the version. Commit as De-Pattern (already set) with the attribution line you were given; do not push.
- **One graphics test at a time on this machine.** Before anything that opens the game or renders in Blender: `until mkdir /tmp/fallow-gpu.lock 2>/dev/null; do sleep 3; done`, and `rmdir /tmp/fallow-gpu.lock` straight after, in the same command and also when it fails (`trap 'rmdir /tmp/fallow-gpu.lock' EXIT` in a subshell). Keep each run near a minute. Never start more than one browser.
- Look at what you make: photograph it (`tools/shot.mjs`, `tools/sheet.mjs`, your own small script through `tools/lib.mjs`), read the picture, and go round again until it is good. Compare with how it was.
- It must still run on a phone at quality low: scale detail with `Q` (`src/core/quality.js`), keep new downloads small (say how many MB), keep draw calls down (merge, instance).
- Names, places, verbs and materials (`d.mat`, `size`, `name`, `pos`) of sounding things must not change: kept games and sounds hang on them.
- Run the tests for your area (`tools/play*.mjs`, listed in CLAUDE.md, and the node tests) and say plainly what passed, failed and was not checked.

# Read this before any island spec

You are building one chunk of an addition to a game called Fallow. `CLAUDE.md` at the repository's root
describes the game and its rules; read it. `docs/island/PROPOSAL.md` says what the whole addition is; read
sections 1 to 3 and the section your chunk belongs to. Then build exactly what your spec says and no more.

## Your branch and folder

Work only in a worktree of your own, never in the main folder:

```
git worktree add ../Fallow-<chunk> -b island/<chunk> main
```

then `npm ci` in it (with `npm_config_cache` set to the folder `npm-cache` under the local app data folder; do not edit
`~/.npmrc`). Commit there as De-Pattern. **Do not push, do not merge, do not tag, do not touch `main`, do
not change version numbers, `docs/VERSIONS.md` or `docs/PROGRESS.md`.** When done, report and stop.

## Files

- New code goes in `src/island/<your file>.js` as your spec names it. One line in `src/island/index.js`
  registers it. Those two are the only places you may add code unless your spec lists others.
- **Never edit** `src/engine.js`, `src/world/land.js`, `src/game/state.js`, `src/main.js`, `index.html`,
  `package.json` or any file another spec owns. If you find you need a change there, stop and say what and
  why in your report; do not make it.
- No real names of people anywhere. No brand or maker's names in the game.

## What the seam gives you (`src/island/index.js` and `src/world/land.js`, already on `main`)

- `land.SEA_Y`: the sea's level. `land.ISLE = { x: 0, z: 970, r: 260 }`. `land.DOCKS = { main: [0, 292], isle: [0, 706] }`.
- `land.groundH(x, z)` is true everywhere: mainland, sea bed, island. `land.region(x, z)` is `'main'`,
  `'sea'` or `'isle'`. `land.groundKind(x, z)` names the island's grounds too.
- `island.part({ name, at: [x, z], r, build(group), frame(dt, t, near), wake(), sleep() })`: registers a
  part of the world. `build` runs once, the first time the walker (or the boat) comes within `r + 150` m;
  `frame` runs only while it is awake; beyond that its group is hidden. Put everything you make under
  `group`.
- `island.model(name, [w, h, d])`: the made model `made_<name>.glb` if it is there, otherwise a plain grey
  box of that size in metres with the name written on it. **Build against this**, so your chunk does not
  wait for models; when the real file arrives it takes the box's place with no change from you.
- `island.save(name, get, set)`: a field of yours in the kept game.
- Things that sound are made with `addObj` (`src/world/things.js`; read how `sites.js` and `places.js` use
  it). Give each island thing a material the engine already has that is nearest to it, and also the field
  `isle: '<what it really is>'` (for example `isle: 'fax'`, `isle: 'vinyl siding'`). The real voices are put
  in later by someone else from that field. Do not invent engine messages.

## How it must be built

- The game's code is dense: long lines, short names, a comment above a block saying what it is for in plain
  words. Match the file you are nearest to. A `//` comment inside a long one-line statement comments out the
  rest of the line: never put one mid-line.
- Low quality first: read `src/core/quality.js`. On low, draw less (fewer instances, no extra lights, no
  shadows from your things). Use instanced meshes for anything repeated more than a dozen times.
- No new point or spot lights unless the spec says so; lamps are a glow sprite and a cone mesh, lit ground
  is a decal. Say in your report how many draw calls and triangles your part adds when awake (the game
  shows them with `fallow.perf`, and `renderer.info`).
- Nothing may hold the mouse in a test. Every script opens the game through `tools/lib.mjs`.
- Readouts are fixed width.

## How it is checked

- Write `tools/play<number in your spec>.mjs` on the pattern of `tools/play37.mjs`: it opens the built game
  through `lib.mjs`, moves the walker with the game's own state (`fallow.P`, `fallow.G`), and prints
  `ok ...` or `FAIL ...` lines and `ALL PASSED` or the count failed. The checks your spec lists are the
  least it must hold.
- `npm test` and `npx vite build` must pass. Run your play test and `tools/play37.mjs` (to show nothing
  near camp broke).
- Take the pictures your spec names with `tools/shot.mjs` and lay them out with `tools/sheet.mjs` into
  `docs/island/shots/<chunk>.jpg`. Look at them yourself before reporting.

## Your report (the last thing you write)

Branch name and last commit; each check and whether it passed, with the output; triangles and draw calls
added; the path of your contact sheet; anything the spec asked for that you did not do, and why; anything you
decided that the spec did not say; and, plainly, **what you did not check by eye or by ear**.

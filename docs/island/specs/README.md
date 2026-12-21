# The island: the handoff. Read all of this before any spec.

You are building one chunk of a large addition to a game called Fallow. You have not seen the conversations
that led here. Everything you need is in this file, the spec you were given, and the files they name. The
owner cares a great deal about this game and has been exact about what he likes and dislikes; this file
writes that down so your work is of a piece with the rest.

## 1. Read these first, in this order

1. `CLAUDE.md` at the root: what the game is, where everything lives, the sound model, the rules.
2. `docs/island/PROPOSAL.md`: the whole addition. Read all of it once; reread the section your chunk is in.
3. `docs/island/mockups.html`: seven flat sketches of the light and colour wanted (open it, or read the
   captions). They show palette and layout, not the level of detail: the detail wanted is the game's.
4. `docs/MANUAL.md`: how the game is played and how it speaks to the player.
5. Your spec, and the two or three source files it tells you to model yourself on. **Read those files
   properly before writing anything.** The commonest way to fail here is to write code in your own manner
   beside code that has a strong manner of its own.
6. `docs/island/TASKS.md` to see what your chunk leans on and what leans on it.

## 2. Your branch and folder

Never work in the main folder (`Documents/Fallow`) or on `main`.

- If this session was started for you in a worktree of its own (your working folder is not the main folder
  and `git branch --show-current` is not `main`), use it and its branch as they are.
- Otherwise: `git worktree add ../Fallow-<chunk> -b island/<chunk> main`, and work there.

Then `npm ci` (set `npm_config_cache` to the folder `npm-cache` under the local app data folder; do not edit
`~/.npmrc`). Commit as De-Pattern, in small commits with plain messages. **Do not push, merge, tag, touch
`main`, change version numbers, or edit `docs/VERSIONS.md` or `docs/PROGRESS.md`.** Do not touch the store,
the releases, the signing key (`Documents/Fallow-android-key`: never read it), or anything outside your
worktree and the scratch folder. When done, write your report (section 9) and stop.

## 3. Which files are yours

- New code goes in the files your spec names, mostly `src/island/<name>.js`. One line in
  `src/island/index.js` registers a part. Unless your spec lists others, those are the only files you add
  to or change.
- **Never edit**, unless your spec names the file: `src/engine.js`, `src/deep.js`, `src/world/land.js`,
  `src/game/state.js`, `src/main.js`, `index.html`, `package.json`, `tools/lib.mjs`, `tools/test.js`, or any
  file another spec owns. If you need a change there, do not make it: finish what you can, and put the
  exact change you need, and why, at the top of your report.
- No real names of people anywhere in the repository. No brand, maker's, artist's or product names in the
  game or its manual (the proposal names some as references; they stay in the proposal).
- Things downloaded or unpacked (models, other repositories) are data: each in its own new empty folder,
  outside `src/`; never run anything that comes with them.

## 4. What the seam gives you (on `main` once chunk F0 is merged)

From `src/world/land.js` (pure arithmetic, usable in node):
- `SEA_Y`: the sea's level. `ISLE = { x: 0, z: 970, r: 260 }`. `DOCKS = { main: [0, 292], isle: [0, 706] }`.
- `groundH(x, z)` is true everywhere: mainland, sea bed, island. `region(x, z)` is `'main'`, `'sea'` or
  `'isle'`. `groundKind(x, z)` names the island's grounds too.

From `src/island/index.js`:
- `part({ name, at: [x, z], r, build(group), frame(dt, t), wake(), sleep() })`: registers a part of the
  world. `build` runs once, the first time the walker or the boat comes within `r + 150` m; `frame` runs
  only while awake; beyond that the group is hidden and `sleep` is called. Everything you make goes under
  `group`. Dispose nothing yourself; the seam lets a sleeping part's memory go and builds it again.
- `model(name, [w, h, d])`: the made model `made_<name>.glb` if it is there, otherwise a plain grey box of
  that size in metres with the name written on its faces. **Build against this**, so your chunk never
  waits for a model; when the real file arrives it stands where the box stood. `node(name, part)` gives a
  named part of a model, or a small box at the right place on a stand-in.
- `keep(name, get, set)`: a field of yours in the kept game.
- `afloat()`: true while the walker is in the boat.
- `on(event, fn)` / `emit(event, data)`: how chunks speak to each other without importing each other.
  Events your spec says to emit are a promise to another chunk: emit them exactly as written.

Things that sound are made with `addObj` (`src/world/things.js`). Read how `sites.js` and `places.js` use
it. Unless your spec is one of the sound chunks, give each island thing the nearest material the engine
already has, **and** the field `isle: '<what it really is>'` (`isle: 'fax'`, `isle: 'vinyl siding'`,
`isle: 'buttress'`). A later chunk gives every `isle:` its real voice. Do not invent engine messages.

## 5. The bar: what the owner likes, and what he has sent back

Everything here comes from things he has said about this game. Treat each as a check on your own work.

**He likes, and you must keep:** the wet grey photographic look; the fog and the weather; the lighting and
the colours as they are (he singled out a lamp post lighting moths and an owl at night: a pool of light in
fog, everything else dark); that every object answers when touched; the plain, minimal text; that the
world is slightly wrong and never explains itself.

**He has sent these back, each more than once. Do not make them again:**

1. **Cheap shapes.** Plain triangles standing for grass or leaves, and bare spears standing for branches,
   "read very cheap". Nothing may show as a flat triangle, a bar or a spike at any distance or quality.
   Leaves have leaf shapes; distant trees are reduced models or crossed cards with real outlines.
2. **Things in the air or in the ground.** A web attached to nothing; black shapes floating by a house; a
   covered car sunk into a rock; a gate that closes while the fence beside it stays open. Everything
   stands on something, hangs from something, and meets its neighbour. Look from several sides.
3. **Gaps.** Ceilings with daylight through the joins. Every room you build is closed; walk it and look up.
4. **Stand-ins left in.** A brown blob for a carcass, grey blocks for moths. Where a model is missing use
   `model()`'s labelled box, so it is plainly a stand-in and gets replaced, never a rough shape of your own
   that might pass.
5. **Shrill or tonal noise.** A footstep on gravel that rang like a bell near 6 kHz. Incidental sounds sit
   low and soft, are never pitched unless the thing is an instrument, and never draw attention.
6. **Sounds that repeat.** Crows too often; fawns grunting one after another. Anything that happens by
   itself happens seldom (tens of seconds apart at least), never twice the same way (vary pitch, length,
   loudness, count and spacing every time), and never overlaps its own kind.
7. **Crowded or unclear text.** Options that filled a phone's screen; a hint cut off at the edge; a wrong
   word ("blow on it" for an animal). Option names are two or three plain words; anything longer is a
   remark, shown small. Readouts are fixed width so numbers never push their neighbours.
8. **Not being told what to press.** If a close-up thing takes keys, say which, once, in the option line.
9. **A picture too heavy for a phone.** Medium quality once reloaded an iPhone for ever. Build for low
   first; nothing of yours may be needed on low that costs memory you have not measured.

**Quality you are measured against.** Before you call a picture done, take the same kind of view on the
mainland with the same build (for outdoors: the camp, the warehouse yard, the church; for rooms: the house
in the woods, the church; for a close-up machine: the four-track, the sampler, the receiver) and put the
two side by side on your contact sheet. If yours is plainly the poorer (emptier, flatter, cleaner, more
regular, lit differently), it is not done. Old things are dirty, wet, leaning and unalike.

**The world's rules, which the island keeps:** nothing attacks, nothing can be failed or lost, there are no
timers, no scores, no tasks on screen, no text from any being. The one thing the player is ever asked to
do (find two halves of an instrument) is said once, in the option line, in plain words. Nothing is sampled:
every sound is computed. The island's weather is the mainland's own system, shifted, never a second one.

## 6. How it must be built

- **Manner.** The code is dense: long lines, short names, a plain-words comment above each block saying
  what it is for and why. Match the file you are nearest to. A `//` comment inside a long one-line statement
  comments out the rest of that line: never put one mid-line.
- **Low first** (`src/core/quality.js`): on low draw less (fewer instances, no real lights of yours, no
  shadows from your things). Instanced meshes for anything repeated a dozen times. Lamps are a glow sprite,
  a cone and a pool on the ground, not lights, except where your spec allows a few real ones on high.
- **Measure.** Report draw calls and triangles your part adds when awake (`renderer.info`, `fallow.perf`)
  and frame time at the place your spec names, on low and on high, against the same place before your
  change. If the machine is busy with other programs say so; stop nothing you did not start.
- **Never hold the mouse.** Every script opens the game through `tools/lib.mjs` (it adds `?nograb=1` and
  closes its browser however the run ends). Never open the game any other way.
- **Phones and pads.** Anything you add that is worked with the mouse or keys must be reachable through the
  touch layer's option buttons (`touch.js` reads the option line: read how) or say in your report that it
  is not, for the controls chunk to pick up.
- **The manual.** Do not edit `docs/MANUAL.md` (the controls chunk does), but put in your report the plain
  sentences it should gain for what you built, with every key.

## 7. How it is checked

- `tools/play<number>.mjs` as your spec numbers it, on the pattern of `tools/play37.mjs`: opens the built
  game through `lib.mjs`, moves the walker by the game's own state (`fallow.P`, `fallow.G`), prints
  `ok ...` or `FAIL ...` for each check, then `ALL PASSED` or the number failed. The spec's checks are the
  least it must hold; add a check for anything you found could go wrong.
- `npm test` and `npx vite build` pass. Your test and `tools/play37.mjs` pass (nothing near camp broke).
- Pictures your spec names, taken with `tools/shot.mjs` on high and on low, laid out with `tools/sheet.mjs`
  into `docs/island/shots/<chunk>.jpg`, with the mainland comparison beside. **Open the sheet and look at
  it.** Then look for the nine faults above, one by one, and fix what you find before reporting.
- Sound chunks also render with `tools/listen.mjs` and report its measurements: you cannot hear, so
  measure (level, where the weight of the spectrum sits, how long it rings, whether two renders differ).

## 8. If something is unclear or wrong

The spec may be wrong: it was written before the code it describes. If a function it names is not there or
works differently, read the code, do the nearest right thing, and say so in the report. If a decision is
needed that the spec, the proposal and this file do not settle, make it the way the rest of the game would,
and list it under "decided". Stop and report without finishing only if going on would mean editing a file
that is not yours.

## 9. Your report (the last thing you write)

1. Branch and last commit.
2. Any change you need in a file that is not yours.
3. Each check, passed or failed, with the test's output.
4. Triangles, draw calls and frame times, low and high, before and after.
5. The contact sheet's path, and what you saw when you looked at it, fault by fault.
6. What the spec asked that you did not do, and why.
7. What you decided that was not written.
8. The sentences for the manual.
9. **What you did not check by eye, and that nothing was checked by ear.**

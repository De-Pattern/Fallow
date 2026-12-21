# F2. The crystal wall

Branch `island/f2-wall`, test `tools/play54.mjs` and `tools/test-wall.mjs`. Read `README.md` here first,
section 5 of `PROPOSAL.md`, and `docs/island/DEEP-DESIGN.md` (the part on the carved table and its tools).
Needs F1 (the deep engine's `table` voice and `src/core/deep.js`) and O8 (the cave: `cave.hollow()`,
`cave.has(tool)`, `cave.inChamber()`) merged.

The whole worth of this thing is one sentence: **what you see is the table, and the table is the sound.**
There is one array of heights. The mesh is drawn from it, the engine reads it, the tools change it. Never
keep a second copy that could drift.

Model yourself on `src/game/forest.js` (how `E` leans in to a tree's face, how the mouse then works on it
and `Esc` leans out, the captions on a phone) and `src/game/bowarm.js` (the mouse as a hand on a thing while
the view stays: `G.pin`).

## Build

### `src/game/wallcore.js` (no imports; runs in node)

- The table: `W` by `H` heights as the design fixes (if it leaves it open: 256 across by 64 up), each
  −1 to 1, with the found shape (`seed()`): a smooth, slightly lopsided swell with three shallow natural
  folds, made from a few low sines and the game's noise, so that scanned across it already sounds like
  something: a soft hollow tone, not a buzz and not silence.
- The tools, each `(table, u, v, radius, amount, dt)` returning the changed rectangle, ported from the
  source's own tools: **scalpel** (a narrow groove along the stroke: depth by pressure, width by `radius`,
  a raised lip at each side as cut material does), **pressure** in (a wide smooth dent) and out (a swell),
  **blur** (smooths toward the local mean; and, held, eases toward `seed()` so nothing is ever ruined:
  after 20 s of blur over a place it is within 2% of the found shape), **hand** (changes nothing).
  Strokes are continuous: between two mouse positions the tool is applied along the line at steps no wider
  than a third of its radius, so a fast stroke leaves a line, not dots.
- Limits: heights clamp softly (tanh) so repeated cutting saturates and never wraps; total energy of the
  table never falls below a floor (a wall cut flat still sounds, quietly).
- `pack` / `unpack`: the table as a compact string for the kept game (quantise to 8 bits, run-length or
  delta; under 12 KB).
- `tools/test-wall.mjs`: each tool's footprint and sign; continuity of a fast stroke; blur's return to
  seed; saturation; `unpack(pack(t))` within the quantisation; determinism.

### `src/game/wall.js`

- **The object.** `cave.hollow()` gives the place; `cave.hollow().mount(mesh)` puts yours there. A mesh of
  `W` by `H` vertices (halved on low, the heights still full) bulging up to 0.5 m out of the hollow, its
  outline melted into the rock (the outer 8% of the table is pinned and blended to the hollow's edge).
  Positions and normals are updated only in the changed rectangle.
- **Its look is its sound**, in one material written for it (read `src/world/gfx.js` for how the game's
  materials are extended; no post-processing):
  - a clear, slightly milky body with depth (fake refraction: sample the rock behind, offset by the
    normal), faint violet and green within, as the proposal's cave describes;
  - **sharp** places (high curvature: the grooves' edges) are bright, glassy and catch light on their
    edges; they are also where the waveform has its high partials;
  - **blurred** places are milky and matte; they are where it is soft;
  - **deep** places are darker; they are where the pitch falls (below);
  - the wall **glows from inside** where it is sounding, in proportion to how loud that place is, fading
    over half a second, and that glow is the chamber's light: it tints the rock (a term in the cave's
    materials if they expose one, else two real lights at most on any quality).
  - Curvature and depth are computed from the heights in the shader or into a small data texture updated
    with the changed rectangle. They are never painted separately.
- **Leaning in.** `E` on the wall in the chamber: the view moves to 1.3 m from it and holds
  (`G.pin`-style); the option line reads the tools and their keys once: `1 hand  2 scalpel  3 press  4 blur
  wheel size  right button draws out  Esc leave`. A tool can only be chosen if `cave.has` it; the hand
  always can. The right arm (`src/game/arm.js`: read, do not edit; it has poses and can hold a made model)
  is seen holding the tool at the wall where the mouse is; if `arm.js` gives no way to hold these three
  models, draw the tool alone at the wall and say so.
- **Playing.** While the hand or a tool rests on the wall a `table` voice sounds from that point in the
  world: `u` (across) is where the waveform is read from and is slewed, `v` (up) picks the rows; pitch
  comes from the depth under the hand (a dent of full depth is an octave below the rim, quantised to
  nothing: it glides) around a base the wall has (decided: 98 Hz, a low G), loudness from how fast the
  hand moves plus a floor while pressed. A click without movement strikes it (the engine's own strike as
  `from:` into the table, so it rings as glass does and dies). The bow (`3` in the game's tools, if held
  when leaning in) sustains it. Cutting is heard: the scalpel adds a thin scrape (the engine's scrape
  exciter on glass, quiet, never shrill: keep its weight under 3 kHz), pressure a low creak.
- The keys (`` ` ``, `src/game/keys.js`: read how a thing is made playable by `keys`) play the wall at
  pitches while the hand's place sets the timbre.
- The engine's copy is kept in step with `tablePatch` for each changed rectangle, at most 30 a second,
  coalesced.
- It is a sound in the world: the recorder takes it with no special case. Check that it does.
- Kept with the game (`island.keep('wall', ...)`). Export pointer hooks for the touch and pad chunk:
  `wall.pointer(u, v, down, pressure)`, `wall.tool(name)`, `wall.size(n)`, `wall.flip()`, and
  `wall.data()` for tests.

## Checks (`play54`)

- Leaning in shows the option line with all four tools when all three are taken, and only the hand when none is.
- A scalpel stroke from `(0.3, 0.5)` to `(0.7, 0.5)` changes the heights along that line and nowhere more than `2 × radius` from it; the mesh's vertices there moved by the same amounts; the engine's table (ask it back through the test hook) matches the page's within rounding.
- A picture of the wall before and after the stroke differs along the line, and the line is brighter than its surroundings; after 20 s of blur over it the picture is within a small tolerance of the first.
- With the hand resting and moving, a deep voice is running at the wall's place; stopping the hand, it falls silent within a second; a click alone gives a sound under 4 s long.
- The spectrum of the voice has more energy above 2 kHz with the hand on a cut groove than on a blurred place (render both through the test hook and compare).
- The hand on the deepest dent sounds between 10 and 14 semitones below the hand on the rim.
- The glow at a place rises when it sounds and has gone a second after.
- With the recorder recording (`fallow.rec`), a take made while playing is not silent.
- Keep the game mid-carve and load it: heights equal within quantisation, the picture the same.
- Frame time in the chamber while carving, low and high; on low it stays within 20% of the chamber at rest.

## Pictures (`docs/island/shots/f2-wall.jpg`)

The wall as found, from the chamber and leaned in; after one groove; after heavy work (grooves, dents, a
blurred patch) with the hand resting and the glow up; the same on low; the tool in the hand at the wall.
Beside them, for the bar: the tree's face leaned in to (`forest.js`), the nearest thing the game has.

## The owner on the cave's sound (21 December 2026)

"The crystal cave is a great opportunity to do some interesting crystalline sound design, cold sparkly
massive ethereal reverb, not overwhelming, just spacious and airy. glassy/icy, shimmery." The wall's own
voice should be of that family: glassy, icy, shimmering partials over a clear body, never harsh, never
loud; it is the instrument the chamber was made for. The chamber's reverberation itself is specified in
`f5-voices.md` ("The owner on how each place sounds"); until that chunk is merged, give the wall a
plain long bright send of its own so it can be judged, and say so.

Note also: the owner has since settled that the wall is **Kerf's pressed grid**, not a carved wavetable:
dents pressed into and drawn out of a material on an x/y grid whose position moves between four timbral
points, with the crystal's depth and layers changing to mirror what is heard. The architect will revise
this spec from `docs/island/DEEP-DESIGN.md` before the chunk starts; where the text above speaks of a
scalpel and a 256 by 64 table, the design wins.

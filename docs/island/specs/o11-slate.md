# O11. The composer's slate

Branch `island/o11-slate`, worktree `../Fallow-o11-slate`, test `tools/play49.mjs`. Read `README.md` here
first, and section 7 of `PROPOSAL.md`.

This chunk is the arrangement as data and the thing you look at and work. **It makes no sound and keeps no
time of its own**: playing, recording from the keyboard and the players' hands are built by someone else on
what you export. The sampler (`src/game/box.js`) is the nearest thing in the game: a close-up object with
pads, knobs, patterns and its own captions on a phone (`caps.js`). Read both and build in that manner.

## Build

### `src/game/arrcore.js` (no imports; runs in node, like `seqcore.js`)

- An arrangement: `{ bpm 40 to 200, bars 1 to 64, beats 4, swing 0 to 0.5, lanes: [5 × { arm, mute, solo,
  vol 0 to 1, notes: [{ t, d, p, v }] }] }`, `t` and `d` in beats (fractions allowed), `p` a MIDI note,
  `v` 0 to 1.
- `add`, `remove`, `move`, `stretch`, `setVel`, `clearLane`, `quantise(lane, grid, strength)`,
  `transpose(lane, semis)`, `duplicate(lane, fromBar, bars, toBar)`.
- `window(arr, t0, t1)`: every note that starts in `[t0, t1)` beats across unmuted lanes (solo respected),
  sorted, with the loop wrapped: this is what a player of the arrangement will ask for, so it must be exact
  and allocation-light.
- `record(arr, lane, events)`: note-ons and note-offs in beats become notes; overlapping same pitches are
  cut; a held note across the loop's end is closed at the end.
- Undo and redo of every change (a stack of 64).
- `pack(arr)` / `unpack(string)`: a compact string for the kept game; eight slots.
- Tests in `tools/test-arr.mjs` (do not edit `tools/test.js`): at least 30, including `window` over the
  loop's seam, swing, solo with mute, `record` with a held note, undo across every operation, and
  `unpack(pack(x))` equal to `x`.

### `src/game/slate.js`

- **The object**: a long slab of dark slate, 1.1 by 0.5 m, propped at 60 degrees on two stones, built in
  code. It is offered (`E`) wherever `slate.place(pos, facing)` has stood it (someone else calls that; for
  your test, stand it 2.5 m from the camp fire). `E` leans in as the sampler does; `Esc` or `E` leans out.
- **What is on it**, all scratched and inlaid, drawn to a texture and as small meshes, never as page
  elements except captions on a phone: five lanes left to right. At the left of each: a carved picture of
  its instrument (five small drawings made in code: paired drums, a frame with membranes, a tall bowed
  thing, a bent horn, a flat zither), its name beneath (`paired skins`, `tacky lyre`, `low bow`, `long
  reed`, `table harp`), and three inlaid marks: arm (a red stone when on), mute, solo. Along the top: play,
  stop, record, loop, count-in, tempo (a fixed-width number, dragged), bars, undo, redo, save, and eight
  small pits for the eight arrangements (a pale stone sits in the one in use).
- **Notes are pale pebbles** set in the lane, as long as the note. In the overview each lane shows its
  notes small. **Click a lane** and it opens: that lane fills the slab as a grid, pitch up the side with a
  scratched keyboard at the left (two octaves in view; wheel scrolls pitch; drag the keyboard to move by
  octave), time along (wheel with Shift zooms, drag the top rule to scroll). Click sets a note at the grid;
  drag moves; drag its end stretches; right-click removes; drag up and down with Alt sets how hard. Grid of
  1/4, 1/8, 1/16, triplets, off. A rubber band selects several. Click the picture at the left to go back.
- **Transport is only state here**: export `S = { playing, recording, loop, countIn, beat }` and
  `on('play' | 'stop' | 'record' | 'note' | 'audition' | 'save', fn)`. While `S.playing`, draw a scratched
  line at `S.beat` (someone else advances `S.beat`; in your test advance it yourself). `audition` is
  emitted when a note is set or a key of the scratched keyboard is clicked, with lane and pitch.
- **Recording from the keyboard**: when a lane is armed and `S.recording`, the game's keyboard (`keys.js`,
  read only) is to feed it. Export `noteOn(p, v)` and `noteOff(p)` which stamp `S.beat` and call
  `arrcore.record` on stop; do not wire `keys.js` yourself.
- **Save** writes the arrangement to its slot in the kept game (`save.js`: read how `box.js` keeps its
  patterns; add your field the same way through the hook it uses) and emits `save`.
- On a phone (`touch.js`, `caps.js`, read only): captions for the top marks and lane names through `caps`,
  a tap sets a note, a held finger drags it, two fingers scroll and zoom. Buttons no smaller than 28 px.

## Checks (`play49` and `node tools/test-arr.mjs`)

- All `arrcore` tests pass in node.
- Leaning in shows five lanes; clicking the third opens its grid; a click sets a note that is in `arrcore`'s data at the clicked pitch and time within one grid step; drag moves it; right-click removes it; undo brings it back.
- Arming lane 2, setting `S.recording`, calling `noteOn(60, 0.8)`, advancing `S.beat` by 1, `noteOff(60)`, then stop: lane 2 holds one note of pitch 60 and length 1.
- Save, begin the game again from the kept game: the arrangement and the slot in use are as left.
- The tempo readout's width in pixels is the same at 40, 99 and 200.
- On an emulated phone both ways up (as `tools/play38.mjs` does): lean in, set a note with a tap, captions readable and inside the screen.
- This file starts no voice and posts nothing to the engine.

## Pictures (`docs/island/shots/o11-slate.jpg`)

The slate by the fire from standing height; leaned in, the overview with notes in three lanes; one lane
open with a phrase; the same on a phone upright and on its side; at night by firelight.

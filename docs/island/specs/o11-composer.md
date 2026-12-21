# O11. The composer

Branch `island/o11-composer`, tests `tools/test-arr.mjs` and `tools/play49.mjs`. Read `README.md` here
first, and section 7 of `PROPOSAL.md`, which is the owner's own description and is to be followed closely.

This chunk is the arrangement as data, and the screen you look at and work. **It makes no sound and keeps
no time of its own**: playing, recording from the keyboard and the players' hands are built by a later
chunk on what you export. It needs nothing from the seam and can start at once.

The nearest things in the game: the sampler (`src/game/box.js`: a close-up machine with pads, patterns, a
mixer, its own save, and captions on a phone through `caps.js`), the receiver (`src/game/radio.js`: a model
leaned in to, worked on the model itself), the watch (`src/game/watch.js`: a small screen drawn to a
texture with its own lettering, the latest of them and the cleanest), `src/game/hudtext.js`. Read all four.

## Build

### `src/game/arrcore.js` (no imports; runs in node, like `seqcore.js`)

- An arrangement: `{ bpm 40 to 200, bars 1 to 96, beats 4, swing 0 to 0.5, master 0 to 1, tracks: [5] }`.
  Tracks 1 to 4 (tacky lyre, low bow, long reed, table harp): `{ arm, mute, solo, vol, notes: [{ t, d, p,
  v }] }`, `t` and `d` in beats (fractions allowed), `p` a MIDI pitch within the instrument's range (a
  table `RANGE` here), `v` 0 to 1. Track 0 (paired skins): `{ arm, mute, solo, vol, rows: [6 × { mute, steps:
  Uint8Array(bars × 16) }] }`, each step 0 off, 1 on, 2 accent; row names `low`, `low mute`, `high`, `high
  slap`, `rim`, `brush`.
- **At most three minutes**: `maxBars(bpm)` is the most bars that fit in 180 s; setting bpm or bars holds to
  it (bars are cut from the end only after asking: `fits(arr)`; the screen shows the length in minutes and
  seconds and refuses a change that would pass 3:00, saying so in one line).
- Edits: `add`, `remove`, `move`, `stretch`, `setVel`, `clearTrack`, `quantise(track, grid, strength)`,
  `transpose`, `copyBar(track, from, to)`, `step(row, i)` (cycles off, on, accent), `clearRow`.
- `window(arr, t0, t1)`: every note that starts in `[t0, t1)` beats across audible tracks (mute, solo and
  row mutes respected), the drum steps given as notes `{ track: 0, p: row, t, d: 0.25, v: 0.7 or 1 }`,
  swing applied to off-sixteenths, sorted by time, loop wrapped when `loop` is passed. Exact and light:
  it is called many times a second.
- `record(arr, track, events)`: note-ons and note-offs in beats become notes; same-pitch overlaps are cut;
  a note held past the end is closed at the end; for track 0 events become steps at the nearest sixteenth.
- Undo and redo (64 deep) of every change. `pack` / `unpack`: a compact string; eight slots.
- `tools/test-arr.mjs`: at least 40 tests: `window` across the loop's seam and with swing; solo with mute;
  row mutes; drum steps as notes with accents; `record` with a held note and into the drum track;
  `maxBars` at 40, 120 and 200 bpm; refusal past 3:00; undo across every operation; `unpack(pack(x))`
  equal to `x`; ranges enforced.

### `src/game/composer.js`

- **The object.** `island.model('field_computer', [0.34, 0.31, 0.28])` standing open on its case, wherever
  `composer.place(pos, facing)` has stood it (a later chunk calls that; for your test stand it 2.2 m from
  the camp fire). If the seam is not on `main` yet, build a plain stand-in box yourself behind the same
  call and say so. Its screen (the model's `screen` material, or the box's front) shows the program,
  drawn to a canvas texture of 640 by 480, redrawn only when something changed. The screen glows a little
  on the keyboard and on the ground at night (emissive only; no light).
- **Looking at it** offers `E  composer`. `E` leans in until the screen fills the view (the lid's bezel
  just visible at the edges, slightly dim, a faint reflection of the fire on the glass at night); `Esc` or
  `E` on an empty part of the screen's edge leans out. While leaned in the mouse is the program's pointer
  (drawn in the texture: a small arrow), and the walker does not move or look.
- **The program's look.** Early-1990s, on a dim panel, the game's own design: nearly black ground, panels
  in three or four greys with one-pixel light and dark edges, a bitmapped face of your own (draw a 5 by 7
  and an 8 by 12 set of characters in code: do not load a font), everything on a pixel grid, nothing
  anti-aliased, nothing rounded. Track colours, pale and deep, never bright: skins rust `#8a4a3a`, lyre
  moss `#55704a`, low bow indigo `#3f4a7a`, reed ochre `#8a7238`, harp plum `#6e4468`; a track's notes and
  its strip at the left are its colour, armed is a small red square, playhead a thin pale line. A slight
  ghosting when things move (the last frame at 15% under the new), as such panels had. It must not look
  like any real program: no copied layouts, icons or names.
- **Layout** (640 by 480):
  - **Top bar, 28 px:** `REC` `PLAY` `STOP` `LOOP`; position `BAR 012.3` and `0:47`, both fixed width;
    `BPM 096` (drag up and down, or click and type); `BARS 032` and beside it the length `2:40 / 3:00`;
    `MASTER` (a horizontal slider with a number); `UNDO` `REDO`; `SAVE`; and `1` to `8`, the slot in use
    inverted. After SAVE the word reads `SAVED` until the next change.
  - **Left column, 132 px:** a strip per track: a 20 px picture drawn in pixels that suggests the
    instrument (two unequal circles; a frame with vertical lines; a tall narrow body with a bow; a bent
    horn; a flat box with strings), its name in capitals (`SKINS`, `LYRE`, `LOW BOW`, `REED`, `HARP`), and
    `A` (arm) `M` (mute) `S` (solo) and a volume slider with a two-digit number.
  - **The rest:** the five tracks in time, bars numbered along a ruler at the top, each track's notes drawn
    small in its colour (drum steps as ticks in six thin rows). Wheel scrolls in time; Shift and wheel
    zooms; click the ruler to move the playhead.
  - **Click a track's name** to open it. **Skins opens downward**: the other tracks move down and six rows
    appear under it, each labelled with its row name and an `M`, each a line of **16 steps** for the bar in
    view, in groups of four; click a step to cycle it (off: dark; on: the track's colour; accent: brighter
    with a top line); the bar in view is chosen on the ruler; `COPY BAR >` copies it to the next; `CLR`
    clears a row. **The other four open full**: the track fills the area as a note grid, pitch up the side
    against a drawn keyboard two octaves tall (wheel scrolls pitch; the track's range greyed beyond),
    time along; click sets a note of the grid's length, drag moves, drag the right end stretches,
    right-click removes, Alt and drag up or down sets loudness (shown as the note's brightness), a rubber
    band selects several, Delete removes them. `GRID 1/4 1/8 1/16 1/8T OFF`, `QUANT` (pulls the selection
    or the track to the grid), `< BACK`.
  - **Bottom line, 14 px:** one line of help that changes with what is under the pointer, in plain words
    (`click: set a note   drag: move   right click: remove`), and messages (`that would run past 3:00`).
- **Transport is only state here.** Export `S = { playing, recording, loop, countIn, beat }` and
  `on('play' | 'stop' | 'record' | 'note' | 'audition' | 'save', fn)`. While `S.playing`, draw the playhead
  at `S.beat` and follow it. Someone else advances `S.beat`; in your test advance it yourself. `audition`
  is emitted, with track and pitch or row, when a note is set, a step turned on, or the drawn keyboard
  clicked. Export `noteOn(p, v)` / `noteOff(p)`, which stamp `S.beat` for the armed track and, on stop,
  call `arrcore.record`; do not wire the game's keyboard yourself. While recording into an armed track the
  help line reads `` ` opens the keys: play ``.
- **SAVE** writes the arrangement to its slot in the kept game (read how `box.js` keeps its patterns and
  add yours the same way) and emits `save` with the arrangement. Export `saved()` (the arrangement in the
  slot in use, or null) for whoever makes the players play it.
- **On a phone** (`touch.js`, `caps.js`: read only; `tools/play38.mjs` is the pattern for the test): the
  screen fills the phone either way up (upright: the left column narrows to pictures only and the track
  area scrolls); a tap is a click, a held finger a drag, two fingers scroll and zoom, a long press removes
  a note; every button is at least 28 px on the phone's screen (the program is drawn larger, at 480 by
  360 logical, when the screen is small); nothing is cut off.

## Checks

`node tools/test-arr.mjs`: all pass.

`play49`:
- `E` on the computer leans in; the screen's texture shows five named strips; `Esc` leans out and the walker can move.
- Clicking `SKINS` opens six rows of 16; clicking step 5 of `high` twice makes it an accent in `arrcore`'s data; `COPY BAR >` makes bar 2 equal bar 1.
- Clicking `LYRE` opens its grid; a click sets a note at the clicked pitch and time within one grid step; drag moves it; right-click removes it; `UNDO` brings it back.
- Arming `REED`, setting `S.recording`, `noteOn(60, 0.8)`, advancing `S.beat` by 1, `noteOff(60)`, stop: the reed track holds one note of pitch 60 and length 1.
- At 200 bpm setting bars to 200 is refused with the message; the length readout never passes `3:00`.
- The pixel widths of `BPM`, `BAR`, the time and the length readouts are the same at every value tried.
- `SAVE`, then the game begun again from the kept game: the arrangement and slot are as left, and `saved()` returns it.
- On an emulated phone both ways up: lean in, turn on a step and set a note by taps; no control under 28 px; nothing outside the screen.
- This file starts no voice and posts nothing to the engine.

## Pictures (`docs/island/shots/o11-composer.jpg`)

The computer by the fire by day and at night; leaned in on the overview with notes in all five tracks; the
skins open with a pattern; the lyre's note grid with a phrase; the refusal message; the phone both ways
up. Beside them, for the bar: the sampler and the watch leaned in to. Look hard at the lettering: every
word must be readable at the size a player sees it, and at a phone's.

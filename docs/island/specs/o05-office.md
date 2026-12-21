# O5. The office

Branch `island/o05-office`, worktree `../Fallow-o05-office`, test `tools/play43.mjs`. Read `README.md` here
first. Needs O3 merged.

## Build (`src/island/office.js`)

1. At `layout.OFFICE` stand `island.model('office_shell', [30, 10.8, 16])`; call `layout.TAKEN.add('office')`.
   If it is the stand-in, build the shell in code: three floors at 0, 3.6 and 7.2 m, each a central corridor
   1.8 m wide and 30 m long with twelve door openings a side, two open-plan rooms, a stair at each end
   (walkable) and a lift lobby in the middle; ribbon windows; a glazed entrance. Register the rooms with
   `space.js` so corridors sound like corridors.
2. **The corridor look** (this is the picture the owner asked for): a suspended ceiling of 0.6 m tiles at
   2.5 m, some stained, a few fallen (`ceiling_tile` on the floor, each a thing); a recessed twin-tube
   fitting (`tube_light`) every 3.6 m giving pale blue-white light as an emissive panel and a soft pool on
   the carpet (no real lights on low or medium; the nearest three real on high), **one tube in the middle
   of the second floor failing** (irregular flicker; export `flicker` 0 or 1 a frame for sound later);
   1990s carpet (a small repeating pattern of blue-grey with flecks of teal and magenta, drawn in code to a
   texture); putty walls with a dado rail; identical doors, most shut, six a floor open.
3. **Rooms**, from `office_set` and `office_machines`: desks, chairs, filing cabinets, cubicle panels,
   blinds, dead plants, a waiting bench in each lift lobby. The machines, each an `addObj` thing with its
   named moving parts working on `E` and an `isle:` field: dot-matrix printer (`isle: 'dot matrix'`; `E`
   feeds a line: head crosses, platen turns, paper climbs; export `line()`), laser printer, fax (`isle:
   'fax'`; handset lifts; export `send()` that feeds its paper out 3 cm), desk phones (`isle: 'desk phone'`;
   handset, six line buttons that press and one of which blinks), photocopier (lid; `E` on its button
   sweeps a bar of light under the lid), computers (keyboard rows press; one, on the third floor, is **on**:
   see 4), electric typewriter (carriage), shredder, water cooler (the bottle glugs: a bubble rises on `E`),
   wall clocks (all stopped at different times but one, which runs), adding machine (lever), intercom,
   rolodex (wheel spins), vending machine (flap), filing cabinet drawers, blinds (slats tilt), chairs
   (swivel and roll when pushed).
4. **The screen that is on.** On the third floor, in the last open room, one monitor shows a slow walk down
   this very corridor drawn deliberately as a mid-1990s computer would: render `office_screen_figure`
   walking in a flat-shaded copy of the corridor's boxes to a 160 by 120 target, nearest-neighbour, 12
   frames a second, and put that on the `screen` material. The figure on the screen stops when the walker
   stops moving, and is always facing away.
5. **The lift**: called with `E` at any lobby; the doors open on an empty car lit greenish; ride between
   floors (export `lift` events `call`, `open`, `move`, `arrive`).
6. Export `spots()`: about eight places (on desks, in a drawer, on the photocopier's glass) for found things.

## Checks (`play43`)

- The walker enters at the front, walks the ground corridor end to end, climbs to both upper floors by a stair, and is carried between floors by the lift.
- Each machine named in 3 can be struck (a voice starts) and its part moves on `E`; `line()`, `send()` return without error and move their parts.
- The failing tube's `flicker` takes both values within 10 s; no other tube's light changes.
- The lit screen's texture changes while the walker moves and holds still when the walker does.
- Frame time in the middle of the second-floor corridor on low is reported, and draw calls awake are under 260.

## Pictures (`docs/island/shots/o05-office.jpg`)

The building from the road; the ground corridor down its length; the second-floor corridor with the failing
tube; an open-plan room; a desk with phone, fax and printer close; the lit screen close; the lift open.

# O4. Three houses

Branch `island/o04-houses`, worktree `../Fallow-o04-houses`, test `tools/play42.mjs`. Read `README.md` here
first. Needs O3 merged (`src/island/layout.js`).

## Build (`src/island/houses.js`)

1. At the three `enter: true` lots from `layout.LOTS`, stand `island.model('house_ranch' | 'house_split' |
   'house_twostorey', ...)` and call `layout.TAKEN.add(...)` for each. If a model is the stand-in box, build
   the house in code from the room plan below so it can still be entered: walls 0.12 m thick, door openings
   0.95 by 2.05 m, floor at 0.3 m (read how `woods.js` builds the house in the woods and how `space.js`
   takes walls for the ear; register these rooms with it the same way, so sound indoors is indoors).
   - **Ranch:** front room, kitchen, hall, two bedrooms, bathroom, garage with the door half up.
   - **Split:** entry, living room, kitchen, half-flight up to two bedrooms, half-flight down to a den.
   - **Two-storey:** porch with swing, hall, front room, kitchen, stairs, two upper rooms.
   Stairs must be walkable (read how `under.js` or the tower in `acts.js` lets the walker climb).
2. **Inside**, from `island.model('home_set', ...)`'s nodes: each house gets a television, a sofa or
   armchair, a kitchen table and chairs, a fridge, a stove, a wall phone, beds and a dresser; the split has
   the stereo stack and the VCR in the den; the two-storey has the upright piano in the front room and the
   toy keyboard in an upper room; the ranch has the ceiling fan turning slowly and a washing line in the
   garage. Damp: stained ceilings, a carpet gone dark by one window, leaves blown in at the door.
3. **Three things are on** (no sound of their own yet; give each `isle:` and an exported flag another chunk
   will voice): the ranch's fridge (`isle: 'fridge hum'`), the split's television showing snow (an animated
   noise texture on its `screen` material, lighting the room a faint blue-grey by an emissive plane, no real
   light), the two-storey's wall phone (`isle: 'phone'`; export `ring()` that makes its handset tremble).
4. **Everything is a thing**: every piece of furniture and every door, drawer, lid, fridge door, fan pull,
   swing and handset is an `addObj` thing with the nearest present material, and its named part opens,
   slides, lifts or swings on `E`. The piano's and the toy keyboard's keys: make each instrument one thing
   with `keys: true` in the way `pipes.js` marks the organ as playable from the keyboard (read it), and
   `isle: 'upright, flat'` and `isle: 'toy keys'`.
5. The halves of the table harp will be placed by another chunk: export `spots()`, a list of about nine
   believable places across the three houses (on a bed, in an open drawer, on the piano's lid, in the
   garage) as world positions with a facing.

## Checks (`play42`)

- From the street the walker can go in at each front door and stand in every room named above; in the split and the two-storey the walker's height changes by the stair's rise.
- Indoors, `space.js` reports the walker as inside a room.
- Fridge door, a dresser drawer, the piano lid and a handset each move on `E` and each can be struck (a voice starts).
- With keys on (`G.keysOn`) and the piano looked at, a key press starts a voice.
- `spots()` returns at least nine places, each inside a room and above a surface.
- No console errors; frame time inside each front room on low is reported.

## Pictures (`docs/island/shots/o04-houses.jpg`)

Each house from the street; each main room; the television lit room at dusk; the garage; the stair of the
split; a drawer open with something in it.

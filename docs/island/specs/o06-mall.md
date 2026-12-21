# O6. The mall

Branch `island/o06-mall`, worktree `../Fallow-o06-mall`, test `tools/play44.mjs`. Read `README.md` here
first. Needs O3 merged.

## Build (`src/island/mall.js`)

1. **Outside**, at `layout.MALL`: a car park 110 by 70 m of cracked tarmac with faded bays, weeds and
   saplings in the cracks, light poles of which most are dark, a few trolleys; `island.model('mall_exterior',
   [90, 11, 60])` with its entrance facing the car park and one pair of doors standing a hand's width open
   (`E` pushes them wide). The post sign with the letter E. `layout.TAKEN.add('mall')`.
2. **Inside**, `island.model('mall_interior', [90, 11, 60])`; if it is the stand-in, build in code: two
   floors (0 and 5.2 m) round an atrium 24 by 16 m under a pyramid skylight, a gallery with a glass
   balustrade round the upper floor, two arms of shopfronts 40 m long, a food court at the far end with a
   stepped coffered ceiling, tiled square columns, a floor of pale tile with bands of teal, pink and grey
   (drawn in code). Register its spaces with `space.js`: the atrium is the largest room in the game and must
   sound like it.
3. **Furnishing** from `mall_set`: two escalators (stopped; walkable as stairs), the dry fountain in the
   atrium's middle, the overgrown planter tree under the skylight, low planters and built-in benches,
   shutters over most fronts (three half up, two shops open and empty with a mannequin and bare rails), a
   kiosk, the directory stand, the payphones, gumball machines, the kiddie ride, the photo booth, two
   arcade cabinets, the food court's fixed tables, a floor polisher left mid-floor.
4. **Light.** Day comes down the skylight as a shaft (a cone mesh, additive, with dust). **Neon:** runs of
   `neon_run` and `neon_squiggle` along the gallery edge and the food court's coffers in teal and magenta;
   one third are lit (emissive, with a soft glow sprite and a tint on the nearest surfaces by a term in your
   materials, no real lights except the nearest two on high), one in ten of the lit ones buzzes on and off
   (export `buzz(i)` 0 or 1). At night the neon is the only light.
5. **Rain through the roof.** Whenever the weather is raining (read `weather.js`), drops fall through a
   broken pane of the skylight, three floors, onto the planter tree and into the dry fountain, which holds a
   few centimetres of water with rings (`wavy` from `ripples.js`). Export `drip` events with a position.
6. **Everything is a thing** with a nearest present material and `isle:`: shutters (rattle; the half-up ones
   roll on `E`), escalator handrails and steps, balustrade glass, the fountain's basin, planters, columns'
   tile, payphone handsets, gumball cranks (turn), the kiddie ride (rocks on `E` for a few seconds), the
   photo booth's curtain, the arcade sticks and buttons, trolleys (roll when pushed: read how `acts.js`
   rolls things), the polisher, mannequins, the neon tubes (struck: glass).
7. The lower service corridor behind the food court is flooded ankle-deep and dark, with `pool_fish`.
8. Export `spots()`: about eight places for found things (on a food court table, in the photo booth, on
   the kiosk, in an open shop).

## Checks (`play44`)

- The walker crosses the car park, goes in at the doors, walks the ground floor's length, climbs an escalator to the gallery and looks down into the atrium.
- `space.js` reports the atrium as a room, with a larger volume than any on the mainland.
- With rain on, `drip` events arrive and the fountain's water takes a ring; with rain off, none.
- A shutter, a trolley, a payphone handset, the kiddie ride and a neon tube each start a voice when struck, and the first four move on `E` or a push.
- At night at least 20 neon runs are emissive and `buzz` changes on at least one within 10 s.
- Frame time in the atrium on low is reported, and draw calls awake are under 300.

## Pictures (`docs/island/shots/o06-mall.jpg`)

The front from the car park by day; the atrium from the ground by day with the shaft; the atrium from the
gallery; an arm of shopfronts at night under neon; the food court; rain falling onto the tree; the flooded
corridor.

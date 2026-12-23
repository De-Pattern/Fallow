# Fallow: every model still to be made (23 December 2026)

This file stands alone. It holds every model the game still draws from boxes, cylinders and lofted skins, and every island model that came back poor, each as a brief to paste into the model generator.

**How to use it**

1. Start a job with the two shared blocks: **Mainland look + Mainland delivery** for parts A to E, **Island look + Island delivery** for part F.
2. Paste one brief (everything inside its quote block, and the lines under it).
3. Save what comes back as `assets/in/<name>/<name>.glb` (island ones as `assets/in/island/<name>/<name>.glb`), with the file name exactly as the brief gives it.
4. Tell the main chat which files are there. Each is then sized, compressed and wired in (`tools/made.mjs`, `assets/manifest.json`, a line in `assets/CREDITS.md`).

Sounds are never part of a model: everything is voiced by the game's own synthesis.

## Checklist

Tick each when its file is back. In the order that changes the picture most.

**A. Held and sat at (seen closest, all game long)**
- [ ] A1 `recorder.glb`
- [ ] A2 `four_track.glb`

**B. Mainland buildings**
- [ ] B1 `warehouse.glb`
- [ ] B2 `manor.glb`
- [ ] B3 `lab.glb`
- [ ] B4 `church.glb`
- [ ] B5 `water_tower.glb`
- [ ] B6 `greenhouse.glb`
- [ ] B7 `mast_base.glb`
- [ ] B8 `substation.glb`
- [ ] B9 `tunnel_mouth.glb`
- [ ] B10 `underpass.glb`
- [ ] B11 `rail_wagon.glb`
- [ ] B12 `woods_house.glb`
- [ ] B13 `boat_shed.glb`
- [ ] B14 `culvert.glb`

**C. Animals**
- [ ] C1 `heron.glb`
- [ ] C2 `crow.glb`
- [ ] C3 `jellyfish.glb`
- [ ] C4 `lanternfish.glb`
- [ ] C5 `fish.glb`

**D. Things that are played**
- [ ] D1 `patch_tree.glb`
- [ ] D2 `birch_shake.glb`
- [ ] D3 `cairn.glb`
- [ ] D4 `pen_hurdle.glb`
- [ ] D5 `pen_gate.glb`
- [ ] D6 `shopping_trolley.glb`
- [ ] D7 `mattress_springs.glb`

**E. Small bits (one job, seven little files)**
- [ ] E1 `sign_post.glb`, `lamp_head.glb`, `bellows_leather.glb`, `floor_tile_loose.glb`, `copper_bar_loose.glb`, `stalactite_set.glb`, `arm_left_watch.glb`

**F. Island remakes (came back poor)**
- [ ] F1 `suburb_plants.glb`
- [ ] F2 `tree_buttress_a.glb`, `tree_buttress_b.glb`, `tree_buttress_c.glb`
- [ ] F3 `hanging_set.glb`
- [ ] F4 `big_leaf_set.glb`
- [ ] F5 `bird_canopy.glb`
- [ ] F6 `office_machines.glb` (the photocopier only)
- [ ] F7 `mall_set.glb` (five of its things)

Nothing here needs a model: the three feral dogs, the dark walker and the figure in the woods house can use `made_dog` and `made_figure`, which are already in the game. That is code, for the main chat.

A first file to try the route with: **D3 `cairn.glb`**. Small, one moving part, and it shows at once whether size, origin and textures arrive as asked.

---

## Mainland look (paste first, parts A to E)

> A photoreal game asset for a first-person game set in a wet, grey, abandoned countryside in northern Europe, years after people left. Overcast light, rain most days, everything damp. The look is a photograph, not a painting: scanned-from-life surfaces, real proportions, no stylisation, no exaggeration, nothing cartoon, nothing fantasy, nothing clean or new. Colours are muted and cool: greys, browns, dull greens, rust, bone. No saturated colour anywhere. No brand names, no logos, no readable text.
>
> The world is slightly wrong, in the way of the film Annihilation: a thing may have **one** small detail that is off, noticed only on a second look. Never a monster. Never gore. If the brief names the wrong detail, use that one and no other; if it names none, add none.

## Mainland delivery (paste second, parts A to E)

> - One file, glTF binary (`.glb`), textures inside it, named exactly as the brief says.
> - Real size in metres, Y up, front toward −Z. Standing things stand on the ground plane with the origin between the feet or at the centre of the base; held things have the origin where the hand grips.
> - One mesh, or as few as the brief names, with clean names. Every part the brief lists as separate is its own named mesh with its origin at the hinge or axis it turns about. No floor, no backdrop, no lights, no camera.
> - Textures: base colour, normal, and roughness/metalness, 2048 px. The base colour must hold **no lighting**: no baked shadows, no highlights, no ambient occlusion painted in. Lit flat. Glass as a separate material named `glass`.
> - Fur, hair, feathers and leaves as surface texture plus short alpha cards at the outline only; no hair strands.
> - Triangle count as the brief says.
> - **If it is to move:** a skeleton with the bones the brief names, skinned, and the named clips as separate animations in the same file, each looping cleanly unless marked "once". No root motion: it walks on the spot.
> - **If you cannot rig:** deliver it in the neutral pose, cut into rigid parts, each a separate named mesh with its origin at the joint it turns about.
> - Buildings: door openings open and at least 0.95 m wide and 2.05 m high; floors flat; walls with thickness; the roof as its own mesh named `roof`; no furniture.
> - If you can only make pictures: a turnaround of four views (front, side, back, three-quarter) on plain mid grey, flat even light, the whole thing in frame, same scale in all four.

---

# A. Held and sat at

## A1 · `recorder.glb`

> A handheld stereo field recorder from about 2010, well used. A matte black plastic body 7 cm wide, 16 cm tall, 2.4 cm thick, corners worn grey, a strip of cloth tape across the back with nothing written on it. At the top, two small condenser microphone capsules in bare metal cages, crossed at ninety degrees. On the front: a small monochrome LCD screen under scratched clear plastic; below it a round transport pad of five rubber keys (a centre key and four round it); a red record key with a ring that can light; a small red lamp. On the right edge a ribbed thumb wheel for input level; on the left edge a headphone socket and a slide switch. A wrist-strap eyelet at the bottom.
> Wrong detail: one microphone cage has a single fine root grown through its mesh.

- 0.07 × 0.16 × 0.024 m. 12,000 triangles. Seen from 30 cm: the detail matters.
- Leave the screen a flat dark grey rectangle, its own mesh `screen` with its own material: the game draws on it.
- Separate meshes, each with its origin on its own axis: `capsule_L`, `capsule_R`, `gain_wheel`, `key_centre`, `key_up`, `key_down`, `key_left`, `key_right`, `key_rec`, `lamp`, `screen`.
- Origin of the whole where the left hand grips, low on the back.

## A2 · `four_track.glb`

> A cassette four-track recorder from the late 1980s, grey-beige plastic gone yellow, 46 cm wide, 30 cm deep, 6 cm tall at the front rising to 9 cm at the back. On the right, a cassette well under a hinged smoked-plastic lid, with a cassette in it. On the left, four identical channel strips, each from the top: a round trim knob, two small tone knobs, a pan knob, a send knob, and a 6 cm fader in a slot. Then two master faders. Along the front right, a row of six chunky piano-style transport keys. Across the back, four small VU meters with needles behind clear windows, and one red lamp per channel. A three-digit mechanical tape counter with a reset button. Worn where fingers go; dust in the slots; one knob cap missing, showing the split brass shaft.
> Wrong detail: the cassette's tape is very slightly too pale, almost skin-coloured.

- 0.46 × 0.30 × 0.09 m. 30,000 triangles. Seen from 40 cm.
- Leave the meter faces plain cream: the game draws the scales.
- Separate meshes with origins on their axes: `lid` (origin on its hinge), `cassette`, `reel_L`, `reel_R`, `fader_1` to `fader_4`, `fader_master_L`, `fader_master_R`, `trim_1` to `trim_4`, `eq_hi_1` to `eq_hi_4`, `eq_lo_1` to `eq_lo_4`, `pan_1` to `pan_4`, `send_1` to `send_4`, `key_1` to `key_6`, `needle_1` to `needle_4`, `needle_L`, `needle_R` (origin at each needle's pivot), `lamp_1` to `lamp_4`, `counter`.
- Origin of the whole at the centre of the base.

---

# B. Mainland buildings

All are ruins of the same country and the same years. The game puts its own walls for the ear and for walking afterwards, so each brief says where the openings are. The roof is always its own mesh `roof`, so that rain is heard on it and it can be hidden from inside. Origin at the centre of the floor.

## B1 · `warehouse.glb`

> A corrugated-iron shed on a steel portal frame, rust-streaked, several roof and wall sheets missing so that grey light comes through, one big sliding door jammed half open on its rail, a concrete floor with standing puddles and drifted leaves. Bird droppings down the purlins. A row of broken high windows along one long side.

- 26 × 16 m on plan, 7 m to the eaves, 8 m to the ridge. 80,000 triangles.
- The sliding door is in the middle of one long side, toward −Z, as its own mesh `door`. A small personnel doorway in one gable end, open.
- Inside is empty: frame, floor and the underside of the roof only.

## B2 · `manor.glb`

> A two-storey brick and plaster country house, the roof partly gone and its rafters bare, plaster fallen from the walls in sheets, a bay window with no glass, a staircase inside that stops in mid air, wallpaper hanging in long strips, a chimney stack leaning. Ivy to the first-floor sills.

- 16 × 12 m on plan, 4.2 m to the first ceiling, 10 m to the ridge. 100,000 triangles.
- Front door in the middle of the long side toward −Z, open, the door itself gone. A back doorway opposite.
- Ground floor walkable: floor flat, interior walls with thickness and open doorways.

## B3 · `lab.glb`

> A flat-roofed 1970s concrete field station, one storey, long strip windows with the glass broken, a white-tiled room at one end, galvanised ducting along the ceiling, a lean-to plant room with a rusted louvred door. Water stains down every wall from the roof edge.

- 9 × 7 m on plan, 3 m high. 70,000 triangles.
- One doorway in the long side toward −Z, the door as its own mesh `door` with its origin on the hinge.

## B4 · `church.glb`

> A small stone country church, brick patched into the stone, a slate roof with holes through which the rafters show, a squat tower at the west end, the door gone from its pointed arch, plain lancet windows with no glass. Lichen on every stone. Twelve leaning headstones outside, their faces worn smooth.

- Nave 10 × 18 m on plan, walls 6.5 m, gable 3.3 m above them, tower 14 m. 90,000 triangles.
- The doorway in the west end under the tower, open. The headstones as separate meshes `stone_1` to `stone_12`, each with its origin at the ground.
- Inside empty: floor, walls and roof timbers only (the game puts the organ, the pews and the candle in).

## B5 · `water_tower.glb`

> A riveted steel water tank on four lattice legs with cross braces, a ladder in a safety cage up one leg, an inspection hatch on top, and a pipe down the middle that drips. Rust runs down every rivet line; the paint was once dull green.

- Tank 5.6 m across and 4 m high, its base 8 m above the ground; 18 m overall. 40,000 triangles.
- Separate meshes: `ladder`, `hatch` (origin on its hinge), `leg_1` to `leg_4` (they are struck).

## B6 · `greenhouse.glb`

> A long iron-framed Victorian glasshouse, white paint flaked to bare rust, a low brick base wall, the ridge sagging in the middle. **Deliver the frame without any glass**: the game hangs each pane itself so that they can be struck and broken. Plants have grown up through the roof bars.

- 6.4 × 14 m on plan, 2.3 m to the eaves, 3.5 m to the ridge. 50,000 triangles.
- A doorway in each gable end, open. A cast-iron heating pipe along the foot of one long wall as its own mesh `pipe`.

## B7 · `mast_base.glb`

> A lattice radio mast of three legs, galvanised steel gone dull, with bolted cross braces all the way up, climbing pegs on one leg, and a small brick transmitter hut at its foot with a flat concrete roof, a steel door and one wired-glass window. Three concrete guy-wire anchors with rusted turnbuckles stand round it. No wires: the game strings them.

- Mast 38 m tall, 1.6 m across its triangular base. Hut 3 × 2.4 m, 2.3 m high. 40,000 triangles.
- Separate meshes: `mast`, `hut`, `roof` (the hut's), `door` (origin on the hinge), `anchor_1` to `anchor_3`.

## B8 · `substation.glb`

> A fenced electrical yard on a concrete slab: three grey oil-filled transformers with cooling fins, brown ceramic insulators, a steel busbar frame overhead, and a small brick switch house. A chain-link fence with a leaning gate. Weeds through every crack; oil stains on the slab.

- 12 × 12 m on plan, 5 m high. 70,000 triangles.
- Separate meshes: `transformer_1` to `transformer_3`, `busbar`, `switch_house`, `roof`, `gate` (origin on the hinge), `fence`.

## B9 · `tunnel_mouth.glb`

> A brick-arched railway tunnel portal set into a cutting, with wing walls each side, a stone string course over the arch, ferns and moss in the mortar joints, soot blackening the crown of the arch, and rusted rails on rotten sleepers running in.

- 11 m wide over the wing walls, 7 m high; the arch opening 3.6 m wide and 3.4 m high; 22 m of tunnel behind it, open at the far end. 40,000 triangles.
- The tunnel is walked through: model the inside.

## B10 · `underpass.glb`

> A concrete road bridge carrying a lane over a farm track, 1960s, board-marked concrete stained with water and rust, a drain grating in the track, a rusted steel crash barrier along the top on both sides, grass on the verges above.

- 16 m long through, 5 m wide and 3.3 m high inside; 8 m wide on top. 30,000 triangles.
- Walked through: model the inside. The grating as its own mesh `grating`.

## B11 · `rail_wagon.glb`

> A four-wheel covered goods wagon, vertical planks on a steel underframe, the sliding door on one side stuck open, paint gone to bare grey wood, standing on a short length of rusted rail on rotten sleepers. Rusted fast: nothing has turned in decades.

- 7 × 2.6 m, floor at 1.1 m, 3.4 m to the roof. 30,000 triangles.
- Separate meshes: `door`, `wheel_1` to `wheel_4` (origin on each axle), `roof`, `rails`. The inside is walked into: model the floor and the inside of the planks.

## B12 · `woods_house.glb`

> A small timber house, one room and a loft, abandoned for decades deep in a wet wood. Steep roof of split shingles, half of them gone and the rest thick with moss; one corner of the roof fallen in. Vertical board walls weathered silver-black, split and splintered, several boards hanging by one nail. No glass in the two small windows. The door hangs open on one hinge. Ivy and bramble up two walls, saplings growing through the porch boards. Bundles of sticks and small made things of twigs and twine hang from the eaves on strings. Nothing about it is a film set: it must look like a real ruin that someone has since been visiting.

- 5.2 × 4.2 m on plan, walls 2.3 m, 5 m to the ridge. Origin at the middle of the doorstep. 60,000 triangles.
- The door as its own mesh `door`, origin on the hinge side. The hanging things as separate meshes `hang_1` to `hang_11`, each with its origin at the top of its string (they swing and are struck).
- The inside is built in the game; the doorway only needs to be dark and open.

## B13 · `boat_shed.glb`

> A small tarred-plank boat shed standing on six timber posts at the water's edge, a low-pitched corrugated-iron roof, a wide open front toward the water, a plank floor with gaps between the boards, an iron ring in one post, green algae up to the tide line. Half the tar has weathered off and the planks show silver under it.

- 4.4 × 3.4 m on plan, 2 m to the eaves. 20,000 triangles.
- The open front is the long side toward −Z. The posts as separate meshes `post_1` to `post_6`.

## B14 · `culvert.glb`

> A round concrete drainage culvert under a field track, with a short concrete headwall and wing walls at each mouth, a trickle stain along the bottom, moss on the upper lip, and a rusted iron grating fallen from one end and lying in the mud.

- The pipe 1.75 m across inside, 11 m long, open at both ends. 15,000 triangles.
- Hollow and walked through: model the inside. The grating as its own mesh `grating`.

---

# C. Animals

## C1 · `heron.glb`

> A grey heron standing in shallow water, neck drawn into an S, wet slate-grey back, white neck with black streaks, long yellow bill, yellow eye, thin dull-yellow legs.
> Wrong detail: the neck is one curve too long.

- 0.95 m tall standing. 12,000 triangles.
- Bones: body, five neck, head, bill lower, two wings of three bones, two legs of three bones.
- Clips: `stand`, `stalk` (slow step), `strike` (once: neck shoots forward and down), `lift` (once: opens wings and rises), `fly`.

## C2 · `crow.glb`

> A carrion crow: all black with a faint blue-green sheen on the wings, heavy bill, wet.
> Wrong detail: a third, smaller, closed eyelid in the middle of the forehead. Barely visible.

- 0.47 m long. 6,000 triangles.
- Bones: body, neck, head, bill lower, two wings of three bones, tail, two legs of two bones.
- Clips: `perch`, `hop`, `peck`, `caw` (once), `fly`.

## C3 · `jellyfish.glb`

> A moon jellyfish for shallow fresh water: a clear bell, four pale rings inside it, a short fringe, four frilled arms. Faintly luminous blue-white. It should look delicate and real.

- Bell 0.25 m across. 4,000 triangles. The bell as its own mesh `bell` and the arms as `arms` (the game pulses them). An emission map.

## C4 · `lanternfish.glb`

> A deep-sea lantern fish living in a pond: dark silver-black, a big upturned jaw with fine teeth, a very large pale eye, a row of small light organs along the belly and one on a short stalk over the head.

- 0.28 m long. 5,000 triangles. Light organs in an emission map.
- Bones: three spine, jaw, tail. Clip: `swim`.

## C5 · `fish.glb`

> A brown trout, wet, spotted, for seeing briefly as it rises.

- 0.3 m long. 3,000 triangles.
- Bones: three spine, jaw, tail. Clips: `swim`, `rise` (once).

---

# D. Things that are played

## D1 · `patch_tree.glb`

> An old oak trunk, 0.7 m through, 4 m of it, cut off flat at the top, into which three things have been swallowed by the bark over decades so that only their faces show: a round black knob, a slide control in a slot, and a small glass lamp. An iron ring is stapled in at chest height. Deeply furrowed wet bark, moss on the north side, a bracket fungus.
> Wrong detail: the bark has closed round the knob in a perfect circle, like a lip.

- 4 m tall, 0.7 m through. 20,000 triangles.
- Separate meshes with origins on their axes: `knob`, `slider`, `lamp`, `ring`.

## D2 · `birch_shake.glb`

> A young silver birch, trunk 12 cm through at the base, white bark peeling in papery curls with black lenticels, a slight lean. A light, open crown of thin drooping twigs, **with no leaves on it**. And, as a second mesh, one single birch leaf, yellowing, with a nibbled edge.
> Wrong detail: one curl of bark low on the trunk has peeled in a perfect spiral.

- 6 m tall. 15,000 triangles for the tree, 12 for the leaf.
- Two meshes: `trunk` (the whole bare tree) and `leaf` (5 cm, origin at the stalk). The game hangs several hundred copies of the leaf and lets them fall.

## D3 · `cairn.glb`

> A waist-high cairn of nine flat river stones stacked dry, grey and wet, the top one with a ring of pale lichen.

- 0.9 m tall. 6,000 triangles. The top stone as its own mesh `stone_top`.

## D4 · `pen_hurdle.glb`

> One section of woven hazel hurdle fencing, weathered grey, a few rods broken and sticking out.

- 1.8 × 1.2 m. 6,000 triangles. One mesh.

## D5 · `pen_gate.glb`

> A five-bar wooden field gate, one bar broken, baler twine for a latch, moss along the top rail.

- 2.4 × 1.2 m. 5,000 triangles. The gate as mesh `gate` with its origin on the hinge.

## D6 · `shopping_trolley.glb`

> A supermarket wire trolley lying on its side, half sunk in mud. Zinc-plated wire gone dull and rust-spotted, the child seat flap hanging open, one castor missing, a strand of bindweed through the basket. Real wire thickness, modelled, not a picture of wire on a box.

- 0.9 × 0.6 × 0.5 m as it lies. 12,000 triangles. One mesh.

## D7 · `mattress_springs.glb`

> The bare spring unit of a burnt double mattress, part buried: rows of hourglass coil springs laced together with fine helical wire, a bent border rod, all rusted, a few scraps of scorched ticking still caught. Real coils, modelled.

- 0.9 × 0.7 m showing above the ground, 14 cm deep. 15,000 triangles. One mesh.

---

# E. Small bits (one job)

> Seven small things, each its own file, all from the same abandoned country:
> `sign_post.glb`: a leaning steel road-sign post, 2.2 m, the sign plate rusted blank, bolted on. 1,500 triangles.
> `lamp_head.glb`: the head of a 1960s street lamp fallen from its column, 0.6 m, cast aluminium, the diffuser cracked, material `glass`. 2,500 triangles.
> `bellows_leather.glb`: a blacksmith's or organ's hand bellows, 0.7 m, two wooden boards and cracked brown leather pleats, a brass nozzle. Two meshes: `board_top` (origin on the hinge at the nozzle end) and `body`. 4,000 triangles.
> `floor_tile_loose.glb`: one loose quarry floor tile, 15 cm square, red-brown, a corner chipped. 300 triangles.
> `copper_bar_loose.glb`: a 0.5 m length of flat copper busbar, green at the ends, two bolt holes. 300 triangles.
> `stalactite_set.glb`: five limestone stalactites of different lengths, 0.3 to 1.4 m, wet, as separate meshes `stal_1` to `stal_5`, each with its origin at the top where it joins the roof. 6,000 triangles together.
> `arm_left_watch.glb`: a left forearm and hand from the elbow, in the sleeve of a dark wet waxed-cotton coat, the wrist turned as if reading a watch, wearing a plain steel field watch on a worn leather strap. The watch face is a flat blank disc, its own mesh `face`: the game draws on it. 10,000 triangles. Origin at the elbow.

---

# F. Island remakes

These came back from the generator before and were poor. Each brief below is the whole thing again with what must be different this time.

## Island look (paste first, part F)

> A photoreal game asset for a first-person game. The place is an island suburb in North America, built in the 1980s and 1990s and left, with nobody in it, years ago. Overcast, damp, foggy. The look is a photograph, not a painting: real proportions, real wear, no stylisation, nothing cartoon, nothing anime, nothing fantasy, nothing superhero, nothing clean or new. Colours are those of a faded home video: beige, putty, brown, dusty teal, faded red, grey concrete; mould and water stains; sun-bleached plastic. No brand names, no readable logos, no readable text.
>
> The world is slightly wrong: each thing has at most **one** small detail that is off, noticed on a second look. Never a monster. Never gore.

## Island delivery (paste second, part F)

> - One file, glTF binary (`.glb`), textures inside it, named exactly as the brief says.
> - Real size in metres, Y up, front toward −Z. Standing things stand on the ground plane with the origin between the feet or at the centre of the base.
> - Clean node names. Each part the brief names is its own node with that name, its pivot where it hinges or turns. No floor, no backdrop, no lights, no camera.
> - Textures: base colour, normal, roughness/metalness, 2048 px. The base colour holds **no lighting**: no baked shadows, highlights or ambient occlusion.
> - Leaves as alpha cards over real branches, never as solid green lumps.
> - Triangle count as the brief says. If it moves: a skeleton, skinned, each named clip a separate animation, looping where the brief says "loop".

## F1 · `suburb_plants.glb`

> Street plants for an abandoned suburb, each its own node:
> `maple_street`: a real street maple, 11 m, a single trunk of grey-brown furrowed bark forking into branches and then down to twigs, a full rounded crown of maple-leaf cards in dull late-summer green.
> `maple_bare`: the same tree with no leaves.
> `hedge_overgrown`: a privet hedge run 4 m long and 2.5 m tall that has not been cut in years: small leaf cards over a dark twiggy inside, a ragged shapeless top with long shoots.
> `foundation_shrub`: a 1.2 m evergreen shrub of the kind planted against house walls, leggy, half dead on one side.
> `sapling_through_tarmac`: a 1.5 m sapling that has come up through a crack, with the lifted plates of tarmac round its foot.
> Last time the maples were tufts on orange horns and the hedge and shrub were smooth green boulders without a leaf. They must be branches and leaf cards.

- 2,000 to 16,000 triangles each. (`lawn_weeds` and `ivy_sheet` from the first batch are kept; do not remake them.)

## F2 · `tree_buttress_a.glb`, `tree_buttress_b.glb`, `tree_buttress_c.glb`

> A rainforest giant. The trunk is 2 to 3 m thick at chest height and stands on real plank buttresses: five to seven thin flat walls of the trunk's own bark, each 4 m high where it meets the trunk and running out 4 to 5 m along the ground, with room for a person to walk between any two. Bark smooth and grey with green algae. The crown is high, flat and **whole**, with no hole in its middle.
> Last time the buttresses were a star of leaf-shaped blades 1.5 m high: a third of the height asked. They must be 4 m.

- Three files, the same tree at 28 m, 34 m and 40 m. 26,000 triangles each.

## F3 · `hanging_set.glb`

> Things that hang from rainforest trees, each its own node with its origin at the top where it is fixed:
> `liana_a` and `liana_b`: rope-thick woody vines hanging in smooth sagging loops with **no corners**, each 8 m from top to lowest point.
> `moss_drape`: a hanging beard of moss, 2 m, as fine hair-like strands on alpha cards, not thick worms.
> Last time the lianas were too short and had sharp corners.

- 2,000 to 5,000 triangles each. (`aerial_roots` and `epiphyte` are kept.)

## F4 · `big_leaf_set.glb`

> Rainforest ground plants, each its own node:
> `leaf_split`: a plant of deeply cut leaves 1 m long, each cut into rounded fingers.
> `moss_cushion`: a soft round cushion of moss 0.6 m across with a fine fringe at its edge, not a faceted lump.
> `leaf_door`: a plant of six whole oval ribbed leaves, each the size of a door, 2 m, with ragged holes eaten in them; smooth edges, not zigzag.
> `arum`: a spathe 1.2 m tall that wraps round its spadix, dull purple-brown.

- 1,500 to 5,000 triangles each. (`leaf_umbrella`, `leaf_blade` and `ground_fern` are kept.)

## F5 · `bird_canopy.glb`

> A heavy forest bird the size of a crow, with a casque on its bill like a hornbill's. One continuous feathered body, black-green, ragged at the throat and nape; a heavy solid bill with a worn dull casque.
> Wrong detail: it has no visible eyes, only feathers where they would be.
> Last time it was two balls joined together with a bill like yellow wire.

- 0.47 m long. 8,000 triangles.
- Clips: `perch` (loop), `call` (2.5 s, the whole body pumping), `hop`, `fly` (loop, slow loud wingbeats).

## F6 · `office_machines.glb` (the photocopier only)

> `photocopier`: a floor-standing office photocopier of the early 1990s in putty plastic gone yellow: a hinged lid over a glass platen, a sloping control panel at the front with a small display and a keypad, a paper tray drawer low at the front, an output tray on one side. Within 1.0 m wide with its tray.
> Last time it was a filing cabinet of drawers with a lid on top.

- 1.0 × 0.65 × 1.1 m. 8,000 triangles. The lid as its own node `lid`, pivot on its hinge at the back. Material `glass` for the platen.

## F7 · `mall_set.glb` (five things)

> For an abandoned shopping mall, each its own node:
> `mannequin`: a shop-window mannequin of the 1980s, glossy putty-white, **headless and with one arm gone**, standing on a round chrome base.
> `payphones`: a bank of three wall payphones on a steel stand that reaches the floor, handsets on their cradles; the handsets as nodes `handset_1` to `handset_3`.
> `planter_low`: a low tiled planter of dead fern fronds with real leaflets, and one live frond among them.
> `planter_tree`: a tiled planter with an indoor fig tree that has overgrown to 6 m, real leaves on cards, the top leaves pressed flat as if against a ceiling.
> `kiddie_ride`: a coin-operated child's ride from outside a shop, a small faded fibreglass animal on a steel base with a coin box.
> Last time the mannequin came with a head and both arms, the payphones floated with no stand, and the planters were spikes and green lumps.

- 1,500 to 14,000 triangles each. (The rest of the set is kept.)

---

## What comes back wrong most often, and what to say

- **It looks like a toy or a game from 2005.** Say again: scanned from life, photographic, no stylisation.
- **Light painted into the colour.** Say: base colour only, lit perfectly flat, no shadows.
- **Wrong size.** Give the one number from the brief again and ask for metres.
- **The wrong detail has become a monster.** Say: one small thing, noticed only on a second look.
- **One fused lump where parts were asked for.** Ask for the named meshes again, one at a time if need be.
- **Leaves as green boulders.** Say: real branches, leaves on alpha cards, a dark inside.
- **Wire, coils or lattice as a picture on a box.** Say: modelled, with real thickness.

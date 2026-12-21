# The island: every model, as briefs for the model generator

How to use this: paste **Island look** and **Delivery** first, then the briefs of one group. Bring the files
back as GLB with the names given. Groups are in the order that changes the picture most. Sizes are real, in
metres. "Moves" names the clips or loose parts wanted; anything without it is still.

Made here in code, **not needed from the generator**: the sea and its ripples, the ground, shore, roads, kerbs
and pavements, lawns and grass, the cave's rock passage, rain, fog and sky, light cones and lamp glow, wires
between poles, the tape grade, neon glow, the composer's screen and its program, puddles, the rooms' walls, floors and ceilings
(the houses, office and mall are asked for as shells and kits below; if a shell comes back poor, the walls
will be built in code and only the furniture used).

Sounds are never part of a model. Every bird, animal and machine below is voiced by the game's own synthesis,
and the island's must not sound like the mainland's; that is done in the engine, not here.

---

## Island look (paste with every brief)

> A photoreal game asset for a first-person game. The place is an island suburb in North America, built in
> the 1980s and 1990s and left, with nobody in it, years ago. Overcast, damp, foggy. The look is a photograph,
> not a painting: real proportions, real wear, no stylisation, nothing cartoon, nothing anime, nothing
> fantasy, nothing superhero, nothing clean or new. Colours are those of a faded home video: beige, putty,
> brown, dusty teal, faded red, grey concrete; mould and water stains; sun-bleached plastic. No brand names,
> no readable logos, no readable text except where a brief gives the letters.
>
> The world is slightly wrong: each thing has at most **one** small detail that is off, noticed on a second
> look. Never a monster. Never gore.

## Delivery (paste with every brief)

> - One file, glTF binary (`.glb`), textures inside it, named exactly as the brief says.
> - Real size in metres, Y up, front toward −Z. Standing things stand on the ground plane with the origin
>   between the feet or at the centre of the base; held things have the origin where the hand grips.
> - Clean node names. Each part the brief lists under "Moves" or "Parts" is its own node with that name, its
>   pivot where it hinges or turns. No floor, no backdrop, no lights, no camera.
> - Textures: base colour, normal, roughness/metalness, 2048 px. The base colour holds **no lighting**: no
>   baked shadows, highlights or ambient occlusion. Glass and thin film as separate materials named `glass`
>   and `film`.
> - Triangle count as the brief says. If it moves: a skeleton, skinned, each named clip a separate animation,
>   looping where the brief says "loop".
> - Buildings you can enter: doorways 0.95 m wide and 2.05 m high and open (doors as separate nodes), floors
>   flat and at the heights given, interior walls with thickness, no furniture unless listed.

---

## Group 1. The crossing (first seen, needed for the first release)

| File | Brief |
|---|---|
| `boat.glb` | A small open wooden rowing boat, clinker-built (overlapping planks), 5.5 m long, 1.7 m beam, old grey-brown timber, tarred seams, water stains inside, a coil of rope. One rowing thwart amidships and benches enough to seat five more passengers plus a flat space in the bow. **Parts:** `hull`, `oar_left`, `oar_right` (2.6 m, pivoting at their rowlocks), `rowlock_left`, `rowlock_right`. No rudder, no motor. 18,000 triangles. |
| `dock_timber.glb` | A narrow timber jetty, 14 m long, 1.6 m wide, on paired round piles, deck boards uneven and some missing, weed and slime at the waterline, an iron ring and a rusted cleat at the end, a short ladder. The deck stands 0.9 m above the water. 9,000 triangles. |
| `dock_concrete.glb` | A municipal concrete boat ramp and pier, 16 m long, 3 m wide, cracked, rust streaks from steel railings of which half are gone, a lamp post base with no lamp, faded yellow edge paint, tyres hung as fenders. 9,000 triangles. |
| `drowned_tree_a.glb`, `drowned_tree_b.glb`, `drowned_tree_c.glb` | A colossal dead tree, 38 m tall (b: 30 m, c: 46 m), no leaves, no small twigs: a massive swollen trunk and very long gnarled limbs that twist and reach sideways further than a tree's should, bark gone smooth, pale silt on every upper surface, dark below. It is seen only from above through deep water, so the silhouette from above matters most. The one wrong detail: the limbs are all bent toward the same side. 14,000 triangles each. |
| `water_stakes.glb` | A set of five things that stand out of shallow sea, each its own node: `stake_row` (four leaning fence posts with one strand of wire), `sign_top` (the top 0.8 m of a road sign on its pole, blank and rusted), `pole_top` (the top 3 m of a wooden utility pole with its crossarm and one broken wire), `reed_island` (a 2 m clump of dead reeds on a mud hump), `dead_crown` (the top 4 m of a dead tree). 2,500 triangles each. |

## Group 2. The first beings (the look that matters most)

Shared for all four: skin is black, rubbery and wet, like a soft plastic fishing lure: translucent at thin
edges, fine flecks of blue-white glitter set **inside** the material, not on it. Over it a thin oil film
(material `film`) that will be made iridescent in the game, so leave the base black and do not paint rainbow
colours on. No eyes, no mouth, no teeth, no tentacles, no claws, no wings, no insect or sea-creature look.
The reference is the *Codex Seraphinianus* made real, modern and a little darker: an object that seems to
have a purpose nobody can name. Each has exactly one part with a plainly human proportion. Smooth, dense,
even mesh on the body (it will be pushed and dented by touch in the game): quads, no long thin triangles,
about 3 cm between vertices, one closed surface. **Moves (all four):** `idle` (loop, 12 s, a very slow shift
of weight and one slow swell as if breathing through the whole body), `lean` (2 s, the upper part inclines
15 degrees toward −Z and holds), `turn` (6 s, the whole body turns 90 degrees without stepping).

| File | Brief |
|---|---|
| `being_arch.glb` | 2.3 m tall. Two thick limbs rise from the ground and join overhead into one smooth arch, and from the top of the arch a single heavy drop-shaped mass hangs down inside it to chest height, not touching the ground. The human part: where each limb meets the ground it ends in a bare human heel and ankle, with no toes. 30,000 triangles. |
| `being_column.glb` | 1.9 m tall. A standing column that is one continuous fold of thick material, like a heavy coat with nobody in it, open down the front, the opening showing only more of the same surface. The human part: the slope and width of human shoulders at the top, with no head above them. 30,000 triangles. |
| `being_basin.glb` | 1.1 m tall, 1.6 m across. A low wide form like a shallow bowl grown on three short pillars, its rim thick and rolled, the hollow holding a few centimetres of clear water. The human part: one pillar is jointed and bent like a human knee. 26,000 triangles. |
| `being_lattice.glb` | 2.6 m tall. A tall narrow form of five smooth ribs that leave the ground separately, twist once round each other and close at the top into a rounded knot, with open air between the ribs. The human part: the knot at the top has the size and the tilt of a bowed human head seen from behind, with no face on any side. 34,000 triangles. |

## Group 3. The five who play, and their instruments

Shared for all five players: taller than a person (2.2 to 2.5 m), dry where the first beings are wet. They
wear what is either a long robe or their own skin hanging in folds: matte, grey-brown, like felt gone hard.
A head without a face: a smooth form under a cowl, tilted as if listening. Long forearms, hands with four
long fingers and no nails, plainly able to play. Thin. Calm. Not frightening at first look, wrong on the
second: their joints bend a little too far. Each differs in height, build and the cut of the folds so they
can be told apart across a fire. Skeleton with spine (4), neck, head, shoulders, upper arms, forearms, hands,
four fingers of three bones each, hips, thighs, shins, feet. **Moves (all five):** `stand_idle` (loop),
`walk` (loop, 1.2 m/s, unhurried, the head never bobbing), `sit_down` (3 s, down to sitting cross-legged on
the ground), `sit_idle` (loop), `stand_up` (3 s), `boat_sit` (loop, seated on a bench 0.4 m high, hands on
knees), `play` (loop, 8 s, the playing posture for that one's instrument with small ready movements; the
hands will be driven note by note in the game, so keep them near their rest position on the instrument),
`look` (2 s, the head turns to face −Z and holds). 38,000 triangles each. The instrument is a separate file
in each case; give the hands' rest pose to fit it.

| File | Brief |
|---|---|
| `player_skins.glb` | The broadest of the five, seated low. Plays a pair of drums held between the knees with fingers and the heels of the hands. |
| `player_lyre.glb` | Slight, with the longest fingers. Holds a frame instrument upright against the chest and plucks with both hands. |
| `player_bow.glb` | The tallest, 2.5 m. Plays a tall bowed instrument that stands on the ground in front of it, bow in the right hand, left hand sliding on the neck. Extra clip `bow_stroke` (loop, 4 s, slow full bows). |
| `player_reed.glb` | Narrow-chested with a long neck. Plays a long bent horn held to the lower part of the cowl, both hands on its keys, cheeks (the cowl's sides) swelling: clip `play` shows the cowl's sides pulsing without pause. |
| `player_harp.glb` | The smallest, 2.2 m, the one found with empty hands. Plays a flat instrument across its lap, right hand on a short row of keys, left hand damping strings. Extra clips `ask` (4 s: holds out both empty hands, cupped, and looks down at them) and `assemble` (5 s: brings two things together in front of the chest and settles them on the lap). |
| `inst_skins.glb` | Two drums joined at the waist like an hourglass laid on its side, one head 26 cm, the other 17 cm, bodies of something between gourd and horn, heads of a pale membrane with dark veins, laced with gut. One wrong detail: the smaller head is slightly convex, as if pressed from inside. **Parts:** `body`, `head_large`, `head_small`. 9,000 triangles. |
| `inst_lyre.glb` | An upright frame, 80 cm tall, of two curved horns joined by a yoke, like a lyre, but in place of strings six narrow vertical membranes, translucent, wet, slightly sagging, each 2 to 4 cm wide and stuck to the next by a few fine threads. Amber and grey. **Parts:** `frame`, `membrane_1` to `membrane_6`. 12,000 triangles. |
| `inst_lowbow.glb` | 1.9 m tall. A single thick string, the thickness of a finger, runs from a long neck with no frets to a body that is a narrow ribbed shell, like a seed pod split open; a spike holds it off the ground. Dark wood-like material with a metallic grain. With it a bow, 85 cm, its stick curved outward, its hair coarse and black. **Parts:** `body`, `string`, `bow`. 14,000 triangles. |
| `inst_reed.glb` | 1.3 m along its curve. A horn bent into a wide S, between a saxophone and an animal horn: the narrow end bone, widening through a section of tarnished metal with eleven large padded keys on long rods, flaring to a bell whose rim is uneven like a shell's. **Parts:** `body`, `key_1` to `key_11` (each hinged at its rod), `mouthpiece`. 16,000 triangles. |
| `inst_tableharp.glb` | A flat zither, 70 cm by 36 cm by 7 cm, of pale wood with a round sound hole, about forty thin metal strings over two bridges, and along the near edge a raised board of twenty-five small wooden keys, each of which lifts a little felted hammer under the strings. Worn gold lining. One wrong detail: three of the strings pass through the sound hole and come out again. **Parts:** `body`, `key_1` to `key_25`, `keyboard` (the whole raised board with its keys and hammers). 16,000 triangles. |
| `inst_tableharp_half_a.glb`, `inst_tableharp_half_b.glb` | The same instrument as two found pieces: **a** is the body with its strings slack and no keys; **b** is the raised keyboard alone, with its hammers. Each dirty, a little weathered, clearly half of something. 9,000 and 7,000 triangles. |

## Group 4. The crystal cave

| File | Brief |
|---|---|
| `cave_mouth.glb` | An opening in a forest floor: a slab of dark wet rock lifted and split, the gap 2.4 m wide and 2.2 m high, sloping down at 25 degrees, roots hanging over the lip, ferns, and in the cracks of the rock inside the first thin veins of pale crystal. The inside is open for at least 4 m. 14,000 triangles. |
| `cave_chamber.glb` | A rock chamber 9 m wide, 7 m deep, 4 m high, wet dark stone, a level mud floor, an entrance passage on the −Z side. In the far (+Z) wall a hollow has been dug back, 3.4 m wide, 2.4 m high and 1 m deep, roughly oval, its edge showing tool marks. Leave the hollow **empty** (the crystal that fills it is made in the game). Crystal veins in the rock round it thicken toward it. 22,000 triangles. |
| `crystal_cluster_a.glb`, `crystal_cluster_b.glb`, `crystal_cluster_c.glb` | Loose growths for the passage walls, 20 to 60 cm, of a crystal that is rounded and swollen, more like frozen liquid or blown glass than like quartz points: milky to clear, faint violet and green inside. 3,000 triangles each. |
| `crystal_tools.glb` | Three hand tools found on a rock shelf, each its own node: `scalpel` (22 cm, a thin blade of dark glass in a bone handle), `presser` (16 cm, a smooth river stone bound into a short wooden grip, for pushing), `blur` (a pad of grey felt on a bent wooden handle, 20 cm). Origin of each where the hand grips. 2,000 triangles each. |

## Group 5. The suburb

| File | Brief |
|---|---|
| `house_ranch.glb` | A single-storey ranch house of the 1970s, 14 by 8 m, vinyl siding gone grey-green, low pitched shingle roof with moss, an attached single garage with its door half up, a concrete step, aluminium window frames. **Enterable:** a front room, kitchen, hall, two bedrooms and a bathroom, floor at 0.3 m, ceilings 2.4 m. **Parts:** `front_door`, `back_door`, `garage_door`, `inner_door_1` to `inner_door_4`. 40,000 triangles. |
| `house_split.glb` | A split-level house, 12 by 9 m: half a storey up to bedrooms, half a storey down to a den, brick below and siding above, red-brown window trim, a bay window. **Enterable:** entry, living room, kitchen, stairs both ways, two bedrooms, den. **Parts:** doors as above. 46,000 triangles. |
| `house_twostorey.glb` | A two-storey frame house with a covered front porch and a porch swing, white paint peeling, a flagpole bracket with no flag. **Enterable:** hall, front room, kitchen, stairs, two upper rooms. **Parts:** doors as above, `porch_swing`. 46,000 triangles. |
| `house_shut_a.glb`, `house_shut_b.glb`, `house_shut_c.glb` | Three more houses that cannot be entered (ranch, bungalow, two-storey), same period and wear, curtains drawn, for filling the streets. 12,000 triangles each. |
| `school.glb` | A single-storey brick elementary school, 40 by 14 m, flat roof with air units, a row of large windows with paper shapes still taped inside, double doors chained. Not enterable. 16,000 triangles. |
| `streetlight_sodium.glb` | A wooden utility pole, 9 m, with a crossarm, two insulators, a grey transformer can, and a curved steel arm holding a cobra-head lamp. **Parts:** `pole`, `lamp_head` (its lens a separate material `lens`). 4,000 triangles. |
| `streetlight_mercury.glb` | A park-style lamp post, 4.5 m, a painted steel column with a curved neck and a round bowl lamp, paint flaking, moss up one side, a vine round it. For the forest. `lens` material as above. 3,500 triangles. |
| `mailbox_set.glb` | Three roadside mailboxes on posts, each its own node: `mailbox_red` (rounded steel box, red, flag down), `mailbox_grey` (dented, leaning), `mailbox_plastic` (a moulded plastic post-and-box, faded). **Parts:** each has `door` and `flag`. 1,500 triangles each. |
| `car_sedan.glb`, `car_wagon.glb`, `car_pickup.glb` | Three American cars of the late 1980s to mid 1990s, no badges: a boxy four-door sedan, a station wagon with wood-grain panels, a small pickup. Flat tyres, moss in the seals, one with a door ajar. **Parts:** `door_fl`, `bonnet`, `boot`. 14,000 triangles each. |
| `bicycles.glb` | Two children's bicycles of the period, each its own node: `bmx` (lying on its side) and `ten_speed` (leaning). **Parts:** `wheel_front`, `wheel_rear` (spin), `bell`. 5,000 triangles each. |
| `yard_set.glb` | Each its own node: `hoop` (a basketball hoop on a pole with a fan backboard and a rotted net), `swing_set` (A-frame, two swings on chains, one seat gone; **Parts** `swing_1`, `swing_2`), `slide` (a hollow moulded plastic slide, faded yellow), `trash_can` (galvanised, with lid; **Part** `lid`), `wheelie_bin`, `stop_sign`, `street_sign` (two blades at right angles, lettered LINDEN and 4TH), `fire_hydrant`, `chainlink_panel` (3 m, one post), `picket_panel` (2.4 m), `bus_shelter` (aluminium and scratched acrylic), `phone_booth` (a half-height open kiosk with a handset on a cord; **Part** `handset`). 1,500 to 6,000 triangles each. |
| `home_set.glb` | Furniture for the entered houses, each its own node: `tv_console` (a wood-cased 1980s floor television, screen a separate material `screen`), `sofa` (brown plaid), `armchair`, `coffee_table`, `fridge` (**Part** `door`), `stove`, `kitchen_table`, `chair`, `wall_phone` (with coiled cord; **Part** `handset`), `stereo_stack` (a rack hi-fi with a turntable under a lid; **Parts** `lid`, `platter`), `vcr`, `bed_single`, `dresser` (**Parts** `drawer_1` to `drawer_3`), `toy_keyboard` (a child's small plastic electronic keyboard, 32 keys), `ceiling_fan` (**Part** `blades`), `washing_line`, `piano_upright` (out of tune by the look of it: lid up, three keys missing; **Parts** `lid`, `fallboard`). 1,500 to 9,000 triangles each. |

## Group 6. The office

| File | Brief |
|---|---|
| `office_shell.glb` | A three-storey office building of the 1980s, 30 by 16 m, floors at 0, 3.6 and 7.2 m, precast concrete panels with ribbon windows of bronze-tinted glass, a glazed entrance with a small canopy. **Enterable on all floors:** each floor is one central corridor 1.8 m wide running the length of the building, twelve door openings a side, two open-plan rooms, a stair at each end and a lift lobby in the middle. Interior left bare (walls, openings, stairs only): ceilings, carpet and lights are added in the game. **Parts:** `entrance_door_l`, `entrance_door_r`, `lift_door_0l/0r/1l/1r/2l/2r`. 50,000 triangles. |
| `office_machines.glb` | Each its own node, all in beige or putty plastic gone yellow, 1990s, no brands: `printer_dotmatrix` (with a stack of fan-fold paper feeding through it; **Parts** `head`, `platen`, `paper`), `printer_laser` (**Part** `tray`), `fax` (with handset and a curl of thermal paper; **Parts** `handset`, `paper`), `desk_phone` (multi-line, with handset, coiled cord and a row of line buttons; **Parts** `handset`, `button_1` to `button_6`), `photocopier` (floor-standing; **Part** `lid`), `computer` (a beige tower, a deep CRT monitor with material `screen`, a keyboard with separate key rows `keys`, a two-button mouse), `typewriter_electric` (**Part** `carriage`), `shredder`, `water_cooler` (**Part** `bottle`), `wall_clock` (**Parts** `hand_h`, `hand_m`, `hand_s`), `adding_machine` (with paper roll; **Part** `lever`), `intercom`. 3,000 to 10,000 triangles each. |
| `office_set.glb` | Each its own node: `desk_steel`, `office_chair` (five castors; **Part** `seat` swivels), `filing_cabinet` (four drawers; **Parts** `drawer_1` to `drawer_4`), `cubicle_panel` (fabric, 1.5 m), `waiting_bench` (two seats, black vinyl and chrome), `plant_dead` (a potted office plant, dead), `venetian_blind` (1.5 m; **Part** `slats`), `ceiling_tile` (0.6 m square, one stained, for the fallen ones), `tube_light` (a 1.2 m twin-tube fitting with a prismatic cover), `vending_machine` (unbranded; **Part** `flap`), `fire_extinguisher`, `rolodex` (**Part** `wheel`). 800 to 6,000 triangles each. |

## Group 7. The mall

| File | Brief |
|---|---|
| `mall_exterior.glb` | The outside of a small 1970s enclosed shopping mall, 90 by 60 m, 11 m high: blank ribbed concrete walls, and one main entrance 16 m wide framed by tall white concrete fins, between them panels of pale blue-green cladding that are peeling and falling away to show grey block behind, a dark canopy over four pairs of glass doors. A side service door. No signs but one free-standing post sign with a red square and a white letter E. Exterior only (the inside is a separate file). **Parts:** `door_1l/1r` to `door_4l/4r`. 26,000 triangles. |
| `mall_interior.glb` | The inside to fit it: two floors (0 and 5.2 m) round a central atrium 24 by 16 m open to a pyramid skylight, a gallery with glass balustrade round the upper floor, two arms of shopfronts leading off, a food court at one end with a raised ceiling of stepped coffers, square columns clad in tile, floor of pale tile with bands of teal, pink and grey. Shopfronts are openings only (shutters are separate). Stale and stained, some ceiling panels down, but standing. 70,000 triangles. |
| `mall_set.glb` | Each its own node: `escalator` (5.2 m rise, stopped, glass sides, black handrail; **Part** `steps`), `fountain_dry` (an octagonal tiled basin, 4 m, with a dead central jet and coins in the dust), `planter_tree` (a tiled planter with an indoor fig tree that has overgrown, 6 m, leaves pressed against a ceiling), `planter_low` (with dead ferns and one live), `bench_teal` (an upholstered bench built round a planter), `shutter` (a 4 m roll-down grille; **Part** `grille`), `shutter_solid`, `kiosk` (a small island counter), `food_court_table` (four fixed seats on arms), `neon_run` (a 4 m straight length of bare neon tubing on standoffs, material `neon`), `neon_squiggle` (a 3 m wall squiggle of the same), `directory_sign` (a lit map stand, the map blank), `payphones` (a bank of three; **Part** `handset_1` to `handset_3`), `gumball_machines` (a stand of three globes; **Part** `crank_1` to `crank_3`), `kiddie_ride` (a coin-operated rocking horse; **Part** `horse`), `photo_booth` (**Part** `curtain`), `arcade_cabinet` (unbranded, screen material `screen`; **Parts** `stick`, `button_1` to `button_3`), `hanging_sign` (a ring of blank gold letters' fixings where a name was), `mannequin` (headless, one arm gone), `shopping_trolley` (**Part** `wheel_1` to `wheel_4`), `floor_polisher`. 1,500 to 14,000 triangles each. |

## Group 8. The island's plants

All unlike the mainland's birch, pine and bramble. Rainforest forms, but grey-green and dull, wet, with
lichen and algae; nothing bright, no flowers in strong colours. Leaves as real geometry or alpha cards with
proper leaf shapes: **no plain triangles or spear shapes at any distance.**

| File | Brief |
|---|---|
| `tree_buttress_a.glb`, `tree_buttress_b.glb`, `tree_buttress_c.glb` | Rainforest giants, 28, 34 and 40 m, trunks 2 to 3 m thick at chest height standing on tall thin plank buttresses 4 m high, bark smooth and grey with algae, crown high and flat. The buttresses are hollow-sounding walls a person can walk between. 26,000 triangles each. |
| `tree_strangler.glb` | A strangler fig, 22 m: a lattice of fused roots round the space where a host tree has rotted away, so the trunk is hollow and can be stood inside. 30,000 triangles. |
| `tree_stilt.glb` | A 12 m tree on a cone of thin stilt roots 3 m high, a few very large leaves at the top. 14,000 triangles. |
| `tree_fern_a.glb`, `tree_fern_b.glb` | Tree ferns, 4 and 7 m, fibrous black trunks, crowns of long fronds, a skirt of dead fronds. 10,000 triangles each. |
| `big_leaf_set.glb` | Ground plants, each its own node: `leaf_door` (a plant of six leaves each the size of a door, 2 m, ribbed, holed), `leaf_umbrella` (a single round leaf 1.6 m on a 2 m stalk), `leaf_blade` (a clump of 2.5 m strap leaves), `leaf_split` (deeply cut leaves 1 m), `arum` (a spathe 1.2 m, dull purple-brown), `ground_fern` (1 m), `moss_cushion`. One wrong detail on `leaf_umbrella`: its veins make a grid, not branches. 1,500 to 5,000 triangles each. |
| `hanging_set.glb` | Each its own node: `aerial_roots` (a curtain of thin hanging roots, 6 m), `liana_a` and `liana_b` (rope-thick vines in loops, 8 m), `moss_drape` (a hanging beard of moss, 2 m), `epiphyte` (a clump of strap-leaved plants for sticking on trunks). 2,000 to 5,000 triangles each. |
| `fungus_set.glb` | Each its own node: `bracket_stack` (shelf fungus up a trunk, 1 m), `cup_cluster` (cup fungi the size of bowls, pale), `stalk_cluster` (thin 40 cm stalks with small caps), `puffball` (40 cm). 1,500 triangles each. |
| `suburb_plants.glb` | For the streets, each its own node: `maple_street` (a street maple, 11 m, late-summer leaf, dull green), `maple_bare` (the same, bare), `hedge_overgrown` (a privet hedge run 4 m, 2.5 m tall, shapeless), `foundation_shrub`, `lawn_weeds` (a 1.5 m patch of seeding grass and dock), `ivy_sheet` (2 m, to lay on walls), `sapling_through_tarmac`. 2,000 to 16,000 triangles each. |

## Group 9. The island's animals

No mainland animal appears. None is a threat. Their calls are made in the game and must sound unlike any
real species.

| File | Brief |
|---|---|
| `bird_streetlamp.glb` | A perching bird the size of a starling, dull grey-brown, a short thick bill, a long tail it holds straight down. One wrong detail: its wings are slightly too long, so the tips cross far past the tail. **Moves:** `perch` (loop), `call` (2 s, throat swelling, bill barely opening), `takeoff` (1 s), `fly` (loop), `land` (1 s). 5,000 triangles. |
| `bird_wader.glb` | A heron-like wading bird, 1.1 m, slate grey, standing in shallows or on a car roof. One wrong detail: its neck has one bend too many. **Moves:** `stand` (loop), `step` (loop), `call` (3 s, neck stretched straight up), `fly` (loop). 9,000 triangles. |
| `bird_canopy.glb` | A heavy forest bird the size of a crow with a casque on its bill like a hornbill's, black-green. One wrong detail: it has no visible eyes, only feathers where they would be. **Moves:** `perch` (loop), `call` (2.5 s, whole body pumping), `hop`, `fly` (loop, slow loud wingbeats). 8,000 triangles. |
| `glider.glb` | A small gliding animal, 30 cm, like a flying lizard or a sugar glider crossed with a leaf: flat, pale underside, a skin membrane between its limbs veined like a leaf. Seen crossing between trunks. **Moves:** `cling` (loop), `leap` (0.6 s), `glide` (loop), `land` (0.6 s). 5,000 triangles. |
| `lamp_swarm.glb` | A cluster of eight pale long-bodied insects, each 6 cm, with two pairs of narrow wings, to circle the lamps (the island's moths). Wings as alpha cards with real wing shapes. **Moves:** `fly` (loop). 400 triangles each. |
| `frog_glass.glb` | A frog, 9 cm, translucent grey-green, sitting on leaves and on office desks. One wrong detail: five toes on the front feet. **Moves:** `sit` (loop, throat pulsing), `call` (1 s, a single large throat sac), `hop`. 3,000 triangles. |
| `pool_fish.glb` | A pale, eyeless cave fish, 20 cm, for the mall's flooded lower floor and the cave's pool. **Moves:** `swim` (loop). 2,500 triangles. |

## Group 10. Small things last

| File | Brief |
|---|---|
| `office_screen_figure.glb` | The one deliberately low-polygon thing: a walking human figure of about 400 flat-shaded triangles, no texture, as a 1994 computer would have drawn it, for showing on a monitor inside the game. **Moves:** `walk` (loop). |
| `island_litter.glb` | Each its own node: `vhs_tape`, `vhs_stack`, `cassette_single`, `soda_can` (blank), `styrofoam_cup`, `newspaper_bundle` (text unreadable), `phone_book`, `floppy_disks`, `pager`, `flyer_sheet` (blank). 300 to 1,500 triangles each. |
| `field_computer.glb` | A rugged portable field computer of about 1990, the kind built for surveyors and the military, closed size 34 by 28 by 9 cm: a thick housing of black and olive-drab cast metal and hard plastic with rubber corner bumpers and a folding carry handle, a lid 4 cm deep holding a small screen (25 cm diagonal, material `screen`) behind a thick bezel, a full keyboard of tall dark keys with pale legends too small to read, a trackball with two buttons at the lower right, latches, two round sealed connectors and a brightness knob on the front edge, scuffs, mud in the seams, one corner bumper missing. No maker's name, no logo, no readable words. Shown open at 105 degrees. With it its transit case: a ribbed olive hard case 50 by 40 by 22 cm with steel catches, for the computer to stand on. **Parts:** `base`, `lid` (hinged at the back edge), `trackball`, `knob`, `case`. 14,000 triangles. |
| `fire_ring_island.glb` | A ring of nine stones round cold ashes in a forest clearing, with five worn flat places in the ground round it where something has sat for a long time. 4,000 triangles. |

## Counts

About 58 files holding about 190 things. Groups 1 to 4 are what the proposal cannot do without; 5 to 7 are
the bulk; 8 to 10 can come last and be stood in for by code shapes meanwhile.

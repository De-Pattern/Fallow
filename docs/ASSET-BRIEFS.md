# Asset briefs

One brief per model the game needs made outside it. Each is written to be pasted whole into a model generator
(or given to an artist), together with the two shared blocks below. They are in the order that would change
the picture most.

How to use this:
1. Paste **Shared look** and **Shared delivery** first, then one brief.
2. Save what comes back as `assets/in/<file name given in the brief>`.
3. Say which files are there. Each one is then fitted, sized, compressed and wired in by hand; nothing in the
   game looks for them yet.

If the generator makes pictures and not models, the same briefs work as picture prompts: ask for the "turnaround"
named at the end of Shared delivery, and feed that to an image-to-3D tool.

---

## Shared look (paste with every brief)

> A photoreal game asset for a first-person game set in a wet, grey, abandoned countryside in northern Europe,
> years after people left. Overcast light, rain most days, everything damp. The look is a photograph, not a
> painting: scanned-from-life surfaces, real proportions, no stylisation, no exaggeration, nothing cartoon,
> nothing fantasy, nothing clean or new. Colours are muted and cool: greys, browns, dull greens, rust, bone.
> No saturated colour anywhere.
>
> The world is slightly wrong, in the way of the film Annihilation: each living thing has **one** small detail
> that is off, and you only notice it on a second look. Never a monster. Never gore. If the brief names the
> wrong detail, use that one and no other.

## Shared delivery (paste with every brief)

> - One file, glTF binary (`.glb`), textures inside it.
> - Real size in metres, Y up. Standing things stand on the ground plane with the origin between the feet;
>   held things have the origin where the hand grips.
> - One mesh, or as few as the brief names, with clean names. No floor, no backdrop, no lights, no camera.
> - Textures: base colour, normal, and roughness/metalness, 2048 px (they are reduced later). The base colour
>   must hold **no lighting**: no baked shadows, no highlights, no ambient occlusion painted in. Lit flat.
> - Fur, hair and feathers as surface texture plus short alpha cards at the outline only; no hair strands.
> - Triangle count as the brief says. Quads or triangles, either.
> - **If it is to move:** a skeleton with the bones the brief names, skinned, and the named clips as separate
>   animations in the same file, each looping cleanly unless marked "once". No root motion: it walks on the spot.
> - **If you cannot rig:** deliver it in the neutral pose, cut into the rigid parts the brief lists, each a
>   separate named mesh with its origin at the joint it turns about. The game can move those by code.
> - If you can only make pictures: a turnaround of four views (front, side, back, three-quarter) on plain mid
>   grey, flat even light, the whole thing in frame, same scale in all four.

What must be true of anything that goes into the repository: it is yours to publish and to give away (check
the generator's terms), and it gets a line in `assets/CREDITS.md` saying where it came from.

---

## 1. The right arm and hand  ·  `arm_right.glb`

The thing seen most: it is on screen nearly all the time.

> A man's bare right forearm and hand, seen from his own eyes. From just above the elbow to the fingertips.
> A working man in his forties who has lived outdoors for years: weathered skin, dirt in the creases and under
> short broken nails, a few small healed cuts on the knuckles, fine dark hair on the forearm, visible tendons
> and veins on the back of the hand. Damp. A frayed dark wool cuff of a sleeve pushed up to the elbow.
> No watch, no ring, no tattoo, no glove.
> Wrong detail: the little finger is very slightly too long.

- Size: 0.46 m elbow to fingertip. Origin at the elbow, arm lying along −Z (pointing away from the viewer), palm down.
- 20 000 triangles; the hand gets most of them. 2048 px textures, skin with a separate roughness map (wet).
- Bones: upper arm stub, forearm, forearm twist, hand, and three bones for each of five fingers.
- Clips (each about 0.4 s unless said): `rest` (loose, fingers half curled, loops with a slow breath),
  `grip` (closed round a 3 cm stick), `grip_wide` (round an 8 cm stone), `pinch` (thumb and forefinger),
  `open` (flat palm), `point`, `strike` (once: a short downward knock with the knuckles),
  `pluck` (once: forefinger hooks and releases), `rub` (palm circling, loops), `throw` (once, 0.5 s),
  `pull` (once: grip, draw back hard), `tie` (thumb and two fingers winding, loops), `cup` (hand cupped for water).
- If you cannot rig: the five poses `rest`, `grip`, `grip_wide`, `pinch`, `open` as five separate files
  (`arm_right_rest.glb` …), identical in everything but the fingers.

## 2. The deer, living  ·  `deer.glb`

> A young red deer stag, adult but small, thin after winter. Wet coat, grey-brown, darker along the spine, pale
> belly and rump, mud to the knees. Ribs just showing. Dark wet nose, large dark eyes with a horizontal pupil.
> Wrong detail: one antler is normal with four tines; the other has kept growing and curves back over the
> shoulder like a branch, with lichen on it. Nothing else is odd.

- Size: 1.15 m at the shoulder, 1.7 m nose to tail.
- 30 000 triangles. Eyes as separate meshes named `eye_L`, `eye_R` (the game turns them to follow you).
- Bones: hips, three spine, three neck, head, jaw, two ears, tail, and four legs of four bones each.
- Clips: `stand` (breathing, ear flick), `graze`, `walk`, `trot`, `alert` (head up, still), `stamp` (once:
  one forefoot struck down hard), `shake` (once), `turn_head` (once).
- If you cannot rig, cut into: body, neck, head, jaw, each ear, tail, and for each leg upper, lower, foot.

## 3. The deer, dead, in three states  ·  `deer_dead_1.glb`, `deer_dead_2.glb`, `deer_dead_3.glb`

Not gore: weather has done most of it. The same animal as brief 2, lying on its right side, legs folded.

> State 1: a deer some weeks dead, lying on its side in wet grass. Intact, sunken, the coat matted flat, the
> eye closed, moss starting along the flank, a few small pale mushrooms growing from the neck.
> State 2: the same, with the hide drawn off the upper flank and shoulder and folded back: underneath is dry,
> dark, leathery, more like bark than meat. No blood, nothing wet or red.
> State 3: the same as state 2, with one foreleg's lower bone gone and pale tendon ends showing at the joint.

- All three share one pose and one size so that they swap in place. 15 000 triangles each. No bones.

## 4. What comes off the deer  ·  `deer_hide.glb`, `deer_bone.glb`, `deer_sinew.glb`

> Three small things, each its own file, each lying as if set down on the ground.
> A folded deer hide, hair side out, about 0.5 m across folded.
> A deer's cannon bone (the long lower leg bone): 0.27 m, pale, dry, slightly yellowed, the two knuckle ends
> clear, a hairline crack along it.
> A hank of dried sinew: four pale cords, each about 0.6 m, loosely coiled together.

- 3 000 triangles each. The bone's origin at one end (it is held there and struck with).

## 5. The mandolin  ·  `mandolin.glb`

> A hand-made instrument, made by one man with a knife and no workshop. The neck is a deer's lower leg bone,
> 0.27 m. The body is a flat piece of dull aluminium plate, roughly a rounded rectangle 0.22 m by 0.16 m, 2 mm
> thick, cut from a machine panel: scratched, with two old bolt holes and a faded stencilled number. Four
> strings of twisted pale sinew run from holes drilled in the knuckle of the bone, over a bridge that is a
> short piece of antler, to a twist of wire at the tail. The bone is lashed to the plate with more sinew and
> a strip of hide. Four tuning pegs whittled from twigs.

- Size as written; origin where the left hand holds the neck. 8 000 triangles.
- The four strings as four separate meshes named `string_1` … `string_4`, straight, each its own origin at the
  bridge end (the game shakes them when they are plucked).

## 6. The hare  ·  `hare.glb`

> A brown hare, adult, lean, long black-tipped ears, wet fur, amber eye.
> Wrong detail: its eyes face slightly too far forward, like a person's.

- 0.55 m long. 8 000 triangles. `eye_L`, `eye_R` separate.
- Bones: hips, two spine, neck, head, two ears of two bones, four legs of three bones.
- Clips: `sit` (nose twitching), `up` (sitting tall, ears up), `hop`, `run`, `wash` (once).
- Unrigged parts: body, head, each ear, each leg in two pieces.

## 7. The dog  ·  `dog.glb`

> A feral dog, lurcher type, long-legged and deep-chested, very thin, rough grey-black wet coat, a torn ear,
> old scars on the muzzle. Wary, not snarling: mouth closed.
> Wrong detail: its front legs have one joint too many, low down, only visible when it walks.

- 0.7 m at the shoulder. 20 000 triangles. `eye_L`, `eye_R` separate.
- Bones: hips, three spine, two neck, head, jaw, two ears, three tail, four legs of four bones (front legs five).
- Clips: `stand`, `sit`, `walk`, `trot`, `sniff`, `howl` (once: head back), `lie`.

## 8. The heron  ·  `heron.glb`

> A grey heron standing in shallow water, neck drawn into an S, wet slate-grey back, white neck with black
> streaks, long yellow bill, yellow eye, thin dull-yellow legs.
> Wrong detail: the neck is one curve too long.

- 0.95 m tall standing. 12 000 triangles.
- Bones: body, five neck, head, bill lower, two wings of three bones, two legs of three bones.
- Clips: `stand`, `stalk` (slow step), `strike` (once: neck shoots forward and down), `lift` (once: opens wings
  and rises), `fly`.

## 9. The crow and the owl  ·  `crow.glb`, `owl.glb`

> A carrion crow: all black with a faint blue-green sheen on the wings, heavy bill, wet.
> Wrong detail: a third, smaller, closed eyelid in the middle of the forehead. Barely visible.

> A tawny owl perched upright: mottled brown and buff, round head, no ear tufts, large black eyes in a pale
> facial disc.
> Wrong detail: the face is slightly too flat and wide, a little like a mask.

- Crow 0.47 m long, 6 000 triangles. Owl 0.4 m tall, 8 000 triangles. Eyes separate on the owl.
- Bones for both: body, neck, head, bill lower, two wings of three bones, tail, two legs of two bones.
- Clips, crow: `perch`, `hop`, `peck`, `caw` (once), `fly`. Owl: `perch` (slow blink), `turn_head` (once: far
  round, further than seems right), `call` (once), `fly` (silent, slow beats).

## 10. Cattle  ·  `cow.glb`

> A shaggy highland-type cow gone wild: long wet rust-brown coat hanging in ropes, mud to the belly, wide
> horns, hair over the eyes.
> Wrong detail: bracket fungus growing in a row along one flank, as on a tree.

- 1.2 m at the shoulder. 25 000 triangles. Bones as the deer. Clips: `stand`, `graze`, `walk`, `low` (once:
  head forward, mouth open), `lie`.

## 11. The dark figures  ·  `figure.glb`

Seen far off, standing still at the edge of things; they are never met.

> A tall thin man standing still, arms at his sides, seen as if against the light: every surface a dark
> wet charcoal, no clothes that can be told from skin, no hair. The body is accurate and lifelike, a real
> man's proportions and anatomy, not a mannequin. The face has a real skull shape, brow, nose and jaw, but
> the eyes and mouth are closed over smooth.
> Wrong details (this one has three): the arms reach to the knees; the head is held tilted a few degrees too
> far; the fingers are a third too long.

- 2.05 m tall. 20 000 triangles. One material, nearly black, rough, slightly wet. No eyes.
- Bones: a standard human skeleton (a common auto-rigger's layout is fine), fingers included.
- Clips: `stand` (almost still: one slow breath every eight seconds), `turn` (once: head only, slowly, to face
  the viewer), `walk` (slow, knees lifting slightly too high), `crouch` (once), `raise_arm` (once: points).

## 12. The water drummers  ·  `drummer.glb`

> A small person-like animal standing waist deep in water, the size of a seven-year-old child but with an
> adult's proportions: long forearms, broad webbed hands, a smooth otter-like wet dark skin, a short blunt
> face with large dark eyes set wide, small ears flat to the head. Calm, absorbed, looking at the water.
> Not cute and not frightening: it should read as an animal that happens to stand like us.

- 1.1 m tall. 15 000 triangles. `eye_L`, `eye_R` separate.
- Bones: human layout, fingers as one mitten bone plus thumb.
- Clips: `stand`, `slap` (once, 0.25 s: flat right hand down on the water), `slap_L` (once), `cup` (once: cupped
  hand plunged, a deeper stroke), `scoop` (once: hand drawn through), `look` (once: turns its head to you),
  `sink` (once: goes under).

## 13. A human skeleton grown through  ·  `skeleton_tree.glb`, `skeleton_ground.glb`, `bones_loose.glb`

> A real human skeleton, anatomically right, old and weathered grey-white with green algae and moss in the
> hollows.
> First: seated against the base of a tree, and the tree has grown round it: roots through the ribcage,
> bark closed over one arm and half the pelvis, the skull tipped back with a fern growing from one eye socket.
> Deliver the skeleton and the roots and bark that hold it, not the whole tree.
> Second: lying face up, half sunk in the ground, grass and small white flowers growing through the ribs,
> the lower legs gone under the turf.
> Third: loose bones, each a separate mesh: skull, jaw, a femur, a tibia, a humerus, a radius, three ribs,
> a shoulder blade, half a pelvis, a run of five vertebrae.

- Life size. 25 000 triangles each for the first two. The loose bones 2 000 each, 6 000 for the skull, each
  with its origin where a hand would hold it, named `skull`, `jaw`, `femur`, `tibia`, `humerus`, `radius`,
  `rib_1`…`rib_3`, `scapula`, `pelvis`, `spine`. No bones in the rigging sense: nothing moves.

## 14. Water life  ·  `jellyfish.glb`, `lanternfish.glb`, `fish.glb`

> A moon jellyfish for shallow fresh water: a clear bell 0.25 m across, four pale rings inside it, a short
> fringe, four frilled arms. Faintly luminous blue-white. It should look delicate and real.

> A deep-sea lantern fish living in a pond: 0.18 m, dark silver-black, big upturned jaw with fine teeth, very
> large pale eye, a row of small light organs along the belly and one on a short stalk over the head.

> A brown trout, 0.3 m, wet, spotted, for seeing briefly as it rises.

- Jellyfish 4 000 triangles, the bell as its own mesh `bell` and the arms as `arms` (the game pulses them),
  with an emission map. Lantern fish 5 000, light organs in an emission map, bones: three spine, jaw, tail.
  Clip `swim`. Trout 3 000, same bones, clips `swim`, `rise` (once).

## 15. The spider and its web anchor  ·  `spider.glb`

> An orb-weaver garden spider, the cross-marked kind: round patterned brown abdomen, banded legs, fine hair,
> wet with dew.

- Modelled at 0.03 m body length, real scale. 4 000 triangles.
- Bones: body, abdomen, eight legs of three bones. Clips: `rest` (legs drawn in), `walk`, `pluck` (once: one
  front leg taps).

## 16. The house in the woods  ·  `woods_house.glb`

> A small timber house, one room and a loft, abandoned for decades deep in a wet wood. Steep roof of split
> shingles, half of them gone and the rest thick with moss; one corner of the roof fallen in. Vertical board
> walls weathered silver-black, split and splintered, several boards hanging by one nail. No glass in the two
> small windows. The door hangs open on one hinge. Ivy and bramble up two walls, saplings growing through the
> porch boards. Bundles of sticks and small made things of twigs and twine hang from the eaves on strings.
> Nothing about it is a film set: it must look like a real ruin that someone has since been visiting.

- 5 m by 4 m on plan, 5 m to the ridge. Origin at the middle of the doorstep. 60 000 triangles.
- The door as its own mesh `door`, origin on the hinge side. The hanging things as separate meshes
  `hang_1` … `hang_11`, each with its origin at the top of its string (they swing and are struck).
- The inside is built separately in the game; the doorway only needs to be dark and open.

## 17. The buildings at the sites  ·  one file each

Each replaces a building now made of plain walls. The game puts walls for the ear and for walking by hand
afterwards, so say plainly where the door openings are. All are ruins of the same country and the same years.
Roofs as their own mesh `roof` so that rain can be heard on them and they can be hidden from inside.

| File | What | Size on plan, height | Triangles |
|---|---|---|---|
| `warehouse.glb` | A corrugated-iron shed on a steel frame, rust-streaked, sheets missing, one big sliding door jammed half open, concrete floor with puddles | 26 × 16 m, 8 m | 80 000 |
| `manor.glb` | A two-storey brick and plaster house, roof partly gone, plaster fallen in sheets, a bay window, a staircase that stops, wallpaper hanging | 22 × 14 m, 10 m | 100 000 |
| `lab.glb` | A flat-roofed 1970s concrete field station, one storey, long strip windows broken, a tiled room, ducting, a lean-to plant room | 18 × 10 m, 4 m | 70 000 |
| `church.glb` | A small stone country church, slate roof with holes, a squat tower, door gone, and twelve leaning headstones as separate meshes `stone_1` … | 18 × 9 m, tower 14 m | 90 000 |
| `water_tower.glb` | A riveted steel tank on four lattice legs with a ladder and a dripping pipe | 5 m across, 18 m | 40 000 |
| `greenhouse.glb` | A long iron-framed glasshouse, most panes broken, plants grown out through the roof | 13 × 5 m, 3.5 m | 50 000 |
| `mast_base.glb` | The lowest 12 m of a lattice radio mast with its guy-wire anchors and a small brick hut | 4 × 4 m, 12 m | 40 000 |
| `substation.glb` | A fenced electrical yard: three transformers, insulators, a busbar frame, a brick switch house | 13 × 13 m, 5 m | 70 000 |
| `tunnel_mouth.glb` | A brick-arched railway tunnel portal in a cutting, wing walls, ferns in the joints, rails running in | 11 m wide, 7 m | 40 000 |
| `underpass.glb` | A concrete road bridge over a lane, stained, with a drain grating and a rusted crash barrier | 13 × 8 m, 5 m | 30 000 |
| `rail_wagon.glb` | A four-wheel covered goods wagon, planked, door open, on rails, rusted fast | 6 × 2.6 m, 3.4 m | 30 000 |

## 18. The things that are worked  ·  one file each

Small, each seen close and handled, so the detail matters more than for buildings. 2048 px textures.
Anything that turns or moves is its own named mesh with its origin on the axis.

| File | What | Size | Moving parts to keep separate | Triangles |
|---|---|---|---|---|
| `reel_to_reel.glb` | A 1960s portable open-reel tape machine in a scuffed case, lid off: two 18 cm reels, head cover, a row of piano keys, one round meter, tape threaded across | 0.4 × 0.35 × 0.18 m | `reel_L`, `reel_R`, `key_1`…`key_5`, `needle` | 20 000 |
| `barrel_water.glb` | A rusted 200-litre steel drum standing open, full of rainwater to a hand below the rim, leaves floating | 0.58 m across, 0.88 m | `water` (the surface) | 6 000 |
| `engine.glb` | A single-cylinder stationary farm engine on a cast base: big spoked flywheel, exposed pushrod, brass oiler, belt pulley, all seized with rust | 0.9 × 0.5 × 0.8 m | `flywheel`, `pulley`, `rod` | 25 000 |
| `telephone_pole.glb` | A leaning wooden telephone pole with a crossarm, four ceramic insulators, and one wire broken and hanging to the ground with a stripped copper end | 7 m | `wire_down` | 8 000 |
| `wind_vane.glb` | A home-made wind vane on a fence post: a sheet-tin arrow on a bicycle hub, a tin cup wheel under it | 1.6 m | `vane`, `cups` | 5 000 |
| `cable_coil.glb` | A coil of old black braided patch cable with brass spring clips at both ends | 0.3 m across | none | 4 000 |
| `cairn.glb` | A waist-high cairn of nine flat river stones, the top one with a ring of lichen | 0.9 m | `stone_top` | 6 000 |
| `pen_hurdle.glb` | One 1.8 m section of woven hazel hurdle fencing, weathered | 1.8 × 1.2 m | none | 6 000 |
| `pen_gate.glb` | A five-bar wooden field gate, one bar broken, baler twine for a latch | 2.4 × 1.2 m | `gate` (origin on the hinge) | 5 000 |
| `plate_aluminium.glb` | A bent offcut of aluminium machine panel, as in the mandolin | 0.22 × 0.16 m | none | 800 |
| `patch_tree.glb` | An old oak trunk, 0.7 m through, 4 m of it, into which three things have been swallowed by the bark over decades so that only their faces show: a round black knob, a slide control in a slot, and a small glass lamp. An iron ring is stapled in at chest height. | 4 m | `knob`, `slider`, `lamp`, `ring` | 20 000 |

---

## What comes back wrong most often, and what to say

- **It looks like a toy or a game from 2005.** Say again: scanned from life, photographic, no stylisation.
- **Light painted into the colour.** Say: base colour only, lit perfectly flat, no shadows.
- **Wrong size.** Give the one number from the brief again and ask for metres.
- **The wrong detail has become a monster.** Say: one small thing, noticed only on a second look.
- **One fused lump where parts were asked for.** Ask for the named meshes again, one at a time if need be.

## Order to make them in

1. The arm (brief 1). 2. The deer, its states and parts, the mandolin (2 to 5). 3. The house in the woods (16).
4. The figure (11). 5. The worked things (18). 6. The other animals (6 to 10, 12, 14, 15). 7. The skeletons (13).
8. The buildings (17).

A first file to try the whole route with: `deer_bone.glb` (brief 4). It is small, has no moving parts, and will
show at once whether size, origin and textures arrive as asked.

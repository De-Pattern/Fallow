# O8. The cave

Branch `island/o08-cave`, worktree `../Fallow-o08-cave`, test `tools/play46.mjs`. Read `README.md` here
first. The cave's mouth is at `[20, 1065]` (from `src/island/layout.js` when it exists).

The mainland already has a hole and a cave (`src/game/under.js`): read it closely and build this the same
way (how the walker goes below the ground, how the surface is hidden, how the dark and the ear are handled).
Do not edit it.

## Build (`src/island/cave.js`)

1. **The mouth**: `island.model('cave_mouth', [4, 3, 6])` set into the forest floor, roots over its lip.
2. **The passage**: 46 m long, turning twice, dropping 14 m, 2 to 3 m wide, built in code as a bent tube of
   wet dark rock with an uneven floor the walker can keep its feet on, pools in the dips (`wavy`), drips
   (export `drop` events). Light from the mouth dies after the first turn. From there on, veins of crystal
   in the walls give the only light: `crystal_cluster_a/b/c` instanced along the walls, sparse then thick,
   each a faint emissive violet-green that brightens a little, slowly, as the walker comes near, and each a
   thing (`isle: 'crystal'`; the nearest present material is glass).
3. **The chamber**: `island.model('cave_chamber', [9, 4, 7])`, or in code if it is the stand-in: 9 by 7 by
   4 m, a level mud floor, the far wall hollowed 3.4 m wide, 2.4 m high and 1 m deep. Register passage and
   chamber with `space.js` (the chamber should ring long; the passage is a pipe).
4. **The hollow is left for someone else.** Put in it a plain placeholder: a smooth grey surface filling
   the hollow, with a flag to remove it. Export `hollow()`: its centre, its right, up and outward vectors,
   its width and height, and a `mount(object3d)` that takes whatever is to stand there and removes the
   placeholder. Export `inChamber()` true when the walker is within 5 m of the hollow.
5. **The shelf**: a rock ledge to the left of the hollow with `crystal_tools`'s three tools lying on it, each
   a thing that can be taken (read how `stones.js` or `bones.js` puts a taken thing in the bag) under the
   names `scalpel`, `presser`, `blur`. Export `has(name)`.
6. A small pool in the chamber's corner with `pool_fish`.
7. Leaving: the walker walks back up. Nothing in the cave can trap the walker; a fall into any gap puts the
   walker back on the passage floor.

## Checks (`play46`)

- From the mouth the walker reaches the chamber on foot, the height falling by between 12 and 16 m, and returns to the surface the same way.
- Below the first turn the ground of the forest is not drawn and `space.js` reports the walker as inside.
- `hollow()` returns a width of 3.4 and a height of 2.4 within 5%, and `mount` puts a test mesh there and removes the placeholder.
- The three tools can be taken; `has` is then true for each; a kept game keeps them.
- At least 40 crystal instances; the nearest one's emissive rises as the walker comes within 3 m.
- Frame time in the chamber on low is reported.

## Pictures (`docs/island/shots/o08-cave.jpg`)

The mouth from the forest; looking down the passage from just inside; the passage past the second turn lit
only by crystal; the chamber with the placeholder; the shelf with the tools.

## The owner on the cave's sound (21 December 2026)

He wants the chamber to sound "cold sparkly massive ethereal... spacious and airy. glassy/icy, shimmery",
not overwhelming. This chunk does not make sounds, but it shapes the room: register the chamber with
`space.js` as the largest, hardest, brightest room it will take (hard glassy walls, almost no absorption
at the top), the passage as a narrow pipe that opens into it, and make the drips land on rock, on water
and on crystal (three kinds of `drop` event) so the sound chunk can make each ring differently.

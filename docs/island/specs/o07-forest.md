# O7. The forest

Branch `island/o07-forest`, worktree `../Fallow-o07-forest`, test `tools/play45.mjs`. Read `README.md` here
first. Until O3 is merged, take the forest as the disc of radius 110 m round `[0, 970]`, the clearing as
`[0, 975]` and the cave as `[20, 1065]`; when `src/island/layout.js` exists, read them from it.

## Build (`src/island/forest2.js`; the name `forest.js` is taken by the mainland's patch forest)

1. **Trees.** By a fixed seed: about 70 buttressed giants (`tree_buttress_a/b/c`), 12 strangler figs
   (`tree_strangler`), 40 stilt trees, 90 tree ferns, thinning toward the edge where street maples from
   `suburb_plants` take over across a 25 m band, so the suburb's last back gardens run into it. Instanced,
   with two cheaper levels of each for distance (make them with the existing tool chain if the model has
   none: a reduced copy and a crossed card; **no bare triangle or spear shapes at any distance**, which the
   owner has objected to on the mainland). The canopy closes overhead: under it the sky's light falls to
   about a third (a term in your materials by how deep in the forest a point is; export `depth(x, z)` 0 to 1).
2. **Understorey**, instanced, by the same seed and denser where `depth` is high: the seven kinds in
   `big_leaf_set`, the hanging things in `hanging_set` (aerial roots and lianas hang from the giants and
   sway slowly; the walker pushes through them: they part by a bend away from the walker in the vertex
   shader, as `flora.js` does for grass), `fungus_set` on trunks and logs, moss on every north side.
   Standing water in the hollows with `wavy`, and constant drip: drops fall from the canopy at random spots
   near the walker even when it is not raining (export `drop` events with a position and what was hit:
   `'leaf'`, `'water'`, `'ground'`, `'trunk'`).
3. **Green lamps.** Nine `streetlight_mercury` posts stand in the forest where no road is: five in a rough
   line from the suburb's edge to the clearing, four scattered. Always lit, day and night: a green-white
   glow sprite, a soft cone, a pool on the ground and a tint on nearby leaves (terms in your materials; the
   nearest two real lights on high). `lamp_swarm` circles each one.
4. **The clearing** at `CLEARING`, 16 m across: bare trodden ground, `fire_ring_island` in the middle, five
   flat worn places round it, one lamp at its edge. Export `ring()` (the fire ring's place and the five
   seats with facings) for another chunk.
5. Every tree, root, big leaf, fungus and lamp post is a thing with a nearest present material and `isle:`
   (`'buttress'`: the plank roots are hollow walls and should be struck often; `'broad leaf, wet'`,
   `'aerial root'`, `'liana'`, `'bracket fungus'`, `'lamp post, steel'`, `'mercury lamp'`). Lianas and
   aerial roots swing when struck (read how `real.js` makes struck things swing). The walker can stand
   inside a strangler fig.
6. Export `spots()`: about eight places for found things (in a fig's hollow, between buttresses, on a
   bracket fungus, at a lamp's foot).

## Checks (`play45`)

- `depth` is 0 at 115 m from the centre and above 0.9 at 30 m; the sky term at the clearing's edge is under 0.45 of the open value.
- All nine lamps' sprites are visible at noon from within 20 m of each.
- `drop` events arrive at more than 2 a second near the centre with rain off.
- A buttress, a liana and a leaf each start a voice when struck; the liana's tip moves more than 0.2 m after.
- The walker can go from `[0, 870]` to the clearing without being stopped for more than 2 s by any tree.
- Frame time at the clearing on low is reported; triangles awake on low under 450,000.

## Pictures (`docs/island/shots/o07-forest.jpg`)

The forest's edge from a back garden; under the giants looking up; a green lamp in fog at dusk; the
clearing; between two buttresses; the same lamp view on low; a view at 80 m to show the distant trees hold
up.

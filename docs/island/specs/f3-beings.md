# F3. The lustres (the first beings)

Branch `island/f3-beings`, test `tools/play55.mjs`. Read `README.md` here first, section 6 of
`PROPOSAL.md` ("The first kind"), and `docs/island/MODELS.md` group 2. Needs F1 (deep engine), F2 (it
reuses `wallcore.js`'s tools and the wall's way of keeping page and engine in step) and O7 (the forest:
`forest2.depth`, the lamps) merged.

How living things are made, moved and touched in this game: `src/game/creature.js`, `fauna.js`, `moor.js`,
`gleaner.js` (a figure that is uncanny by stillness, not by threat: read it for tone), `breath.js`,
`bowarm.js` (the hand held on a thing). Read them.

**Tone, which matters more than any feature here.** They are not animals and not characters. They do not
look at the walker, follow, flee, threaten, speak or want anything. They are slow enough that you are not
sure they moved. The unease is that they are plainly alive, plainly indifferent, and that one part of each
is human. If anything you build makes them cute, aggressive, or expressive, take it out.

## Build (`src/island/lustres.js`)

1. **Where.** Four, one of each model (`being_arch`, `being_column`, `being_basin`, `being_lattice`), in
   the forest within 45 m of the clearing, each within 12 m of a green lamp but none nearer than 9 m to
   another, on level ground. Kept in the game: where each is and what has been done to its skin.
2. **The skin's look**: one material for all four (read `gfx.js`; three.js's physical material has
   `iridescence`, `clearcoat`, `sheen` and `transmission`: use what the renderer in this game supports on
   each quality, and write the thin film yourself in the shader where it does not):
   - a black base that is not flat black: slightly translucent at thin edges (a rim of very dark amber
     against a lamp), with fine blue-white flecks set **below** the surface (a parallax-offset sparkle from
     noise, sparse, only catching at grazing light: the look of glitter cast inside soft dark plastic);
   - a wet clear coat, sharp highlights, beaded with the forest's drip (a few running drops as normal
     detail, slow);
   - over it a **thin oil film**: interference colour by view angle and a slowly drifting thickness map
     (violet, petrol blue, green, a little gold, never the whole rainbow at once, never saturated like a
     toy), strongest at grazing angles and where the green lamps' light falls, nearly absent face-on in
     shade. It must shift as the walker moves round and as the body swells. On low: the same film from a
     small lookup texture by the angle to the view, no transmission.
   - The model's own `film` material marks where it applies; if the model is a stand-in box, the material
     still goes on it so the look can be judged.
3. **How they hold still.** `idle` always, slowed to a third. Every 40 to 120 s one does one thing: `lean`
   toward nothing in particular, or `turn`. **Sometimes (about once in 12 minutes, never while the walker
   is within 6 m) all four `turn` to face the same empty point** in the forest, hold for half a minute,
   and return one at a time. Nothing is ever there.
4. **Touch.** Within reach, the option line reads `hold  lay a hand on it`. Held (the game's held hand,
   `G.pin`): the view stays, the mouse moves the hand over the skin where the ray meets the body.
   - Each being carries a table of heights wrapped on its body by its texture coordinates (128 by 64),
     starting flat. The hand presses it with `wallcore`'s pressure tool (in only; no cutting, no tools
     here), and the mesh is displaced along its normals by the table (in the vertex shader from a data
     texture, so the skinned animation still works), up to 6 cm.
   - **An impression stays**, then travels: each second the table is advected a little along the body
     (downward on the arch and column, round the rim of the basin, along the ribs of the lattice) and
     diffused slightly, so a handprint slides and softens over a few minutes and is gone in about eight.
   - **It sounds where it is touched**: a deep `table` voice at the hand's place on the body, reading the
     being's own table (`u` round the body, `v` along it) and so changed by every impression on it; pitch
     from the being (each has its own base: arch 73 Hz, column 110 Hz, basin 55 Hz, lattice 147 Hz) rising
     slightly with pressure; loudness from the hand's speed; through the `fm` voice as a faint formant
     colouring so it is nearer a held breath than a tone. Soft, low, never shrill, silent when the hand is
     still and lifted. A slap (a click) gives one low rubbery thud with a wet tail (the engine's strike
     into the table, plus a skin-like body).
   - **It answers a little.** Under a hand held still for 3 s the skin swells very slightly toward the
     palm (1 cm) and the film's colours pool there. That is all. If the hand strikes hard three times the
     being plays `turn` away, once, and goes on.
   - Breath (`B`, `breath.js`: read how a kind of breath is chosen): the option reads `breathe on it`; the
     film's colours run from the breath like oil on water for a few seconds, and it gives a faint whistle.
     Add the kind through the hook `breath.js` has; if it has none, leave breath out and say so.
5. The basin's hollow holds water (`wavy` from `ripples.js`): a touch on the being rings it.
6. They are things for the recorder like any other, and each has `isle: 'lustre'`.
7. Export `lustres.list()` (place, kind, table) and the pointer hooks the touch chunk needs:
   `lustres.pointer(i, u, v, down, pressure)`.

## Checks (`play55`)

- Four exist, each within 12 m of a lamp and 9 m from the others, feet on the ground within 2 cm (measure from the model's lowest vertices to `groundH`).
- Rendered from eight directions round one of them under a lamp, the mean hue of the film's highlights differs between directions by more than a threshold, and no rendered pixel on the body is more saturated than a set limit; face-on in shade the body's mean colour is near black.
- Holding and pressing at a point changes the being's table there and displaces the mesh by up to 6 cm and no more; two minutes later the impression's centre has moved along the body and its depth has fallen; after nine minutes (run the advection directly in the test) it is under 5% of its depth.
- A deep voice runs at the hand's place while the hand moves and stops within a second of its lifting; its spectrum's weight is under 1.5 kHz.
- The same stroke on a being with impressions and on one without gives measurably different spectra.
- Over a simulated hour, the all-turn happens between 2 and 9 times, never with the walker within 6 m, and each being's facing during it is within 10 degrees of the same point.
- Nothing any of them does moves it toward or away from the walker's position.
- Kept and loaded: places and tables as left.
- Frame time beside one, low and high; the material on low costs no more than 15% over the forest alone.

## Pictures (`docs/island/shots/f3-beings.jpg`)

Each of the four at 6 m under a green lamp in fog; one at 1.5 m from three angles 40 degrees apart (the
film must be seen to change); a hand laid on one with the impression; the impression two minutes on; all
four turned the same way; the same close view on low; and one in daylight shade, which must look almost
plain black. Beside them, for the bar: the gleaner and the dark buck at the same distances.

## Say in your report

How near the skin is to the description, honestly: this is the look the owner said matters most, and it
depends on the models, which may not have arrived (say which were stand-ins).

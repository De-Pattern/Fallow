# F7. The tape grade

Branch `island/f7-grade`, test `tools/play59.mjs`. Read `README.md` here first, section 3 of `PROPOSAL.md`
("The look"), and `src/game/postfx.js` and `src/world/uniforms.js` whole. Needs F0 merged.

The island is seen faintly as if remembered on videotape. **Faintly.** The owner's words: "not overtly.
but there should be a subtle tinge of that feeling in the colors, the resolution, the vibe." He loves the
game's present lighting and colour and has said so more than once. If a player can point at the effect and
name it, it is too strong. No timecode, no "PLAY", no tracking bars, no scan lines, no rolling picture, no
static, no date stamp, no borders, ever.

This chunk may edit `src/game/postfx.js` (to add one stage and its strength) and nothing else of the
game's; its own code is `src/island/grade.js`.

## Build

1. **A strength**, `grade.k`, 0 to 1: 0 on the mainland and for the first two thirds of the crossing, rising
   smoothly to 1 over the last third (by distance to the island's shore, eased), and the reverse going
   home, so it is never seen to switch on. Indoors on the island it is 1. Underground in the cave it falls
   to 0.4 (the cave is not the suburb). In photo mode and film (F4, F9, F10) it stays as it is in play.
2. **What it does at `k` = 1**, each small, in the game's post stage, one pass:
   - **softness**: the chroma (colour difference) blurred horizontally by about 4 pixels at 1080p and
     shifted right by 1, the luma left sharp but for a very slight horizontal softening (under a pixel);
   - **bleed**: saturated reds and oranges smear a little further to the right than other colours (the
     sodium lamps' glow should gain a faint soft halo to one side);
   - **blacks lifted** slightly and tinted toward a cool brown-violet (never grey fog: the game's own fog
     does distance); whites rolled off a little early, so lamps bloom softly and do not clip hard;
   - **colour**: a gentle push of the whole picture toward the faded home-video palette of the owner's
     references: warm highlights (orange-pink), cool violet shadows, greens slightly yellowed and dulled,
     overall saturation down a few percent, never up;
   - **grain**: finer and softer than film grain, slightly streaked horizontally, moving every frame, a
     little stronger in the darks; under the level at which it reads as noise on a still frame;
   - **drift**: the whole picture's horizontal position wanders by up to half a pixel, slowly and
     irregularly, and once in a minute or two a single line's worth of very slight skew passes over two
     seconds. No more.
   - All of it in the picture's own resolution (no visible pixels, no downscaling the frame).
3. **Light on the island** (`uniforms.js`: read what the sky, fog and weather expose; change values through
   them as the weather patch does, never by a second lighting system): with `k`, the fog's colour warms a
   little by day and at dusk takes the sodium orange from below (the lamps' glow gathered in the fog over
   the town, seen from the boat as in mockup 3) and a faint green over the forest.
4. **Cost.** One extra pass at most, none when `k` is 0 (the stage is skipped, not run at zero). On low
   quality: colour, lifted blacks and grain only (no blur taps), in the pass the game already makes.
5. **A setting.** In F1's settings (`settings.js`: read how a toggle is added; if adding one means editing
   that file, give the exact lines in your report instead): `island picture: as intended / plain`, for
   anyone it bothers. Default as intended.
6. Export `grade.k` for tests and for other chunks.

## Checks (`play59`)

- `grade.k` is 0 at camp, at the mainland dock and at `[0, 440]`; between 0.05 and 0.95 at `[0, 640]`; 1 on LINDEN street and inside a house; 0.4 in the cave's chamber. Moving along the crossing in 5 m steps it never changes by more than 0.04 a step.
- At camp, a frame with this branch and a frame from `main` (same seed, same time, weather fixed) are identical pixel for pixel, and the post stage's pass count is the same.
- On the island at `k` = 1 against the same frame at `k` = 0: mean saturation lower by 2 to 10%; black point raised by 1 to 4% of full scale; luma sharpness (energy in the top octave of horizontal detail) reduced by no more than 15%, chroma's by 40 to 70%; mean difference between the two frames under 6% of full scale (it is subtle or it is wrong).
- Grain: the standard deviation between two consecutive frames of a still scene, in a flat mid-grey patch, is between 0.4 and 1.2% of full scale.
- Frame time on LINDEN street with and without, low and high: under 4% dearer on high, under 2% on low.
- The setting off gives `k` = 0 everywhere.

## Pictures (`docs/island/shots/f7-grade.jpg`)

Pairs, grade off and on, of: a street at dusk under sodium lamps; a street at noon in fog; inside a house
by the television's light; the forest under a green lamp; the island from the boat at dusk. And one pair
at four times magnification of a lamp against dark, to show the bleed. Look at each pair: if the "on"
picture looks processed, halve it.

## Say in your report

That the references (photographs of 1990s suburbs with a tape look, in the owner's hands and not in the
repository) were known to you only through this description and mockups 3 and 4, and how you judged the
strength.

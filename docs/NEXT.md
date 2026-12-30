# For the next version

What the owner asked for after 0.44 was built. Take these first.

- [x] (in 0.47: knee high, `glace` in `src/cold.js`; the old sound was 19 dB fainter, and a broken one said nothing for half a minute) **The ice flowers in the Pale** (`frost_flowers`, `src/north/play.js`, "frost flowers"). He heard no sound from them, and they are too small. Wanted: bigger, and a sound like crackling, snapping ice, "like an ice sculpture exploded, but tiny": crystalline, almost glassy, shattering, ice splitting, sparkly. The code and the manual say they chime when broken under a hand or a foot, so first find out why nothing was heard in 0.43.2 or 0.44 (try a touch and a walk through them), then make the new sound.
- [ ] **The first start is long.** The Windows program with nothing kept yet took about two minutes from opening to walking on the owner's machine (measured 25 December 2026), in 0.43.2 and 0.44 alike: the graphics driver is making the picture's programs. Not asked for; found while checking the release. After it, the middle frame at camp is about 42 ms in a 1522 by 787 window at 1.25, the same in both.

## Found while testing 0.45
- The kettle by the fire, the first thing a new player strikes, is not offered by the recorder about one time in five (0.44: one in three), because the fire's crackle beside it can be as loud as the blow. After twelve seconds the line falls back to recording by hand.
- The lyrist's two plucking checks fail on a slow machine since 0.44; not yet known whether it is the test or the figure.

## Before the 0.47 builds (the owner, 26 December 2026), after the Fault and the church organ
- [x] Oliver's pant: breath, not plunk. No transient. A small dog, but not very high. Very subtle.
- [x] Footsteps a tiny bit louder everywhere. In mud: nothing tonal at all.
- [x] Stirring water: high pass off the very low noise (not all of it), a little off the top, a very slight resonance: rounded, under water.
- [x] Hydrophone: low passed, bubbles and gurgles, close, nothing of the surroundings. He has not heard it properly yet.
- [x] Contact microphone: the material's own vibration. The shutting out of wind and air is right; what is struck, blown, bowed and rubbed must sound like a real contact microphone on it.

## From 30 December 2026
- The low bow's player: while he bows, his dark arm comes through the cape at the shoulder in a few small spots. The cape has to stand off the arm there.
- A lo-fi picture mode, chosen on the load screen: seven looks are drawn in `tools/lofi/looks.js` and photographed by `tools/lofi/look.mjs` over the running game. The owner picks; then it is built properly (drawn small from the start, simpler shapes and pictures, so that it also asks less of a phone).
- The wordmark is chosen (30 December 2026): `docs/logo/fallow-logo-clear.png`, drawn by `tools/trailer/wordmarks-tape.py chosen` (two tracks, with the F and the W cut on the slant). It is on the thumbnails and collages. The demo film keeps the cut-tape one, by the owner's word. Not yet in the game or on the store pages.

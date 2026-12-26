# For the next version

What the owner asked for after 0.44 was built. Take these first.

- [ ] **The ice flowers in the Pale** (`frost_flowers`, `src/north/play.js`, "frost flowers"). He heard no sound from them, and they are too small. Wanted: bigger, and a sound like crackling, snapping ice, "like an ice sculpture exploded, but tiny": crystalline, almost glassy, shattering, ice splitting, sparkly. The code and the manual say they chime when broken under a hand or a foot, so first find out why nothing was heard in 0.43.2 or 0.44 (try a touch and a walk through them), then make the new sound.
- [ ] **The first start is long.** The Windows program with nothing kept yet took about two minutes from opening to walking on the owner's machine (measured 25 December 2026), in 0.43.2 and 0.44 alike: the graphics driver is making the picture's programs. Not asked for; found while checking the release. After it, the middle frame at camp is about 42 ms in a 1522 by 787 window at 1.25, the same in both.

## Found while testing 0.45
- The kettle by the fire, the first thing a new player strikes, is not offered by the recorder about one time in five (0.44: one in three), because the fire's crackle beside it can be as loud as the blow. After twelve seconds the line falls back to recording by hand.
- The lyrist's two plucking checks fail on a slow machine since 0.44; not yet known whether it is the test or the figure.

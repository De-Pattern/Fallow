# For the owner: choices made for you, and things only you can settle

You said to stop asking and decide. Each line is a choice that was made so the work could go on, with what
else it could have been. Nothing here is waiting on you; change any of it when you have played.

## Choices made

- **Crystals: the sharp ones stay.** You said the round ones could be used if they looked better. The cave,
  its glints and its lighting were built round the sharp ones and they look right there, so they stay.
- **The crystal wall is worked where you look, without leaning in.** Hold the left button: a bare hand plays
  it, a tool presses it. Right button strikes. `E` or the middle button changes what is in the hand; the wheel
  is how hard. The other way would be a close-up view that takes the camera, as the tree faces do.
- **The keyboard at the wall.** The first time a tool touches the wall the keyboard comes up by itself at the
  foot of the screen; a held key is the pitch, the mouse hand goes on shaping the sound. It closes by itself
  2.5 s after you look away, or with `` ` ``. While it is up the letter keys are notes, so you cannot walk;
  the middle button changes the tool because `E` is a note.
- **The keyboard at the wall on a phone (a placeholder).** It does not come up by itself on a touch screen:
  tap KEYS (upper left) to bring it up, then one finger on the wall presses and another plays the keys.
  Other ways it could go: (a) the keyboard always up while you face the wall, taking the bottom third;
  (b) no keyboard, and the height of your finger on the wall is the pitch; (c) a strip of eight notes down
  the right edge under the thumb. Say which you want.
- **The wall's tools.** Your Kerf block has five tools; three models were made. The glass blade carves, the
  pressing stone pulls, the felt smooths marks away. `pinch` and `twist` are not offered.
- **The wall's pitch.** A low G (196 Hz at the rim), falling up to an octave with how deeply the place under
  the hand is pressed. With a key held, the key is the pitch.
- **The lamps' light.** No ball of light round the street lamps (you asked). The forest's green lamps still
  have a soft one; say if that should go too.
- **Street trees.** Left out of the suburb: the maple and hedge models were poor. The forest's trees are
  grown in code and are good; street trees could be grown the same way.
- **The names.** The five players are "the consort", the wet black ones "the lustres". Neither is shown as a
  title in the game.
- **The composer.** A track's notes play at most three minutes. Echo and room are fixed for each instrument.
  The five instruments' sounds are first guesses made by measurement; every number that shapes one is in a
  table at the top of `src/game/consortcore.js`.
- **The island's work is on the branch `island`**, and the live web game was left alone until release.
- **The iPhone file's wording on the store** names Sideloadly as one free tool made by a third party.

## Things only your ears and eyes can settle

- Every sound on the island: nobody building it can hear. The five instruments, the wall, the cave's
  reverb, the birds, the lamps' hum, the boat's water.
- Whether the tape look on the island is as faint as you want.
- Whether the players and beings from batch 04 look as you meant once they stand in the fog.

## More choices made at the end

- **The number.** You called this build 2.0. It went out as **0.21**, the next number in the list the releases have used so far. Say if you want it renumbered.
- **The beings' flecks** are yours, from the models, shown at a little under half strength so that they sit inside the skin and not on it.
- **The tape look** was halved by the session that built it after its first pictures looked processed. F1 has a setting to turn it off.
- **The split-level house** keeps the first batch's outside (the second was a different house that broke the street); its inside is built in code.
- **The store's page** still describes the game as it was. The island is not mentioned there yet.

## Not done, and why

- **Nobody has heard any of it.** Every level and tone on the island was set by measurement.
- **No real phone or tablet has run 0.21.** The iPhone app passed on the simulator and the Android app on the emulator, both at the camp only. The island has not been walked on either.
- **Touch and gamepad on the island are as they fall out**, not built for it: the boat rows from the stick and its step in and out are option buttons; the wall, the lustres and the composer answer taps as clicks. Holding a finger on the wall or a lustre to press it has not been tried.
- **The whole crossing was not driven end to end in one test**, and frame times, memory and download size were not measured place by place: the machine was shared with seven other sessions for most of the work and its timings meant nothing. Each part has its own test and all of those pass.
- **The island's weather is the mainland's**, unshifted (more still fog, finer rain, rarer thunder were asked for).
- **No street trees** in the suburb.
- **The five are one body at five heights and shades**, as the models came.
- **Oliver's place in the bow** was moved when the rope went and has not been photographed since.
- **Four tests were changed to match the game as joined up** (the seam's, the cave's, the composer's and the tape look's): each had a check that was true of its part alone and is not true of the whole. What was changed is in the commits.

## Since 0.21 (22 and 23 December)

- **Street trees** are the suburb's own two maples (in leaf and bare), one before most lots, none within 26 m of a house that can be gone into.
- **The ranch's and the split-level's televisions hiss and their fridges hum**; the two-storey house has no power.
- **In the boat a line of words** says where the other shore lies, how far, where her bow points and which way to turn. The crossing was rowed in a test with W alone: 140 seconds, dock to dock, straight south.
- **Oliver sat on the bow deck** in 0.23 and looked to be floating; from 0.24 he is back on the floor of the bow, as in 0.21.
- **The skins player is the tree body** (`FALLOW_Sounding_Tree.zip`, 23 December). That archive held one model only, so the other four are still robed.
- **The five are the five new bodies** (the 2K edition, pictures reduced to 1024 px here).
- **Frame times**: far things are judged by both the middle of their shape and their own origin, and only what is within about 110 m has its pictures uploaded early; none of that on the low setting.

### Open, and not understood

- **The office's upper stairs.** In `play43` the walker cannot get from the first landing to the second flight whenever the build's version number is 0.22, and can when it is 0.21, with the same source otherwise (tried three times each way). Nothing in the game reads the number except to show it, so the cause is some race in how the office is put together, not found. In play it may or may not stop you on those stairs. If it does, say so and it will be hunted properly.
- **`play48` (the five brought home by boat) brings the test's page down** on the walk from the dock to the camp, on 0.21 as well as on the new builds, on 23 December. It passed on 0.21 the day before. Not understood; it may be this machine.
- **`play59`'s timing check** (a voice there a few milliseconds before its note) and the counts of voices in `play44` fail now and then.
- **`tools/play.mjs`**, the first play-through, fails five checks on 0.21 as on the new builds (the phones key, keeping a thing, the bench, the recorder's offer). It has not been kept up.

## Looked at again for 0.25 (23 December)

- **The fridge's hum and the television's snow do sound** in the ranch and the split-level (since 0.22); the older note saying they did not was out of date and is removed. **The office frog** looks for its desk on every frame until the office has been built, so it no longer depends on the office being awake first; not seen sitting there in a test.
- **A picket fence in the road and one on the street side of the pavement**: a yard's fence was set a fixed 8.5 m in front of its house, which on shallow lots is the road. It is now moved back until every panel is at least 3.2 m from the road's edge (the pavement is 1.7 m wide), or left out. The car park's wire fence, which crossed the mall road where it enters, is moved clear. A count of every yard thing standing on a road now finds none.
- **Brown angular patches in the tarmac** were the ground's own coarse triangles (5 m) rising through the road, which is laid 5 cm above the true height. The ground's shape is now sunk 24 cm under roads and the car park. Five stretches photographed clean; not walked end to end.
- **The pale triangle by a drowned tree**: the dark wall under each clear place stopped a metre below the surface, so at a low angle from the boat the pale sea bed showed over its rim. It now reaches the surface. Reasoned from the code and your picture; I could not get the same view in a test, so not seen fixed.
- **Oliver's legs went in the boat** because over deep water he was taken to be swimming. He is not, when he rides.
- **Footsteps** were a low thump plus a scrape of stone at every step on earth, mud and leaves (and a longer one in snow): that scrape was the ploughing sound. A step is now the heel, the ball of the foot a tenth of a second later, and a little of the ground: a dull scuff on earth, a soft brush in grass, a small suck in mud, a tick on stone, a quiet press in snow. Peaks measured 4 dB lower than before (-32.8 against -28.5 dB), gravel brought down to match. Not heard by anybody.
- **The machine was at 100 % from another program all through this**, which made the timed tests fail in turn; each was run again alone. `play43` (the office stairs) passed at 0.25, so the stairs' fault is still not caught; it was not reproduced today.
- **The five brought to the mainland still bring the test's page down** somewhere on the walk from the dock to camp (at 167 m, 60 m and 20 m from camp in three runs). Found so far: it is not the page's own memory (steady at 150 MB), the walk without the five is fine, the browser holds 3.2 GB when it dies. Far-off parts of the island now give their memory back after ten seconds instead of ninety, which moved the crash later but did not cure it. Not solved. The composer already has a place at the island's fire ring, so an arrangement can be played there without bringing them over.

## For 0.26 (23 December)

- **Walking through the mall's doors and grilles** was running through them: at a run one frame's stride was longer than those walls are thick. Found by running at them in a test (through every time) and fixed for the whole game: the walker now moves in steps of 7 cm at most. Run at the doors and a grille at three frame rates afterwards: stopped each time.
- **The mall's doors**: one pair stands open from the start (a kept game keeps them as it left them). Two shops were already open, both with mannequins, and three shutters half up.
- **Only one player ever needed the two halves** (the one with empty hands); what was missing was the way to them. Seen in a test: "the body of a table harp lies south-east, 15 m", and the mark on the compass.
- **Two cats** are heard once in a game, after most of a minute among the houses, from behind the next house but one: a rising yowl, a higher answer, two spits, a lower yowl, a bin knocked. Both voices are the formant FM voice of the second engine with their pitch drawn as a wavering line. Measured in `tools/test-cats.mjs` (the first rises from 372 to 539 Hz and on, the two together are 5 dB over one, weight between 400 Hz and 4 kHz, silence after); `listen/cats.wav` is on this computer if you want to hear it outside the game. Not heard by anybody: whether it is a cat is for your ear.
- **Does every thing sound different?** Before today every metal thing had its own pitch (within 0.9 of an octave), one of four shapes of modes, its own damping and ring and one of five colours, from a number made of its name and place; every blow differs by where it lands, how hard and how fast; but everything not metal had only a few per cent of difference. Now wood, stone, glass, bone, brick, plastic and the rest (30 materials) have the same kind of character, more gently, and a pitch of their own within half an octave. Measured, four things of one size struck alike: wood 369 to 419 Hz ringing 0.12 to 0.20 s; stone 683 to 773 Hz with different upper partials; glass ringing 0.49 to 1.15 s with quite different spectra. This is one step, not the whole of what you are asking for: rubbing and blowing still vary less from thing to thing than striking does.
- **The wire fence** could be played only at its middle panel, with a reach of half a metre. Every panel is now a thing of its own, each a little larger than the last so they differ, and can be bowed; the picket fences the same.
- **F10 silencing the game**: not reproduced. With a film running, the level on the game's output was measured the same as before (-32 dB before, -33 during), the sound running and not muted. On a busy machine the film's encoding may starve the sound; the film's bit rate is lowered from 14 to 8 Mbit/s. If it still goes quiet, say which browser and whether the sound comes back when the film stops.
- **Still open**: the five on the mainland bringing the page down; the office stairs (passed today); `play59` and `play44` now and then; `tools/play.mjs` not repaired; "test the audio for everything" not done beyond the above.

## 0.27

- **The five stay on the island** (`FIXES-2.md`; the checklist is `docs/north/CHECKLIST-0.27.md`). The crash on the walk from the dock to the camp is no longer met, since they never make that walk; its cause was not found. `tools/play48.mjs` is now the start-to-finish test of this.
- **They are the Salt Linen bodies.**
- **The computer stands at the camp fire while you are on the mainland**, where it can be written on and heard without the band. Say if it should not sound there at all.

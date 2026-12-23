# Fallow 0.27: stability audit and handoff (23 December 2026)

For the owner, and for the main chat that will port what it chooses. Nothing here was heard by ear, and nothing was run on a real phone, a real iPhone or the packed Windows program: every claim below is a measurement in node, a driven headless browser on this laptop (RTX 4070), or a reading of the code, and each says which.

## Where everything is

- **Repository:** https://github.com/De-Pattern/Fallow-audit (private). A copy of `island` at `f6a01b2` (0.27), nothing else changed.
- **Branch with the work:** `audit/stability-0.27`: https://github.com/De-Pattern/Fallow-audit/tree/audit/stability-0.27 . Compare with what shipped: https://github.com/De-Pattern/Fallow-audit/compare/island...audit/stability-0.27
- **On this machine:** `C:\Users\sicze\Documents\Fallow-audit`. The real repository (`Documents\Fallow`) was not touched, except for a copy of this file left at its top, untracked.
- **Nothing was released.** No version number raised, no store file replaced, nothing pushed to `De-Pattern/Fallow`.
- **Working notes** with every finding and its line number: `docs/audit/WORKLIST.md`.

## The short of it

The game is in better shape than its size suggests: it builds, all ten node test files pass, the picture has no page errors on a tour of twelve places, and the sound engine is cheap on a desktop (14% of its time in two minutes of real play, 27% at worst). But three things were badly wrong in 0.27, one of them in every copy that is out:

1. **Stepping onto a dock silences the game until it is loaded again.** Measured on the untouched 0.27 build: the engine's level falls to 1e-54 on the dock and stays there back at the fire. Both docks and the mall's steps and entrance are places with a floor of their own but no `size`, `damp` or `wet`; `main.js` sent the engine `undefined` for its hall, and one number that is not a number goes round the reverb for ever. Anyone who has taken the boat has met this. **Fixed** (`d45c130`), with a test (`tools/play-dock.mjs`).
2. **The engine could not recover from anything.** No check anywhere: any bad number from the game (the dock was only the one that was found), any message it could not read, any exception in a block, and the sound was gone for the session. Of 6,630 made-up messages, 23 kinds left the output not a number and a timed one stopped the block. **Fixed** (`1533abf`): the engine now makes a bad block silent, looks through every number it holds, sets right what is not finite, says in its ledger where it was, and goes on.
3. **A kept game's recordings could be erased within twenty seconds** (read, not reproduced): if loading a kept game threw part way, or a save ran before the engine had the takes back, the autosave saw an engine with no takes and deleted them all from the store. **Fixed** (`f740790`).

Everything else is smaller. The list of what was changed, what was only measured, and what is left for the main chat follows.

## What the sound engine is

You said this is the part you are least sure of. This is what is there, by reading all of it and measuring it.

**One processor, three engines inside it.** `src/engine.js` (the first), `src/deep.js` (the second) and `src/cold.js` (the third) are three classes inside one AudioWorklet processor. They share one clock, so anything timed between them lands on its sample: there is no drift. Everything is heard through the first engine's ears, recorder and hall. If the browser refuses a worklet, the same code runs on the page through a ScriptProcessor at 1024 frames.

**The first engine (the world).**
- *Materials:* 79, each a row: the pitch of its lowest mode at size 1, up to ten mode ratios (or "stiff string", "open tube", "stopped tube"), ring time, how much faster the upper modes die, how pitch follows size, contact noise, per-blow jitter.
- *The bank:* up to ten two-pole resonators a voice, thirty voices. Each object has a seeded "cast" (stretch of the partials, one of four forms, tilt, damping, ring, and for metals one of four colours after the bank: saturation, ring modulation, a 4 to 42 Hz frequency shift, a faint echo).
- *The second body:* three band-passes at another material's first three ratios.
- *Exciters, twenty:* strike (with hand shapes, rebounds and shatter), scrape from a ridge model, bow, breath, rain, wind, rolling, dragging, squeak, edge tone, sizzle, mains hum, motor, fingernail, palm, leaves, leaning cracks; then three that hear the bank back and sustain themselves (bow friction, reed, lips); and a breath of five kinds.
- *Space:* every sound has a place. Ears by a Brown and Duda head model (time and level between the ears, head shadow, three outer-ear echoes that move with height); the recorder as a first-order sound field (W, X, Y, Z) from which its two capsules, or any aim, are worked out; walls that occlude; eight first reflections; an eight-line hall.
- *Tape and takes:* a 30 s ring always running, takes as 16-bit files (12 minutes of card), six players, nine grain clouds of 96 grains, 24 slice players for stones and sampler pads, the four-track at half the sample rate with wow, flutter and hiss, tape loops round pegs, a phase vocoder (stretch, shift, blur, freeze, morph, cast).
- *Voices that are not modal:* birds as FM syllables, three throats (pulse through formants), the drone box (eight cross-modulating triangles into a delay), the two soldered boards, organ pipes, the heating pipe (4-operator FM bar), a synthesized shortwave band, the lyre's echo and plate, the dream and the stare.
- *The patch forest:* 31 kinds of tree, run a sample at a time, every cable one sample late so any loop is allowed. Complex oscillator with eight wave-shaping nodes, pulsar/formant, vowel voice, low-pass gate, filter, six all-passes, frequency shifter, an eight-partial resonator, a plate tank, sixteen-tap delay, chamber, function generator (rise and fall, looping), clock, logic, crossfader/folder, bit operations, accumulator rhythm, quantiser, five-voice FM drone, bouncing striker, follower, mixer, recorder input, noise, weather as voltages, a material bank, an exciter, and four voices marked as yours: `pulp` (FM, fold, formant, saw, three cavities), `flake` (48-partial additive wavetables, eight bell resonators, ladder), `cut` (512 by 512 wavetables, FM, ladder) and `reed` (five stops, eight ranks: the organ).

**The second engine (the island's consort).** Pools of fm 16, strike 12, phys 8, resin 8, tine 12, table 8, drum 8 under a points budget that sheds the quietest with a 5 ms fade. `fm`: four sine-table operators, twelve routings, feedback, 32 ratios, eight waves, then a three-band formant filter morphing through eight states, and noise through two band-passes. `strike`: eight exciters into a band-pass, eight phasor modes, or two coupled strings. `phys`: plucked, bowed, blown, membrane. `resin`: a bowed string that slips, or a horn. `tine`: kalimba, marimba, electric piano. `table`: the pressed block (two oscillators on a 28 by 16 dent grid, a ladder, a phase-vocoder "putty"). `drum`: four to eight nodes joined by branches. Rooms: echo, an eight-comb plate, shimmer.

**The third engine (under the north water).** Static, crust, chirp, breathing hole (three modes), rods, spine (2-operator FM with a frequency shift), echo of the recorder's ring, a 14-band vocoder, geiger, clatter, hum, groan, and a tape bus.

**Against what you set out at the start (my reading; say where it is wrong):**

| Your idea | What is there | Gap |
|---|---|---|
| Modal bodies, exciters, resonant bodies (Silt) | The whole first engine | None of substance. This is the strongest part |
| Spectral processing | The phase vocoder at the fire; the pressed block's putty | It runs inside the audio callback (see below) |
| Hybrid FM after the FS1R | `fm` in the second engine | **Not an FS1R.** No voiced and unvoiced operator pairs, no formant frequency, width and skirt per operator. It is four operators into a formant *filter*. `docs/island/DEEP-DESIGN.md:25` records the choice: "There is no eight-and-eight voice." If you want the real thing, it is a new voice |
| Maxime Denuc's organ (nachthorn) | `reed` tree and the church pipes | Present; not judged by ear |
| Dorian Concept's bowed SH-101 bass | `resin` bow plus an fm sine an octave under ("low bow") | A bowed-string model, not a saw monosynth with a bowed envelope. Possibly not what you meant |
| Vibraphone, marimba | `tine`: kalimba, marimba, e-piano | No vibraphone (no motor tremolo on a tube) |
| Rings, Elements, Plaits | `reso` (Rings-like), `exc` + `body` (Elements-like), `osc`, `form`, `voice` | No single Plaits-like macro oscillator; its models are spread over several trees |
| Trees after XAOC and Whimsical Raps | `func` (rise/fall), `mac`, `dsig`, `bits`, `logic`, `quant`, `taps`, `chamber`, `shift` | I cannot say from the code which hardware each stands for; worth your own pass through the list above |

**What it costs** (node on this desktop, share of real time): idle weather about 2.5% (was 6 to 9%: see fixes), a storm 3 to 5%, 40 ringing things 11 to 19%, a deliberately absurd scene through all three engines 59% (was 87%). In real play at camp: 14%, worst 27%. A phone is several times slower, and none was measured.

## What was changed on the branch

Nine commits, each on its own subject. Everything passes the node tests; `tools/test-deep.mjs` still proves the old engine is the same **to the bit** for the weather, the recorder and the rest, and for strikes too once the new variation is set to nothing.

| Commit | What | Port? |
|---|---|---|
| `1533abf` | **The engine puts itself right.** `msg` is tried (a bad message is dropped, counted, and answered empty so no `ask` hangs); `safe` tries each block; a block that is not a number is silenced and `heal` scrubs every number, not more than twice a second; the worklet's `process` is tried. `ill` in viz: dropped, healed, numbers fixed, where. `tools/stress.mjs`: rates, block sizes, fuzz, guard, long run, cost | **Yes, first** |
| `f740790` | **Blocks are cut to 128 frames** whatever is asked for (foley, the lyre's effects, patch taps, sympathetic strings, every cold voice and the sampler bus keep 128-frame buffers; at a ScriptProcessor's 1024 the first footstep was NaN for good). Players survive a take trimmed under them. `env`, `pose`, `tune`, `seek`, `strike` take only numbers. **Keeping:** takes are deleted from the store only once the engine has answered the restore and shown them; a store that is full answers (`onabort`) instead of hanging every later save; a game that failed to load is not written over and the player is told; `storage.persist()` asked for; a save failure is said on screen. **Sound wakes** after a lock or a call (any touch, key or return to view; `navigator.audioSession` for the iPhone's silent switch in a browser). **Held keys** let go on focus loss; a gamepad pulled out lets go; touch buttons are not rebuilt under a finger. **The frame is tried**, says once what stopped, and still draws. **A lost WebGL context** keeps the game and reloads. **Build target** `safari15, chrome90, firefox90` | **Yes** |
| `72cc507` | **Speed.** The weather loop fell out of V8's fast code on every block (7,400 times in 20 s; one loop moved to its own routine). The thirty voices had nine shapes because forty fields were added as first needed; all are now given at construction. Spectral work is one frame every other block. **The load is measured** (`Date.now` round each block, told to the engine once a second), shown on F3, and over three quarters for two seconds the number of things allowed to ring comes down by four, never under ten | **Yes** |
| `66bc9ae`, `e3e1fd1` | **Variation** (see its own section). `vary` now takes `t` and `o` | **Owner's ear first** |
| `263f460` | A patch tree that goes wrong has all its memory looked through, not only `s`; cold voices capped at 32; the Windows window reloads after its picture process dies and keeps the game before closing (`window.fallowKeep`); Android counts memory failures within three minutes, not for ever | Yes. **The Java line was not compiled here** |
| `472a036` | The end of a spectral job is written half a second at a time (it took 0.7 s in one block) | Yes |
| `d45c130` | **The dock.** Zones without air use the open air's; the engine refuses a missing number and says so; `heal` reports where; `fallow.zones` shown to tests | **Yes, with the first** |
| `6b394ac` | `tools/audit-tris.mjs`, `tools/audit-world.mjs` | Tools only |

**To port:** cherry-pick in the order above onto `island` (`git fetch https://github.com/De-Pattern/Fallow-audit audit/stability-0.27`). They touch `src/engine.js` on long lines, so do it before other engine work, not after. Then `npm test`, the nine `tools/test-*.mjs`, `node tools/stress.mjs`, `node tools/play-dock.mjs`. The manual needs one line for F3 (it now shows the engine's load and ledger). A release should follow soon for the dock alone.

## Variation between blows and between things

You asked whether the same thing sounds the same every time, and whether every wooden thing is every other. `tools/vary.mjs` measures it for all 79 materials: ten taps on one thing, and ten things of one material, by pitch, level, brightness, the overtones' share of the first 85 ms, ring time and spectrum shape.

- **As it shipped, no material was the same twice by the numbers**, and only one (`berg`) had things that were twins but for pitch. Middle values over ten taps: level 7 dB apart, overtones 12.7 dB, ring 26%. The engine already jitters every mode's pitch, level and ring on every blow and gives every object a seeded cast.
- **But it was uneven.** Metal and glass move a great deal. Wood, plank, rubber, hard plastic and flesh moved in loudness and a few cents only: brightness about 1%, spectrum shape about 1.2 dB. And things that were not metal or a hard solid had no cast at all: in the world as it stands, all 39 reeds, the 12 bladders and the 10 aluminium sheets were each other but for size (counted in the running game with `tools/audit-world.mjs`: 786 sounding things, every one with an identity).
- **What was added,** scaled by how dull the material is so that what rings long is untouched:
  - each blow leans the balance of its modes (up to about 4 dB an octave) and changes the colour of the knock and the share of contact noise, without changing its loudness (`vary` **t**, default 0.6);
  - each dull solid thing has its own knock (harder or softer, more or less noise) and a faint hollow of its own, three soft bands above its note placed by its identity (`vary` **o**, default 1);
  - reeds, bladders, aluminium sheet, chitin, quill, resin, wax, rubber, cardboard and the ices get a cast like the solids.
- **Measured after:** wood taps 7 → 12 dB apart in overtones; reed things 8 → 29 dB; bladder 8 → 17; berg 4 → 15. Metal, glass, bell: unchanged to the digit.
- **To hear it:** `WAV=1 node tools/vary.mjs wood plank stone reed glass` writes `listen/vary-<material>-was.wav` and `-is.wav` (ten taps, a gap, ten things). If it is too much or wrong, `post({ type: 'vary', v: 1, t: 0, o: 0 })` is 0.27 exactly. **This is the one change that is a matter of taste and I could not hear it: it should not ship until you have.**

More adventurous, not built, for you to choose from: a second excitation a few milliseconds after the first for split or loose wood (a "double" knock); grain direction (along the grain rings longer and higher than across); a per-object slow drift of the cast with wetness and frost, so the same gate sounds different after rain; rare "sympathetic" neighbours answering a hard blow (the `sym` message exists and is hardly used); letting the edge (`uncanny`) pick from the new hollow bands.

## Found and not changed: for the main chat, in order

1. **Spectral work belongs off the audio thread.** One frame still takes 9 to 14 ms on a desktop against 2.67 ms for a block, so the sound stutters for as long as a job runs, on a phone badly. A Worker with a second engine (as the sampler's `renderSong` already does on the page) is the fix. Until then it is merely slower and no longer stops dead at the end.
2. **The undergrowth is the picture's cost.** `tools/audit-tris.mjs`: about 19 M triangles of ferns, nettles and grass wrapped round the walker are drawn every frame, 22 M of the frame's 27 M at camp, and the same **out at sea**; 11 to 14 M even on low, which is what a phone gets. Frame times in the headless browser here: camp 33 to 47 ms, moor 30 ms, the island 12 to 20 ms. The north already hides it (`far.js`); the same at sea is free. A density that follows the quality setting, and a far lower one for phones, needs your eye.
3. **Voice stealing cuts dead** (`voice()`, shots, birds, pipes, `tapePlay` off, `damp`). A 3 to 5 ms release before reuse. The new governor steals more often on a slow machine, so this matters more now.
4. **Big copies on the audio thread:** `boxRec` allocates every block for up to 900 s then joins 173 MB; `dump` copies every changed take at each save (7 ms for two 30 s takes here); `fileAim`, `ghostTape`. Measured small on a desktop; on a phone each is a tick.
5. **Garbage on the audio thread:** `viz()` 31 times a second with `toFixed`, `filter`, `map`; closures and array literals per sample in the drone board (722), the dream (819), the cold hole (cold.js:91); `filter` twice a block while events wait (1116).
6. **FM is not band-limited** (deep.js:98): the default patch is clean (-56 dB of stray energy at 440 Hz) but -22 dB at 6.2 kHz, and a saw carrier is -14.5 dB at 1760 Hz. A change of sound: your call.
7. **Not the same at 44.1 and 48 kHz:** dozens of per-sample constants (attack and release, scrape decays, the kick's sweep, the lyre's damping). About 9% between the two rates; at 96 kHz twice as fast. This machine runs the game at 44.1.
8. **Sequencer steps land on block edges** (2.7 ms); `at` messages are exact. The step board and `tick` could use `at`.
9. **Windows program:** if port 47815 is taken it starts on another port, which is another origin with an empty store: the player sees a new game. `ignore-gpu-blocklist` invites driver crashes. Not changed.
10. **Android:** the layout goes into the camera cutout but the page has no `viewport-fit=cover` or safe-area insets. Not seen on a device.
11. **Import and "go back to a kept place" delete before they write.** A failure part way leaves no game. Write to a temporary prefix, then swap.
12. **A `VERSION` bump in `save.js` still starts a new game** with no migration (the old takes are no longer deleted, but they are orphaned).
13. **The tests are not green on this machine at baseline.** `play`, `play7`, `play8`, `play36`, `play62` each fail one to seven checks on untouched 0.27 exactly as on the branch (timing of walking speed, the recorder's offer, the phones). `npm run lint` has four real errors (`FL` not defined in `tools/play59g.mjs`). Worth an hour: a suite that is always a little red hides the day it goes really red.
14. Smaller, all in `WORKLIST.md`: the `at` queue drops silently past 2048; a room with no place piles up its input; flake's table offsets are zeroed by the patch guard; `ios.yml` publishes an `.ipa` whose simulator start failed; `isInspectable = true` in the shipped iPhone app.

## The last pass, on the branch as pushed

Build: passes, no class static blocks left in the output. `npm test` and the nine `tools/test-*.mjs`: all pass. `tools/stress.mjs` (four sample rates, five block sizes, 6,630 nonsense messages, a poisoned engine, twenty minutes of a busy session with the heap flat at 1.7 MB, cost): passes. Driven in the built game: `play-dock`, `play9` and `play38` (an emulated phone), `play60` (under the north water), `play40` (sea and boat), `play48` (the five, start to finish), `play32` (the trees), `play33` (the sixth list): all pass. A tour of twelve places: no page errors and an empty engine ledger. `play`, `play7`, `play8`, `play36`, `play62` fail as they do on untouched 0.27 (item 13 above). Frame times at camp and on the moor are the same on the branch as on 0.27, within the noise of the measurement.

## What was not checked

- **By ear: nothing.** Levels, spectra and timings only.
- **A real phone, a real iPhone, the APK, the IPA, the packed Windows program.** The phone results are an emulated phone in desktop Chromium. Whether the iPhone app's `fallow://` scheme gets a worklet or falls to the ScriptProcessor is unknown; the 128-frame fix makes either safe.
- **The island and the north by eye.** My screenshots of the island were taken before its parts had streamed in and show sea and grass; the mainland ones (camp, moor, north shore) look as intended. Their own play tests pass.
- **The save changes against a real failing load, a real full store, a real lock screen.** They were read and built, and the play tests that keep and reload pass; the failure paths themselves were not provoked.
- **Feel:** walking, the mouse, the pad. No driven test can say.

## Models

Nothing that was asked for is missing on disk: all 386 files are there and no labelled box should show. What is still drawn from boxes, cylinders and lofted skins falls into three groups. Briefs marked "exists" are already written in `docs/ASSET-BRIEFS.md` and only need sending; paste its **Shared look** and **Shared delivery** first, then the brief. New ones are written out below in the same form.

### To send (your list)

- [ ] 1. **The handheld recorder** (new, below). In the left hand the whole game; about 22 boxes now.
- [ ] 2. **The four-track** (new, below). Sat at for long stretches; about 33 boxes.
- [ ] 3. **The buildings**, brief 17 (exists): `warehouse`, `manor`, `lab`, `church`, `water_tower`, `greenhouse`, `mast_base`, `substation`, `tunnel_mouth`, `underpass`, `rail_wagon`. The biggest change to the mainland's picture.
- [ ] 4. **The house in the woods**, brief 16 (exists): `woods_house`.
- [ ] 5. **The heron**, brief 8 (exists): `heron`, clips `stand stalk strike lift fly`.
- [ ] 6. **The crow**, brief 9 (exists): `crow`, clips `perch hop peck caw fly`.
- [ ] 7. **Water life**, brief 14 (exists): `jellyfish`, `lanternfish`, `fish`.
- [ ] 8. **Worked things**, brief 18 (exists, these four never came): `patch_tree`, `cairn`, `pen_hurdle`, `pen_gate`.
- [ ] 9. **A birch to be shaken** (new, below).
- [ ] 10. **Landfill things** (new, below): `shopping_trolley`, `mattress_springs`.
- [ ] 11. **The boat shed and the culvert** (new, below).
- [ ] 12. **Island remakes** already listed in `docs/island/models-in.md`: `suburb_plants` (hedge and shrub came as green boulders, and street trees are left out because of it), `tree_buttress_a/b/c`, `hanging_set` (lianas too short), `bird_canopy`, the photocopier, the mannequin.

No model needed, code only (for the main chat): the three feral dogs can use `made_dog`, and the dark walker and the figure in the woods house can use `made_figure`; both files are already in the game.

### New briefs

**`recorder.glb`** · held, seen very close
> A handheld stereo field recorder from about 2010, well used. A matte black plastic body 7 cm wide, 16 cm tall, 2.4 cm thick, corners worn grey, a strip of cloth tape across the back with nothing written on it. At the top, two small condenser microphone capsules in bare metal cages, crossed at ninety degrees. On the front: a small monochrome LCD screen under scratched clear plastic (leave the screen itself a flat dark grey rectangle: the game draws on it); below it a round transport pad of five rubber keys (a centre key and four round it); a red record key with a ring that can light; a small red lamp. On the right edge a ribbed thumb wheel for input level; on the left edge a headphone socket and a slide switch. A wrist-strap eyelet at the bottom. The wrong detail: one microphone cage has a single fine root grown through its mesh. 12,000 triangles.
> Separate named meshes, each with its origin on its own axis: `capsule_L`, `capsule_R`, `gain_wheel`, `key_centre`, `key_up`, `key_down`, `key_left`, `key_right`, `key_rec`, `lamp`, `screen`. Origin of the whole where the left hand grips, low on the back.

**`four_track.glb`** · sat at, seen from 40 cm
> A cassette four-track recorder from the late 1980s, grey-beige plastic gone yellow, 46 cm wide, 30 cm deep, 6 cm tall at the front rising to 9 cm at the back. On the right, a cassette well under a hinged smoked-plastic lid, with a cassette in it. On the left, four identical channel strips, each from the top: a round trim knob, two small tone knobs, a pan knob, a send knob, and a 6 cm fader in a slot. Then two master faders. Along the front right, a row of six chunky piano-style transport keys. Across the back, four small VU meters with needles behind clear windows (leave the meter faces plain cream: the game draws the scales) and one red lamp per channel. A three-digit mechanical tape counter with a reset button. Worn where fingers go; dust in the slots; one knob cap missing, showing the split brass shaft. The wrong detail: the cassette's tape is very slightly too pale, almost skin-coloured. 30,000 triangles.
> Separate named meshes with origins on their axes: `lid` (origin on its hinge), `cassette`, `reel_L`, `reel_R`, `fader_1`…`fader_4`, `fader_master_L`, `fader_master_R`, `trim_1`…`trim_4`, `eq_hi_1`…`eq_hi_4`, `eq_lo_1`…`eq_lo_4`, `pan_1`…`pan_4`, `send_1`…`send_4`, `key_1`…`key_6`, `needle_1`…`needle_4`, `needle_L`, `needle_R` (origin at each needle's pivot), `lamp_1`…`lamp_4`, `counter`. Origin of the whole at the centre of the base.

**`birch_shake.glb`** · five stand together; the player shakes them and the leaves fall as notes
> A young silver birch, 6 m tall, trunk 12 cm through at the base, white bark peeling in papery curls with black lenticels, a slight lean. A light, open crown of thin drooping twigs. Deliver the tree **without leaves** as one mesh `trunk`, and one single birch leaf, 5 cm, yellowing, with a nibbled edge, as a separate mesh `leaf` with its origin at the stalk (the game hangs several hundred copies and lets them fall). The wrong detail: one curl of bark low on the trunk has peeled in a perfect spiral. 15,000 triangles for the trunk, 12 for the leaf.

**`shopping_trolley.glb`** and **`mattress_springs.glb`** · on the landfill, struck and scraped
> `shopping_trolley.glb`: a supermarket wire trolley lying on its side, half sunk in mud, 0.9 × 0.6 × 0.5 m lying. Zinc-plated wire gone dull and rust-spotted, the child seat flap hanging open, one castor missing, a strand of bindweed through the basket. Real wire thickness, modelled, not a texture on a box. 12,000 triangles. One mesh.
> `mattress_springs.glb`: the bare spring unit of a burnt double mattress, 0.9 × 0.7 m of it showing above the ground, 14 cm deep: rows of hourglass coil springs laced together with fine helical wire, a bent border rod, all rusted, a few scraps of scorched ticking still caught. Real coils, modelled. 15,000 triangles. One mesh.

**`boat_shed.glb`** and **`culvert.glb`**
> `boat_shed.glb`: a small tarred-plank boat shed standing on six timber posts at the water's edge, 4.4 × 3.4 m, 2 m to the eaves, a low-pitched corrugated-iron roof as its own mesh `roof`, a wide open front toward the water, a plank floor with gaps, an iron ring in one post, green algae to the tide line. Half the tar has weathered off. 20,000 triangles. Say where the opening is: the long side toward −Z.
> `culvert.glb`: a round concrete drainage culvert under a field track, the pipe 1.75 m inside, 11 m long, open at both ends, with a short concrete headwall and wing walls at each mouth, a trickle stain along the bottom, moss on the upper lip, a rusted grating fallen from one end as a separate mesh `grating`. The pipe is hollow and walked through: model the inside. 15,000 triangles.

Each file goes to `assets/in/<name>/<name>.glb`, and gets a line in `assets/CREDITS.md`. The recorder, the four-track and the buildings are wired by hand; small things that have a mesh are picked up by `src/game/dress.js` by name.

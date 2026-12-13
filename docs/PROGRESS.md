# Progress

The job is not finished while any box below is empty. Do not end a turn while one is. When every box is ticked, go back to the milestone whose checks are weakest and improve it; add what you did under it.

Tick a box only when its check in `docs/PLAN.md` has been run and passed. Under each, write what was built, what was measured, and what was not checked by ear or on what hardware.

- [x] M0. Project, tests, play link, saving
- [x] M1. The picture
- [x] M2. The recorder as an object
- [x] M3. Binaural hearing, worldizing, kept spaces
- [x] M4. The four-track as a machine
- [ ] M4b. Throwing, bound stones, the drawing, the river, the web, the mycelium, tape loops in the open
- [ ] M5. Building instruments by hand
- [ ] M6. More places, beings, materials, sounds, circuits, events
- [ ] M7. Finish

Build machine for all measurements unless said otherwise: Windows 11 laptop, NVIDIA GeForce RTX 4070 Laptop GPU, headless Chromium (Playwright 1.66) through ANGLE/D3D11. Nothing in this file was checked by ear.

## M0. Turn the prototype into a project

Built
- Vite project, three.js 0.187 from npm, `src/` split into 22 ES modules; the engine is still one file that runs as a worklet, on the page, or in node. `npm run dev`, `npm run build`, `npm test`, `npm run test:play`, `npm run shots`, `npm run lint`.
- `tools/play.mjs`: the old play-through ported to Playwright in JS. It drives the built page: gather, build (through the real bag panel), set down, sequence, summon, record, loop, solder, then save, reload and compare.
- The first click-strike: cause found and fixed (see `DECISIONS.md`). It was a stale level readout read after a fixed sleep, not a missing voice.
- GitHub Pages workflow (`.github/workflows/pages.yml`): test, build, publish on every push to `main`. Play link at the top of `README.md`.
- Save and load to IndexedDB, with autosave: bag, instruments, tapes and loops as audio, camp circle, ghosts, drone box, sequencer, weather, hour, what was taken from the world.
- F3 shows the measured frame time.

Measured
- `npm test`: all engine render tests pass (every material × strike, scrape, bow, blow bounded and audible; weather, events, birds, creature, drone box, tape, grains, loops, sequencer, ghosts).
- `npm run test:play`: 47 of 47 checks pass on the GPU, no page errors. This includes the first click-strike ringing, and after reload: the same bag, 8 instruments (7 in the circle, 1 carried), 1 ghost, the drone box, tape 1 at 6.0 s, two loops with their state, length and direction, the hour and the weather.
- Frame time at 1920×1080, uncapped, five sites (camp, warehouse, house, growth, pond): 1.1 to 1.8 ms, about 610 000 triangles, 160 to 515 draw calls.

Not checked
- Nothing was listened to. The tests show that voices start, levels move and stay bounded; they say nothing about how it sounds.
- The picture was compared with 0.1 by reading screenshots at the camp, the warehouse and the growth, by day and at the fire at night. It is close, not identical: lighting is now computed in linear light.
- The Pages deployment itself (whether the repository has Pages switched on) is checked after the first push; see `BLOCKED.md` if it is not.
- `npm run dev` was not driven by the play-through; the play-through runs against `npm run build` output.
- Only this one GPU. No integrated-graphics or mid-range laptop measurement yet.

## M1. The picture

Built
- Scanned CC0 ground (mud, mud with leaves, wet leaves, forest floor, gravel, snow) blended by a splat map and by height; mud paths from the camp to every site; puddles that fill when it rains and dry afterwards, with rain rings; footprints in wet mud and in snow.
- Six scanned skies blended by hour and weather, used both as the sky and as the light; height fog in the low ground; a sun that is dimmed by cloud and fog; sun shafts.
- About 580 trees at medium quality: spruce, dead spruce and broadleaf built limb by limb with scanned bark and baked needle and leaf cards; scanned rocks (420), stumps, logs and root plates; undergrowth of scanned ferns, nettles, sorrel, weeds, shrubs, moss, bark, dead branches and saplings; grass, reeds and brambles grown in code; all of it moved by the wind and whitened by snow.
- Warehouse, house and lab rebuilt in scanned brick, plaster, concrete, slate and corrugated iron, with window frames and broken glass, roofs with holes, rubble, stains, and scanned furniture and junk inside and out. The camp has a scanned fire pit, crate, log, lamp and bucket.
- Rain streaks, splashes, drips from eaves and through roof holes, snow that settles and melts.
- Post chain: ambient occlusion, bloom, sun shafts, depth of field behind panels, a quieter shimmer near the growth (refraction, second image, prismatic edges), the 0.1 grade.
- Quality setting low / medium / high on the title screen. A loading count on the title screen while 104 files load.
- Footsteps on mud, gravel and leaves in the engine, with a test.

Measured
- `npm test`: all pass, including the three new footstep grounds (bounded, audible).
- `npm run test:play`: 47 of 47 on the GPU, no page errors, on the new world.
- Frame time at 1920×1080, uncapped, camp / wood / lab: low 4.2 / 4.4 / 8.0 ms, medium 5.3 / 5.4 / 8.2 ms, high 8.5 / 10.1 / 10.3 ms. Triangles drawn: 10.6, 17.0 and 22.4 million. The lab figure is set by about 2100 draw calls (the scrap heap), not by the GPU.
- Screenshots were taken and read at the camp, warehouse (outside and in), house (outside and in), lab (outside and in), pond, growth, stones, carcass and open wood, in rain, fog, snow, dusk and night, and on a clear day. What was fixed from reading them is in `DECISIONS.md`.
- `public/scan` is 56 MB (limit for the repo: about 400 MB). Every file is in `assets/CREDITS.md`.

Not checked
- Judged against the Unreal references only by my reading of still screenshots; nobody has looked at it in motion. Wind sway, rain, drips and the shimmer were not watched moving.
- Only the RTX 4070 laptop GPU. The 60 fps target on a mid-range laptop GPU is an estimate from these numbers (about 2.5 times slower would still hold 60 at medium), not a measurement.
- Weak points I can see: interiors are flatly lit; puddles reflect only the sky; no separate distant hills; plants cast no shadows; some plants stand tall close to the camp.
- Nothing was listened to.

## M2. The recorder is a thing you hold

Built
- A handheld recorder modelled in code: two crossed capsules, a live screen, a record lamp, an input wheel, a phones wheel, ten keys with printed legends, in a gloved left hand. Hold Q to raise it and it points where you look.
- The engine hears every sound twice: at the ears and at the recorder's capsules (two cardioids at ninety degrees), with nearness, wind on the capsules and handling noise. Input level, hard clipping, peak-hold meters and a clip lamp.
- V sets it down: on a stick pointing at the thing you are looking at, hung by its cord, or on the ground. It keeps recording there while you walk away. It cannot be worked from far off.
- Takes are named files (day and hour), up to 90 s each and 8 minutes in all, stereo. On the recorder itself (T): list, audition, scrub, set in and out and trim, mark, rename by typing, delete. Battery, with charging in the lab.
- Phones (M): hear what the recorder hears. Playback from its small speaker, or in the phones.
- Saving keeps the takes, their names and marks, and where the recorder was left.

Measured
- `npm test`: all pass. New: ahead 15 dB louder than behind; a source on the left 13 dB louder in the left channel; 0.3 m against 6 m, 14 dB; a hot input writes exactly full scale and lights the clip lamp, output stays bounded; wind outdoors 23 dB over indoors; handling noise; phones (38 dB more of a source that is by the recorder and far from the ears); trim, delete, keep and bring back at another sample rate, speaker and phones playback, a speaker a metre off recorded again, a full card stopping the take.
- `npm run test:play`: 79 of 79 on the GPU. It holds Q and checks the aim, turns the wheel, compares the meter aimed at and away from a struck drum (0.207 against 0.134), sets the recorder by the drum and walks 70 m off (meter 0.358 at the recorder, 0.001 at the ears), then looks at it and clicks its real keys: record, mark, stop, menu, rename by typing, in, out, trim (0.75 s), play, phones, delete; and checks the takes and their names survive a reload.
- Frame time at 1920×1080 medium with the recorder in hand: camp 5.1 to 5.5 ms, lab 8.3 ms. On first arriving at the lab the smoothed reading was 80 ms for a moment (first-use stall, about a second); not yet removed.
- Screenshots read: in hand by day and night, raised, close up (home, list, take screens), left on a stick by the drum, hung in the warehouse, on the ground in grass.

Not checked
- Nothing was listened to: the capsule pattern, the clipping, wind and handling noise, the small speaker and the phones are known only as numbers.
- The feel of raising, aiming and pressing keys with a real mouse; only driven clicks.
- Driving objects with the speaker is M3. The four-channel sound-field take is M3 (the engine and the screen already allow for four channels).

## M3. Space: two ears, walls, the sound field, worldizing, kept rooms

Built
- Binaural listening for every sound: time and level between the ears, head shadow on the top, near-field boost, a simple outer-ear cue for height. F2 switches to a loudspeaker mode.
- Walls and doorways for sound, from the building geometry. First reflections from the nearest walls, the ground and the ceiling, recomputed as you move.
- The recorder captures a point of sound with its directions. Four-channel takes; AIM (turn, tilt) and WRITE PAIR on the recorder.
- A found loudspeaker (warehouse floor): carry it, stand it against a thing, play a take through it. The take drives the thing's modes; the recorder beside it records the result. The recorder's own speaker does the same held against a thing.
- Keep a room (clap or snap, then K) or a thing (look at it, K). At the circle: a send on every track, returning through one kept room or thing. All of it is saved.

Measured
- `npm test`: all pass (76 lines of output). New: a source on the right reaches the left ear 0.77 ms later, 3.7 dB down, and duller (brightness 0.101 against 0.152); ahead is centred to the sample; behind is duller than ahead; at 25 cm the near ear is 10 dB up against 3.7 dB at 3 m; above and below differ in spectrum (0.112 against 0.128); loudspeaker mode has no delay.
- One wall: 8.1 dB down and duller; two walls: 15.5 dB; through a doorway: 0.0 dB. Two reflections add 3.7 dB.
- Four channels, source on the right: aimed right −6.5 dB, aimed left silent; as a pair, 15 dB between left and right; turning while it plays: 31 dB between toward and away; kept and brought back at 44.1 kHz.
- A take from a speaker recorded again: plain −24.2 dB (brightness 0.379), through a pipe −19.2 (0.301), in the oil drum −19.0 (0.070), through a log −21.0 (0.186); after the take ends the pipe and the drum ring on (−30 and −22 dB) where the plain speaker is silent. Nothing clipped.
- A clap through a kept hall is 59 dB above the same clap through a kept small room 0.6 s on. A kept sheet of metal rings. The send can be unplugged.
- `npm run test:play`: 95 of 95 on the GPU, three runs in a row. It checks F2; reflections from the geometry (7 in the warehouse, 1 on open ground); the drum from 3.5 m inside against 3.5 m away through the wall (0.40 against 0.19); keeping the warehouse ("answers for 8.1 s, with 7 near surfaces") and a sheet of steel; carrying the loudspeaker, standing it against the drum, playing a take through the drum and recording it again (meter 0.08); a four-channel take, AIM to +030 +015, WRITE PAIR; choosing the kept room at the circle; all of it back after a reload.
- Frame time at 1920×1080 medium: camp 7.1 ms, warehouse 6.0 ms, lab 9.2 ms.
- Screenshots read: the loudspeaker on the floor and against the drum, the AIM screen.

Not checked
- Nothing was listened to. Whether the two-ear model gives a convincing outside-the-head image, whether up and down can be told at all, whether a take through the drum sounds like the drum: all unknown. These are the things most in need of ears in the whole build.
- The reflections are one set for all sounds, and the reverb is that of the listener's place, not the recorder's.
- No seed pods. No per-source reflections. Roofs do not block sound.

## M4. The four-track is a machine

Built
- A cassette four-track on the crate at camp (`src/game/deck.js`). E sits you down: the camera moves in over it, the pointer is free, the fire lights it at night and its meters glow.
- Worked by hand, with the pointer: knobs turn by dragging (Shift for fine, double-click back to the mark, wheel to nudge), long faders slide along their slots, transport keys latch down and pop up with a clunk, slide switches for input (MIC / LINE / BOUNCE) and speed (NORMAL / HALF), a pitch wheel with a centre notch, record-arm buttons with lamps, a three-drum counter with ZERO, SPLICE, EJECT, a phones knob, an aux-return knob, and two paper strips you click: what the sends return through (a kept room or thing from M3) and which of the recorder's takes is on the line.
- Per track: trim, high and low EQ, send, pan, fader. Master fader. Six VU needles with mass and spring, and peak lamps.
- The tape is in the engine: four tracks at half the sample rate, a motor with inertia (the pitch runs up and falls away), wow and flutter, hiss only while the tape moves, saturation, head bump, loss of the top at half speed, a thump on punch-in, loss and added noise with every bounce.
- Punch in and out (REC while playing), bounce (input BOUNCE: armed tracks take the mix of the others), turn the cassette over (everything backwards, tracks change places), splice a loop between the counter's zero and where the tape stands.
- Cassettes are things: a blank C-60 to start with; three more lie in the manor, the laboratory and the warehouse (C-45 with something already on it, C-90, C-30). F takes one; it goes on the tray beside the machine. With the lid up, click the one in the well to turn it over, or one on the tray to change them. Reels turn at tape speed and the packs grow and shrink.
- The recorder's takes go onto tape in real time through the line. Saving keeps every cassette as audio, and the machine's settings.
- The old four-track panel, its loops and all HTML range inputs are gone. What is left at the fire (sequencer, ghosts, grains) uses bars you drag, until M4b takes the sequencer outdoors.

Measured (`npm test`, engine only; levels in dB re full scale)
- 1 kHz laid on track 1 comes back at 1000.7 Hz; at half speed 501.8 Hz; pitch wheel up 1120.2 Hz. Wow and flutter 0.69 % peak to peak over a second. Stopping, the pitch falls 637 -> 163 Hz.
- Hiss on blank moving tape -58.9; stopped, silence.
- Saturation: twelve times the input comes back 5.6 times as loud, third harmonic at -15.6.
- 5 kHz recorded at normal speed -17.2, at half speed -27.2. Head bump: 60 Hz -11.0 against 1 kHz -13.3 for equal input.
- Bounce three to one: 400 Hz -17.4, 3 kHz -20.7, 6.5 kHz -29.3. Two more generations: 6.5 kHz -41.0, noise -58.4 -> -56.4.
- Punch-in thump -24.0 over a floor of -58.8. Flip: left and right change places, counter 2.00 -> 4.00 of a 6 s tape. Splice: the tape goes round between 1.00 and 1.41 s.
- A cassette taken out and put back reads the same (-17.9); written at 48 kHz and played in a machine at 44.1 kHz, 700 Hz stays 700 Hz. The found cassette plays at -18.0. A track sent through a kept hall rings on at -24.3 a second after it stops (floor -58.8). Recording from the air beside the machine works (-19.9).
- Play-through (`npm run test:play`, 121 checks, passed twice running): sits down; every control is on screen; knob drag, double-click, fader travel (73 px at 720p) and the fixed-width readout; a take laid onto track 1 through the line (needle moved); rewind; playback; bounce to track 4; ZERO and SPLICE; speed switch; lid, turning the cassette over; finding a cassette in the manor and changing cassettes; the found one has sound on it; after a reload both cassettes still hold their audio and the settings are back. No page errors.
- Frame, seated, 1920x1080 medium: 5.0 ms median.

Not checked
- Nothing by ear: not the tape sound, the clunks, nor whether the needles read as VU meters do.
- Screenshots were read at day and at night, seated only. The lid, the key travel and the reels were not judged in motion.
- Legends are small at 1280x720; they were read at 1920x1080.
- A take goes to tape through the line at its own speed only; it cannot be slowed or reversed on the way in (it can afterwards, on the tape).
- A cassette's length is per side at normal speed; at half speed it lasts twice as long, as on a real machine. The two sides are the same tape backwards, not separate recordings (decided: see DECISIONS).
- First-click-strike problem from 0.1 was not revisited here.

## For the owner to judge (cannot be ticked by the builder)
After each milestone, add here: the play link, three screenshots, and one line each on what to try. Only the owner can say whether it is what he had in mind.

### M0
- Play link: https://de-pattern.github.io/Fallow/ (only once Pages is switched on for the repository).
- Try: walk, strike something, build an instrument, record a tape, reload the page: everything should come back as you left it. "begin again" on the title screen wipes the save.
- Try: F3 shows the frame time.

### M1
- Screenshots: `docs/shots/m1-camp-rain.jpg`, `docs/shots/m1-pond-rain.jpg`, `docs/shots/m1-camp-dusk.jpg`, `docs/shots/m1-lab.jpg`.
- Try: walk the mud path from the camp to the warehouse in rain and look back at your footprints; stand under the hole in the warehouse roof.
- Try: wait for snow (or a clear dusk) at the pond. Go to the growth and watch the air.
- Try: the picture setting on the title screen, and F3 for the frame time on your machine.

### M2
- Screenshots: `docs/shots/m2-recorder-rec.jpg`, `docs/shots/m2-recorder-file.jpg`, `docs/shots/m2-recorder-hung.jpg`, `docs/shots/m2-recorder-night.jpg`.
- Try: hold Q, point at something and strike it; turn the wheel until CLIP shows. Put the phones on (M) and turn round.
- Try: look at the oil drum, press V, press R, walk away, come back, press T and find the take: trim it, name it.
- Try: record in wind with the recorder raised, then indoors.

### M3
- Screenshots: `docs/shots/m3-loudspeaker.jpg`, `docs/shots/m3-worldize.jpg`, `docs/shots/m3-recorder-aim.jpg`.
- Try, on headphones: stand by the fire and turn slowly; walk round a struck drum; then F2 and compare.
- Try: strike a drum inside the warehouse, then walk out through the door and round behind the wall.
- Try: record a few hits, carry the loudspeaker (F) to a pipe or a drum, C, E, and record it again beside it. Then play that take through something else.
- Try: clap in the warehouse, K; at the circle put a track's send up and choose the warehouse.
- Try: ► on the recorder's home screen for four channels, record while something sounds to one side, then AIM.

### M4
- Screenshots: `docs/shots/m4-fourtrack-night.jpg`, `docs/shots/m4-fourtrack-recording.jpg`, `docs/shots/m4-fourtrack-lid-open.jpg`, `docs/shots/m4-fourtrack-found-cassette.jpg`.
- Try: record a take (R), go to the crate at camp, E. Click the LINE strip until it shows the take, slide INPUT to LINE, arm track 1, REC, PLAY.
- Try: push a trim right up while recording and listen to the tape give. Then the same at HALF speed.
- Try: three tracks down, arm the fourth, INPUT to BOUNCE, record. Do it again onto another track and listen to what each generation loses.
- Try: ZERO, play a second or two, STOP, SPLICE. Then turn the pitch wheel.
- Try: EJECT, click the cassette to turn it over, close, PLAY.
- Try: the cassette on the manor floor.
- Does it feel like a machine under the hand? Are the knobs the right size, the drag the right speed?

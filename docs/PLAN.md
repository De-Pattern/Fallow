# Fallow: the build plan

Read `CLAUDE.md` first. This plan is the whole job. Work through the milestones in order. Do not stop to ask; make the call, write what you decided in `docs/DECISIONS.md`, and keep going. After each milestone: run the checks, commit, push to `main`, tick it off in `docs/PROGRESS.md`, start the next. If something is blocked (a download refused, a tool missing), write it in `docs/BLOCKED.md` with what you tried, do the nearest thing that is not blocked, and continue. Do not finish early: when the list is done, go round again on whichever milestone is weakest by its own checks.

What the owner likes in 0.1 and must survive: the look and feel, the sound, the weather. Everything below adds to those; nothing below replaces the modal engine or the grey, wet, slightly wrong country.

## Rules for the whole build
- Nothing is sampled for instrument or weather sound. All sound stays synthesized in `engine.js`. Scanned assets are for the picture only.
- Picture assets must be CC0 (Poly Haven and ambientCG are CC0). Record every file's source and licence in `assets/CREDITS.md`. No asset without an entry. Keep the repo under about 400 MB; prefer 1K or 2K textures and decimated models.
- No real person's name in the repo. Commits as De-Pattern.
- Every control with a number shows it at fixed width.
- Never claim a thing was checked by ear. Say what was measured and what was not.
- Keep `node tools/test.js` passing; add a test for every new engine feature (bounded, audible, no NaN).
- Look at the picture yourself: take screenshots with Playwright in a headed or GPU-backed Chromium and read them, at several sites and weathers, after every picture change.
- Target: 60 frames a second at 1920x1080 on a mid-range gaming laptop GPU, with a quality setting (low / medium / high) and the measured frame time shown on a debug key.

## M0. Turn the prototype into a project
- Vite project; three.js from npm (current release); `src/` split into ES modules (engine stays one file that also runs in node and as a worklet). `npm run dev`, `npm run build`, `npm test`.
- Port `tools/play.py` to a Playwright test in JS that drives the real page: gather, build, set down, sequence, summon, record, loop, solder. Find and fix why the first click-strike registered no voice in the old headless run.
- GitHub Pages workflow that publishes the build on every push to `main`. Put the play link at the top of `README.md`.
- Save and load: the bag, instruments, tapes (as audio), loops, camp, weather, time, to IndexedDB. Autosave.

## M1. The picture
References from the owner: Unreal Engine scenes with dense dry vegetation along a mud path, a rain-soaked yard with puddles and wet concrete, a sunlit forest path with haze.
- Scanned ground (mud, wet leaves, gravel, forest floor) blended by a splat map with height blending; puddles that reflect; wet darkening and gloss that follow the rain and dry out afterwards; footprints in mud and snow.
- Scanned rocks, logs, stumps, bark; trees with real branch structure and leaf or needle cards; ferns, dry grass, nettles, brambles, reeds; wind in all of it.
- Overcast HDRI skies for image-based light, blended across the day and the weather; sun shafts when the cloud breaks; height fog; distant hills.
- Buildings rebuilt with scanned brick, concrete, plaster, rust, rotten wood, broken glass, debris and decals: the warehouse, the house, the lab. Interiors dressed and lit.
- Post: ambient occlusion, bloom, film grain, slight chromatic aberration, depth of field for held objects, colour grade toward grey-green. The shimmer near the growth stays and gets better: refraction, prismatic fringes, things subtly duplicated.
- Rain that hits surfaces: splashes, drips from edges, streaks on what you hold; snow that settles and is brushed off.
- Animals and beings modelled and animated properly (see M6).
Checks: screenshots at each site in rain, fog, snow, dusk and night, read and judged against the references; frame time measured.

## M2. The recorder is a thing you hold
A handheld digital recorder in the manner of a small Tascam: two capsules in an X-Y pair, a small screen, a record light, a gain wheel, transport keys, a headphone level.
- Visible in the left hand. Raise it (hold a key) and aim it with the view: what it captures depends on where it points and how near (a cardioid-like pickup per capsule, proximity, wind buffeting on the capsules when it blows, handling noise when you move fast).
- Its screen is live: level meters with peak hold, time, file name, battery. Gain is yours to set; too hot and it clips the way a recorder clips.
- Set it down, hang it, or wedge it somewhere and walk away; it keeps recording from where it is. Pick it up later.
- Files, not slots: takes are named and dated by the world's clock, can be auditioned, trimmed, renamed, marked and deleted on the recorder; many more than eight.
- Monitoring: with headphones "on", you hear through the recorder (what it points at) rather than your own ears.
- A small speaker for playback: hold it up to a pipe, a drum, a jug, a room, and it drives that thing (see M3).

## M3. Space: binaural hearing, worldizing, impulse responses
- Listening is binaural: interaural time and level differences, head shadow by frequency, a simple pinna cue for up and down, near-field boost; early reflections from nearby walls and ground computed from the geometry; occlusion through walls and doors. A stereo-speaker mode for people not on headphones.
- The recorder captures a stereo field, and optionally a four-channel sound field take that can be turned and re-aimed later at the studio.
- Worldizing: any tape can be played out of the recorder's speaker or a found loudspeaker into a real place or object and recorded again. Through a pipe it takes the pipe's modes; inside the oil drum, the drum's; in the warehouse, the warehouse. Implement as the played signal driving the object's modal bank and the place's reverb, picked up by the recorder where it sits.
- Impulse responses without samples: clap, snap, or burst a seed pod in a place and "keep the room". The game stores that place's measured response (from its geometry and materials) as a named space. At the studio any track can be sent through any kept space or any kept object.

## M4. The four-track
Replace the panel of sliders with a close-up, skeuomorphic cassette four-track that you operate like hardware.
- You sit down at it: the camera moves in, the machine fills the view, lit by the fire, with real depth, shadows, worn paint, a cassette whose reels turn at tape speed.
- Controls that move like the real thing: long faders, trim and EQ knobs turned by dragging, transport keys that latch down with a clunk and pop up, a pitch wheel, record-arm switches, a tape counter with a reset, VU meters with needle ballistics and peak lamps, a headphone knob. No HTML range inputs anywhere.
- Per track: input trim, high and low EQ, an aux send to a kept space or object (M3), pan, fader. Master: level, tape speed (normal / half), pitch.
- Behaviour of tape, synthesized: hiss, wow and flutter, saturation that rises with level, head bump, high-frequency loss at half speed, generation loss when bouncing, a thump on punch-in. Punch in and out, bounce three tracks to one, flip the cassette to play everything backwards, splice (cut a loop at the counter).
- Cassettes are objects: found in the world, labelled, limited in length, swappable; one may already have something on it.
- The sequencer and the ghosts get the same treatment: the sequencer is the ring of stones itself (stones you turn or light per step, seen from above), not a grid of squares in a panel.
- The handheld's files load onto tracks here; processing happens here.

## M5. Building instruments, really
The owner wants assembling to be meaningful and tactile, and asked for something novel. Do this:

**You build by ear, on a table, with your hands, and the thing sounds the whole time.**
- At camp there is a flat stone, the table. Parts from the bag are laid on it as physical objects you pick up, turn and place.
- Nothing is chosen from a menu. Parts join by acts, each with a continuous quantity you feel and hear while doing it:
  - **Lash**: wind sinew or wire round two parts with a circling motion. Tight lashing passes vibration between them; loose lashing rattles and buzzes.
  - **Stretch**: hook a string and pull. Its pitch rises as you pull; let go where it sounds right; pull too far and it snaps (and the snapped string is a new, shorter part).
  - **Bridge**: slide a bone or stone under a string to stop it; where you put it sets the two lengths either side.
  - **Bore**: turn a spike into a tube; each hole's place along it sets a note, its size the note's strength. You can stop holes with fingers when playing.
  - **Cut and split**: shorten a bar or a tube; a shorter part is a higher part. Offcuts are kept.
  - **Stretch a skin**: pull hide over a rim and peg it; tension round the rim tunes it, uneven tension makes it wrong in interesting ways.
  - **Fill**: water, sand, seeds or pebbles into vessels: tuning, damping, or a rattle.
  - **Hang or stand**: how a part is held changes how long it rings; held at a node it sings, clamped it is dead. Show the nodes as dust on the part when you tap it.
  - **Graft**: tissue from the growth knits two parts together over a day; a grafted joint drifts in tuning with the weather and sometimes answers on its own.
- While you work, rain and your idle taps keep the half-built thing sounding, so every act is judged by ear.
- Under the hood the instrument is a graph: exciters, resonators, bodies, and joints with stiffness and loss. Extend the engine so modal banks are coupled through joints (energy passes both ways, with sympathetic ringing and buzz), and so a part's modes follow its real length, thickness, tension, fill and how it is held.
- Playing is by hand too: where you strike, pluck or bow along a part matters; bow pressure and speed come from the mouse; breath from a held key with pressure from the wheel.
- Gesture recording: an instrument can remember a passage of your hands and repeat it, at a different speed or backwards, alone or stepped by the stone ring.
- Tools are built the same way: mallets (hard, soft), bows, a rasp, a spike, a rosin block from pine resin.

## M6. More world, more beings, more to do, more sounds
Places (each with its own sound, things to find, and a reason to go):
- a flooded underpass, a water tower you can climb into, a church with a broken organ (pipes and bellows to take), a rail yard with rails that carry sound a long way, a greenhouse grown through with glass and vine, a radio mast with guy wires that sing in wind, a quarry, a culvert, a boat shed and reed beds, a landfill, a substation that hums and arcs, a tunnel into the shimmer.
Beings (realistic, with one thing wrong each; none of them comic):
- the deer with the antler that kept growing; hares that stand too long; a heron that is too still; dogs gone feral that keep their distance; cattle fused at the shoulder; moths that gather on anything that hums; fish that surface to sound; crows that drop things on metal to hear them; the starlings that mimic tapes; the tall one that moves when unwatched; figures in the house that are only reflections; the growth, which spreads toward where you make the most sound.
- Each has a voice from the engine (throat models, wings, feet, bills), reacts to sound (some come, some flee, some answer in kind), and can be followed, fed, frightened or recorded. Dead ones, and the growth, can be taken apart for materials; say what each yields.
Materials and sounds: add ice, sheet glass, ceramic tile, wet and dry leaves, gravel, sand, mud, bark, reed, gut, horn, shell, hair, feather quill, bladder, wax, resin, rubber, plastic sheet, cardboard, slate, brick, concrete, lead, copper, brass, cast iron, springs, cable, corrugated sheet, wire fence, bottles of every size, bells. Add exciters: rolling, dragging, pouring, dripping, tearing, crumpling, crushing, shaking, squeaking, bubbling, sizzling, sparking, wind across an edge, and electricity (motors, solenoids, relays, hum pickups).
Circuits: beyond the drone box, contact microphones, a spring reverb from a found spring, a tape-head pickup, a noise source from a reversed transistor, oscillators starved by a dying battery, a solenoid that strikes whatever it is fixed to, a photocell that hears the fire. Soldering is done joint by joint on the bench, by hand, with the parts visible.
Things happening: storms that knock things down, fog that carries sound, a thaw that sets everything dripping in tune, night migrations, the growth spreading, the power coming back in the substation for an hour, a train that never arrives but is heard on the rails.

## M7. Finish
- First minutes teach by doing, with no text walls: the fire, the recorder, one thing to strike, one thing to take.
- Controls remappable; gamepad; quality settings; a photo mode.
- `README.md` with the play link, controls, and what is and is not in it.
- `docs/PROGRESS.md` final: for every milestone, what was built, what was measured, and what was not checked by ear or on what hardware.

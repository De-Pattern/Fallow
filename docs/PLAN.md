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
- Always listening: the recorder keeps a rolling buffer of the last 30 seconds of everything it hears, always. Whenever the player makes or meets a distinct sound (a strike, a scrape, a bowed or blown note, an animal call, a thrown stone landing), it waits until the sound has rung out, then shows a small prompt on its screen offering to save it: one key keeps it as a new file trimmed to that sound with a little room either side; ignoring it lets it go. Kept files are named by what made the sound and when. The prompt never interrupts play or takes the mouse. A setting: always keep, always ask, or never ask.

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
- The sequencer and the looper leave the panel altogether: see M4b. The four-track stays as the machine you mix and bounce on.
- The handheld's files load onto tracks here; processing happens here.

## M4b. Sequencing and looping, outdoors and by hand
The owner is unsure how the sequencer should work and wants it organic, with looping as part of it. He suggested stones laid on a stick-drawn graph in the dirt, stones tossed in the river, stones bouncing off spiderwebs between trees, and an organic circuit that steps through handheld-recorder takes. Build all of these as one family; they share a clock only if the player ties them together.

**Throwing.** Any stone (and most small things) can be picked up, weighed in the hand and thrown: hold to wind up, release to throw, with a real arc. Whatever it hits is excited as a strike whose force, hardness and place come from the stone and the throw: tree trunks, sheet steel, drums, windows, water, the ground, an animal. It bounces and each bounce sounds. Skipping a flat stone on the pond gives a run of notes that get closer together. This is a first-class way to play, not a side effect.

**Binding a take to a stone.** Hold the recorder against a stone and press a take into it: the stone now carries that sound (a mark appears on it, different for each take). A stone can instead be touched to an instrument to carry "play this". Bound stones are what every sequencer below is made of. Size is loudness; wet stones play duller; a cracked stone plays its take broken.

**The drawing.** Scratch lines in bare dirt with a stick. Lay bound stones along the lines. Set a runner going (an ember rolled from the fire, a beetle, a bead of water) and it follows the line; each stone it passes sounds. Distance is time. A closed line is a loop. A fork is a choice, weighted by how deep each branch is scratched. A gap is a rest. Two runners on one drawing give phasing; drawings can be any size, from a hand span to across the camp. Rain slowly washes a drawing out unless you cut it deep or shelter it.

**The river.** A stream with a current that rises with rain. Stones dropped in make eddies; floats (leaves, seed heads, a bottle) carried past an eddy trigger its stone's sound. Where you drop a stone across the width sets when it is reached; the current is the tempo, and it is never quite steady. A weir or a backwater makes a loop.

**The web.** Orb webs between trees, large ones near the growth. Strands are strings under tension with their own pitch. A thrown stone or a falling drop runs down the web plucking strands. Hang bound stones or small bones on strands and the spider, walking its round, sets each off in turn: it is the playhead. Cut and retie strands to change the order; dew and frost retune the whole web overnight.

**The mycelium.** Threads from the growth can be led between buried bound stones. A pulse put in at one end (a tap, a spark from a battery) travels along the threads at a speed set by how wet the ground is, firing each stone it reaches. Junctions split a pulse; two pulses meeting at a node cancel or pass depending on how the node was grafted, so the player can grow gates, dividers and feedback rings: a step sequencer that is grown and "coded" with takes. It keeps running when the player walks away, and it drifts with the weather.

**Loops as tape in the open.** A loop is a physical ring of tape strung round pegs and branches at camp. Its length is its length: move a peg and the loop is longer. Heads are objects you set against it: one record head, one erase head (optional: leave it off and sound builds up and decays), and as many play heads as you like, each a delay of the distance between them. Loops rub, shed and stretch: rain makes them warble, frost slows them, a fire nearby dries them brighter. Cut and splice with a blade; twist the loop once before joining to make a Möbius loop that plays both sides. Any loop can be patched to a four-track channel.

**A looper inside each sequencer.** Every one of the above can also record what the player does to it in real time and repeat it: thrown-stone hits on the web, stones dropped in the river, taps on the drawing. Overdub by doing more; thin out by removing stones.

Checks: engine tests for runner timing against drawn length, for coupled web strands, for pulse travel and gating in the mycelium, and for multi-head tape loops (delay equals head spacing over tape speed, measured); a driven play-through that builds a small one of each.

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

# Second list (asked for on 13 December 2026, after playing the published build)

The same rules hold. The mood must not change: wet, grey, quiet, slightly wrong. Named hardware below is a reference for how a thing should behave and sound; no maker's or product's name appears in the game, and nothing is sampled.

## M8. What got in the way
- The help page is longer than the screen: it scrolls (wheel, drag, arrow keys, Page Up and Down), and says that it does.
- A faster way to walk: running is quicker than it was, and a second press of the run key while moving (or a held stick click) is a long loping stride for crossing the country.
- A real game menu (Esc): continue, save now, load, new game, settings, help. Several save slots, each showing its day, hour, place and how many takes, with the autosave among them. Saves can be written to a file and read back from one.
- Plants that read as flat cards up close (ferns, thistles, tall weeds) get depth: fronds bent along their length and set at angles round a stem, leaves that droop, so that no plant is one plane from any side. Checked by walking the camera right up to each kind.
- Hints never overlap one another (done: the teaching line stands on the prompt).

## M9. A phone or tablet in the browser
- Touch: left thumb walks (a stick that appears where the thumb lands), right thumb looks, a tap on the world strikes what is under the finger, a held finger scrapes or bows.
- A round button in a bottom corner opens the menu: bag, recorder, tools, help, settings, save.
- When you look at something you can act on, its options come up as buttons you can tap, in place of the line of keys. The same buttons can be clicked with a mouse.
- The quality drops to what the device can draw (measured from the first seconds of frames, not guessed from its name), sound starts on the first touch, the page fits any screen and both ways up, and nothing needs a keyboard: every key has a place in the menu or on a button.
- Tested in an emulated phone (touch events, small screen); say plainly that no real phone was used.

## M10. Beings, again
- Animals a little more detailed (eyes, ears, feet, fur or feather breaks in the outline) and each with one very quiet wrongness added on top of what it has: a blink that is too slow, a head that turns a little too far, breath out of step with the flanks, a shadow that lags. Never comic, never obvious at a glance.
- Bird song differs by kind (it already does; keep it and widen it), and an owl: heard at night before it is seen, sits in the open, turns its head all the way, answers a low blown note.
- The dark figures are no longer stick men. They are people-shaped and lifelike in proportion and stance, and wrong in the joints: too long in the forearm, the head carried a little off, standing as someone would who had learned standing from pictures. Shadowy, half there, never fully seen; they are never where you last looked.
- Webs that look like webs: radial and spiral threads that sag, dew on them that catches the light, and a spider with eight legs that walks as one does.
- Skeletons grown into the ground, weeds and trees: ribs with saplings through them, a spine along a root, a skull in the moss. Bones can be taken (each kind is a different bar, tube or vessel) and built into instruments on the table.

## M11. Water you walk into
- Shallows you wade through: the ground under them, the drag on your legs, the sound of wading, ripples from you.
- In them, things that should be far below: jellyfish that pulse and light when sound reaches them, and pale deep-water fish with lanterns and too many teeth, small, in knee-deep fresh water. They can be touched, played to, and recorded; each has a voice.
- Water drumming: striking, cupping and scooping the surface with the hands gives different notes (slap, plunge, scoop), by gesture.
- A small people of the water, not quite human, who drum on it together in interlocking parts (twelve-pulse cycles, parts of different lengths against one another, a bell line, a low part that turns the beat round). They stop when you come too close too fast, take up a pattern you drum to them, and can be recorded.

## M12. More places, and a country that shifts
- A hole in the ground that leads down into a cave: dark, dripping, long echoes, stone that rings, a pool.
- A house in the middle of the woods: overgrown, splintered, wrong; things hung in the trees round it; rooms that do not agree with its outside.
- As days pass the country changes: stretches of it come back different (what grows there, how thick the fog sits, what colour the light is, where water stands, what has fallen), drawn from a seed that moves with the days, so that it stays the same place and never quite the same walk. Always the same mood.

## M13. More ways for things to sound
All of it in the one engine, all of it reachable from things in the world, measured in the tests, and none of it sampled. The owner said of this list: not every idea has to be used, but all of it is to be weighed seriously as the way to deepen what the engine can do. So the test of M13 is depth and range in what is heard, not a tick against each line.
- A complex oscillator of two parts (carrier and modulator) whose controls are remapped as you morph through a set of nodes: wavefolding, frequency shifting, phase modulation through zero, formants, damped cross-modulation and damped feedback, sine and cosine out to the two ears; with a function generator that can run at audio rate (pulsars) and a pattern source (delta-sigma, stepped or smooth).
- A refractory formant oscillator: a burst per excitation that must finish before the next is accepted, so that lengthening it divides the pitch and passes through multiphonics.
- A formant voice: voiced and unvoiced excitation through moving resonances that can be sequenced independently of pitch, and a morphing vowel filter of several poles and zeros.
- A shared resonant chamber: three bandpasses (left, centre, right) into two short dark delays that feed each other through the centre.
- Feedback networks that regulate themselves (the sound's own loudness and brightness steer its controls).
- Percussion from recursive micro-impacts: a striker with modes of its own, rebounds inside a millisecond that are heard as timbre, energy moving between the body's modes from one rebound to the next.
- Spectral work on takes: phase vocoder (stretch, shift, blur, freeze), morphing one take's spectrum into another's, spectral resampling, grains organised into populations that are born, gather and die away.
- Effects in the spirit of the old multi-effect racks: frequency shifter, allpass networks, a plate, a many-tap rhythmic delay with pitch per tap, a resonator.
- The walker's own voice: what he eats (berries, a moth, river water, resin, ash, a bulb of the growth) changes his throat, so that he can sing: a formant oscillator through the vowel filter, played by holding a key and moving the view.

## M14. The patch forest
- One stand of trees where controls were left decades ago and the wood has grown round them: knobs, switches, faders and small lamps stick out of the bark, a little crooked, half swallowed.
- Each kind of tree is a kind of module: function generator, clock, low-pass gate, filter, allpass network, frequency shifter, resonator, plate, tapped delay, logic, a matrix mixer and crossfader, a binary set (signal to bits, bits rotated and combined, bits to signal), a drone voice, the complex oscillator, the chamber.
- You tie rope from one tree to another to patch them (out of one, into another), turn what sticks out of the bark by hand, and the lamps glow with what passes through. The whole stand plays through the air from where each tree stands, so that it can be walked through and recorded.
- Patches are kept with the game.

## M15. Playing by keys (asked for on 13 December 2026, while M11 was being built)
- An instrument mode, opened by a key and by a button on the screen, in which the thing you are looking at (or a built instrument) is played from the computer keyboard: the two upper rows of letters are a chromatic keyboard laid out as on a piano (the row of letters is the white notes, the row above it the black), and Z and X move it down and up an octave.
- Two ways to play in it. Melodic: each key is a pitch, the thing retuned to it. Percussive: the keys are places and hardnesses on the thing rather than pitches, so that fingers rolled along a row, as when drumming on a table, give a roll with each blow a little different.
- A MIDI keyboard, if one is plugged in, plays the same way: note number is pitch, how hard the key is struck is how hard the blow.
- A root note and a mode (major, minor, the pentatonics, and so on) may be chosen, so that the white row walks the scale. Say how it is set.
- What is played this way is heard from where the thing is, and can be recorded like anything else.

## M16. The rill, again
The owner's words: it is clever and good but it is hard to tell what the goal is or what the musical result is, and its end is abrupt. So:
- The stream has a beginning and an end you can read: it rises from a spring among stones and ends at something (a fall over a lip of stones into a small pool, or a dam), not at a cut edge.
- What it is for is plain from looking at it and from the first thing you do: something visibly travels down it, and where it passes a stone, that stone sounds. The round, its length and where you are in it can be seen.
- Better handles: how fast it runs, where it turns back, what a backwater does, all changed by things you do with your hands in the water, each with a result you can hear at once. Decide the controls afresh rather than keep the old ones because they are there, and write down why.

## M17. Hands you can see (asked for on 13 December 2026)
The owner's words: you should see the actions with his hands, doing these actions, as a modern first-person game feels like the player is handling things. For now the hands follow what the keys and the mouse direct; controlling the arms themselves as gesture comes later.
- A right arm and hand (the left holds the recorder), built as the animals are, that are seen to do each thing: reach and strike (with the hand, a stick, a mallet), take a thing and put it away, scrape, draw the bow, bring a thing to the mouth and blow, throw a stone, slap and scoop and plunge on water, turn a knob, tie a rope, set a leaf on the rill, lay a stone. What is held is seen in the hand.
- The hand goes to the thing: its reach ends on what you are looking at, not in the air in front of the camera.
- Mouse movement while a button is held moves the hand (a scrape is your movement), so that later the arms can be driven directly.

## M18. Things as they are (asked for on 13 December 2026)
The owner's words: the materials, the stones, the pots, the strings, the objects, the sand, the fire should not be so simplified; they should look and behave like real life, and handling them should feel real.
- Looks: stones, pots, bottles, bones, wire, sheet and the fire redrawn with real shape and surface (scanned stone and wood where there is any, turned and broken profiles for pots, strings that hang and are seen to vibrate when plucked, sand and ash that take a mark).
- Behaviour: things struck move as struck things do (a hung thing swings, a bottle rocks and can fall and roll, a stone thrown skips and settles, a pot with water in it shows the water move), and what they do is what is heard.
- The fire: flames with body, embers that breathe with the wind, smoke that goes where the wind goes, light that moves on what is near.

# Third list (asked for on 13 December 2026, after playing the second)

The owner's words, in short: it should look like a console game of the last generation; things and animals much more detailed; a real hand on a real arm; sounds more complex, interesting and meaningful; actions that make sense in the hands even when the sound they make does not make sense; our world with a slight bit of magic in it, for very deep sound design and pattern making. Most sounds organic and esoteric.

## M19. The recorder made easy, and quiet feet
- In "play by keys", one key starts and stops recording, with a red mark and a running time on the strip.
- Delete every take at once, and delete every take under ten seconds, each asked once; a setting that lets go of takes under ten seconds by itself.
- Footsteps are heard the whole game: make them quiet, varied and natural, with a setting for how loud.

## M20. Cables, and what runs along them
- He carries patch cables. A cable joins two things that have nothing visible to join them, and unlocks what they can do to each other: a sound sent through a barrel of water, a wire into a dead engine.
- "Control voltage" comes from the world: the wind's strength, a stream's flow, lightning, the fire's heat, how wet it is. A hose laid from the rill and dammed with stones is a gate; a downed telephone line stripped and clipped to an engine makes it turn over slowly as a cycling generator.
- A reel-to-reel machine, found, that plays a take as tape; the tape can be set alight, and what it plays burns with it.
- What a cable does should be plain to the hands and strange to the ears.

## M21. Patterns from what falls and what gathers
- Shake a tree and its leaves come down; where and when each lands is a pattern of notes and triggers that can be caught and kept.
- Deer can be driven into a pen. Crowded, they agitate one another and make rhythm between them; calmer, they slow. Not comic.

## M22. The deer, taken apart
- A lifelike, slightly wrong deer that can be skinned, a bone pulled from it, tendon drawn, and with an aluminium plate as the body, a small mandolin made: each step done with the hands and seen.

## M23. What is in the hand
- Pick up different things and strike with them (what you hold changes the blow), and throw any of them at any other thing; what it hits sounds as that thing struck by this one.

## M24. Four loops that do not agree
- A looper of four tracks, each its own length, that never line up the same way twice; recorded and overdubbed by hand out of doors.

## M25. The picture
- Toward a console game of the last generation: say what that needs, do what can be done in a browser on this machine, and say what cannot.

# The fourth list (handed over on 15 December 2026)

The owner played it and wrote: tap and rub mostly work, scrape sometimes; materials differ, but the same thing sounds identical every time; there is no wood for trees, hardly any glass, and nothing is quite uncanny. The rules stand: nothing sampled, no maker's names, the same quiet, wet, slightly wrong country. This list comes before the rest of M25 because the new models it brings (M32) are most of what M25 was waiting for.

## M26. No two blows alike
Every thing is itself (small fixed departures from its kind in size, tuning, grain and damping, from where and what it is), and every blow on it departs a little again: each mode's pitch by a fraction of a percent (least for metal and glass), its level by a decibel or two, its ring by a few hundredths; where the hand lands, how hard and for how long. Ten blows at one aim differ measurably and stay nearer each other than to another material. A set rendered by `npm run listen`.

## M27. Wood and glass
Trees are playable: a trunk's pitch from its girth, living wood low and short under bark, dead standing wood brighter and longer, hollow trunks drums, rotten wood dull; stumps, fallen logs, branches, posts, planks, doors. Wet weather damps wood. Glass: bottles and jars, panes, a rim that sings when rubbed, bulbs, shards that crunch underfoot, a cracked pane that buzzes, and, rarely, glass that breaks.

## M28. More in the hand
The bare hand has four shapes (fingertip, knuckle, palm, fingernail), each with its own blow and its own way of holding on (scrape, lean, rub, scratch); leaves or a branch in the hand brush. Scraping and scratching follow each material's surface, so the hand's speed and direction set the pitch.

## M29. The edge
Rarely (more at night, in fog, near the growth, and differently each day) a struck thing does one small deniable thing: a mode drifts or settles onto a note, a tail hangs on, an answer comes late or from elsewhere, something rings along that is not its pitch, wood has a moment of bell. All of it is recorded. A seed makes it repeatable for checking.

## M30. Things into patches, patches onto things
Exciter and body as modules of the patch forest; a cable carries any thing's sound into a tree and a tree's output onto any thing; the weather as a module. The owner's own instruments (their engines are public in his repositories) brought in as modules under names of the game's own.

## M31. The tall one, and the two in the glass
Never the same sound twice running; whenever it sounds it is on screen, small, off-centre, far, unblocked, and stays about four seconds, going a beat after it is looked at. The two in the glass stay in the glass, breathe differently each visit, and sometimes stand elsewhere in it. Every sounding is logged for the test, with pictures.

## M32. The made models
The ninety-odd supplied models stand in for code shapes of the same name (not the four-track, which stays), each thing keeping its sound, size and behaviour; the two figures take the supplied rigs; the five scanned models already in the manifest are used.

# The fifth list (asked on 15 December 2026, after playing the fourth)

## M33. Faults put right
The drawn web is not seen over the dew web. The quarry pool is a bowl you walk down into (and the quarry floor is the ground). A flame to the reel's tape stalls nothing, the fire is heard sooner and louder, and the reel says what is threaded on it. A web is played from the keys. Lying down, the bed is seen before it goes dark, and there is one Oliver on waking. The sampler's screen shows where the take is as it sounds.

## M34. The bench: a drawer of parts and two boards
A drawer of ordinary parts at the soldering bench (blue cans, orange discs, yellow blocks, resistors, diodes, transistors, lamps, small chips), which slides out when you are there. Two boards soldered a part at a time, the bench showing where each part goes, what it is for and which legs to flow: the step board (needs a chip found in the heap outside the hut) and the drone board (needs a chip found in the wagon). A finished board stands on the desk.

## M35. What the boards sound like
The step board: a clock of sixteen steps with rows of bits that wander; a thump that falls in pitch, hiss through a band, clicks ringing small filters tuned by a shift register; stutters and short steps; its lamps follow the engine's count. The drone board: six voices of two oscillators and one an octave under, each drifting by itself, folded, through one low-pass that breathes; played from its plates and from the keys. Both sound from the desk and are recorded.

## M36. A phone that can hold it
On low quality (the default on a phone) assets load a few at a time and every model's pictures are made smaller as they land.

# The seventh list (asked on 17 December 2026): foley, bowing, mouths for pipes, the fire

## M37. The foley models
The 27 supplied models (pumpkin, gourd, stalk, ice, icicle, gravel, tray, bow, cane reed, cup mouthpiece, cloth, strap, saw) come in through `made.mjs` as late props.

## M38. A bow that answers
A friction exciter in the engine: the bow's speed, how hard it is pressed and where it touches each change the tone. Light and fast finds the upper modes; balanced is full; slow and heavy creaks. While the right button is held with the bow the view stays and the mouse is the bow arm (sideways the stroke, up and down the pressure, the wheel where it touches). What can be bowed says so. The keys bow when the bow is in hand.

## M39. Reed and lips
A cane reed or a cup fitted to a pipe on the table: the reed's own oscillation (an octave lower, reedy), the lips' (the harmonics of the pipe, chosen by the wheel).

## M40. Foley
A part of the engine for many small sounds at once: gravel underfoot and under the hand, rind that creaks and splits, wet flesh, stalks, ice, cloth, leather. Hold and press, as with the bow. A patch of pumpkins and gourds, a stand of stalks, a gravel heap, a frozen tarn with icicles, the kettle's hot water on the ice, a tray at camp to play it all close to the recorder.

## M41. The fire, the table and the manual
Grains come from the fire, as many takes at once as there are clouds, and the second take is chosen. The table shows how a thing is made, a step at a time. The manual says how the fire, bowing, building and foley work.

# The eighth list (asked on 18 December 2026)

## M43. Breath by what is blown
Blowing depends on the thing: its kind (mouth, pipe, hollow, sheet, wire, spout, horn, reed) and its stuff. Softer and harder, never twice alike, and it runs out.

## M44. The moor models
The made buck in place of the four drawn deer, the made rabbit in place of the six hares, the made washing machine and three sheets of plastic at the landfill.

## M45. The house with the mirror
No gaps in its ceiling or roof.

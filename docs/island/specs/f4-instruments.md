# F4. The consort's five instruments

Branch `island/f4-instruments`, tests `tools/test-consort.mjs` and `tools/play56.mjs`. Read `README.md`
here first, section 6 of `PROPOSAL.md` ("Their five instruments"), `docs/island/DEEP-DESIGN.md`, and
`src/game/lyrist.js` with the engine's `lyreFx` (an instrument in this game with an echo and a plate of its
own, played on the engine's clock: the nearest thing to what you are making). Needs F1 merged.

You cannot hear. Each instrument below is described by what it must **measure** as well as what it should
be like. The owner will listen afterwards and ask for changes; so every number that shapes a sound lives
in one table per instrument at the top of the file, named in plain words, to be turned later.

No maker's, player's or product names anywhere in code, comments or text.

## Build

### `src/consort.js` (no imports; loaded beside `src/deep.js` in the same three ways; found as `globalThis.FallowConsort`)

One class per instrument on the deep engine's voices, and a small send-effects section that belongs to the
consort alone (a delay, a plate, a shimmer): each instrument has **fixed** sends, its own. They are part of
what the instrument is; nothing in the game exposes them.

Messages (through the deep engine's `msg`, as `{ type: 'deep', op: 'consort', ... }`): `note` (`i` 0 to 4,
`p` MIDI pitch or drum row, `v` 0 to 1, `d` seconds, optional `t` on the engine's clock), `off`, `place`
(`i`, position in the world: each is heard from where its player sits, through the engine's `hear`),
`all` (stop everything, tails ring out), `gain` (`i` or master).

1. **Paired skins** (`i` 0): six sounds, the drum track's six rows, from the JUNCTION voices: `low` (the
   large head, open: pitched 70 to 110 Hz, a downward bend of 2 to 5 semitones over 60 ms, 400 ms), `low
   mute` (damped, 90 ms), `high` (the small head: 180 to 260 Hz, 250 ms), `high slap` (a sharp finger
   slap with a metallic after-ring from an FM pair, inharmonic, 300 ms at −18 dB), `rim` (wood on horn: a
   click and a short hollow knock), `brush` (the palm dragged: 120 ms of shaped noise through the head's
   body). Velocity changes brightness and bend depth, not only level. No two hits identical: pitch ±6
   cents, decay ±8%, strike position varied. Send: a short dark room, no delay.
2. **Tacky lyre** (`i` 1): a modal string-and-frame resonator (the engine's own bank, or the deep engine's
   physical model, whichever the design prefers) excited by an exciter with **stick and release**: at
   note-on the pitch starts up to 60 cents flat and creeps up for 30 to 90 ms as the membrane stretches,
   then lets go with a small snap and overshoots sharp by 10 to 25 cents, settling in 80 ms, like a rubber
   band; partials slightly stretched and damped unevenly; at note-off a soft tacky peel (8 ms of filtered
   noise, −30 dB). Range C2 to C6. Send: a **shimmer**: a plate whose tail is fed back an octave up
   (pitch-shifted in the feedback path), long (4 s), at −14 dB, high-cut so it glows and never whistles.
3. **Low bow** (`i` 2): monophonic with glide (a new note while one is held slides to it over 60 to 180 ms
   by interval; no retrigger). The tone is the formant FM voice built as a modern growling bass: a strong
   fundamental (range E0 to E3), two formant operators whose centres sweep slowly and by velocity (roughly
   300 Hz to 2.2 kHz), operator feedback for rasp, a little sub an octave down. **But bowed**: its
   amplitude and brightness follow a bow model (the engine's `fric`: read it): each note swells in over
   40 to 200 ms, has the bow's noise and slight irregular bite, changes of bow direction every 0.6 to
   1.4 s on long notes, slight slow vibrato arriving late. Send: a little of the dark room; no delay.
4. **Long reed** (`i` 3): a reed-and-bore model (the engine's reed exciter, `fric` 18, into a conical bore
   resonator, or the design's physical model), range Bb1 to F5. What must be there: **circular
   breathing** (notes join without gaps: while notes follow within 120 ms the air never stops; a faint
   steady breath noise under everything, with a small dip every 4 to 7 s as cheeks refill), **the keys**
   (each new pitch is preceded by 5 to 15 ms by a soft pad clack, pitched low, −20 dB, panned at the
   instrument: fast runs make a rhythm of them), **overblowing** (at high velocity the note breaks to its
   octave or twelfth for part of its length, sometimes sounding both), and **a voice through the horn**
   (at velocity above 0.8, a sung tone a fifth or an octave below is added, intermodulating: a growl).
   Send: the plate, medium, and a faint long delay.
5. **Table harp** (`i` 4): two layers always sounding together. **Above**: bright struck strings (a small
   felt hammer on thin metal strings: short modal strings, slightly detuned pairs, range C3 to C7), with a
   bank of **sympathetic strings** that ring quietly at every note's octaves and fifths, and a faint
   hammer-and-key noise. **Below**: one monophonic synthetic bass voice that follows the **lowest note
   currently held**, an octave or two under it: a soft square-to-sine tone, slow attack (60 ms), bowed-like
   swell, a little glide (90 ms) between notes, a slow low-pass opening by velocity. It must sound like
   one instrument with a strange depth, not two patches. Balance fixed: bass 8 dB under the strings. Send:
   the plate, short; delay a dotted eighth at the arrangement's tempo (`tempo` message), −20 dB.

### `src/game/consort.js` (the page's side)

- `consort.note(i, p, v, d, t)`, `off`, `place`, `all`, `tempo(bpm)`, `gain`.
- **Playable now, before anything else exists**, by a hidden test hook only (take no keys):
  `fallow.consort.try(i)` makes the game's keyboard (`` ` ``, `keys.js`) play instrument `i` at the walker's place, so the owner can be told one line to type in the
  console to hear each. Another chunk attaches them to the players.
- The second engine that writes files (`engineClass` in `box.js`: read it) must have `FallowConsort` too:
  export `consortRender(notes, bpm, seconds)` returning stereo samples of an arrangement rendered offline,
  with each instrument placed in a fixed arc (`i` 0 centre, 1 half left, 2 half right, 3 left, 4 right).

### `tools/listen.mjs`

Render to `listen/`: each instrument alone playing a short phrase written in the tool (a scale, a held
note, a fast run, a loud and a soft note), each drum row alone and a two-bar pattern, and all five in an
eight-bar piece. Print the usual measurements.

## Checks (`node tools/test-consort.mjs`)

- Every instrument: no note peaks above −3 dBFS alone; all five in the eight-bar piece peak under −1 dBFS and the piece's loudness is within 3 dB of the lyre's at the fire (render that for comparison); silence within 8 s of the last note-off (the shimmer's tail included); no DC; two renders of the same phrase differ slightly (variation) but their levels agree within 1 dB.
- Skins: `low`'s pitch falls by 2 to 5 semitones in the first 60 ms; `high slap` has inharmonic partials (not integer multiples within 3%); six rows give six distinguishable spectra (centroids differ pairwise by more than 15%).
- Lyre: pitch in the first 30 ms is 20 to 60 cents flat, overshoots sharp by 10 to 25 cents before settling within 5 cents; the send's tail has energy an octave above the note 1 s after note-off.
- Low bow: a second note while the first is held gives a continuous pitch track between them (no gap, no second attack); the attack takes 40 ms or more to reach half level; the spectrum has a peak that moves between 300 Hz and 2.2 kHz with velocity; energy below 120 Hz is the largest band on low notes.
- Reed: across a run of eight notes 100 ms apart the level never falls more than 6 dB between notes; a click precedes each pitch change by 5 to 15 ms; at velocity 1 the spectrum has a component a fifth or an octave below the played pitch; at velocity 0.3 it has not.
- Harp: holding C4 and G4, a component is present at C2 or C3; releasing C4 it glides to G1 or G2 within 150 ms; the strings' weight is above 1 kHz and the bass's below 250 Hz; sympathetic energy remains at the octave after the struck string is damped.
- A note sent with `t` starts within one sample of `t`. Twenty notes sent for the same `t` across the five all start on it.
- Cost: all five playing a dense arrangement (40 notes a second) add no more than the design's budget.
- `npm test` and `node tools/test-deep.mjs` still pass.

`play56`: in the built game, `fallow.consort.try(i)` for each `i` and a key press starts a deep voice at
the walker's place, and a take recorded meanwhile is not silent.

## Report as the README says, and add

For each instrument: the table of its numbers; which parts are a faithful use of the owner's sources and
which are your own construction; the `listen` measurements; and the one line to type to hear it. Say that
none of it was heard and that it will need the owner's ears.

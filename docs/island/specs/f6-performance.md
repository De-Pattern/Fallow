# F6. The performance

Branch `island/f6-performance`, test `tools/play58.mjs` and `tools/test-perform.mjs`. Read `README.md` here
first and section 7 of `PROPOSAL.md`. Needs F4 (`src/game/consort.js`: the five instruments), O10
(`src/island/five.js`: the five, their seats, their hands) and O11 (`src/game/arrcore.js`,
`src/game/composer.js`) merged. Read all three, and `src/game/lyrist.js` (a figure whose hands pluck on the
engine's clock where its hands are), `src/game/box.js` (`renderSong`, `saveSong`: a song written to a file
by a second engine) and `src/game/sleep.js` (the files offered at the bedroll).

This chunk joins three finished things. It adds no sounds and no screens.

## Build (`src/game/perform.js`; it may add the lines named below to `composer.js`, `five.js` and `sleep.js`)

1. **Time.** One clock for everything: the engine's (`A` in `src/core/audio.js`: read how the page learns
   the engine's time, and how `seqcore.js`'s users schedule ahead). A scheduler looks 120 ms ahead, asks
   `arrcore.window(arr, t0, t1)` for the notes starting in that span, and sends each to `consort.note`
   with its time on the engine's clock. It never schedules a note twice and never late: if the page stalls
   (a long frame) it skips what is past rather than bunching it.
2. **In the composer** (`composer.js` exports its transport state `S` and its events): on `play` start the
   scheduler from the position shown; advance `S.beat` from the engine's clock each frame (not from frame
   time); `stop` stops and lets tails ring; `loop` wraps; count-in gives a bar of a soft click (the
   skins' `rim`, quiet) first when recording. `audition` events play one note at once. With a track armed
   and recording, the game's keyboard (`keys.js`: read how a thing declares itself playable and receives
   notes; use that, do not read keys) plays the armed instrument live **and** its note-ons and note-offs
   go to `composer.noteOn` / `noteOff` stamped with the engine's beat, less the measured input delay.
   The drum track armed: the keyboard's lowest six keys are the six rows, and what is played is snapped to
   steps. In the composer the five are heard from a fixed arc (as `consortRender` places them), not from
   their seats: you are looking at a screen.
3. **Placing the computer.** When `five.js` emits `seated`, stand the field computer
   (`island.model('field_computer', [0.34, 0.31, 0.28])` on its case) 2.2 m from that fire, clear of the
   seats, the walker's place and the paths, and call `composer.place(pos, facing)`. It follows them if they
   are led to the other fire.
4. **Having them play.** With an arrangement saved and the five `seated`, looking at any of them offers
   `E  have them play`. Then:
   - each lifts its instrument (`play` clip, eased in over 1.5 s), in the order they sit, half a second
     apart; the music starts when the last is ready;
   - `consort.place(i, ...)` puts each instrument's sound at that player's hands, so the walker hears the
     circle from where he stands, and the recorder's two capsules hear it from where it is;
   - **their hands are on their notes.** For each scheduled note, `five.reach(i, left, right)` is driven to
     where that note is played, arriving on the note (so the motion starts ahead: 80 to 160 ms, from the
     look-ahead). Where, per instrument: skins: the hand named by the row to the head it belongs to, the
     heel for `low`, fingers for `slap`, down and back up; lyre: the membrane nearest the pitch (six across
     the range), alternate hands, a pull and release; low bow: the left hand along the neck by pitch, the
     right arm bowing, a change of direction at each new note and through long ones (`bow_stroke` blended);
     reed: fingers to the keys by pitch (eleven keys across the range: press the model's `key_n` part too),
     the cowl swelling on every breath dip; harp: right hand on the keyboard part by pitch (press
     `key_n`), left hand moving over the strings to damp at note-offs. Between notes hands return toward
     rest. A player with no notes for four bars lowers its instrument a little and waits, still.
   - heads incline to the instrument, and once in a while one turns to another for a beat; never to the
     walker;
   - at the end (the arrangement plays **once**, at most three minutes; loop is a composer setting and is
     not used here) the last notes ring out, instruments lower over 2 s, they sit as before. `E  stop
     them` during it ends it the same way within a bar.
   - The fire's own player (`lyrist.js`, the figure of smoke) does not play during a performance: if it is
     standing, it is still. Read how it is told to stop; if there is no way, ask for one in the report and
     leave it.
5. **A file to take away.** In `sleep.js`, beside takes and tapes (read `saveTakes`, `saveTape` and how
   the sampler's song joins them), one more line: `the consort's arrangement`, shown only if one is saved.
   It is rendered by `consort.consortRender` (the second engine, offline, with progress shown as the
   sampler's is), written as a WAV with the game's `wav.js`, and joins the zip. Its length is the
   arrangement's plus the tail, never over 3 min 12 s.
6. Kept with the game: nothing new beyond what the composer and the five keep, except whether a
   performance was under way (it is not resumed: they are seated on loading).

## Checks

`node tools/test-perform.mjs` (the scheduler alone, with a fake clock):
- Every note of a 16-bar arrangement is sent exactly once, in order, each at least 20 ms before its time; with a 400 ms stall injected, notes whose time passed are dropped, none is sent late, and none after is lost.
- Looping 8 bars for 100 rounds sends every note 100 times and the drift between the clock and the beat is under one sample's worth of beats.
- Swing and tempo changes mid-play move later notes only.

`play58` (built game; the five put at the fire through `five.js`'s state, an arrangement written through `arrcore`):
- In the composer, play: deep voices start for the tracks with notes at the notes' times within 2 ms on the engine's clock (read back the engine's log of starts through the test hook); `S.beat` after 10 s is 10 s of beats within 5 ms.
- Recording with a track armed: three notes sent as the keyboard would send them at known engine times land in the track within 10 ms of those times, and are heard as played.
- `E` on a player: all five in `play` within 6 s; a note for player 2 at time T has its hand within 4 cm of the place for that pitch at T (sample positions at the engine's time); the model's `key_n` is down at T for the reed and the harp.
- The sound of player 0 is at least 4 dB louder in the left capsule when the recorder stands to its left than to its right.
- A three-minute arrangement stops by itself within 3 min 12 s; `E stop them` ends within one bar.
- A take recorded during a performance is not silent and appears on a pad of the sampler.
- The bedroll offers the arrangement; the WAV written is the right length, not silent, peaks under 0 dBFS, and matches the composer's playback in third-octave bands within 2 dB.
- The lyrist's strings do not sound during a performance.
- Frame time at the fire during a performance, low and high, against the fire at rest.

## Pictures (`docs/island/shots/f6-performance.jpg`)

The five playing from the walker's seat, from behind the circle, and close on the hands of each of the
five at a note; the computer by the fire with its screen lit at night; the bedroll's list with the new
line. Beside them, for the bar: the lyrist playing in the fire.

# F1. The deep engine

Branch `island/f1-deep`, tests `tools/test-deep.mjs`. Read `README.md` here first, then `CLAUDE.md`'s "Sound
model", then **all of `src/engine.js`** (it is one long file; read it through once, slowly: `Voice`,
`Space`, `hear`, `pose`, the `at` queue, `runFoley`, `fric`, how a message becomes a sound and how a sound
gets its place). Section 4 of `PROPOSAL.md` is what this chunk is for.

This is the chunk where a mistake costs most: every sound in the game runs through `src/engine.js`. So the
new engine lives in **its own file** and touches the old one at three small places only.

**This chunk is done in two stages, with a stop between them.**

## Stage A: read the sources and write the design. Then stop.

The owner's own synthesizers, public on GitHub under the account `De-Pattern`. Clone each (read only, over
https, no credentials) into its own new folder under the scratch folder, never inside the repository:

- `Ravel_FM1`: firmware. The **formant FM voice** (eight operators, voiced and unvoiced, formant
  operators with width and skirt, in the manner of a well-known 1998 formant-shaping FM module) is wanted
  first. The owner adds that its **other voice types** are wanted too, above all the one called **Strike**
  and the physical models, for the island's inanimate things.
- `Kerf-Synth`: a plug-in. A sound is a surface: a wavetable held as a three-dimensional object and carved
  with tools (a scalpel, a blur, pressure). Wanted: how the table is stored, read (the oscillator: position,
  interpolation, band-limiting), and what each tool does to it, exactly.
- `DN2-Rift`: firmware. The **JUNCTION** drum voices; a parameter called TYPE chooses the kind of drum.
- `Silt-Synth`: more voices, to be drawn on only if the others leave a gap.

Write `docs/island/DEEP-DESIGN.md`:

1. For each source: where its sound code is (files, functions), in what language, what each voice type is
   and what its parameters mean and their ranges, with the arithmetic that matters written out (operator
   equations, feedback, the formant operator's window, envelope shapes, the table read, each carving
   tool's kernel, each drum TYPE's signal path). Quote file and line. Say what depends on the hardware
   (fixed point, sample rate, control rate, lookup tables) and how it carries to floating point at the
   game's rate.
2. Which of it is ported and under what message to the game's engine (the list in Stage B is the least),
   and what is left out and why.
3. The cost of each voice per sample, estimated in operations, and how many can run at once inside the
   game's budget (measure what `src/engine.js` uses now for a busy scene in node; the deep engine may add
   at most 35% to that on the desktop and must be able to shed voices on a phone).
4. How each will be tested without ears.
5. Any licence or notice in those repositories that bears on copying code into this one (they are the
   owner's own; say what you found).

Commit it, report, **and stop**. The design is read and answered before Stage B starts.

## Stage B: build it (only when told the design is accepted)

### `src/deep.js`: one class `Deep`, no imports

Like `src/engine.js` it must run in an AudioWorklet, on the page through a ScriptProcessor, and in node. It
is found by the engine as `globalThis.FallowDeep`.

- **Voices** (each a small class inside the file, allocated once, never in the render loop):
  - `fm`: the formant FM voice, a faithful port: eight voiced operators (sine or formant, with width and
    skirt) and eight unvoiced (shaped noise), the source's algorithms and feedback, per-operator envelopes,
    pitch envelope, the formant operators' fixed-frequency behaviour.
  - `strike` and the physical models the design lists: ported as exciters and resonators in their own right.
  - `table`: the carved table. A table is a `Float32Array` of `W` by `H` heights (the design fixes the
    size) owned by the page and sent to the engine whole once (`deep: 'table', id, w, h, data`) and
    thereafter as changed rectangles (`deep: 'tpatch', id, x, y, w, h, data`), applied between blocks
    without a click (crossfade the row being read over 5 ms). Read at a position `(u, v)`: `u` scans the
    row as the waveform at the voice's pitch, `v` picks and blends rows; band-limited as the source does it
    or better (no aliasing audible at the top octave: test it).
  - `drum`: the JUNCTION voices, each TYPE in the source, with the source's parameters.
- **Messages**, all arriving as `{ type: 'deep', op, ... }`: `on` (start a voice: `kind`, `id`, parameters,
  `pos` in the world, `vel`), `set` (change parameters of a running voice, smoothed over 10 ms), `off`
  (release), `kill`, the table messages above, and `at` (the same with a time on the engine's clock, exact
  to the sample, in the manner of the engine's own `at` queue: read it and use the same queue if it can
  carry these, your own if not).
- **Both ways with the old engine**, which is the point of having it:
  - a deep voice as the exciter of an existing modal body: `on` with `into: <key of an existing voice>`
    feeds its signal into that voice's bank and is itself heard only by `dry` (0 to 1);
  - an existing strike exciting a table or a drum: `on` with `from: <key>` takes that voice's exciter signal
    as its input.
- **Place.** Every deep voice has a place in the world and is heard through the engine's own `hear` and
  `pose` (the ears and the recorder's two capsules, the walls, the rooms): do not write a second
  spatialiser. So it is recorded by the handheld recorder and heard through `space.js` like anything else.

### `src/engine.js`: three places, and nothing else

1. In the constructor: `this.deep = globalThis.FallowDeep ? new globalThis.FallowDeep(this) : null`.
2. In the message switch: `case 'deep': if (this.deep) return this.deep.msg(m); break;`.
3. In the render loop, where voices are summed before `hear`: one call that lets `Deep` add its voices'
   signals at their places.

If the engine without `Deep` present does not render bit-for-bit as it does on `main`, the hook is wrong.

### Loading

`src/core/audio.js` starts the engine three ways (worklet, ScriptProcessor, and a second engine in the page
for rendering the sampler's song: `engineClass` in `box.js`). Each must have `Deep` present before the
engine is constructed: in the worklet by adding `deep.js` as a module first. Read how the build copies
`engine.js` (Vite config, `public/` or an import with `?url`) and do the same for `deep.js`. Phones:
`Deep.budget(n)` caps voices; on low quality the page sets it to half.

### The page's side: `src/core/deep.js`

Small helpers for other chunks, which will never post raw messages: `deepOn(kind, id, p)`, `deepSet`,
`deepOff`, `deepAt`, `tableSend(id, w, h, data)`, `tablePatch(id, rect, data)`. Nothing in the game calls
them yet except a hidden test hook (`fallow.deep`).

### `tools/listen.mjs`

Add renders of: three `fm` patches from the source's own presets if it has them (else three the design
describes: a vowel-like pad, a bell, a breathy unvoiced one), each `strike` model on two settings, a `table`
voice on a sine table then the same table with a groove cut across it, and every drum TYPE. Print for each
what `listen` prints for the others.

## Checks (`node tools/test-deep.mjs`; add it to nothing else)

- With `globalThis.FallowDeep` undefined, six of the existing engine tests' renders are bit-identical to `main`'s (store hashes from `main` in the test).
- With it defined and no deep message sent, the same six are bit-identical too.
- `npm test` passes untouched.
- `fm`: a single sine operator at 440 Hz renders a sine within 0.1% of amplitude and 0.01 Hz; a two-operator stack at ratio 1:1, index 2, has sidebands at the levels Bessel functions give within 0.5 dB; a formant operator at 1 kHz on a 110 Hz carrier puts its spectral peak within 30 Hz of 1 kHz and keeps it there when the carrier moves to 220 Hz.
- Where the source can be compiled and run on this machine to write a file (say in the design whether it can), one preset rendered by the source and by `deep.js` agree within 1 dB in third-octave bands; where it cannot, say so plainly and test against the equations.
- `table`: a one-row sine table at 1 kHz is a sine; at 8 kHz on a saw table no partial above half the rate folds back above −60 dB; a `tpatch` during a held note changes the spectrum within 20 ms and the largest sample-to-sample jump during the change is no larger than before it.
- `drum`: every TYPE renders, is silent within 4 s, peaks under 0 dBFS at full velocity, and two hits a second apart differ by more than rounding only where the source says they should.
- `at`: a deep voice scheduled at sample N starts at sample N.
- `into` and `from`: an `fm` voice fed into a steel plate's bank gives a spectrum with the plate's modes present; a strike feeding a `table` voice sounds only while the strike's exciter is non-zero plus the table's own tail.
- Place: a deep voice 10 m to the left is at least 6 dB louder in the left ear; inside a room `space.js` knows, its reflections are present.
- Cost: 16 `fm` voices, 8 `table` voices and 6 drums together render faster than real time in node by the margin the design promised, and the busy scene with them is within the 35%.
- Nothing allocates in the render loop (count allocations over 10 s of rendering with `--trace-gc` or by wrapping the typed-array constructors in the test).

## Report as the README says, and add

Each ported voice with the source file it came from; anything approximated and by how much; what could not
be tested against the original; and that none of it has been heard.

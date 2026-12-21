# The deep engine: the design

Stage A of `specs/f1-deep.md`, 21 December 2026. **No engine code has been written.** This says what is in the
owner's synthesizers, what of it is carried over, under which message, at what cost, and how it will be tested by
people who cannot hear it. Nothing in it has been heard.

Read at these commits (source paths below are inside each repository):

| Source | Commit | What it is |
| --- | --- | --- |
| `Ravel_FM1` | `62626d9` | firmware, C, single-precision float, 44,100 Hz. The sound is in `firmware/app/` |
| `Kerf-Synth` | `02a1bc5` | plug-in. The engine exists twice, "line for line": `ui/*.js` and `Source/Engine/*.h` |
| `DN2-Rift` | `071ec70` | firmware. The drums are signal-processor assembly held bit for bit to a Python model, `src/dnfw/junction/` (here `jn/`) |
| `Silt-Synth` | none | **not readable**: GitHub answers 404 without a login (private, renamed or gone). See 1.6 |

## 0. Four things to settle first

The spec was written before the sources were read. In four places it describes something that is not there.

1. **There is no eight-operator formant voice in `Ravel_FM1`.** "HYBRID FM" is **four** operators whose sum goes through
   three moving formant filters, with noise through two more. No operator is itself a formant; there are no unvoiced
   operators, no width and skirt per operator, no envelope per operator, no pitch envelope.
   *Proposed:* port it as it is, as kind `fm`, and build the eight-and-eight voice as a second kind, `fs`, plainly
   marked **new work, not a port** (2.2).
2. **Kerf does not hold a wavetable that is carved.** Its block is a picture and a modulator: two chosen waves crossed on
   a grid of 28 by 16, with dents that heal in 1.5 s. Its tools are *carve, pull, pinch, smear, twist*. There is no
   scalpel. *Proposed:* the `table` kind is **new work** that uses Kerf's own numbers where it has them (2.4).
3. **The cost check contradicts itself.** 16 `fm`, 8 `table` and 6 drums cost about 26% of real time here; 35% of
   the busy scene is about 17%. Both cannot hold. *Proposed:* those counts are what can be *allocated*; a budget in
   points decides what may *sound* (3.3).
4. **Licences.** `Ravel_FM1` is GPL-3.0-only and `DN2-Rift` AGPL-3.0; the game is closed. The owner may license his own
   code to his own game, but only what is his. Section 5 says which parts look clean.

## 1. What is in the sources

Knobs written `K/127` run 0 to 127. `f` is the note in Hz, `sr` the sample rate; phases are in turns (1 is a cycle).

### 1.1 Shared pieces of Ravel

- **Block.** 128 frames a control step at 44.1 kHz (`RV_SUB`, `rv.h:22`): coefficients once a step.
- **Sine**: 1,024 points, straight-line interpolation (`rv_synth.c:260`). **Noise**: xorshift 13, 17, 5
  (`rv_dsp.h:38`). **Soft clip**: `sat(x) = x(27 + x²)/(27 + 9x²)`, ±1 past ±3 (`rv_dsp.h:18`).
- **Filter** (`rv_dsp.h:55`): `g = tan(π hz/sr)`, `k = 1/Q`, `a1 = 1/(1 + g(g + k))`, `a2 = g a1`, `a3 = g a2`; then
  `v3 = x − s2; v1 = a1 s1 + a2 v3; v2 = s2 + a2 s1 + a3 v3; s1 = 2v1 − s1; s2 = 2v2 − s2`. Band `v1`, low `v2`.
- **Times**: `0.0005 · 2^(13.97 K/127)` s, 0.5 ms to 8 s (`rv_dsp.h:176`). **Cutoff**: `20 · 2^(10 K/127)` Hz.
- **Articulation** (`rv_synth.c:132-218`), the envelope of every voice:
  - onset: from where it is to `1 + 0.6·over`, along `u + c·u(1 − u)`, curve `c` −1 to 1;
  - continuant: down to the sustain along `1 − (1 − u)³`, then follows the knob; `loop` goes back to the onset;
  - termination: `from·(1 − u)³`;
  - `give`: the level is pulled by a spring: `v += (3197(p − s) − 18.08 v)/sr; s += v/sr; out = p + 1.6·give(s − p)`.

  It is itself taken from Silt (`rv_int.h:16`).

### 1.2 The formant voice: HYBRID FM

`rv_synth.c:613-895`; parameters `rv_params.c:112-129`.

**Operators.** Four, worked 4 to 1. For operator `k` with phase `φk`:

    m   = Σ of the later operators that feed it  (+ FB·(o4[n−1] + o4[n−2]) into operator 4)
    ok  = wave(φk + m)·lk²                         if it is heard
    ok  = wave(φk + m)·lk²·menv·vmod·2.5           if it modulates
    φk += f·ratiok/sr      FB = 0.25·K/127      lk = K/127      vmod = 1 − VELMOD·(1 − vel)

`m` is in turns, so an index in radians is `2π·2.5·l²·menv`: index 2 is a level knob of 45.3 with `menv` at 1.

- **Routings** (`:618`): 12, from the chain `1>2>3>4` to four in parallel, and a pair of ring products. Several heard
  together are divided by √count. (The manual calls the feedback operator 1's; the code feeds operator 4.)
- **Ratios** (`:614`): 32: 0.25 to 16, and √2, √3, √5, e, π, 0.7071, 1.01, 2.01.
- **Waves** (`:623`): sine, triangle, saw, square, half, abs, quart, 7-step. All but the sine fold at the top.
- **Through-zero**: operator 1's step is multiplied by `1 + 4·TZ·o2`, and may go negative.
- **Modulators' envelope** (`:801`, `:840`), one for all of them: straight up over MOD ATK, then
  `menv += (MODSUS/128 − menv)/(sr·t)`, with `t` the time of knob `0.8·MODDEC + 10`.

**Body** (`hfm_block`, `:678`; `hfm_run`, `:745`). Eight states (`:641`): OO, AH, EE, BOW, REED, METAL, HOLLOW, NASAL.
Each is three formants (log₂ Hz, log₂ level, log₂ width) and two noise bands. FORM picks one, MORPH slides to the next
and round; **frequencies and widths move in octaves, levels in decibels**. Formant `j` is the band-pass above at `2^Fj`
Hz with `Q = 2^(Fj − Wj)`, its output times `k·2^Lj`, so its peak is its level:

    x  = the operators, averaged in pairs (the filters run at half the rate; cutoffs are doubled to suit)
    vs = Σ3 bp(x)·k·2^Lj                 y = (x(1 − BODY) + vs·agc·BODY)·lvl  + AIR·Σ2 bp(noise)
    agc → √(mean x² / mean vs²), held within 0.25 to 12        out = 0.45(y − 4y³/27), y held to ±1.5

**Sequences** (`:656`): eight, of eight frames; each frame moves the state, sets a level and adds breath. They loop,
play once or go back and forth, glide (`u²(3 − 2u)`) or step, at a division of the tempo or scrubbed by MORPH.

After it (`voice_post`, `:2515`): a filter, the articulation, `2·sat(y/2)`, and a trim of 0.822.
Factory sounds with formants (`rv_presets.c:65-82`): FM VOX, FM BOW, BREATH REED, STEEL TUBE, ORGANISM, FM STUTTER.

### 1.3 Strike

`rv_strike.c`; parameters `rv_params.c:222`. An **exciter** into a **body**, plus an attack layer.

| Exciter | What it gives each sample (`:52-150`); `e` its envelope, `T` TONE 0 to 1 |
| --- | --- |
| click | 1 on the first sample, then `0.3·noise·e`; `e ×= 0.9 − 0.2T` |
| noise | `noise·e`; `e ×= 0.999 − 0.004(1 − T)` |
| metal | six squares at 205.3, 304.4, 369.6, 522.7, 540, 800 Hz times `f/200`, × 0.17; `e ×= 0.9992 − 0.002(1 − T)` |
| fm | `sin(φ + e(1 + 6T)·sin φ₂)·e`, the second at 1.41 `f`; `e ×= 0.9985` |
| dust, rain | impulses at `2 + 400·RATE²` a second, scattered to clockwork by ORDER, seeded so they repeat; rain varies each and adds a tiny tail |
| bow, blow | noise times a slow level (toward 0.4 or 0.5) that follows the gate |
| ext | only what comes in from outside |

| Body | How it rings (`:155-250`) |
| --- | --- |
| ping | one band-pass, `Q = 2 + 300·DECAY²` |
| modal | up to 8 modes: the bar's 1, 2.756, 5.404, 8.933, 13.34, 18.64, 24.81, 31.87, slid from whole numbers by `0.3 + 0.7·INHARM`; weight `\|sin(π(k + 1)(0.1 + 0.4·GEOM))\|·(0.5 + 0.5T)^k·0.12` |
| disc | up to 8: 1, 1.59, 2.14, 2.30, 2.65, 2.92, 3.16, 3.50; GEOM spreads them, INHARM sharpens every other one up to 3% |
| strings | two delay lines leaking into each other, each through a one-pole loss |

A mode is a **turning pair**, not the old engine's two-pole: `re' = r cosθ·re − r sinθ·im + g x; im' = r sinθ·re +
r cosθ·im`, heard at `im`. Its energy cannot grow when its pitch moves, which is why it is kept. `T60 = 0.02 +
6·DECAY²` s, for mode `k` divided by `1 + k(0.3 + 3·DAMP)`. The pitch falls as `f(1 + 1.5·PDROP·p²)`, `p` dying with a
30 ms constant. Then a level hold (0.7, 80 ms), `2·sat(y/2)`, ring modulation at `f·0.25·2^(5K/127)`, the attack layer,
the articulation, × 2. Thirteen factory sounds (`rv_presets.c:246-258`).

### 1.4 The physical models

- **PHYS** (`rv_synth.c:900-1052`): *string* (a plucked delay line: a coloured burst, a comb for where it is plucked, a
  one-pole loss, an allpass for stiffness), *bowed*, *blown*, *membrane* (6 modes: 1, 1.59, 2.14, 2.30, 2.65, 2.92).
  `T60 = 0.05 + 12·DECAY²`; loop gain `2^(−9.97·period/(T60·sr))`.
  - Bowed: two segments meet at the bow. `dv = bow − (from bridge + from nut)`;
    `grip = min(1, (|dv(5 − 3·INHARM) + 0.001| + 0.75)^−4)`; `dv·grip` goes both ways.
  - Blown: half a period of delay; `p = −0.95y − breath`; `reed = clamp(0.7 − 0.3p, ±1)`; in goes `breath + p·reed`.
- **RESIN** (`:1906-2092`), the richest of them: the same two shapes with a life of their own. *Bow*: PRESS, SPEED and
  ROSIN set the grip curve (slope `5.5 − 4.2·press`, offset `0.9 − 0.35·rosin`), SCRAPE puts noise only into the slips,
  HARMON the flageolet, a three-mode body (290, 470, 1,150 Hz) scaled by SIZE. *Horn*: a reed on a bore in two parts,
  GROWL a sung tone in the breath, MULTI a second inharmonic reflection, THROAT, KEYS, AIR. Both have late vibrato, drift
  and QUAKE (wavering pressure, squeals, breakup).
- **TINE** (`:2095-2336`): up to 8 turning modes set off by a half-sine pulse (3 samples to about 4 ms; shorter is
  harder). *Kalimba* (1, 6.27, 17.55, 34.4, strays from RUST, rings that buzz past a reach, a box), *marimba* (1, 3.99,
  9.8, 17.6, 27, a tube, rolls, gourds), *electric piano* (1, 2, 7.1, 17.4, an off-centre pickup).
- **Near, but not physical**: FORMANT (`:1058`, a pulse through three filters, or short decaying sines each cycle),
  PARTICLE (`:1122`, bursts that pull each other into step), HARMONIC (`:2456`; its noise method is used in 2.2).

### 1.5 JUNCTION

`jn/live.py` (the model), `jn/tables.py` (the circuits), `jn/names.py` (the knobs). 48 kHz, blocks of 32, 32-bit float
after every operation. **The network has no oscillator and no envelope**: a hit pours charge in and it rings. `N` nodes
hold `v`; `E` edges join node `a` to node `b`, each carrying a current `j`. Each sample (`live.py:553-600`):

    while n < ilen:   v[k] += inj[k]·sin²(π(n + ½)/ilen)·2/ilen
    each edge in order:
        d = (v[a] − v[b])/√2     m = (v[a] + v[b])/√2     u = j·damp
        d' = c·d − s·u           j = s·d + c·u            v[a] = (m + d')/√2     v[b] = (m − d')/√2
        if tr > 0:  dv = v[a] − v[b];  opens past th(1 + jit·noise), shuts under tl = th·hy
                    while open: q = min(|dv|/2, tr(|dv| − tl)) moves across;  flow += q
    v[k] ×= leak     o = pf·flow + Σ v·pv + Σ j·pj
    h = o − o₋ + 0.99673 h₋     y = gain·sat(sat_k·h)/sat_k     out = 0.9·sat(y/0.9)

`c, s` are the cosine and sine of `rate·(1 + drop·energy/energy₀)/sr` turns, once a block: the pitch falls with the
energy, and no energy is added. A diode edge opens one way only. `damp` and `leak` are `exp(−1/(τ·sr))`.

| TYPE | Nodes, edges | What makes it itself |
| --- | --- | --- |
| KICK | 4, 5 | slow branches (36 to 169 Hz), a large DROP, one weak junction. Exact from hit to hit |
| SNARE | 6, 8 | a low triangle joined to a fast one (2.2 to 5.7 kHz), five noisy junctions. WIRE over 96 adds held noise |
| HAT | 6, 9 | every edge at 3.5 to 15 kHz with a strong noisy junction, run at half rate, **plus** six squares and noise through two high-passes and a band-pass |
| CLAP | 6, 9 | charge dammed behind four one-way junctions of rising threshold. REBD over 64 adds four bursts and a tail |
| CYMBAL | 8, 12 | 1.3 to 15 kHz, very little loss, weak noisy junctions. RING over 96 adds a plucked tine |
| TOM | 6, 7 | like the kick, higher (46 to 208 Hz), a softer blow, two extra nodes for the room. Exact from hit to hit |

The numbers of all six circuits are in `BASE` (`tables.py:5` on) and are copied as they stand.
**Knobs** (32; all read once, at the hit):

- *Page 1*: TYPE; TUNE (semitones either side of 64); PNCH (the charge × `2^(2(q − 30/127))`, its length by the inverse);
  DEC (all times × ⅛ to 8); four of the type's own. *Page 2*: eight electrical ones of its own. *Page 3*: QNTY, POL,
  PULS, SLEW, MORPH, LAYER, MEM (charge kept from the last hit), DIFF.
- Each but the first four is a list of rows, "this array, these places, this rule, this much" (`tables.py:923-1001`). The
  rules, with `q = K/127`, `c = (K − 64)/64` and `A` the amount: `×2^(A·c)`; `×2^(A(q − 1))`; `×2^(A(q − 100/127))`;
  `×(1 + A·q)`; `+ A·q`; hysteresis `0.5 − A·q`. HAT's pages 2 and 3 also reshape its metal (`live.py:323-407`).
- *Page 4*, choices: TOPO (7 wirings), INJ, JUNC, PICK, PITCH, RAIL, QUAL (ECO keeps about two thirds of the edges and
  is the default), BEHV.
- It ends when a block peaks under 0.00025, after 0.1 s at least. A second hit on a ringing KICK, SNARE, CLAP or TOM
  fades the step over 32 samples.

### 1.6 Silt

Not readable. But three pieces of it are in the other sources: Ravel's articulation and PARTICLE, and, whole, **a
port the owner approved by ear** in `DN2-Rift/src/dnfw/silt/` (`model.py`, `live.py`): one voice of matter (FIBER, SILT,
SKIN, FLUID) under ten gestures. If the beings' skin turns out to need more than 2.4 gives, its SKIN is the place to go.

### 1.7 Kerf

- **Waves** (`ui/core.js`): two oscillators, each reading one of three families of 512 shapes. MASK (a sine cut in 16
  parts, flipped, reversed, silenced, with bits cleared) and 8-BIT are tables of 512 by 512; BEND is worked out as it
  goes. Each table row has its mean taken off and its peak set to 1 (`tidy`, `:13`). An index with a fraction fades
  between neighbours; the phase is read by straight line (8-BIT by nearest).
- **Band-limiting: none.** Each sample is two reads at half steps, averaged (`ui/engine.js:48`). Cut edges fold.
- **The block**: `height(x, y) = 0.5(w1[28x] + w2[16y]) − 1.6·dent[x, y]` (`:185`), nearest point. An orbit (circle,
  figure eight, knot, spiral) rides it. Slow, it moves both wave indices (+128 and −96) and the cutoff. From 25 turns a
  second it locks to the note at 0.5 to 8 times (`:40`) and is heard.

What each tool does (`ui/map.js:25-39`): two axes, −1 to 1, and **every one also leaves the same mark**.

| Tool | Sideways | Up and down |
| --- | --- | --- |
| carve | wave A's index ± 96 | wave B's index ± 96 |
| pull | level of B ± 0.3, detune, B an octave down past 0.5 | cutoff ± 3.5 octaves |
| pinch | right: grains, 1.5 to 67 a second. Left: formants up 2 octaves | up: crush. Down: the partials levelled |
| smear | spectrum warped by `2^(0.75u)` | up: each spectral bin held, `×0.985·v^0.35` a frame of 256. Down: bins punched out |
| twist | right: FM at the octave. Left: ring at 2.5 times | the index sweeps ± 160 at the note's start |

The mark (`ui/app.js:155`): `dent += 0.22·exp(−d²)` wherever `d² < 4`, never over 1, with `d² = (Δi² + 2.2Δj²)/rad²` and
`rad` 2 grid cells (pull 3.2, smear 4). It heals as `exp(−t/1.5 s)`. A dent is 1.6 deep to the ear, 0.62 to the eye.
The filter is a four-stage diode ladder. `src/engine.js` already has it, the MASK family and the locked orbit, in `cut`.

### 1.8 What depends on the hardware, and how it carries

| In the source | Here |
| --- | --- |
| 44.1 kHz constants written per sample (`×0.9985`, `+= 0.003·…`) | worked out at start for the real rate: decays `c^(44100/sr)`, followers `1 − (1 − a)^(44100/sr)` |
| Ravel's 128-frame step; JUNCTION's 32 | **32 samples for everything, counted inside the voice**. The old engine cuts blocks at exact times, so a block may be any length; a voice's step and its half-rate pairing must not notice |
| 16-bit delay lines (steps of 1/16000) | 32-bit float. Tails ring on past where the integers stopped them, so they are ended by level, and tiny values are set to nothing |
| lines of 640 (nothing true under 69 Hz) | 2,048: down to 24 Hz |
| Strike's strings at whole-sample lengths (up to 39 cents out near 1 kHz) | read between samples, in tune. A change |
| `exp2`, `sin`, `tan` by short series; one-over by three steps | the language's own (differences near one part in ten million) |
| JUNCTION's 32-bit rounding and its noise | the same integer noise. KICK and TOM should match closely; the noisy types soon part in detail and must be compared by spectrum |

## 2. What is ported, and under what message

### 2.1 How it joins

- **`src/deep.js`**, found as `globalThis.FallowDeep`; it must not register a processor of its own.
- Constructor hook: as the spec has it, as the constructor's last line. Message hook: as the spec has it.
- **Render hook**: `if (this.deep) this.deep.run(n);` in `proc` (`src/engine.js:1103`), **between `runTape(n)` and the
  loop over the voices**. Before the voices, so that `into` arrives in the same block and `from` sees a strike before
  it is spent; after the tape, because a loudspeaker held on a thing uses the same input.
- **Place**: each deep voice owns the small record the engine's `hear` fills and `emit` reads, made at start with its
  two buffers so nothing is allocated later. `pose` cannot know of these voices without a fourth hook, so `run` hears
  a voice again whenever the engine's ear, recorder or walls have been replaced (they are new arrays each time), and
  every 32 blocks. Its key is its `id`, so a contact microphone on a thing hears the deep voices named after that thing.
- **`at`** needs nothing new: `{ type: 'at', t, m: { type: 'deep', op: 'on', … } }` goes through the engine's own queue
  and is exact to the sample. `op: 'at'` just passes it there.
- Deep has its own noise: the old engine's dice are never touched.
- If `deep.js` fails to load, the old engine must still start: a caught error, `deep` null. It loads first in three places
  in `src/core/audio.js`: the worklet, the page fallback, and `engineClass`.

| `op` | Fields | Does |
| --- | --- | --- |
| `on` | `kind, id, pos, vel, hz` (or `note`), `p: {…}`, `rf, pw, g, dur` | starts a voice, or strikes again one of that `id` |
| `set` | `id, hz, g, pos, p` | moves a sounding voice, over 10 ms; choices change at the next note |
| `off`, `kill` | `id` | lets go; or stops in 5 ms |
| `table`, `tpatch` | as the spec | 2.4 |
| `at` | `t` or `dt`, `m` | above |
| `budget` | `n` | 3.3 |
| `ask` | `rid, id` | for the test hook: points in use, voices, levels, or a table back |

Parameters go by the source's knob names in lower case and in its own ranges, so its factory sounds can be typed in as
they stand. Every kind also takes `bend: [semitones, seconds]`, a pitch envelope. That is new.

- **`into: key, d`** feeds an old voice's bank. An untouched thing has no voice, so `d` (the thing's description) lets
  Deep make one, as the engine's taps do. Its level uses the taps' own rule (`src/engine.js:916`), which stops
  runaway. The bank has one input: several feeds are summed, with any loudspeaker already there. `dry` 0 to 1.
- **`from: key`**: the engine does not hand out an exciter's signal, only what rings. For a **strike**, Deep reads the
  strike's own numbers (`se, sd, sl, sc, nz`) at the start of the block and works out the same burst with its own
  noise: same shape, same energy. For a **bow, breath or scrape** that cannot be done without one more line in `bank`.
  Until that is allowed, `tap: 'ring'` takes the thing's sound instead, a block late.

### 2.2 `fm`, a port; and `fs`, new

**`fm`** is 1.2 whole: 12 routings, 32 ratios, 8 waves, the body, the sequences (rate in seconds a frame: the game
has no tempo here), low, band and high filter, the articulation. Left out: the ladder and vowel filters.

**`fs`** is what the spec asked for. Eight voiced operators, as **two of the source's four-operator sets**, each with one
of its routings; each operator an ordinary one or a formant one. With `P` the operator's period and `t` the time since
its last period began:

    formant:  y = sin^(2s)(π t/D)·sin(2π·Fc·t + m)   for t < D, else 0      D = min(2/width, P)

It starts from nothing at each period, so the note stays exactly the note, while `Fc` is in Hz and does not follow it.
*Width* is the band at −6 dB (at skirt 1); *skirt* is `s`, 1 to 3. It cannot be narrower than twice the note: narrower
belongs to `fm`'s filters. Eight unvoiced operators: noise through two one-pole low-passes at half the width, times a
sine at `Fc` (HARMONIC's method, `rv_synth.c:2496`). Each operator has attack, decay, sustain, release; and there is
`bend`.

### 2.3 The bodies

| Kind | Models | From |
| --- | --- | --- |
| `strike` | 9 exciters × 4 bodies | 1.3. `ext` is where `from` goes in |
| `phys` | `string, bowed, blown, membrane` | 1.4 |
| `resin` | `bow, horn` | 1.4. For `f4`'s long reed and low bow |
| `tine` | `kalimba, marimba, epiano` | 1.4. For the crystal's plinks, the harp's hammers |

All can go `into` an old body. New: `strike` with `body: 'none'` gives the bare exciter, to ring the game's own things.

### 2.4 `table`, new

**Size: 256 across by 64 up**, 32-bit floats, −1 to 1. Also taken: 64 or 128 across, 16 or 32 up (the beings' skin is
128 by 64). Row by row, `data[y·w + x]`. Eight tables are held.

**Reading.** `u` across is one cycle at the voice's pitch; `v` up picks two rows and blends them by straight line. Every
256 samples (5 ms), a voice that has moved, been patched or changed pitch does this once:

1. blend the two rows; take off the mean;
2. transform the 256 points; keep harmonics 1 to `min(127, 0.45·sr/f)`; turn back into 1,024 points;
3. fade from the last cycle to this one over the next 256 samples.

It is read by a cubic through four points. This is **better than the source**, which does not limit its band.
*Measured on a throwaway saw table* (the worst thing off a harmonic, against the strongest partial): 98 Hz −83 dB,
1,000 Hz −100, 4,186 Hz −95, 8,000 Hz −92. The spec asks −60. A patch is fully heard within 11 ms (asked: 20), with no
step, and costs nothing until somebody plays those rows.

- **A row's ends must meet**, or it buzzes. The page sees to that: the wall's outer 8% is pinned already; a skin wraps.
- **Level**: times `(0.25/(rms + 0.02))^0.5`, so a shallow place is quieter but not silent.
- **Excited** (`from`): a follower on the strike (1 ms up, `ring` seconds down) is its loudness, and the strike itself
  pushes the phase a little. Held (`gate`): the articulation. `ride` 0 to 1: Kerf's locked orbit, on this table.
- **Depth to pitch** is the page's job: it knows where the hand is, and sends `hz`.

**The tools**, for `wallcore.js` (spec `f2`). `d² = (Δx² + 11.5·Δy²)/r²` in cells, applied where `d² < 4`. The 11.5 is
Kerf's 2.2 carried from a grid of 28 by 16 to one of 256 by 64, so the mark keeps its shape on the block (2.9 on 128 by
64). `amount` is per step of the stroke.

| Tool | Kernel | From |
| --- | --- | --- |
| pressure, in and out | `h ∓= 0.22·amount·exp(−d²)`, `r` 29 cells (pull's 3.2 of 28) | Kerf's mark |
| scalpel | `h −= 0.22·amount·(1 − 2d²)·exp(−d²)`, `d` across the stroke only, `r` 1 to 3 cells: a groove with raised lips that adds up to nothing | **new**: the same mark, sharpened |
| blur | `h += (mean − h)(1 − e^(−dt/0.3))·e^(−d²)`, `mean` of 3 by 3; then `h += (found − h)(1 − e^(−dt/5))·e^(−d²)` | **new**. After 20 s under 2% is left at its centre, as `f2` asks |
| limit | `tanh`, from ±0.8 only, joined smoothly | new |

Kerf's dents heal by themselves; the wall's must not. Its spectral *smear* is left out: here a place is soft because it
is smooth.

### 2.5 `drum`, a port

All six TYPEs, all 32 knobs, HAT's half rate, the ceiling, the fade on a second hit. `type` by name; `hz`, or `note`
about 60. ECO unless asked otherwise.

### 2.6 Left out, and why

- Ravel: the CZ, chip, wave, logic, mono and organ engines (organ is in the game already as `reed`; the others are a
  synthesizer's sounds, not a thing's); PARTICLE and FORMANT (`fm` covers them); the guitar (its amplifier is **not the
  owner's work**: section 5; its string is much the same as `phys` string); PERC, WEFT, the effects and buses. The game
  has its own rooms.
- Kerf: the waves, ladder and orbit already in `cut`; its resonator, delay, plate, crusher, sequencer.
- RIFT: everything but JUNCTION. **Worth knowing about**: FASCIA (`src/dnfw/fascia/model.py`), two exciters into two
  of nine sixteen-mode bodies that pull on each other. The owner called its sounds "all perfect". It would be heavier
  than anything here and was not asked for.

## 3. What it costs

### 3.1 How it was measured

On this machine (a 12th-generation i7 laptop, Node 26, **shared with other work, 96% loaded at one reading**), 48 kHz,
128 a block. Each figure is the best of 12 to 14 short windows, the middle one in brackets, as a share of real time on
one core. The deep figures are **stand-in loops with about the same operations, not ports**: take them as right to a
third. The two measuring scripts were throwaway and are not in the repository.

| The engine now | Headphones | Loudspeakers |
| --- | --- | --- |
| weather alone | 3.3% (4.5) | 2.6% (3.1) |
| 30 struck things ringing | 24.9% (27.7) | 22.0% (23.9) |
| **busy**: weather, fire, water, 30 voices bowed, blown, scraped, rained on and struck, both boards, two pipes, a web, gravel | **49.7% (53.0)** | 54.1% (57.3) |

35% of the busy scene is **17.4%** of real time.

### 3.2 A voice

Operations are adds, multiplies and table reads a sample, counted roughly. Putting any sound in its place costs another
0.17% (`emit`, headphones) and up to 0.03% (`hear`): that is in "placed".

| Voice | Operations | Alone | Placed | Points |
| --- | --- | --- | --- | --- |
| `fm` | 130 | 0.53% (0.85) | 0.73% | 7 |
| `fs`, all 16 operators | 330 | 1.24% (1.67) | 1.44% | 14 |
| `strike`, 8 modes | 85 | 0.18% (0.43) | 0.38% | 4 |
| `phys`, `resin`, `tine` (a bowed string measured) | 60 to 95 | 0.19% (0.22) | 0.39% | 4 |
| `table`, moving | 60, and two transforms every 256 | 0.88% (1.06) | 1.08% | 11 |
| `drum`, SNARE and its like, ECO | 210 | 0.59% (0.68) | 0.79% | 8 |
| `drum`, CYMBAL, ECO / all edges | 270 / 380 | 0.73% / 0.96% | 0.93% / 1.16% | 9 / 12 |

### 3.3 What may sound at once

- The spec's 16 `fm`, 8 `table`, 6 drums come to **about 26%**: near four times faster than real time, but half as much
  again as the cap allows. So the test becomes two: those alone under 40% of real time; and the busy scene with a
  **full budget** within 35%.
- **Budget: 170 points on the desktop, 85 on low.** A point is a tenth of a percent here. A full one, for instance: 8
  `fm`, 4 `table`, 4 drums, 4 bodies (about 15%). Points and not a count, because voices differ nearly fourfold.
- Allocated at start and never after: 16 `fm` or `fs`, 8 `table`, 8 `drum`, 12 bodies.
- **Shedding**: over budget, a new voice takes the place of the quietest let-go one, then of the quietest held one, which
  fades in 5 ms. A voice feeding `into` is judged by what it feeds. The new sound is never the one refused.
- **No phone was measured.** 85 is half, as the spec says, and a guess.

## 4. How each is tested without ears

In `tools/test-deep.mjs`. First the two that protect the game: six old renders bit-identical to `main`'s with no Deep, and
with Deep silent. The spec's other checks stand, except where this says otherwise.

| What | Test |
| --- | --- |
| `fm` | one sine; Bessel sidebands at index 2 (level 45.3, modulators' envelope held at 1) within 0.5 dB; each state's three formants, driven by noise, within 3% in frequency and 1 dB; the sequences' frames on time |
| `fs` | **the spec's test cannot pass as worded**: every partial is a multiple of the note, so at 220 Hz none is within 30 Hz of 1,000. Test the *envelope*: a parabola, in dB, through the strongest partial and its neighbours. Worked out from the equation it peaks at 1,000.3 Hz for a note of 110 and 998.6 for 220 |
| `strike`, `phys`, `resin`, `tine` | modes where the ratios put them (0.2%); T60 within 10%; pitch within 3 cents, 30 Hz to 2 kHz; the bow and the reed settle on the note, and stay bounded at both ends of every knob |
| `table` | as the spec, with −75 dB in place of −60 |
| `drum` | once the charge is in, the network's energy never rises; the peak never passes 0.9; at the defaults **KICK and TOM twice alike to the last bit, the other four not** (their junctions draw noise) |
| `drum`, length | "silent within 4 s" is probably not true of CYMBAL: by its losses alone it takes 9.5 s to fall 60 dB, less what its junctions eat. Ask 4 s of the other five, 10 of it |
| blocks | the same voice, its blocks cut at random places, renders the same: this is where the half-rate parts would break |
| `at`, `into`, `from`, place, no allocation | as the spec |

### Can the originals be run here to compare?

**It looks so, for all three that could be read**, on this Windows machine with what is already on it. This was judged by
parsing only: **nothing of theirs was built or run.**

| Source | How | Seen so far |
| --- | --- | --- |
| Ravel | gcc 13.1 is here. A small driver of ours round `rv_params.c`, `rv_synth.c` and `rv_strike.c`, writing a file | the driver and those files pass `gcc -fsyntax-only`, nothing missing. Linking not tried |
| Kerf | its engine is JavaScript and its own checks run it in node | its three files pass `node --check`; the C++ parses too, with `-std=gnu++17` |
| JUNCTION | `live.py` with numpy, which the Python 3.13 here has. Slow, so a second or two a render | read, not started |

So the spec's comparison is on: one factory sound of each ported kind, each at the source's own rate, within 1 dB in
third-octave bands; KICK and TOM also sample by sample over the first 50 ms. It means **building and running the
owner's code** in the scratch folder, which this stage was told not to do, so it needs a yes (question 5). The test keeps
the band levels, not audio.

## 5. Licences

Plainly, and not as a lawyer. The game has no licence file, calls itself `UNLICENSED`, and goes to a store.

- **`Ravel_FM1`: GPL-3.0-only.** `THIRD_PARTY.md` lists what is others': the hardware layer, loader, USB, build tools, the
  CZ engine (BSD, after an emulator). It lists nothing else in `rv_synth.c`, and nothing in `rv_strike.c`, `rv_dsp.h` or
  `rv_math.h`. Two cautions: the bowed and blown models say in comments that they follow **STK**'s, a free toolkit whose
  terms should be read and credited; and the guitar's amplifier follows another GPL project (`rv_engine.c:1881`),
  which `THIRD_PARTY.md` does not mention, so it is **not taken**.
- **`DN2-Rift`: AGPL-3.0-or-later**, and itself a fork. `THIRD-PARTY.md` names nothing in `junction/`, and the notes there
  have it as RIFT's own (v0.43). It uses a few small functions from `organ/` and `fascia/`, which say they are Ravel's or
  RIFT's. The public history carries only the owner's account, so it cannot show who wrote what came from the fork.
- **`Kerf-Synth`: no licence at all**, so all rights stay with its owner. (Two font licences, irrelevant here.)
- A closed game may take code from a GPL project only if whoever holds the rights allows it. **The owner should say so
  once, in writing, for the parts named here**, and that they are his. A line at the top of `src/deep.js` can record it.
- Kinds and knobs carry no maker's name in the game.

## 6. Questions this leaves open

For the architect:

1. **`fs`**: build the eight-and-eight voice as well as the port, or the port alone and see? *Proposed: both, `fm` first.*
2. **`table`**: is a new voice with Kerf's numbers what is wanted, given that Kerf has no such table? *Proposed: yes.*
3. **The checks reworded**: cost (3.3), the formant's peak and the cymbal's length (4). Agreed?
4. **A fourth line in `src/engine.js`**, in `bank`, to hand out the exciter's signal, so that a *bow or breath* can drive
   a table or a drum? It would be held bit for bit like the rest. *Proposed: not now.*

For the owner:

5. May his three repositories' code be **built and run** in the scratch folder, to make reference sounds?
6. **Licence**: does he permit the parts named in section 5 in the closed game, and are they wholly his?
7. **`Silt-Synth`** cannot be read. Open it, or leave it? *Proposed: leave it; RIFT has a port of it.*
8. By the formant FM voice, did he mean HYBRID FM as it is in Ravel, or is there an eight-operator one elsewhere?
   (Main branches were read, and Ravel's `software` and `perc-wip` searched. `DN2-Rift` listed a branch called `fmplus`
   on the day of writing; an hour later it was gone, unread.)
9. Is **FASCIA** wanted for the island's things, later?

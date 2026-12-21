# The deep engine: the design

Written as Stage A of `specs/f1-deep.md` on 21 December 2026, accepted the same day with the decisions below, and
brought up to date when Stage B was built (`src/deep.js`). It says what is in the owner's synthesizers, what of it is
carried over, under which message, at what cost, and how it is tested by people who cannot hear it. **Nothing in it has
been heard.**

Read at these commits (source paths below are inside each repository):

| Source | Commit | What it is |
| --- | --- | --- |
| `Ravel_FM1` | `62626d9` | firmware, C, single-precision float, 44,100 Hz. The sound is in `firmware/app/` |
| `Kerf-Synth` | `02a1bc5` | plug-in. The engine exists twice, "line for line": `ui/*.js` and `Source/Engine/*.h` |
| `DN2-Rift` | `071ec70` | firmware. The drums are signal-processor assembly held bit for bit to a Python model, `src/dnfw/junction/` (here `jn/`) |
| `Silt-Synth` | none | not readable without a login, and left alone (1.6) |

## 0. What was decided

By the owner:

1. **All four repositories are wholly his own work and he permits their code in Fallow, whatever licence file each
   carries.**
2. His sources may be built and run in the scratch folder to make reference sounds. Nothing of theirs enters the
   repository but ported arithmetic.
3. The formant voice he meant is the four-operator one in `Ravel_FM1`. It is ported as `fm`. There is no eight-and-eight
   voice.
4. Kerf as it is on GitHub is what he wants: **a material you press dents into, on a grid, where the place on the grid
   moves between four points of timbre, so that pressing and place both alter the sound.** It is ported as the `table`
   voice, with its 28 by 16 grid and its four points. How long a dent takes to heal can be set: 1.5 s as in the source,
   or 0 and it stays. The carved table of 256 by 64 and the scalpel, which stood here before, are gone.
5. `Silt-Synth` is left. FASCIA: not now.

By the architect:

6. A budget in points (170 on the desktop, 85 on low) takes the place of the spec's cost check (3.3).
7. The formant and the cymbal checks are as worded in section 4.
8. Three hooks in `src/engine.js` and no fourth. With and without the deep engine the old one renders bit for bit the same.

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
- **Render hook**: `if (this.deep) this.deep.run(n);` in `proc` (`src/engine.js:1104`), **between `runTape(n)` and the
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
| `table`, `tpatch`, `press` | 2.4 | the pressed block |
| `at` | `t` or `dt`, `m` | above |
| `budget` | `n` | 3.3 |
| `ask` | `rid, id` | for the test hook: points in use, voices, levels, or a table back |

Parameters go by the source's knob names in lower case and in its own ranges, so its factory sounds can be typed in as
they stand. Every kind but `drum` (whose pitch falls with its charge: `drop`, `sag`) also takes `bend: [semitones, seconds]`,
a pitch envelope. That is new.

- **`into: key, d`** feeds an old voice's bank. An untouched thing has no voice, so `d` (the thing's description) lets
  Deep make one, as the engine's taps do. Its level uses the taps' own rule (`src/engine.js:916`), which stops
  runaway. The bank has one input: several feeds are summed, with any loudspeaker already there. `dry` 0 to 1.
- **`from: key`**: the engine does not hand out an exciter's signal, only what rings. For a **strike**, Deep reads the
  strike's own numbers (`se, sd, sl, sc, nz`) at the start of the block and works out the same burst with its own
  noise: same shape, same energy. For a **bow, breath or scrape** that would need a fourth line in the old engine, and there
  is to be none: `tap: 'ring'` takes the thing's own sound instead, a block late.

### 2.2 `fm`

1.2 whole: 12 routings, 32 ratios, 8 waves, the body, the sequences (`frate` is seconds a frame, as the game has no tempo
here; 0 lets `morph` scrub), the source's ladder, low, band and high filters and its low-pass gate, the filter's envelope,
the articulation. Left out: the vowel, digital, MS and SEM filters.

### 2.3 The bodies

| Kind | Models | From |
| --- | --- | --- |
| `strike` | 9 exciters × 4 bodies | 1.3. `ext` is where `from` goes in |
| `phys` | `string, bowed, blown, membrane` | 1.4 |
| `resin` | `bow, horn` | 1.4. For `f4`'s long reed and low bow |
| `tine` | `kalimba, marimba, epiano` | 1.4. For the crystal's plinks, the harp's hammers |

All can go `into` an old body. New: `strike` with `body: 'none'` gives the bare exciter, to ring the game's own things.
A tine's and a horn's middle knobs go by the model's own names (`rust`, `buzz`, `stick`, `bark`; `reed`, `bore`, `growl`).

### 2.4 `table`: the pressed block

**1.7's voice, whole**: the eight forms, the three families of wave, the five tools, the dials (strike, bore, drift), the
diode ladder and its drive, the crush, and the spectral part that smear and pinched-down need. Left out, as effects the
game has its own of: the resonator, the delay, the cuts, the plate; and the sequencer.

A **block** is kept by name, apart from any voice, and up to sixteen of them:

- **28 by 16 marks**, 0 (whole) to 1 (pressed right through), row by row, `data[y·28 + x]`; `y` runs away from whoever
  stands before it, so up the screen;
- **where each of the five tools stands**, two numbers from −1 to 1;
- **`heal`**, seconds for a mark to fall to a third: 1.5, or 0 and it stays.

**The four points of timbre are the four ends of the tool in hand** (1.7's table: smear, for instance, goes from partials
pulled down to partials pulled up one way, and from holes to blur the other). The middle of the block is none of them, the
rim is as far as it goes, and every place between is a blend. The other tools stay where they were left, and all five
are heard at once.

**A press does both things, as in the source.** At `x, y` (0 to 1) it puts the tool there, and it leaves 1.7's round mark:
`+0.22·amt·exp(−d²)`, `d² = (Δi² + 2.2Δj²)/rad²`. The marks are heard by the orbit that rides the block: `driftr` is how much,
and from `driftx` 0.65 up it turns in step with the note and is part of the tone. **With `driftr` at 0 marks
are silent**, and only place is heard; the source's own setting is 0.35.

Messages: `table` (`id`, `data`, `tools`, `heal`, `del`), `tpatch` (`x, y, w, h, data`: marks only) and, new, `press`
(`id, x, y, tool, amt`; `amt` 0 moves the tool and leaves no mark). A voice of kind `table` plays the block of its own `id`,
or of `tab`, so that several voices can play one block.

- **Struck** (`from`): the blow is the loudness, opens the filter, nudges the phase, and dies over `ringing` seconds. New.
- **Folding** is the source's: two reads a sample and their mean, no limit to the band. At 8 kHz the worst thing under the
  note is 28 dB below it. Kept, because it is the voice; it matters little at the pitches the wall and the lustres use.
- Smeared or pinched down it is heard 21 ms late, as in the source.

### 2.5 `drum`, a port

All six TYPEs, all 32 knobs, HAT's half rate, the ceiling, the fade on a second hit. `type` by name; `hz`, or `note`
about 60. ECO unless asked otherwise. `from` pours the blow in as charge.

### 2.6 Left out, and why

- Ravel: the CZ, chip, wave, logic, mono and organ engines (organ is in the game already as `reed`; the others are a
  synthesizer's sounds, not a thing's); PARTICLE and FORMANT (`fm` covers them); the guitar (its amplifier is **not the
  owner's work**: section 5; its string is much the same as `phys` string); PERC, WEFT, the effects and buses. The game
  has its own rooms.
- Kerf: its effects and its sequencer.
- RIFT: everything but JUNCTION. **Worth knowing about**: FASCIA (`src/dnfw/fascia/model.py`), two exciters into two
  of nine sixteen-mode bodies that pull on each other. It would be heavier than anything here. Not
  now (the owner).

## 3. What it costs

### 3.1 How it was measured, before it was built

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

### 3.2 A voice, as built

Measured with six of each sounding, headphones, placed; best of nine windows, the middle one in brackets, on the same
shared machine, which was slower that hour than when 3.1 was measured (an empty engine 1.3 to 1.4%).

| Voice | Of real time | Points |
| --- | --- | --- |
| `fm` | 1.1% (1.2 to 1.8) | 9 |
| `strike` | 0.6 to 0.7% | 5 |
| `phys` | 0.5 to 0.6% | 5 |
| `resin` | 0.6 to 0.8% | 6 |
| `tine` | 1.0 to 1.3% | 9 |
| `table`; smeared, pinched down or thinned; orbit in step | 1.1%; 2.9%; 1.9% | 10; 26; 15 |
| `drum`; `cymbal` | 0.8 to 1.2%; 1.6 to 2.1% | 8 to 10; 14 to 16 |

About a third more than 3.1's stand-ins said, and the smeared block and the cymbal more than that.

### 3.3 What may sound at once

- **170 points on the desktop, 85 on low** (`deepBudget`; the page sets it from the quality). A point is about a tenth of a
  percent of real time.
- **Shedding**: over budget, a new voice takes the place of the quietest let-go one, then of the quietest held one, which
  fades in 5 ms. A voice feeding `into` is judged by what it feeds. **The new sound is never the one refused.**
- Made at the start, and nothing made after: 16 `fm`, 8 `table`, 8 `drum`, 12 `strike`, 12 `tine`, 8 `phys`, 8 `resin`.
- *Measured by turns, busy scene of 3.1 with and without the deep engine filled to 142 points* (6 `fm`, 3 blocks, 4 drums, 4
  `resin`): it adds 17% of real time to an empty engine, and 29 to 33% to what the busy scene costs.
- 16 `fm`, 8 blocks and 6 drums all at once, which the budget would not allow: 29% of real time at best.
- Rendering makes no arrays. It does make short-lived numbers, as the old engine does: twelve `fm` make about 2.2 MB a
  second for the sweeper, twelve bowed things in the old engine 3.7.
- **No phone was measured.** 85 is half, and a guess.

## 4. How each is tested without ears

`node tools/test-deep.mjs [part]` (`V=1` prints every number). First the two that protect the game: six renders of the old
engine, from what it did on `main`, bit for bit, with no deep engine there and with one that is never spoken to.

| What | Test |
| --- | --- |
| each port | **82 of the sources' own sounds, rendered by the sources' own code** and kept as levels in thirds of an octave (`tools/deep-ref.json`; no sound is kept). Every band within 30 dB of the loudest is within 1 dB. Five are allowed more: below |
| `fm` | one operator at 440 Hz within 0.01 Hz and 0.1% of its strength; two at 1:1, index 2, within 0.5 dB of Bessel |
| `fm`, the formant | **as reworded**: with the body in, each partial's gain follows the state's own curve within 1 dB for every partial within 24 dB of its top, at a note of 110 Hz and again at 220, so the formants stay where they are when the note moves; and that curve is highest within 30 Hz of the state's first formant. (*No partial need lie within 30 Hz of it: partials are multiples of the note.*) |
| `strike`, `phys`, `resin`, `tine` | a disc's modes within 0.2% of its ratios, T60 within 10%; tuning at five notes from 60 to 880 Hz; 216 voices with their knobs thrown anywhere, finite and bounded |
| `table` | the page's marks and the engine's the same; healing; each tool's four ends and middle all unalike; a press heard within 20 ms and without a click |
| `drum` | once the charge is in, the network never gains any; never over 0.9; **`kick` and `tom` twice are the same blow twice, the other four never** |
| `drum`, length | **as reworded**: `kick`, `snare`, `hat`, `clap` and `tom` are under −60 dBFS within 4 s of a full blow, `cymbal` within 10 |
| joined | each voice the same however its blocks are cut; begun on its sample; fed into a sheet of metal, and struck by glass; left and right; a room's reflections; on the recorder; never over budget; ending by itself |

### Beside the sources

Built with gcc 13.1 (Ravel), run in node (Kerf) and in Python with numpy (JUNCTION), in the scratch folder. The noise of each
was begun from the same number as the port's (`seed`), so that even noisy sounds can be laid side by side. Ravel's `fm`, `strike`
and `phys` were built with its control step at 32 samples (`-DRV_SUB=32`, a setting of its own), which is the step here.

- Kerf: the same to the last bits, but for what it draws by chance (grains, the flutter of the stretched formants).
- JUNCTION: worst band 0.1 dB at the defaults of all six; KICK, SNARE, CLAP, CYMBAL and TOM within 0.001 sample by
  sample over the first 50 ms.
- Ravel: nearly all within 0.1 dB. The worst held to 1 dB is 0.75.

Allowed more, and why: `tine-roll` (3 dB: when each stroke of a roll falls is chance), pinched to the right (5: grains) and to
the left (2: flutter), `strike-strings` (1.5: read between samples and so in tune, where the source is up to 39 cents out),
`fm-growl` (1.5: strong feedback, which parts in the last digits).

## 5. Licences

The owner holds all four and permits them here (0). `Ravel_FM1`'s guitar amplifier follows someone else's project
(`rv_engine.c:1881`) and its CZ engine an emulator; neither is used. Its bowed string and reeds follow the well-known
published waveguide models, as its comments say. Kinds and knobs carry no maker's name in the game.

## 6. What the wall, the lustres and the instruments must change

The specs `f2-wall.md`, `f3-beings.md` and `f4-instruments.md` were written for a carved table. What follows is what they
should say now. The helpers are in `src/core/deep.js`; other chunks write no message of their own.

### 6.1 What the page sends, and what the engine keeps

| The page sends | The engine keeps |
| --- | --- |
| `tableSend(id, { heal: 0, data, tools })` once, when the thing is first near or a kept game is loaded | the 448 marks, the five tools' places, the healing |
| `tablePress(id, x, y, tool, amt)` as the hand moves, at most 30 a second | the same press, on its own copy |
| `tablePatch(id, rect, data)` when the page changes marks some other way (6.3) | those marks |
| `deepOn('table', id, …)`, `deepSet(id, { hz, g, pos })`, `deepOff(id)` | the voice |

The page keeps its own copy for drawing with `dentPress` and `dentHeal`, which do the engine's sums exactly; `deepAsk(id)`
gives the engine's back to compare.

### 6.2 The wall (`f2`)

- **`wallcore.js`**: 28 by 16 marks from 0 to 1, and five places, in place of 256 by 64 heights from −1 to 1. Its tools are
  `dentPress`, `dentPlace` and what is below; there is no scalpel, no raised lip, no swelling out, no `tanh`, no energy floor
  (a whole block sounds). `seed()` becomes a form, five resting places for the tools, and no marks.
  A kept wall is 448 bytes and ten numbers.
- **The mesh** can still be fine. It should be the marks read smoothly between their 28 by 16 points, over the wall's own bulge.
- **Tools.** Five, by their names: `carve pull pinch smear twist`, and the hand. In place of finding three and choosing with
  1 to 4: three models stand for three of the five, or the models change (the architect's to say). Suggested: **scalpel →
  `carve`, press → `pull`, blur → `smear`**, `pinch` and `twist` not offered; the option line then reads `1 hand  2 carve  3 pull
  4 smear  wheel how hard  Esc leave`. The wheel is `amt`, since the size of a mark is the tool's. The right button and `flip()`
  have nothing to do.
- **Playing.** Where the tool stands is the timbre: near an edge it is that end of the tool, in the middle none. `u` as the
  place in the waveform and `v` as the row are gone. The hand alone moves no tool: it plays the wall as it was left, `g` from how fast
  it moves. The pitch can still fall with the mark under the hand (`hz`, up to an octave). Give the voice `driftr` 0.6 or more
  and `driftx` 0.75 or more, or the marks are not heard.
- **Struck**: `from` the engine's strike, `form: 'enamel'`, `ringing` 1. **Bowed**: hold the voice, `striker` 0.9.
- **What stays**: `heal: 0`, so marks stay until they are smoothed. Smoothing (for "the wall cannot be ruined"): the page eases
  its own marks toward 0 round the hand and sends the rectangle with `tablePatch`. That is not in the source.
- **What is seen is what is heard**: deep marks dark; edges between marked and whole bright; the wall milky as `smear` is up,
  grained as `pinch` is right. Read these from the tools' places, not from the marks.
- **Checks to reword**: the stroke's reach (within twice the tool's radius: 2 cells, 3.2 for `pull`, 4 for `smear`); "more energy
  above 2 kHz on a cut groove than on a blurred place" becomes "the four ends of the tool give four spectra".

### 6.3 The lustres (`f3`)

- 28 by 16 marks a body, not 128 by 64, with `heal: 0`. The first kind are the nearest thing in the game to what the owner
  asked for: pressing and place, both heard.
- **An impression travels**: the page moves its own marks along the body and thins them, then sends the whole block with
  `tablePatch`, once a second. The engine must not heal them as well.
- `tablePress` with the hand's place round (`x`) and along (`y`) the body. Suggested tools, so that the four are four materials:
  arch `pull`, column `smear`, basin `carve`, lattice `twist`.
- The base pitches stand. `form: 'vellum'` or `'plaster'`, `fcut` under 900, for weight under 1.5 kHz. The `fm` voice beside it, quiet,
  as the spec has it: a table is not fed through an `fm`.
- The slap: `from` the strike on `skin`, as the spec has it.
- `smear` costs 26 points a voice. Four lustres sounding at once with it would pass the low budget.

### 6.4 The instruments (`f4`)

- **Skins**: the drums as the spec has them. The after-ring of `high slap`: an `fm` with `algo: 6` (one operator bending another), a root ratio, `dec` short.
- **Tacky lyre**: `tine` (`kalimba`, `bend` for the creep) or `strike` with `body: 'strings'`, or the old engine's bank; the snap and
  peel are the chunk's own.
- **Low bow**: there are no "formant operators". Use `fm`: `form` and `morph` are the moving centres (set `morph` slowly, and by
  velocity), `feedbk` the rasp, a second `fm` an octave down the sub; `slide` for notes that run into each other without a new attack.
  Or `resin` `bow` alone, which is bowed by nature and far nearer the thing described.
- **Long reed**: `resin` `horn`. `growl` is the voice through the horn, `multi` the breaking note, `keys` the pads, `air` the breath, `slide`
  the joined notes.
- **Table harp**: above, `tine` or `strike` strings; below, `fm` with one operator, or `phys` `bowed`.
- **What it may cost**: 170 points for everything sounding, the consort included; 85 on low. Five players with two voices
  each are 60 to 90.

## 7. How the port differs from its sources

- Strike's two strings are read between samples, so they are in tune; the source's are up to 39 cents out.
- Voices are worked out in 64-bit numbers with 32-bit delay lines, where the source has 32 and 16. Tails go on past where the
  source's stop, and are ended by level instead.
- Ravel's filters and pitch move every 0.7 ms, not every 2.9. The wanderers of `resin` and `tine` keep the source's pace.
- With its formants in, `fm` comes out one sample late: they run on pairs of samples.
- The filter follows the pitch that sounds. The source follows the key, before a sound's own transposition.
- Kerf's voice, crush and spectral part are per voice here; there, one crush and one spectrum for all of them.
- New, and not in any source: `bend` (not on drums), `slide`, `seed`, `heal` as a setting, `press` as a message, `from` for a table or a drum,
  `body: 'none'`.

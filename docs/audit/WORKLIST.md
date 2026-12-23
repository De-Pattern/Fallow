# Audit worklist (working notes; the handoff is `HANDOFF.md` beside this)

State: [ ] open, [x] fixed on the audit branch, [n] noted only (for the main chat or the owner).

## Engine (src/engine.js)
- [x] E1 No recovery from a number that is not a number; a throwing block silences a worklet for good; a throwing message leaves `ask` hanging. Guard: `heal`, `safe`, `msg` try, `ill` in viz. tools/stress.mjs.
- [x] E2 Buffers fixed at 128 frames: foley `x` (876), `lf.in/out` (415), sampler `bx.in/bm/be/br` (417), `pF` (419), `v.ob` (520, 526), patch taps `buf` (928, 929, 934), deep.js 386 `v.ob[k & 127]`, cold.js 214 `this.in`. ScriptProcessor fallback is 1024 (core/audio.js:25): first footstep = NaN for good (measured by the auditor).
- [x] E3 `env` message assigns anything (`wind: undefined` = NaN for good). `pose` ear/mic unchecked. `tune`: negative size, short `modes.t`. deck `seek` with no v.
- [x] E4 Take trimmed or replaced while playing: read past the end before the bounds check (912-917); reverse shots (1023).
- [x] partly (one frame every other block, the end spread out; still on the audio thread) E5 Spectral jobs inside the audio callback: two `specStep` per block, 3 to 7 ms mean against 2.67 ms; allocation unbounded (8x stretch of 90 s = 276 MB); ignores card room.
- [ ] E6 Big copies on the audio thread: `dump` (every save, up to 138 MB), `boxRec` push per block + 173 MB join, `fileAim`, `ghostTape`.
- [ ] E7 Garbage per block/sample: 722 closure per drone voice per sample; 819, 753 array literals; 932-936 filter/spread per block with a forest; 1116 two filters; 1138; viz() 31 times a second with toFixed/filter/map.
- [ ] E8 Voice stealing cuts dead (494-495, shots 1013, birds 613, pipes 748, tapePlay off, damp).
- [ ] E9 Not the same at 44.1 and 48 kHz: per-sample constants (709, 714, 628, 657, 581, 599, 678, 870, 543, 481, patch lpg/voice/exc...). ER ring 8191 samples, colour-4 echo 16000.
- [ ] E10 Sequencer `tick` and `ev` land on block edges (2.7 ms at 128; 21 ms at 1024). `at` is exact.
- [x] the memory; flake offsets still zeroed E11 Patch guard (348) does not clear memory outside `m.s` (body q.y1/y2, flake, reed, shift, delay buffers of allp/plate/taps/chamber); zeroes flake's table offsets s[35..37]. `add` and cable gain unchecked.
- [n] E12 Subnormals in patch body (189), reso (130), micro (174): no flush. Main reverb no flush when weather is exactly 0.
- [n] U.log is trimmed already; sj capped at 4 E13 `U.log` (514) grows for ever; `sj` uncapped; `atq` drops silently past 2048.
- [ ] E14 `fric` 535 division by a zero mode gain; web coupling unclamped (1039-1044); strike with vel undefined leaks a voice.

## Platforms and keeping (agent report, read not run)
- [x] P1 save.js:54 a failed/skipped load deletes every take within 20 s (load throws, or version differs, or a save before the restore's first viz).
- [x] P2 save.js:25 no `t.onabort`: a quota failure hangs the save for ever, silently (`busy` stuck). importGame/loadSlot delete before they write. No `navigator.storage.persist()`. `ask` has no timeout.
- [x] P3 vite target es2022: class static blocks need Safari 16.4; the iPhone app says iOS 15. No message when the module or WebGL2 fails.
- [x] P4 input.js:41 blur does not clear held keys, G.rmb, G.blowing, G.drag.
- [x] P5 touch.js:52 option buttons rebuilt under a held finger: release never comes (blow, RMB).
- [x] P6 main.js frame: one throwing update stops the picture for good, silently.
- [x] P7 No webglcontextlost/restored.
- [x] P8 AudioContext never resumed in a mobile browser after a lock or a call; no onprocessorerror.
- [x] reload after a crash, kept on close, bad address answered; the port and the blocklist left P9 Electron: no render-process-gone; backgroundThrottling false = no save on hide, none on close; port taken = another origin = empty store; decodeURIComponent unguarded.
- [x] the count has a window (not compiled); the cutout left P10 Android: `fell` never reset (quits on third renderer reclaim); cutout without viewport-fit=cover.
- [x] P11 pad.js: held buttons not released on disconnect; any 10-button device taken.
- [n] Low: ios.yml continue-on-error publishes an ipa that failed to start; isInspectable true in the shipped build; file input off-document on iPhone unverified.

## Baseline (measured)
- Build passes; `npm test` and the nine node test files pass; lint: 4 errors (`FL` not defined), 107 warnings.
- stress cost on this desktop at 48 kHz: idle 1.8%, storm 3.4%, 40 ringing things 18.9%, 12 bowed + 12 blown in a storm 12.4% of real time. A phone is several times slower: not measured on one.

## Second and third engines (src/deep.js, src/cold.js, src/core/audio.js)
- [x] D1 cold.js 214, 226 buffers of 128 never grown: any cold voice at 1024 frames = NaN for good. Covered by E2's cut into 128s.
- [x] D2 audio.js: no `statechange`, no resume on a later touch, no `navigator.audioSession.type = 'playback'` (mobile Safari mute with the silent switch), no `onprocessorerror`. Resume comes after three awaited loads.
- [x] D3 A throw in `process` (deep.js:93 `fseq: 9`, 210 `modea: 4`, 364 `model: 3`) kills sound: covered by E1 `safe`. [ ] clamp choice knobs anyway.
- [ ] D4 deep.js:356 eq with a missing number, 335 Room.set NaN time/fb: after the voice guard. Healed by E1 now; sanitise.
- [n] D5 FM not band-limited: dp = f*ratio/sr with no Nyquist check; naive saw/square. Measured inharmonic energy: default patch -56 dB at 440 Hz, -22 dB at 6.2 kHz; saw carrier -23 dB at 440 Hz, -14.5 dB at 1760 Hz. Sound change: for the owner's ear.
- [x] D6 cold has no voice cap and no budget (400 static voices accepted). 8 voices at 48 kHz: hum 24%, hole 16%, spine 14%, rods 13%, vox 10% of a core (node, desktop).
- [ ] D7 Garbage: idle engine about 6 MB a second of sound (120 collections in 23 s); cold.js:91 array literals per sample (+1.2 MB/s); Drum.start, Crust.set, Table.build.
- [ ] D8 deep.js:402 a room with no place piles up its input (62.9 after 20 s, then a full-scale burst).
- [n] D9 Rates: deep budget priced at 48 kHz; strings floor sr/2044; unscaled one-poles; hat band-pass unstable below 21 kHz.
- [n] D10 FS1R: deep's fm is 4 sine-table operators, 12 routings, one shared modulator envelope, then a 3-band morphing formant FILTER (8 states) and noise through two band-passes. No voiced/unvoiced operator pairs, no per-operator formant frequency/width/skirt. DEEP-DESIGN.md:25: "There is no eight-and-eight voice."

## Found by the ledger in the running game
- [x] G1 **Both docks and the mall's steps and entrance: zones with no size, damp or wet.** main.js sent undefined; the hall went NaN; 0.27 is silent from the first step onto a dock until reloaded (measured on the untouched build: level 1e-54 on the dock, 1e-99 back at camp). `d45c130`, `tools/play-dock.mjs`.
## Speed
- [x] S1 runEnv deoptimised every block at the bubble loop (7,400 times in 20 s). S2 thirty voices in nine shapes. Idle 6-9% -> 2.5-3.5%; the heavy scene 87% -> 59%.
- [n] S3 The undergrowth: 19 M triangles a frame round the walker, at sea too; 11-14 M on low (`tools/audit-tris.mjs`).

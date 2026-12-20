# Where the work stands: paused 20 December 2026, to be picked up on Saturday 26 December

Version 0.18 is what is live everywhere (web, Windows, Android, Gumroad). Version 0.19 is written but **not committed, not pushed, not released**: it exists only as uncommitted changes in the working folder on the owner's machine (`Documents/Fallow`). This note is the only part of it in the repository. Delete this file when 0.19 is out.

To pick up: say "continue". Start at **What is left, in order** below.

## What was asked

1. The watch's square print pokes out past the corners of its face.
2. Add the watch (`5`) and its keys to the `H` list, and anything else missing there.
3. Make it clearer what to press to save a place and to go to coordinates.
4. The car under a sheet looks like a glitch: it disappears into a rock.
5. A shrill, almost tonal ringing in the footsteps.
6. Crows: less often, more varied, a little quieter.
7. What a "round" means at the stones (answered in chat; now also in the `H` list and manual).
8. The fawn pen keeps a section open after the gate is shut.
9. The fawns' constant grunting must stop; "blow on it" at a fawn must read something else ("brush").
10. Questions answered in chat only: how to hold things from the bag, how to pour on the ice, how to make and use the bow.
11. Rebuild web, Windows and Android and replace the Gumroad files.
12. An iPhone app file (`.ipa`) the owner can install on his own phone with Sideloadly, with the same icon as the Windows program.
13. On the iPhone, the sampler, the receiver and the tree faces must have readable knob labels and knobs that turn under a finger.

## Done in the working folder (uncommitted), and how each was checked

| What | Where | Checked how |
|---|---|---|
| Gravel step: a low thump and dull crunch instead of sixty bright grains | `src/engine.js` (`fol1`, the `step` event) | Measured with `node tools/listen.mjs "steps-(gravel\|earth)"`: weight 400 to 1,000 Hz (was 4,900 to 6,600), peak -27.3 dB (was -25.3; earth is -28.5). **Not heard.** |
| Foley leaves and ice underfoot darkened; the ice's falling note on 1 step in 20, not 1 in 6 | `src/engine.js` | Not measured, not heard |
| Crows: one shared gap of 26 to 70 s between calls; each call varied in size, pitch, fall or rise, roughness, count and spacing; gain 0.50 to 0.68 (was 0.90) | `src/game/fauna.js` (`caw`, `CAW`) | Read only. Not heard, not run long enough to count calls |
| Fawns: grunt removed; stamps rarer (one per 3 to 7 s each at most) and about a third as loud; a stamp no longer counts as a touch | `src/game/third.js` (`stamp`, the `d.t` countdown) | Read only. Not heard |
| "blow on it" reads "brush its coat" for animals | `src/game/breath.js` (`BEAST`, `kindOf`) | Read only. Not seen in the game |
| Pen: the missing rail between post 0 and post 1 added; shut gate turned to meet post 13; where deer may pass moved to match | `src/game/third.js` | Seen in stills from outside and inside. Deer not driven through the gate since |
| Landfill car moved from (cx-6.5, cz-6) to (cx-13, cz-1.5), clear of the mound | `src/world/places.js` | Seen in stills from three sides |
| Watch: print cut to an octagon; "SAVE · GO"; glass and option line reworded; watch held higher (`UP[1]` 0.016) so the option line clears it; touch buttons renamed "save here", "go there", "numbers" | `src/game/watch.js`, `src/main.js` | Seen in stills at 1280x720. `play37` passes |
| Cairns take a thing down at most nine times a second | `src/game/third.js` (`CAIRN.last`) | Read only |
| `H` list: watch in full, what a round is, fire, kettle and tarn, long bench, bow, organ, candle, compass, power | `index.html` | Read against the manual. Not looked at on screen |
| Phone captions for the sampler (34) and tree faces (knobs with values, rings), and a readout of the knob being turned | new `src/game/caps.js`; `box.js`, `forest.js` | `play38` passes both ways up; seen in stills |
| Receiver knobs turned backwards with the phone on its end: fixed | `src/game/radio.js` (`up`) | Found and confirmed by `play38` |
| Receiver gets "tune down", "tune up", "record" buttons on a phone; buttons and messages moved to the bottom edge in a close view | `src/game/touch.js`, `index.html` | `play38`; seen in stills |
| New test | `tools/play38.mjs`, added to `test:play` | Passes: 34 checks |
| Version raised to 0.19.0, row in `VERSIONS.md`, section in `PROGRESS.md`, manual and `CLAUDE.md` updated | `package.json`, `app/package.json`, `package-lock.json`, docs | The `PROGRESS.md` boxes for 0.19 are ticked for the code, **but its "Checks" line is not written yet** |

## The iPhone app: written, never compiled, never run

New, untracked: `ios/Main.swift`, `ios/Info.plist`, `ios/build.sh`, `ios/sim.sh`, `.github/workflows/ios.yml`, `docs/IOS.md`, `tools/ios-icon.mjs`. Changed for it: `src/core/native.js` (files handed to the app in pieces), `src/core/quality.js` (`window.FallowIOS` counts as a phone).

- Design: one Swift file, a `WKWebView` answering every file from the app bundle under `fallow://app/`, no Xcode project (compiled with `swiftc` on a GitHub Mac), unsigned `.ipa` for Sideloadly to sign. A test mode (`-fallowTest`) walks in by itself and writes how things stand to a log, which `ios/sim.sh` reads on a simulator and pushes to a branch `ios-shots`.
- Decided: the file goes on a pre-release called `ios-build`, not on the numbered releases and not on Gumroad, because it is for the owner's own phone. The workflow runs for a tag `ios-v<number>` or a push to the branch `ios-try`.
- **`ios/icon-1024.png` does not exist yet.** Run `node tools/ios-icon.mjs` (needs a build) before the first push, or `ios/build.sh` fails.
- Not known until it runs: whether `swiftc` accepts the file as written; whether `actool` makes the icon catalogue (loose icon files are the fallback); whether a page on a custom scheme counts as a secure address in the web view (if not, sound falls back to the ScriptProcessor path, which `audio.js` already has); whether modules, `fetch` and kept games work on that address; whether the simulator on GitHub's Macs draws WebGL at all. Expect several rounds.
- It cannot be tried on a real iPhone from here. Only the owner can do that.

## Tests: where they stood when stopped

Run one at a time against the 0.19 build:

- Engine tests (`npm test`): pass.
- `play38` (new): passes.
- `play37` (watch): passes.
- `play36` (the one in the grass): passes.
- **`play9` (the older phone test): TimeoutError, not diagnosed.** This may well be caused by the 0.19 changes to `touch.js` or `index.html` (the `low` class on `#tacts`, the `paneled` class on the body, buttons shown in close views). Run `node tools/play9.mjs` on its own and read the whole output first.
- `play7`: one failure, the F4 photo-mode check. That check is timed and failed the same way once on 0.18 before passing on a second run, so it is probably the machine, but it was **not rerun**.
- `play35` was running when stopped. `play34`, `play33`, `play32` did not start. The rest were not run.
- The packed Windows program and the Android app have not been built or tested for 0.19.

## What is left, in order

1. `node tools/play9.mjs` alone; fix whatever times out.
2. Rerun `play7`; run `play35`, `play34`, `play33`, `play32`.
3. Write the "Checks for 0.19" line in `docs/PROGRESS.md`.
4. `node tools/ios-icon.mjs` to make `ios/icon-1024.png`; look at it.
5. Commit everything as De-Pattern, push `main`, tag `v0.19`, push the tag.
6. `npm run pack`, then `node tools/app.mjs`.
7. Follow the Android build and its emulator test; sign with the key in `Documents/Fallow-android-key`; commit and push `android/signed/0.19.bin`.
8. Put the new Windows zip and Android APK on Gumroad in place of the old ones; check the sizes against the GitHub release.
9. Push the branch `ios-try`; read the branch `ios-shots` (log and pictures); fix and repeat until it builds and the simulator run passes. Then give the owner the link to the `ios-build` pre-release and `docs/IOS.md`.
10. Delete this file.

## Still to be judged by the owner, whatever the tests say

By ear: the gravel step, the crows, the quiet of the fawns. By eye, moving: the gate. On a real phone: the captions, the knobs, and the iPhone app itself.

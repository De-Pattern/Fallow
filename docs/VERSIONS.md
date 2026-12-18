# Versions

One number for each build that people could get. The number is shown on the title screen, in the Esc menu's heading and in the Windows program's read-me. The zip keeps one name (`Fallow-win64.zip`) so that the product's download does not change under buyers.

When a new build goes to the store: raise `version` in `package.json` and `app/package.json`, add a line here, then build, pack and upload.

On GitHub a pushed tag makes the release: `git tag v0.6` then `git push origin v0.6` (after the commit that raises the number is pushed). `.github/workflows/release.yml` builds and packs the Windows program on a Windows machine and attaches it as `Fallow-0.6-win64.zip`, with that version's line from the table below as its notes. The tag must match the number in both package files or the run stops.

| | when | what |
|---|---|---|
| 0.1 | 12 December 2026 | The first playable: one page, kept as `fallow-0.1.html`. |
| 0.2 | 14 December 2026 | The first Windows program on the store. The plan's lists up to the third: the recorder, the four-track, the sampler, the receiver, Oliver, the water, the patch forest. |
| 0.3 | 15 December 2026, early | The fourth list (no two blows alike, wood and glass, the hand's shapes, the edge, the tall one, ninety made models, the oak, the made drummers, the dew web), and the rill's prompt and the spider's legs. |
| 0.4 | 15 December 2026, midday | The fifth list: the bench's drawer and the two boards, the quarry pool, the reel alight, webs from the keys, a slower sleep, the sampler's head, the engine keeping time in dry weather, smaller pictures on a phone. |
| 0.5 | 15 December 2026, afternoon | The drawer in its place, captions on the receiver on a phone, Enter and Backspace for the boards, the wheel one step a notch, the two scenes on the recorder. The first to carry its number (in the code; the zip uploaded that afternoon was packed just before the number was added). |
| 0.6 | 15 December 2026, evening | The lean-to over the bedroll is the made model. Loading waits for everything and says to wait once the count is full, naming what is still coming. Releases on GitHub by tag. |
| 0.7 | 16 December 2026 | A way out of the water tower and a wall in it that sounds all the way round; every piece of metal with a tone of its own; pictures (F9) and film (F10) into the downloads folder; the made leaves on the rill. |
| 0.7.1 | 16 December 2026, later | The water tower's ladder can be climbed from anywhere beside it, whatever you are looking at. |
| 0.8 | 16 December 2026 | Water that is touched: rings are crests in the surface, spread and pass through each other, harder for a harder blow, with drops thrown up. The rill is one water from a rounded spring under its stones, over a lip, into a pool; no gap at either end. |
| 0.9 | 16 December 2026 | The patch forest's trees are connected by clicking a ring and choosing from a list of every tree. Enter records while you turn a tree's knobs, and the backquote key plays the trees that have a pitch from the keyboard, in true notes. The recorder no longer runs out of charge. |
| 0.10 | 16 December 2026 | Made models for the cattle, the stag, the cattle's bones, the growth and its stems, and the shadow people, who keep still and stir only when you are not looking straight at them. The church's organ and the greenhouse's long pipe sound, and play from the keys. One web where there were two. The receiver's knobs point where they should, it is louder, and LIMITER limits. Twelve minutes on the recorder instead of eight. The sampler's song is saved as a finished track, and the bedroll says what each way of saving does. The church roof and the house walls are whole; bottles and a wire fence where there were boxes. |
| 0.11 | 16 December 2026, later | New models for the four water drummers, playing as before. The owl is a made one, there by day as well, high on a dead tree or a pole. Someone sits against a cut trunk in the open ground between the camp and the standing stones. |
| 0.12 | 17 December 2026 | A bow that answers the hand: how fast, how hard and where each change the tone, and the keyboard bows too. Pumpkins, gourds, stalks, gravel, cloth and leather to press and break, a tray to play them in, a frozen tarn and a kettle of hot water to pour on it. A reed and a cup to put on pipes. Burn something and a figure of smoke gets up out of the fire and plays a lyre, tuned by what was burnt. Grains come from the fire, eight takes at once. Options on the screen stand apart, their keys bright. The table shows how things are made. The manual covers the fire, the bow and building. |
| 0.13 | 17 December 2026, later | A small compass at the top of the screen. The manual's directions put right by it: the mere is south-east of the camp. A phone with a pen or a mouse is treated as a phone. |
| 0.13.1 | 18 December 2026 | The dark strips hanging in the air beside the house are gone: its rain stains were set out for a longer wall. |

From 0.12 there is an Android app as well (`docs/ANDROID.md`). It is built by `.github/workflows/android.yml` and signed on the owner's machine: a tag leaves it unsigned on the pre-release android-unsigned; `node tools/android-sign.mjs sign` with the key makes the app and `android/signed/<version>.bin`, and pushing that file puts the app on the release.

The next build is 0.14.

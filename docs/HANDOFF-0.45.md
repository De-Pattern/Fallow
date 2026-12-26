# The job for 0.45

What the owner asked for on 26 December 2026 in ten parts, on the branch `table` (from 0.44, `7bb3018`). `docs/NEXT.md` is separate and still stands. Anything new that sounds goes through `src/matter.js`, so the F1 "as they were" switch covers it.

- [x] 1. The two doors in the house in the woods swing when pushed, creak as they go, and can be struck while open. A whole pane in a mainland building is glass: tapped, rubbed, scraped.
- [x] 2. Sticks, pipes, bones and the mallet scrape and drag, and sound different with the tip and the side. A phone can turn the bare hand over.
- [x] 3. The tall one also stands in doorways and half behind a tree or a wall. The rest of M31 as it is.
- [x] 4. Ropes join trees only, from the leaned-in view; hand patching at the iron rings (F) goes, in game and manual (the rings stay to look at). Cables join things only; a saved cable with a tree at one end is dropped on loading.
- [x] 5. A cable carries sound both ways: whichever end is played drives the other as a resonator. A plucked web too. Decide on delay, chains, loops. Test after a save and a load.
- [x] 6. Models for the tall glass, loose floorboards, pegs, the two doors. New contact sheets with every kind in clear view.
- [x] 7. In every close-up view, whatever a key does has a small button on a phone. The table's guide button shows at once, with a prompt the first time. A test that fails when a key has none.
- [x] 8. iPhone: measure memory, trim, a better log (time, place code, quality, loading, memory; the last few starts kept; a button that shares it). Pictures carry a faint place code at the bottom left (switch), and in the file name; films in the name only.
- [x] 9. One place code: M, Q, P, C, H before the numbers, a height when off the ground, a mark for under water. The watch goes to all of them. Numbers alone work as before; old marks load.
- [x] 10. The crafting table made over: a close view that fits any screen, gathered things and tools laid out, no heaps at the left, a bow, a plucked neck instrument, joined tubes, a step-by-step guide with what to gather and where. Old built things still load and play.

## What a phone holds, counted from the graphics calls (26 December 2026)
On an emulated phone (`tools/weigh.mjs`, `tools/glcount.mjs`), everything together: pictures, shapes and buffers on the card, unpacked copies, script.

| | 0.44 | 0.45 |
|---|---|---|
| medium, coming in at camp | 2196 MB | 1484 MB |
| medium, in the church | 2300 MB | 1529 MB |
| medium, the most seen | 2305 MB | 1601 MB |
| low, the most seen | 859 MB | 850 MB |

Medium is lighter because the unpacked copies are let go after a few seconds, and because a model's bumps are 384 across and its shine 256 (its colour stays 512). Photographed side by side at camp, in the church and in the Pale, no difference was seen. Low is as it was. The page's own reckoning (`fallow.weigh()`, in the phone's log) counts a picture as nothing once its unpacked copy is let go, so it reads too low: use the tool. None of this was measured on a real iPhone.

## The first start
Left as it is. The game already prepares its programs side by side before the first picture; what is left is the graphics driver's own time. Another road to the driver (Vulkan) was tried once: it walked after 50 s and then the page died. The other two were never timed cleanly on a machine that was short of memory. `tools/start.mjs` is there for a quieter day.

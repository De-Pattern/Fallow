# O13. Fingers, pad, manual

Branch `island/o13-controls`, worktree `../Fallow-o13-controls`, test `tools/play50.mjs`. Read `README.md`
here first. Needs the boat (O2), the composer (O11) and the crystal wall merged; do whichever of the three are
on `main` and say which were not.

This chunk may edit `src/game/touch.js`, `src/game/pad.js`, `src/game/settings.js`, `src/game/howto.js`,
`docs/MANUAL.md` and the `H` list and touch styles in `index.html` (those parts only). Read how version 0.20
did the same for the recorder, the keyboard and the wheel (`docs/PROGRESS.md`, "From the first run on a real
iPhone") and `tools/play38.mjs`, which is the pattern for your test.

## Build

1. **The boat on a phone**: the walking stick rows and turns (it already feeds the same values; check it).
   Step in and step out are option buttons like any other. A finger dragged on the right half looks round
   while seated. No new permanent buttons.
2. **The boat on a gamepad** (`pad.js`): left stick rows and turns, right stick looks, the run trigger rows
   hard, the interact button steps in and out. Rumble, where the pad has it, lightly on each catch of the
   oars and on a knock.
3. **The crystal wall on a phone**: leaned in, a finger on the wall is the tool where it touches (the
   module exposes pointer hooks: use them, do not reach into it); four option buttons choose scalpel,
   pressure, blur and bare hand, a fifth flips pressure between pushing in and drawing out; the `+` and `−`
   wheel buttons set the tool's size; two fingers move the view across the wall. Captions through
   `caps.js` name the tool in use and its size as a fixed-width number.
4. **The wall on a gamepad**: right stick moves the tool, right trigger is how hard, bumpers change tool.
5. **The composer** on a phone is built by its own chunk; here, check it against the finger keyboard of 0.20
   (KEYS at the upper left): with a lane armed and record on, the finger keyboard must open over the lower
   third without covering the armed lane, and close back to the composer. Fix what is in `touch.js`'s reach.
6. **Keys moved by exchange** (`settings.js`, F1): the boat, the wall's tools and the composer's transport
   appear in the list and can be moved like the others.
7. **`docs/MANUAL.md`**: a new part "Across the water" covering the dock and boat, the island and what can
   be entered, the cave and the wall's tools, the first beings (that they can be touched and what that
   does), the five and the two halves, bringing them home, the composer (every mark on it, both ways of
   putting notes in, recording from the keyboard, saving), having them play, and recording them. Plain
   words, the manual's own manner, every key named. No maker's or player's names. Add the same to the `H`
   list in short, and a page to the table's guide (`howto.js`) only if the guide already covers things away
   from the table.

## Checks (`play50`, on an emulated phone 844 by 390 and 390 by 844, and with an emulated gamepad as `tools/play7.mjs` does)

- Stick forward for 10 s aboard moves the boat more than 15 m; `step out` appears as a button at the dock and works.
- On the wall, a finger drag with the scalpel changes the wall's data along the finger's path; each tool button selects its tool; the caption's width is the same for sizes 1 and 10.
- With a lane armed and record on, the finger keyboard's top edge is below the armed lane's bottom edge, both ways up.
- Pad: left stick moves the boat; right trigger changes the wall's data under the tool.
- No option button is under 28 px; nothing runs off the screen either way up.
- Every key named in the manual's new part is a key the game answers to (check each against `settings.js`'s list in the test).

## Pictures (`docs/island/shots/o13-controls.jpg`)

Aboard on a phone both ways up; the wall on a phone with tool buttons; the composer with the finger keyboard
open; F1's list showing the new entries.

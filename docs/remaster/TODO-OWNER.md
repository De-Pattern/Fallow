# The remaster: for you to decide

Nothing here stopped the work. Each line says what was done in the meantime.

## Tools
1. **Unreal Engine: not used.** It cannot make a game that runs in a browser, so using it would have ended the web, Android and iPhone versions and thrown away the sound engine, the island and every test. The new look is made in the game's own renderer. If you ever want an Unreal version, it is a new game that borrows this one's sound engine.
2. **Higgsfield: not used.** There is no connector for it here. Everything was modelled in Blender instead, which is installed as a Python module in `C:\Users\<you>\blender-py` (its ordinary installer could not be downloaded: the server refused).

## Which game carries on
3. **The remaster is kept apart.** It is version 0.40 on the branch `remaster`, its apps are called "Fallow Remaster" and install beside the official ones, and the page at github.io and the store are untouched. When you have played it, say whether it takes over, runs beside, or gives only some parts back.

## To judge by ear (none of it has been heard, only measured)
4. **Footsteps** are made anew, with no notes in them and quieter: `listen/feet.wav` has ten steps on each of fourteen grounds. Too quiet or too loud: the "footsteps" slider in the Esc menu.
5. **The clicks** after your video: `listen/tactile.wav` runs through every gesture on every stuff. The video's own sound is not in the game.
6. **The space round the head**, the new voices and the wider variation between things. The sounds under the north water were left alone, as you asked, apart from being placed by the new hearing.
7. **Loudness** moved a little against 0.31: the camp is about 3 dB quieter, scraping 4 dB quieter, bowing 2 dB louder.

## To judge by eye
8. **Oliver** is 1.3 times the size he was. Right?
9. **The buck** is still your made model, very dark. A new body, or keep him?
10. **Your unused crow, fish, jellyfish and lantern fish** from the December zip were not used; new ones were grown instead. Prefer yours for any of them?
11. **Pictures at 2048** instead of 1024 would sharpen walls close up and roughly double the download. Wanted?
12. **The arranger's screen** is smaller, so that the laptop round it can be seen, and the four-track's lettering is small. Closer in?

## New things that change how it plays
13. **Key I** picks up a loose thing and carries it; a click throws it. Struck things now move, so something you play over and over will wander a little. If that annoys you, small blows can be made to leave things where they are.
14. **The body leans** toward what you strike or rub, up to about a metre, so that the hand really reaches it.
15. The recorder has the shape you sent, without the maker's name or the guard arms.

## Added with 0.41
- **The mall and its mannequins**: they change only when nobody is looking. Too much, too little?
- **The crystal wall** gives under the hand and swings back. How soft it is can be turned with two numbers (`src/island/soft.js`).
- **The recorder's SAVE key** writes the take as a WAV file to the computer (or the phone's downloads).
- **The leaves round the tunnel's mouth** came with the model as a neat wreath; they are now stems hanging from the edge.
- **For the main chat:** in 0.31 the bottles by the shore cannot be struck either. The fix is on this branch.
- **Also for the main chat:** in 0.31 the field computer is a grey labelled box, because the composer keeps a stand-in of its own and never asks for the made model. The fix is in `src/game/composer.js` on this branch.

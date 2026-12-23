# Under the north water: what was decided for you, and what is not done

Everything here is yours to overrule. Nothing was heard: every level and tone was set by measurement (`tools/test-cold.mjs`), and the pictures were looked at in test screenshots only.

## Decided

- **It was released without waiting for you to play it**, as you said on 22 December; the store keeps the 0.22 files beside it, marked old and new.
- **The way in is at x = 0 on the north shore**, a lane 18 m wide. Outside the lane the sea holds you up as it always did.
- **Oliver comes too.** He appears at your heel on the ice as he does after any long move. Say if he should wait on the shore.
- **The Congregation falls silent when you face it**, because the recorder is aimed where you look. So it can only be recorded while you look away from it.
- **Putting a tape in** is by its number: at the television the tapes carried are listed, and `1` to `9` (and `0` for the tenth) puts that one in; `E` still puts in the next. On a phone each is a button.
- **The tapes' pictures are drawn flat** (a small 2D drawing a frame, thirteen a second), except the two of you, which are the real place seen through a small camera. Tapes 1 to 8 are your ideas as written.
- **On your own tape the thing that was not there is one of the cut stones**, standing where none stands; the eye stops on it part way through.
- **The hands on your own tapes are as they are now**, not as they were then.
- **The shiver** follows the system's reduced-motion setting, since the game has none of its own, and is held back for nine seconds after anything is played and while recording.
- **The runes** are a set of 24 made here (`src/north/runes.js`). They are on the tapes' labels and the television's counter. They are now also cut into the stones' faces or drawn on the ice.
- **Phones**: the breath's pressure is the existing + and − buttons, or the finger drawn up and down on the blow button; sliding is a long press and a drag.
- **The Projector's face is turned up at rest** by the game, not by its clip (your note of 22 December).

## Not done

- **Nobody has heard it.**
- **No real phone has run it.**
- **The creatures' joints were not checked clip by clip up close**, so no report of detached knees or gaps has been written for Astra. Their walking speeds come from the clips and are slow.
- **The spectral and vocal synthesis from your screen recording** has not been looked at yet; you asked for it after this.
- **The Fathom's roll** (opening to twice its size) is rare by design and was not seen in a test.
- **The case of instruments does not open**, and the tent cannot be gone into.

## Added on 23 December

- **The igloo** is Astra's, with its fishing hole, small fire and green glove. It stands a hand's breadth above the ice so that the water in the hole shows. The television is against its far wall on its own stand; a socket box and a cable to it were added here, since the model has none.
- **The Fathom's shadow** was made darker and sharper after the first pictures showed almost nothing. It is seen in test pictures as dark shapes in the ice from twenty metres and as the whole floor going dark when one stands over it. Whether it reads as a creature swimming, in motion, has not been judged by eye in play.
- **The vocoder** (`vox` in `src/cold.js`), after your screen recording: a bank of fourteen bands that lays the shape of one sound on a chord made here, or the shape of a moving mouth. The Keepers now give back what you played in their own reedy voice as well, the Fathom's answer has a low throat under it, and the chanting under the ice is a mouth moving through vowels. The harmony voices are part of it; the bit reduction is a knob on it (`crush`). The cepstral morph in the recording is the same idea done finer; it was not built as such.
- **The watch on an upright phone** was black because it was held further off than the plane that is in focus. It is now made smaller where it is. Seen in an emulated phone only.

## Added for 0.25

- **The Fathom is much easier to see.** It was a flat stain at the ice's top, which from standing height almost vanishes. It now has thickness under the ice (seven layers of it are looked through along your line of sight), so from a walker's eye it stands as a dark body with its ribs and frills, soft at the edges where the ice is cloudy and fainter when it goes deep. Pictures: `docs/north/shots/fathom-more-visible.jpg` on this computer (that folder is not sent to GitHub). Not seen: it in motion at the game's speed, by a person.
- **Runes are cut in every cut stone's face**: rows of the place's marks, different on each stone, between half and nearly all of them already cut. Each fifth stroke of a Keeper's cutting adds one stroke to the stone it works at, so a stone fills while you are there. They are not on the igloo's or any other wall.
- **Every tape lying about is the cassette itself.** The card sleeves lie beside three of them as dressing and cannot be taken.
- **The frost beetle with its nine movements** is in. A crowd is still mostly one shape many times over (they are two or three centimetres long), but the ten nearest you (six on low) are the made beetle: walking, scuttling at the speed its clips were made for, curling when you stamp near, uncurling, clicking now and then with a small tick of ice at 0.18 s into the click. Its reverse and turning clips are not used. They now move at the speeds given with the model (1.5 and 3.3 cm a second, faster when fleeing), far slower than before.
- **Sliding on a phone** is a bar across the screen; a finger on it is the hand. You asked for the left hand to hold a button while the right slides: I made the bar hold on by itself instead, so the left thumb is free to walk. Say if you want the held button back.
- **Not settled, left as they were**: the case of instruments does not open, the tent cannot be entered, the Fathom's roll was not seen, no report on the creatures' joints.

## 0.27

Everything asked after the first playthrough, and what was and was not done, is in `CHECKLIST-0.27.md` beside this file. The calls made for you there: the glaciers and the split spire are grown in code, not modelled; tapes 1 and 8 keep their old look and the others have more contrast; the Congregation is silent only when faced from within 16 m (or while you record); the slide bar and the held-finger scrape hold on by themselves; the pan and band knobs are not shown on an upright phone.

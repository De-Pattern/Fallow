# Checklist for 0.27: the fixes after the first playthrough, and the five who stay

Against `docs/north/FIXES-1.md` (sections 1 to 13) and `docs/island/FIXES-2.md` (job 2), with what was asked afterwards. For each: fixed, was already there (and where), or not done and why. Nothing here was heard by anybody, and no real phone has run it: "phone" below means a phone emulated on this computer (393 by 760, touch, low quality).

Places are given as x, z for the watch.

## Job 1: under the north water

### 1. Why so much was missing

**One shared cause, found.** Nothing failed to load, on a phone or on desktop. The place was one plain 500 m across; nothing beyond 120 m is drawn there; most things stood 100 to 150 m off the marked way; and several were tiny (a tape was 20 cm by 3 cm lying flat, a beetle 3 cm). Walking the marked way from the pool to the end, you passed almost none of it.

**The cure** is section 5: everything has been drawn in toward the way and the place divided into six areas. Measured on the phone, metres from the marked way now: the Congregation 2, the hide drum 7, pebbles 8, flowers 12, the eight crowds of beetles 2 to 13, the urchin 48, the kelp 58, the tapes 3 to 55.

| What | Was it missing? | Where it is now (x, z) |
|---|---|---|
| Frost beetles | There, 3 cm long and off the way | Eight crowds beside the way from the pool to the end, 13 cm long now |
| The Congregation's figures | There (seen from close by in a test), 60 m off the way, and they fell silent whenever you faced them from up to 70 m, so the chord could not be followed | -30, -1610, on the way |
| The pale bear | There, wandering the whole plain | It keeps to the edges of whichever area you are in |
| Runners | There, crossing 48 to 70 m from you, which in that haze is unseen | They cross 17 to 28 m from you |
| Nine of ten tapes | All there, tiny | See section 9 |
| Sky birds pecking | Happened, 30 to 48 m up, once in 90 to 260 s a bird, anywhere | See section 4 |
| The sky shifting | Happened only for sound in front of the Projector, or by itself every minute or two, and was small | See section 3 |
| Cracks to strike | There: five long cracks crossing the way | They cross the way in the gong field and the split spire's area |
| Frost flowers, pebbles | There | Flowers nearest the way at -6, -1454; pebbles all along it |
| Hide drum | There | -22, -1604, by the ring |
| Breath and shiver | There but too faint to notice | See section 11 |
| Frozen kelp | There, 120 m off the way | -69, -1520, west side of the split spire's area |

### 2. The Fathom: fixed

It was a flat stain drawn at the ice's surface, redrawn only every third frame against a position updated every frame (the judder), from a small picture (the blocks). Now: it lies 5 to 20 m below the ice and slides against the surface as you walk (parallax); its picture is three times finer and blurred into one body with a soft halo of dark water round it; tinted to the water, softer and fainter the deeper it is, a pale edge, slow light moving on its back. It keeps to the part of the place you are in. It darts for a couple of seconds every minute or two when near. The roll now comes within about a minute of its first being near you and every three to five minutes after, held close under the ice so that it reads: it turns over, opens, glides open, folds. Photographed gliding, deep, rolling and open with its arms out. **Not seen in motion by a person.**

### 3. The Projector: fixed

- **The head.** The fault: a tilt was added to the neck's bones every frame on top of the last, so the head went round for ever. The bones are now set afresh each frame from where they stood when it was made. It moves only as a head on a neck: over to one side by up to a third of a radian in two or three seconds, a wait, back in four or five.
- **The sky moves with it**, aurora and stars together, dragged after the head in uneven pulls. While exploring it stirs by itself every 40 to 90 s. **The first time you come within 78 m of its face it turns once each way** (new). After that, sound in front of it turns it. In its view now: two masts with their wires, four horns on poles, three flags of sheet steel, a plate of thin ice, a row of icicles, two breathing holes.
- **The beam.** The foggy circle is gone. A cone of lit haze rises from its face to the dome in the aurora's green and violet, with snow lit inside it, and swings with the head. Photographed from 60 m, from the side and from the camp.

### 4. The sky: fixed

- Aurora: more green and more violet, still pale.
- Stars: drawn afresh as small round dots; about a third pulse slowly; a very few blink like dead pixels.
- Sky birds: they fly 17 to 27 m up and nearer; one pecks every 45 to 110 s, and only when it is in front of you and within 60 m; the patch that flickers is three times as wide and goes dark in fits as well as bright.
- **Not seen by a person:** the peck and its flicker in motion.

### 5. The space: fixed

- **Glaciers**, grown in code (not modelled): five walls across the way and a ridge down each side, 9 to 14 m high, faceted, blue below and pale above with snow on the flat, fallen blocks along their feet. Each wall has a gap on the way and a second to one side. They cannot be walked through.
- **Six areas and their landmarks**, south to north: the landing (the pool and its lamp, 0, -1285); the camp (the igloo, 46, -1358); the gong field (the ice gong, 0, -1460); the split spire (two leaning shards 24 m and 18 m tall, grown in code, 23, -1508); the ring (the nine, -30, -1610); the end (the Projector, 0, -1731). Through each gap on the way the next is seen.
- **The wind** comes out of loudspeakers: the four horns on poles, and five more frozen into the glaciers' faces, crackling, which can be struck, scraped and recorded. Every 70 to 180 s it stops everywhere for about a second and clicks back on.
- **More things:** five more breathing holes (21 in all, of four kinds and several sizes), two more plates of thin ice, a row of icicles, a flag.
- **Your call to overrule:** the glaciers are mine. If they are not good enough from close by, say so and I will write the block for the model maker instead.

### 6. The volcanoes: fixed

A key while blowing now moves the pitch of what is blown and strikes nothing (tested on the phone: a fifth up moved it to 1.498 of its pitch with no strike, and it came back). The gurgling ones have a second layer of small round bubbles that swell into being. Each size keeps its voice.

### 7. The urchin and the keys: fixed, and the sound untouched

With no key, and with the middle key, the urchin's slide is **the same to the bit** as before (the old and new engines give the same checksum over a five-second slide). A key a fifth up moves the whole voice by 1.45 with the same loudness and no click, and it comes back when let go. No strike while sliding. It can be switched off (`G.noKeyPitch`). The same rule holds for the kelp, the holes, and anything blown on the mainland.

### 8. Variance and scraping: fixed

- **Scraping.** At the engine every material scrapes. On the phone, with the aim right, 53 kinds of thing in the place scrape. **Two do not and should not:** a rod of the kelp and the urchin's long spine, which are slid along instead. **Eleven scraped but offered no scrape** on the option line: the cracks, the three kinds of breathing hole, the hole cut in the ice, the television (these now offer it); frost flowers and ice pebbles (they break and skitter), the small fire, a tape and Oliver (left without it).
- **The real fault on a phone:** a held finger began the scrape, but moving it turned the view off the thing. Now a finger held on a thing and moved stays on it: its speed is the hand's, and drawn down the glass it presses harder.
- **Variance:** a scrape is now told how fast the hand goes (which changes which part of the thing speaks), how hard it bears, and where on the thing it is (each thing is rougher in its own places).

### 9. The tapes: fixed

All ten were there and all ten draw their pictures. What made them unreadable was the screen: its scan lines turned into rings when the screen was small on the display. That is cured, and the pictures of all but the two by the igloo are given more contrast. **Tapes 1 and 8, by the igloo, are left exactly as they were.** They are 45 % larger. A low drone runs under the two that are you. Each tape playing is offered for keeping.

| Tape | Where (x, z) | What it shows and sounds |
|---|---|---|
| 1 | 38, -1351 (camp) | Curtains of light that fail; a mains hum falling |
| 2 | -40, -1406 (gong field, west) | Lamps on a dark shore, bobbing; hiss and a bell twice |
| 3 | -49, -1646 (by the shrine) | A hand cutting a mark into stone; the cutting |
| 4 | -33, -1606 (the ring) | Nine round a bowl; their chord |
| 5 | 22, -1486 (split spire) | A long shadow passing under ice; a groan |
| 6 | 52, -1336 (camp, east) | Penguins that all turn to look; bill clatter |
| 7 | 6, -1666 (before the end) | A horizon with lights on it |
| 8 | 46, -1358 (at the television) | The television within the television |
| 9 | 8, -1294 (the landing) | **You**, walking down into the water |
| 10 | 62, -1426 (by the urchin) | **You**, a few minutes ago, with one thing different. It appears only once you have done something to replay |

Photographed: all ten on the screen. **Not checked:** that tapes 9 and 10 feel right; they are made from the real log of what you did (the test walked and struck a piece of ice first).

### 10. The creatures: fixed (see section 1)

The Congregation's chord now leads you to them: they fall silent only when faced from within 16 m, or from within 70 m while you are recording.

### 11. Breath and shiver: fixed

Breath is vapour: wisps let go one after another through an out-breath, carried forward, rising, curling and thinning; more after running or blowing. The shiver is a body's: the shoulders come up and the head down a little, the hands and what they hold tremble in two or three bursts over about two seconds, the breath comes out broken; every 35 to 85 s, never while recording or just after playing. Photographed. **Your call:** whether it is too much or too little.

### 12. The recorder: measured, and one thing added

- **Routing:** every engine's voices go to the ears and to the recorder's capsules by the same path.
- **Balance** (`tools/test-heard.mjs`): eight kinds of sound measured over the bed of wind, snow and footsteps, in the ears and in a take. Every one is in the take, and none is more buried there than in the ears; all sit 0.7 to 4.1 dB *further* above the bed in the take.
- **What was missing:** sounds that happen by themselves never set off the "keep that sound" offer. Now a call out on the ice, the Fathom's answer and its passing, the Projector turning, a bird's knock, the Congregation, the wind stopping, and each tape are offered like anything you strike.
- **Not tested:** recording each of these inside the game and playing it back by ear.

### 13. Running on a phone: mostly already there; one thing changed

It was already so that the walking thumb at the edge of its ring runs. The fastest run needed a double tap *and* the thumb at the edge; now it is as you asked: tap twice on the left and hold the second touch, pushed only a little. Measured on the phone: 3.8, 7.4 and 12.5 m/s, the desktop's speeds; letting go stops; two taps on the right run nowhere. In the manual and the help list.

## Job 2: the five stay on the island: done

1. They never rise, follow, board or cross. Asked again they do not move. The words that offered to lead them are gone.
2. With the instrument whole they are a band at their own fire in the clearing (0, 975).
3. The computer stands at their fire. **Lean out of it there with something written and they play it, live**; E on any of them plays it again, E again stops them.
4. While you are on the mainland the computer stands by the camp fire, to write on and hear.
5. What they play is recorded: in the test a take of six seconds was kept with them in it.
6. A kept game with them following, in the boat, or at the camp fire comes back with them at the island's fire and everything they had. Four old states tested.

**Tested start to finish** (`tools/play48.mjs`, 44 checks, all passing): found, asked, both halves found and given, the computer at their fire, an arrangement written, played by them, recorded, the boat home with Oliver in the bow and none of them, the walk from the dock to the camp with the page alive.

## Asked afterwards

- **The five are the Salt Linen bodies** (the 2K edition), with the revised reed. Same 46 bones, clips and anchors, so everything they could do they still do.
- **Pan and three bands on every arranger track:** four small knobs under each fader (PAN, LO, MID, HI). Measured: each band lifts or cuts its own part by 8 to 12 dB and leaves the others; pan moves a blow 18 dB from one ear to the other without making it louder or quieter; all knobs in the middle is the same as none to the bit; arrangements keep them, and old arrangements read as before. On an upright phone the strips are too short for the knobs and they are not shown there.
- **A tempo slider** under the composer's top row, 40 to 200, on every layout.

## Also found and fixed on the way

- **The lane into the north water could shut on you** if the game hitched for more than a second and a half while the place was being made (it used the wall clock). It uses the game's own clock now.
- **Nine million triangles a frame were being worked out under the north water for nothing**: the mainland's undergrowth, which wraps round the walker wherever they are. Not drawn there now: 9.5 million down to 2.2 million, and a frame on the emulated phone from 24.5 to 15 ms.

## Not done

- **Nothing was heard, and no real phone has run it.**
- The glaciers and spire are mine and not a model maker's (your call).
- Pan and band knobs on an upright phone.
- Left as they were: the case of instruments does not open, the tent cannot be entered, no report on the creatures' joints.
- From before, still open: the office's upper stairs fault (not caught), `play59` and `play44` now and then, `tools/play.mjs` not repaired, F10 going quiet (not reproduced).

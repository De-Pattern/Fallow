```
  ███████╗ █████╗ ██╗     ██╗      ██████╗ ██╗    ██╗
  ██╔════╝██╔══██╗██║     ██║     ██╔═══██╗██║    ██║
  █████╗  ███████║██║     ██║     ██║   ██║██║ █╗ ██║
  ██╔══╝  ██╔══██║██║     ██║     ██║   ██║██║███╗██║
  ██║     ██║  ██║███████╗███████╗╚██████╔╝╚███╔███╔╝
  ╚═╝     ╚═╝  ╚═╝╚══════╝╚══════╝ ╚═════╝  ╚══╝╚══╝      a field recording game
```

# Fallow

![Fallow: the handheld recorder, raised](docs/Fallow.png)

**Android app:** `Fallow-…-android.apk` on the [releases](https://github.com/De-Pattern/Fallow/releases/latest); how to install it: [docs/ANDROID.md](docs/ANDROID.md)

**Play: https://de-pattern.github.io/Fallow/** (best heard on headphones: each ear hears every sound from where it is. A desktop browser with a real GPU is best; a phone works)

**[The manual](docs/MANUAL.md)**: a quick start, every control, and a walkthrough of each thing in depth.

A musique concrète game that runs in the browser. A wet, grey, post-collapse country that is almost the one you know. You walk it with a handheld recorder and a small dog, make everything in it sound, record what you make, and work it into pieces of music with machines at a camp and with things out of doors that keep time by themselves. Nothing is sampled: every sound is made as you go, from what a thing is made of, how big it is and what you do to it.

## What is in it

- **Hands on things.** Strike, scrape, bow, blow, roll, crumple, throw. Where you hit, how hard, what with, and whether your hand stays on it all change the sound, and things nearby ring in sympathy.
- **A recorder you hold.** It is always listening and offers each distinct sound to keep. Aim it, set it down, play takes back through pipes, drums and rooms.
- **A camp of machines.** A cassette four-track; a sampler that puts every take on a pad, with a step sequencer, recorded knob movements, eight patterns and chains; a reel-to-reel whose tape you can pull by hand and set alight into grains; an old receiver with a band of stations that are nobody's; a table where instruments are assembled by hand.
- **Time kept out of doors.** A rill whose stones are notes and whose leaves are the playhead, lines scratched in the dirt, spider webs, cairns that loop, patch cables between objects driven by wind, fire, water and an engine, birches whose falling leaves are a phrase.
- **Water to drum on**, with floating vessels that answer each stroke when its ripple reaches them, and drummers who follow your tempo.
- **A forest that is a modular synthesizer**: twenty-four old trees with knobs grown into them, patched with rope.
- **Oliver**, who goes where you go.
- **Your work, taken away**: takes, tape and sampler captures saved as WAV files from the bedroll.

The play link is published from `main` by `.github/workflows/pages.yml`.

## Run it here

```
npm install
npm run dev        # the game at http://localhost:5173
npm run build      # dist/
npm test           # engine render tests (node)
npm run test:play  # two driven play-throughs of the built game in Chromium (needs: npx playwright install chromium)
```

The scanned picture assets (CC0, listed in `assets/CREDITS.md`) are fetched and processed into `public/scan/` by `node tools/assets.mjs`.

## The first minutes

There is no page of instructions. A new game gives one short line at a time, and each goes when you have done it: walk to the fire, strike the kettle, keep the sound the recorder offers, take a branch or a stone, come back to the fire. After that, **H** lists everything and **F1** is the settings.

## Controls

Every key in the first table can be moved (F1). A gamepad works too (F1 lists what each button does); the first click to walk in must be the mouse.

| | |
|---|---|
| W A S D, Shift, C, Space | walk, run, crouch, jump |
| mouse | look (click the picture to hold the pointer; Esc lets go) |
| left button | strike or pluck what you are looking at; with a stone in the hand, hold and let go to throw |
| hold right button | scrape it; with the bow (3), bow it; walking, drag it; with Shift, squeak it |
| hold B | blow into it |
| Q, U | roll or shake it; crumple or crush it |
| F, G, E | take it; leave it to the weather; use it |
| Z, X | clap, snap fingers |
| 1 2 3 4 | hands, stick, bow, pegs and tape |
| R, P | record and stop; play the take |
| hold Q | raise the recorder and aim it (wheel: input level) |
| J | keep the sound the recorder is offering |
| T, V, M | look at the recorder; set it down or pick it up; phones |
| K, C | keep a room or a thing as a space; set the loudspeaker down |
| I | use something you soldered |
| N, Y, L, O | press a take into a stone; next stone; loop what you do; remember a passage on a built thing |
| Tab, H | bag; the whole list |
| F1, F2, F3, F4 | settings; headphones or loudspeakers; frame time; photo mode |

At the four-track, the recorder's own keys and the table, the keys are the machine's and the list under H gives them.

The game keeps itself (IndexedDB) every twenty seconds; "begin again" on the title throws the kept game away. Picture quality (low, medium, high) is on the title and under F1.

## What is in it

- A country about 400 m across: a camp, a warehouse, a house, a lab hut, a pond, the growth, and twelve further places (underpass, water tower, church with an organ, rail yard, greenhouse, radio mast, quarry, culvert, boat shed and reed beds, landfill, substation, a tunnel). Rain, wind, fog, snow, storms, a thaw, day and night.
- A sound engine in one file: banks of modes chosen by material (about fifty) and size, excited by striking, scraping, bowing, breath, rain, wind, rolling, dragging, squeaking, sizzling, hum and motors; grain clouds; coupled strings; two ears and a four-capsule recorder that each hear every sound from where they are, with walls and first reflections.
- A handheld recorder that is always listening and offers each sound once it has rung out; takes as files with names and marks.
- A loudspeaker that plays takes through things and rooms, and rooms and things kept as spaces.
- A cassette four-track you sit at: knobs, faders, keys, needles, tape that hisses and wows, bounce, punch in, flip, splice.
- Sequencing out of doors: thrown stones, stones with takes in them, a line scratched in the dirt with runners on it, a rill that carries leaves, spider webs, mycelium, tape loops round pegs.
- A table where instruments are put together by hand from parts: strings, bars, tubes, skins, vessels, joined by lashing, pegs, bridges, holes and grafts. What you build sounds like what it is.
- A bench where circuits are soldered joint by joint: contact microphone, spring tank, tape-head pickup, noise source, striker, spinner, light ear, drone box.
- Beings with one thing wrong each: a deer, starlings, a tall one, hares, a heron, fish, dogs, fused cattle, moths, crows, figures in a glass, the growth.

## What is not in it, or not known

- **Nobody has listened to any of it.** Every sound was checked by measurement only (levels, spectra, decay, timing). How it sounds is unknown.
- It has run only headless on one machine (RTX 4070 laptop). Frame time there is 4 to 12 ms at 1920×1080. Nothing is known about weaker or integrated graphics, other browsers, or touch.
- The animals are built in code, not scanned or skinned models: the hare, dogs, heron and crows have shaped bodies, the cattle, deer and starlings are still simple solids, and none of them moves as well as it stands.
- The first load compiles shaders for some seconds behind the title ("loading", then "the light") before "walk in" appears; the first visit to a new place can still stall for a tenth of a second or two.
- A gamepad was tested only as a simulated standard pad, not with a real one in the hand. Menus (bag, settings) and the three machines still need the mouse.
- No touch controls, no sound without an AudioWorklet or ScriptProcessor, no multiplayer, no export of takes or tapes to files.
- From the wish list: splitting a part along its length and gesture recording on the old kind of instrument are not built.

## State

`docs/PROGRESS.md` says, milestone by milestone, what is built, what was measured and what was not checked. `docs/DECISIONS.md` says what was decided along the way and why. `docs/BLOCKED.md` says what could not be done. `docs/PLAN.md` is the plan it was built to.

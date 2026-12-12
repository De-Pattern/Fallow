# Fallow

**Play: https://de-pattern.github.io/Fallow/** (headphones; a desktop browser with a real GPU)

A musique concrète game that runs in the browser. A wet, grey, post-collapse country that is almost the one you know. You walk it, make everything in it sound, gather materials, build instruments, record to a recorder, and bring it all back to the fire. Nothing is sampled: every sound is made as you go.

## Run it here

```
npm install
npm run dev        # the game at http://localhost:5173
npm run build      # dist/
npm test           # engine render tests (node)
npm run test:play  # a driven play-through of the built game in Chromium (needs: npx playwright install chromium)
```

## Controls

| | |
|---|---|
| WASD, Shift, C, Space | walk, run, crouch, jump |
| mouse | look (click the picture to hold the pointer) |
| left click | strike or pluck what you are looking at |
| hold right | scrape it; with the bow in hand (3), bow it |
| hold B | blow into it |
| F | take it, tear from it, fill a vessel at the water |
| G | leave it to the weather |
| E | use (bench, four-track, bedroll, drone box) |
| Z, X | clap, snap |
| 1 2 3 | hands, stick, bow |
| R, P, T | record, play the last tape, tapes |
| Tab | bag and building |
| H, F3 | controls, frame time |

The game keeps itself (IndexedDB) every twenty seconds; "begin again" on the title throws the kept game away.

## State

See `docs/PROGRESS.md` for what is built, what was measured and what was not checked by ear or by eye, and `docs/PLAN.md` for the whole plan.

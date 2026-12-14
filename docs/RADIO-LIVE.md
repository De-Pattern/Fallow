# The receiver and the air: a live connection report

14 December 2026. Written after building against `FALLOW_Radio_Handoff.md`.

**Where it stands: live reception is built and switched off. Nothing in the published game comes from the air.** What the receiver plays is made in the
engine, and the strip under the set says so ("MADE HERE"). The live path is finished up to the point where a real receiver has to be plugged in, and it was
proved end to end only against a stand-in gateway that sends two test tones. No real receiver was ever connected. No station was heard, by anyone.

## The provider that was asked for

| | |
|---|---|
| Receiver | WebSDR at Kalachevo, near Chelyabinsk (locator MO04SW), http://sdr.r9a.ru/ |
| Software | `Server: WebSDR/20140718.1716-64` (PA3FWM's WebSDR), read from its reply headers on 14 December 2026 |
| Answers over | plain http only. https does not complete a handshake |
| Bands it publishes | 160, 80, 40, 30, 20, 17, 15, 12, 11, 10 and 6 m (`tmp/bandinfo.js`); the first five are the ones in `src/game/tunercore.js`, and their edges there match its table |
| Its own tuning step | 31.25 Hz |
| Operators named on the listing | R8AEC, R8ACC (not contacted) |

What it can and cannot do for the game:

- **It cannot be used from the play link at all.** The game is served over https; a browser will not let an https page open an http page, stream or socket.
- **It has no interface for other programs.** The page's own script and its sound stream are the author's ("all rights reserved" in `websdr-base.js`); the
  stream's format is not published. The game does not read it and no attempt was made to work it out.
- **A link with a starting frequency is all it offers outsiders** (`?tune=7100lsb`). That opens their page; it gives the game no sound and no control.
- **Not tested, because it needs the operators:** whether they would give independent sessions with continuous tuning, mode and passband edges, how many
  at once, and whether the sound may be played in a game or recorded. The handoff's proof (7100 to 7101 kHz and 2400 to 1200 Hz on one session,
  confirmed by the receiver) was therefore not run against this receiver.

So the answer to "can we have real radio input" is: not from this receiver as it is, and not without somebody's leave. It needs a receiver you are allowed
to drive, and a small server of your own between it and the game.

## What was built

- **The set** (`src/game/radio.js`, `src/game/tunercore.js`): tuned in whole hertz; five bands that each remember frequency, mode and width; LSB, USB, AM;
  the width of the slice as a real edge (a signal outside it is not heard), 300 to 3000 Hz on a sideband and 2000 to 10000 Hz in AM; a gain with nothing
  at its stop; frequencies kept and recalled from the dial; keys for all of it; a readout in fixed widths.
- **The link** (`src/game/radiolive.js`): one WebSocket to a gateway whose address is fixed when the game is built (`VITE_RADIO_GATEWAY`), or given as
  `?radiogw=` on a developer's own machine only. The player cannot give it a receiver's address. It reads what the gateway can do, sends only the latest
  setting (no oftener than every 125 ms), tells a setting sent from one confirmed, throws away sound belonging to an older setting, and gives the
  receiver back on power off, on leaving the page, and when nothing has been heard for eight seconds.
- **The sound** (`src/engine.js`, `radioIn`): what arrives is brought to the engine's rate and played from where the set stands, through the same filter
  and gain. Never more than half a second waits: older sound is let go, so the delay cannot grow. While the link comes up or a change is unconfirmed
  there is only the set's own hiss.
- **Keeping it off the recorder.** Unless the gateway says `record: true`, a live signal goes to the two ears and nowhere else: not the handheld's
  capsules, not a tape head, not the four-track's microphone, not a room. Measured: a take made while it played held nothing of it.
- **The states, said as they are:** MADE HERE, CONNECTING, LIVE, LIVE LISTEN ONLY, LIVE TUNING, RECEIVER BUSY MADE HERE, LINK LOST MADE HERE.
- **The stand-in gateway** (`tools/radio-gateway.mjs`): the server's half of the same words, with every request checked again, changes taken no oftener
  than every 100 ms, a fixed number of places, and only pages from listed origins let in. Its sound is two test tones and static, not the air.

## What was measured (against the stand-in only)

- One link carried: 7.1000 to 7.1010 MHz, LSB to USB, 2400 to 1200 Hz. The receiver confirmed each; 23 key presses went as 13 requests.
- With 2400 Hz let through, a test signal 1.5 kHz up was heard (needle 0.52); with 1200 Hz it was not (0.03).
- The sound ran 0.13 s behind the gateway. Three seconds sent at once left 0.15 s waiting.
- Gateway stopped: "LINK LOST MADE HERE" and the set's own band came back. No free place: "RECEIVER BUSY MADE HERE". Power off: the place was given back.

Not tested: two players at once, ten minutes of tuning, a link that stalls without closing, anything over a real network.

## To make it live

1. **A receiver you may drive.** Either the Kalachevo operators agree and offer a way in (ask for: independent sessions, continuous frequency, mode,
   both passband edges, decoded audio; how many at once; whether it may be played in a game and whether it may be recorded), or use a KiwiSDR that you
   own or have leave to use.
2. **A gateway on a server of yours, over wss.** Start from `tools/radio-gateway.mjs` and replace `source()` with the receiver. For a KiwiSDR that is
   `kiwiclient` (https://github.com/jks-prv/kiwiclient): hold one receive session per player, pass on `set_mod(mode, lowHz, highHz, hz / 1000)`, and send
   its mono audio in 20 ms packets. Pin its version and read its licence. Add sign-in if the address is public. Send `record: true` only when the
   owner of the receiver has agreed to recording.
3. **Build the game with the gateway's address:** `VITE_RADIO_GATEWAY=wss://your.server/radio npm run build`.
4. **Then prove it on the real thing**, as the handoff says: 7100 to 7101 kHz and 2400 to 1200 Hz on one session, confirmed and heard; two players; a
   busy receiver; ten minutes of tuning. Only then turn it on for players.

Until all four are done, the published game has no live mode: LIMITER (or `L`) says "No live receiver is wired to this build."

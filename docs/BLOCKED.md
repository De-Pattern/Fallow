# Blocked

What could not be done, why, and what it needs.

## Pushing from the build session
- `git push origin main` still waits for a sign-in that the build session cannot give (tried again 13 December 2026: no answer in 60 s). Commits made there stay local until the owner runs `git push origin main` in a terminal of their own.

## Cleared
- Pushing to `main` (13 December 2026): the pushes from the build session appeared to hang on a sign-in, but `main` on GitHub was found level with the local `main` at `9ce0037`. It did not come from the build session: see above.
- The play link (13 December 2026): the first publishing run failed at `actions/configure-pages` because Pages was switched off. The owner set Pages to "GitHub Actions" and ran it again; both jobs passed. https://de-pattern.github.io/Fallow/ was then loaded headless on the build machine: "walk in" was offered after 37.5 s on a first visit over the network, the camp drew (1582 draw calls), no page errors and no failed requests. Not heard, and not opened by a person.

## The receiver has no live feed (14 December, brought up to date the same day)
Asked for: the camp's radio taking real radio, from the WebSDR at http://sdr.r9a.ru/. That receiver answers over plain http only, has no interface for other
programs, and its page script and stream are its author's; the game is published over https. So it cannot be wired in as it is, and not without the
operators' leave. What could be built was: the set tuned in hertz with real bands, modes and passband; a link to a gateway, off unless a build is given
one; live sound kept off the recorder unless the gateway says it may be kept; a stand-in gateway to prove it against. All of that is done and tested
against test tones only. What is still needed is the owner's to arrange: a receiver that may be driven (the operators' agreement, or a KiwiSDR), and a
small server over wss. The whole account and the four steps are in docs/RADIO-LIVE.md. No MP3 either: there is no encoder in a browser without adding
a library; files are WAV.

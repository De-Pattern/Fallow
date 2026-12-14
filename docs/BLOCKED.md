# Blocked

What could not be done, why, and what it needs.

## Pushing from the build session
- `git push origin main` still waits for a sign-in that the build session cannot give (tried again 13 December 2026: no answer in 60 s). Commits made there stay local until the owner runs `git push origin main` in a terminal of their own.

## Cleared
- Pushing to `main` (13 December 2026): the pushes from the build session appeared to hang on a sign-in, but `main` on GitHub was found level with the local `main` at `9ce0037`. It did not come from the build session: see above.
- The play link (13 December 2026): the first publishing run failed at `actions/configure-pages` because Pages was switched off. The owner set Pages to "GitHub Actions" and ran it again; both jobs passed. https://de-pattern.github.io/Fallow/ was then loaded headless on the build machine: "walk in" was offered after 37.5 s on a first visit over the network, the camp drew (1582 draw calls), no page errors and no failed requests. Not heard, and not opened by a person.

## The receiver cannot take a live feed from sdr.r9a.ru (14 December)
Asked for: the camp's radio piped in real time from the WebSDR at http://sdr.r9a.ru/. Checked: that site answers over plain http only (https does not answer).
The game is published over https, and a browser will not let an https page open an insecure stream, so it cannot work from the play link whatever is written.
It would need two things that are the owner's to arrange: the operators' leave to use their receiver from another site, and a relay served over https
(a small server that fetches their stream and passes it on). Until then the receiver's band is made in the engine: nine to thirteen stations a band, four bands,
with tuning, bandwidth, BFO and gain behaving as on a set. No MP3 either: there is no encoder in a browser without adding a library; files are WAV.

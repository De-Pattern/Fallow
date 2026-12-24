# Where the remaster stands

It is the game since version 0.41 (24 December 2026), on `main`. It was made on the branch `remaster` from 0.31 (`after-audit`), which stays as the way back.

- To make a release: raise the version, push `main` (the page at github.io follows), push `v<number>` (Windows, and Android unsigned) and `ios-v<number>` (iPhone). Then sign the Android file on the owner's machine (`docs/VERSIONS.md`).
- An iPhone file needs a Mac from GitHub, which is sometimes slow to come.
- To try the phone apps on an emulator and a simulator: a tag `check-<n>` (`.github/workflows/remaster-check.yml`).
- What the owner has to decide is in `TODO-OWNER.md`.
- Nothing has been listened to by a person here. Sound was checked by measurement only.

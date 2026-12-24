# Where the remaster stands

Version 0.41, on the branch `remaster`, made from 0.31 (`after-audit`): 0.40 (pre-release `remaster-2`) with everything the owner found while playing it on 23 and 24 December 2026 put right (`docs/VERSIONS.md` has the list). The files for players are on the pre-release `remaster-3`.

- To make a new set: raise nothing, push, and push a tag `remaster-<n>`. When the Android file is there unsigned, sign it on the owner's machine (`tools/android-sign.mjs sign`), commit `android/signed/remaster-<n>.bin`, push, and push `remaster-sign-<n>`.
- To try the phone apps on an emulator and a simulator: a tag `check-<n>` (`.github/workflows/remaster-check.yml`). It needs a pre-release `remaster-try1` to put its pictures on; make one first if it is gone.
- An iPhone file needs a Mac from GitHub. Five kinds are asked for at once and the first that comes makes it; the rest being cancelled is no fault.
- What the owner has to decide is in `TODO-OWNER.md`.
- Nothing has been listened to by a person. Sound was checked by measurement only.

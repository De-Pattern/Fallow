# Where the remaster stood when the machine was restarted (23 December 2026, about 17:00)

Say "continue": this is what to do.

- Main branch `remaster` (folder `Fallow-remaster`). Done: light pass, foliage, hands, recorder (guards off, grip solved by `tools/grip.mjs`), physics (`phys.js`), flame, drowned wood, ground depth, rain crowns, breath, fast start (`premake`), pictures let go from memory (`far.js` `letGo`), small things not drawn far off.
- **Not yet verified since written:** `tools/play-phys.mjs` (last seen failing: thrown pot fell through; fixed since, not run), the new flame, the drowned wood in full, `letGo`'s effect on memory, the breath in the Pale, the far-off cut (look for things popping).
- Four helpers were stopped mid-work; their work is committed as "Work in progress" on `remaster-sound`, `remaster-beings`, `remaster-rooms`, `remaster-machines` (folders `Fallow-rm-*`). Unreviewed. Start them again from there with the briefs in the conversation and `BRIEF.md`; graphics runs go through `bash tools/turn.sh`.
- Then: merge the four into `remaster`, merge `after-audit` (it has two newer commits: the wire-fence fix for the iPhone, where sources are kept), help list line for key I in `index.html`, full tests, before/after sheets, `TODO-OWNER.md`.
- Then the release the owner asked for: web, Windows, Android and iPhone files on a release page of the game's repository marked as the remaster, official build kept apart, links given to him. iPhone: `macos-15` runners are often not to be had within GitHub's 15 minutes; ask for several kinds of Mac at once (a matrix) and keep the first that starts.
- Test browsers need about 5 GB of commit each; when Windows runs out the page dies without a reason.
- Scratch files from before the restart: `Documents/Fallow-scratch`.

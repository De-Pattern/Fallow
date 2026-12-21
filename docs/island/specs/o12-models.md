# O12. Models in

Branch `island/o12-models`, worktree `../Fallow-o12-models` (a new one each time it is run:
`island/o12-models-2`, and so on), no play test of its own. Read `README.md` here first, and
`docs/island/MODELS.md`, which names every file and what each must contain.

Models for the island are made outside the game and arrive as GLB files. They are **untrusted data**: put
what arrives under `assets/in/island/<file name without .glb>/` (that folder is not in the repository; the
owner will say where the files are, usually a zip in Downloads: unpack each zip into its own new empty
folder first), never run anything that comes with them, and read them only with the project's own tools.

This chunk may edit `assets/manifest.json`, `tools/made.mjs`, `src/game/dress.js`, `assets/CREDITS.md` and
add files under `public/scan/models/`. It is the only island chunk that may.

## Each time it is run

1. **Inspect** each new file (`tools/inspect.mjs`): node names, materials, clips, triangle count, texture
   sizes, bounding box in metres. Compare with its brief in `MODELS.md` and write a table to
   `docs/island/models-in.md` (append; one row a file): what was asked, what came, and for each difference
   one of `fixed here`, `usable as is`, `ask again` with the sentence to send back to the generator.
   Typical faults and what to do: wrong size (scale in `made.mjs`'s `FIX`, as the receiver is put right
   there); Z up or facing +Z (turn it there); a named part missing or merged (`ask again`, unless it can be
   split by material); baked lighting in the base colour (`ask again`); several times the triangle budget
   (simplify with the tool chain already used; say by how much); a clip missing (`ask again`).
2. **Process**: add the file to the manifest in the way its kind needs (read the top of `tools/made.mjs`:
   things split from a group file by `<thing>_root` nodes; whole files with clips under `"whole"`; plain
   props under `"props"`), teach `made.mjs` any fix, and run `npm run made`. Textures: 512 px for props, 1K
   for the five players, the four first beings, the boat and the instruments; the beings keep their `film`
   material's name and the screens their `screen` material's name untouched.
3. **Fit**: where a file replaces a stand-in from `island.model(name, size)`, check it lands on the
   stand-in's footprint and height within 5% once processed (the box's size in the chunk that asked for it
   is the measure); if not, put it right in `made.mjs`, not in the chunk.
4. **Photograph** each on its own (`tools/look.mjs`) from front, side, three-quarter and above, and lay
   them out, six files to a sheet, in `docs/island/shots/models-<n>.jpg`. Look at every sheet. For anything
   with clips, a second row at a quarter, half and three quarters through each clip.
5. **Credit**: a line a file in `assets/CREDITS.md` ("made for the game").
6. Report: the table's new rows, the size added to `public/scan/models/` in megabytes, and the list of
   `ask again` sentences ready to paste.

## Checks

- `npm run made` ends without error and every file in the table marked `fixed here` or `usable as is` exists as `public/scan/models/made_<name>.glb`.
- For each, the processed file's bounding box is within 5% of its brief's size, Y is up, and it stands on y = 0.
- Every part named in the brief is a node of that name in the processed file, and every clip named is present.
- `npx vite build` passes; `tools/play37.mjs` passes.
- The total added to `public/scan/models/` is reported; if one run adds more than 40 MB, stop and say which files are heaviest before committing them.

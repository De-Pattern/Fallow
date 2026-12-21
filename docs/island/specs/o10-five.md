# O10. The five who follow

Branch `island/o10-five`, worktree `../Fallow-o10-five`, test `tools/play48.mjs`. Read `README.md` here
first, and section 6 of `PROPOSAL.md` ("The second kind"). The proposal calls these five **the consort**. Needs O2 (the boat's `seats()`) and O7 (the
forest's `ring()`) merged; uses `spots()` from the houses, office, mall and forest where those exist.

**They are silent in this chunk**, and so are their instruments: where one would sound, emit an event.

## Build (`src/island/five.js`)

1. **The five**, `island.model('player_skins' | 'player_lyre' | 'player_bow' | 'player_reed' |
   'player_harp', [0.7, 2.3, 0.6])`, each with its instrument (`inst_skins`, `inst_lyre`, `inst_lowbow`,
   `inst_reed`, `inst_tableharp`) attached at the hands as its `play` clip expects. Found seated on the five
   worn places round the forest's fire ring, four with instruments, `player_harp` with empty hands. They
   never speak and there is never any text from them. Their heads turn slowly to follow the walker
   (read how `creature.js` makes eyes follow).
2. **A state kept in the save** (`island.save('five', ...)`):
   `'waiting'` → `'asked'` → `'whole'` → `'following'` → `'aboard'` → `'crossing'` → `'ashore'` → `'seated'`.
   - `waiting`: `E` on any of them: `player_harp` plays `ask`. State `asked`. From now the option line, when
     the walker looks at any of the five, reads `find the two halves of its instrument   0 of 2`.
   - `asked`: `inst_tableharp_half_a` (the body) and `inst_tableharp_half_b` (the keyboard) each lie in four
     places chosen by a fixed seed from all the `spots()` available (if a building's chunk is not there yet,
     use the forest's and a few of your own on the streets). Looked at within 8 m, the option line names it:
     `E take: the body of a table harp` or `E take: a keyboard of small wooden keys`. One of each is enough;
     the others stay where they are and can be struck as things. Count shown as `1 of 2`, `2 of 2`.
   - With both: `E` on `player_harp` gives them: it plays `assemble`, the whole `inst_tableharp` is in its
     lap, an `'assembled'` event is emitted. State `whole`.
   - `whole`: `E` on any of them now reads `E ask them to come`. They `stand_up`. State `following`.
   - `following`: they walk after the walker in a line, 1.6 m apart, in the order skins, lyre, bow, reed,
     harp, carrying their instruments, on walkable ground only (use `land.groundH` and the layout's roads
     where there are any; they do not enter buildings or the cave: they wait at the door). If the walker is
     more than 60 m ahead they stop and wait, and come on when the walker is back within 25 m.
   - At a dock with the boat there, when the walker steps in: each walks to the dock's end and takes one of
     `boat.seats()` in turn (`boat_sit`). The walker cannot row until all five are seated, or the walker
     rows without them and they wait on the dock (`following` again). All seated: `aboard`, then `crossing`
     while under way.
   - When the walker steps out on the mainland they step out one at a time and follow again (`ashore`), to
     the camp fire (`land.SITES.camp`). Within 10 m of it they go to five places round it that are free
     (read `camp.js` and `lyrist.js` for what stands there; do not edit them; leave the walker's own place
     and the path to the table clear), `sit_down`, `sit_idle`. State `seated`. They stay for good.
   - They can also be led back onto the boat and to their own ring; `seated` holds wherever they last sat
     at either fire.
3. Export for others: `state()`, `seatedAt()` (the fire they sit at and each one's place, facing and hand
   bones), `on('assembled' | 'seated' | 'stood', fn)`, and `hands(i)` giving the two hand targets of player
   `i` in the instrument's own space, with `reach(i, left, right)` that moves the hands there by two-bone
   reach over the `play` clip (so someone else can put fingers on notes).
4. The dog (`dog.js`, read only): for one game day after they come ashore it keeps the walker between
   itself and them. If `dog.js` has no hook for a place to avoid, leave this out and say so.

## Checks (`play48`)

- Driving the states in order by the game's own keys and state reaches `seated` with all five within 5 m of the camp fire, none inside another, the table and the walker's seat unobstructed.
- The option line shows `0 of 2`, `1 of 2`, `2 of 2` at the right times, in fixed-width digits.
- In `following`, with the walker 100 m ahead, none of them moves for 5 s; back within 20 m, all move.
- Rowing off with three seated leaves two on the dock and the state `following`; returning seats them.
- A kept game made in each state loads into that state with everyone in place.
- `reach(2, a, b)` puts player 2's hands within 3 cm of two targets on its instrument.

## Pictures (`docs/island/shots/o10-five.jpg`)

The five at their ring; `ask`; a half lying in a room with its option line; the line of five on a street at
dusk; five seated in the boat mid-crossing; five round the camp fire.

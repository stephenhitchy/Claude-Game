# Working on After Hours

Instructions for any developer or AI assistant. New here? [HANDOFF.md](HANDOFF.md) first: `main` is empty, and it says
which branch is newest. Then [PROGRESS.md](PROGRESS.md) for the current state and the next task.

## Permission, set by the owner

- **Never merge, deploy, buy or publish without his say-so.** Pushing to a branch and opening a pull request is fine.
- **Maps are made one at a time, one phase at a time.** Stop after each phase and wait for him (MAP_DESIGN_STANDARDS.md, DEAD_LETTER_PROGRESS.md). Never delete an old one.
- **Free-for-all is the main mode** (his words, 27 December): no money, rings or vans in it, and nothing of the old mode deleted ([FREE_FOR_ALL.md](FREE_FOR_ALL.md)). No racing and no other new mode. One checkpoint at a time, then stop and show him.
- **Custom audio belongs to ChatGPT.** Keep its recordings, cue map, playback and build step as they are, and never replace one with a synthesized sound. New moments go in [AUDIO_EVENTS.md](AUDIO_EVENTS.md).
- **Do not change how far the bat sends people**, or anything else HANDOFF.md lists as approved.
- Not without asking: React Three Fiber, Drei, react-three-rapier, Blender MCP, Lemo-Opuscar.

## Direction, set by the owner

**[IDENTITY.md](IDENTITY.md) is the creative direction**: eight dysfunctional owls, one
nightclub, one bouncer, one disastrous night. Read it before adding anything a player
will see. The short version of the rest:

- **A desktop browser is the platform.** Chrome, Edge and Firefox, with a
  mouse and keyboard. Touch still works and must not be removed, but nothing
  waits for it and phone tests are optional.
- **Items: [WEAPON_ROSTER.md](WEAPON_ROSTER.md) decides, and wins over anything older, here too** (27 December 2026). Powerful, satisfying weapons, and comedy out of what happens next. No items that are one written joke. Seven are retired, eleven ideas cancelled, six waiting for a redesign. **No new weapons and no redesigns while maps are being designed.**
- **Be random and funny.** He gives creative freedom and wants it used: things that interact in ways nobody expects,
  rare weapons often, everything that knocks people about over the top.
- **Places are serious; owls are not.** Believable, worn, lit like somewhere real (ART_DIRECTION.md, first half). The next two lines are from before that and are about what happens, not how it looks.
- **Every map is a place of its own**: its own shape, a different number of levels, rooms and walls that divide it, and
  as many tricks no other map has as it can hold (MAPS.md).
- **Comedy is the point, not a coat of paint.** Every mode, including the
  planned ones, should be asked: what is the funniest thing the rules allow?
- **Deaths are big, and ridiculous.** Lots of health, green crosses to get it back, and being
  knocked out is an event: ten seconds, and you watch how it happened (his words, 25 December).
- **The street should look different at the end.** Prefer real destruction.
- **The game is 3D.** A Three.js city, a camera behind each player (or overhead, in Settings), and a cast
  of owls nobody could mistake for each other. The flat 2D view stays as a
  fallback and gets fixes, not features.
- **You must be able to tell what is happening.** You first, danger second,
  other players third, scenery last. Effects that hide owls are bugs.
- **Combat, weapons and the interaction system are shared.** Racing, heists
  and minigames reuse `sim/chaos`; they do not write their own.
- **Original look, exaggerated animation.** Both are top priorities, right
  after "multiplayer works".
- **The ground has levels.** Terrain is part of a map's layout, one list for the rules, the
  browser and both views (TERRAIN.md). It comes before every new mode, racing included.
- **Let physics write the jokes.** Never script a chain of events. Add an
  object with believable properties and let it find trouble.

## Commands

| Command | Does |
| --- | --- |
| `npm ci` | Install exactly what the lockfile says |
| `npm run dev` | Build, serve on :3000, rebuild on save |
| `npm run check` | Typecheck, unit and network tests, production build |
| `npm run test:e2e` | Browser tests against the last production build |
| `npm run bots -- CODE 3` | Send 3 bots into a room, for testing alone |
| `npm run load -- 5` | Measure the server with 5 full rooms (Linux) |
| `npm run chains` | Re-find the pinned chain reactions after a physics change |
| `npm run record -- hands --out=hands.mp4` | Films the built game itself, with everything on the screen, the real server and real keys. Slow (4 s a frame), staged, silent. `--dry` first: who is where, in a second |
| `npm run ffa -- deadletter players=8 rounds=8` | Whole free-for-all matches between computer players that hunt, and everything counted |
| `npm run lab -- name=A players=4,8 rounds=32 hits=1 trial=none` | Hundreds of matches on every core, one line of JSON each, the same draw whatever the rules. Then `npx tsx scripts/ffa/lab-report.ts A B`, and `weapons=8` for weapon by weapon (COMBAT_C1.md) |
| `npx tsx scripts/ffa/arsenal.ts trial=heavy hits=1` | What one hit of everything does to somebody standing still |
| `npx tsx scripts/ffa/building.ts` | What the load, the levers and the belts are fair about |
| `npx tsx scripts/ffa/upstairs.ts` | How often a bat puts somebody upstairs |
| `npx tsx scripts/ffa/camera-match.ts` | How often the camera behind you jumps, in real matches |
| `npm run arrivals` | Who can see whom from every starting place |
| `npx tsx scripts/ffa/plans.ts deadletter docs/dead-letter out.json` | Floor plans, sections and heatmaps from the map itself |
| `npm run film -- ffa --map=deadletter --players=8 --you=0 --camera=behind` | A free-for-all match in the real renderer. `--trial=well` for a trial and the fourteen items |
| `npm run film -- round --map=casino --you=0` | Film the real renderer to an mp4 (needs ffmpeg) |
| `npm run film -- staged:climb --you=0` | One staged moment with real rules (`film/staged.ts`, `film/yard.ts`, `film/tricks.ts`) |
| `npm run film -- round --map=manor --you=0 --camera=behind` | The same from behind them, which is how it is played now |
| `npm run jump`, `npm run reach`, `npm run arms` | What a jump is worth; what it opens up on every map; how many weapons there are and who uses them |
| `npm run catalog` | Writes ITEM_CATALOG.md from the registry and `scripts/catalog/items.ts`. A test fails if you forget |
| `npm run usage` | What bots do with each item over whole rounds: taken, used, who it saw off |
| `npm run look -- trolley:0.6 umbrella_open:-0.7:0.4 --out=x.jpg` | Photographs any prop model from any side (radians) |
| `npm run pads -- check` | Every platform on every map: level, clear, reachable. `-- move yard 9.1 6.4` finds it a better place |
| `npm run falls -- 2 8` | How many go over the edge on each map, and who gets the credit |
| `npm run previews -- yard` | A new picture of a map for the setup screen; `items` for the items; nothing for all of them |
| `npm run portable` | The whole game in one HTML file, server included: you and seven regulars. `-- --start=ffa:deadletter` to open on a mode and a map, `-- --yard` for a tour of 65 scenes. **This is how the owner plays it** |
| `npm run baseline -- after` | Film the same four fights every time, and count what hides you |
| `npm run sheet` | Character sheets: cast, all sides, silhouettes, faces |
| `npm run models -- casino` | Rebuild one 3D model from `scripts/models`; without a name, all of them, which takes minutes |
| `npm run crowd -- casino 8` | Rounds between computer players, counted: knock-outs, pace, floors used, cost of a tick |
| `npm run plan -- manor` | A map's floor plan as text, and what cannot be reached |
| `npm run still -- casino` | A picture from the built models. **Not the game's renderer**: for sessions without Three.js |
| `npm run flat` | Part of a round on every map in a browser, in the flat view. Needs no Three.js |

Run `npm run check` and `npm run test:e2e` before calling anything done.

## Structure

```
src/shared/          runs on both sides: no DOM, no Node APIs
  protocol.ts        every message, validated with Zod
  sim/               game rules: movement, arena, rounds, bots
  sim/chaos/         combat, weapons, props, physics, causes, deaths, jokes, and one file per map
  sim/ground.ts      every question about height. TERRAIN.md
src/server/          rooms, sockets, limits. Owns the truth.
  modes.ts           the list of things a room can play
src/client/
  net/               socket, clock, prediction, interpolation, local rounds
  stageTypes.ts      what a renderer has to provide
  render3d/          the 3D view. The only code that imports Three.js
  render/            the flat view, and the owl brain both views share
  plan.ts, tips.ts   what each map looks like flat, and what to try on it
  ui/                React screens
scripts/             build, dev server, bots, load test, models, sheets, filming
public/models/       built 3D models (ASSET_PIPELINE.md)
tests/               unit, integration (real sockets), e2e (real browser)
types/vendor.d.ts    stand-in library types, see DECISIONS.md #7
```

## Rules that matter

1. **The server decides.** Clients send what is being held down, never where
   they are or what they scored. Any new message needs a strict Zod schema and
   a test that tampering is rejected.
2. **Game rules stay in `src/shared/sim`** with no rendering, sockets or
   clocks. Use the seeded `Rng`, never `Math.random`.
3. **New modes implement `Round`** (`src/shared/sim/round.ts`) and register in
   `src/server/modes.ts`. Rooms must not learn about specific games.
4. **Change a message shape, bump `PROTOCOL_VERSION`.**
5. **Everything is bounded.** Objects, explosions, chain depth and history
   have hard limits in `chaos/settings.ts`. New effects respect them, and the
   fuzz test must keep passing.
6. **Never pause the simulation for effect.** Hit pauses, slow motion and
   zooms are drawn on one screen; the server does not wait.
7. **Cosmetic physics stays cosmetic.** Springs, loose limbs and ragdolls read
   the simulation and never write to it.
8. **Lists that travel are append-only.** `WEAPONS`, `THINGS`, `ZONE_KINDS` and
   `SNACKS` are sent by position. Add at the end.
9. **Everyone keeps playing.** Ten seconds of kill cam after a knock-out is the owner's
   choice and the longest anybody watches. No mode may put a player out for the rest of a round.
10. **Drinking is never part of the rules.** Prompts are optional, private to
   skip, and never affect results.
11. **Original work only.** Log every asset in ASSET_LICENSES.md.
12. **No secrets.** The repository is public and the game needs none.

## Conventions

- TypeScript strict mode. Relative imports include `.ts` or `.tsx`.
- Comments explain why, not what.
- Text players see follows the wording rules in ART_DIRECTION.md. Jokes follow
  HUMOR.md.
- New colours and sizes go in the tokens at the top of `styles.css` or `PAL`
  in `render/iso.ts`.
- Work on a new branch from the newest one and open a pull request into it. The branches are a
  straight line: put a fix on the newest, not in the middle.
- After changing a map's layout, rebuild its model and commit the `.glb`, once, when it is finished.
- Update PROGRESS.md in the same change. Add a DECISIONS.md entry when you
  pick one approach over another for a reason someone may question later.

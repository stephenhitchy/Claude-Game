# Working on After Hours

Instructions for any developer or AI assistant. Start with
[PROGRESS.md](PROGRESS.md) for the current state and the next task.

## Commands

| Command | Does |
| --- | --- |
| `npm ci` | Install exactly what the lockfile says |
| `npm run dev` | Build, serve on :3000, rebuild on save |
| `npm run check` | Typecheck, unit and network tests, production build |
| `npm run test:e2e` | Browser tests against the last production build |
| `npm run bots -- CODE 3` | Send 3 bots into a room, for testing alone |
| `npm run load -- 5` | Measure the server with 5 full rooms (Linux) |

Run `npm run check` and `npm run test:e2e` before calling anything done.

## Structure

```
src/shared/          runs on both sides: no DOM, no Node APIs
  protocol.ts        every message, validated with Zod
  sim/               game rules: movement, arena, rounds, bots
src/server/          rooms, sockets, limits. Owns the truth.
  modes.ts           the list of things a room can play
src/client/
  net/               socket, clock, prediction and interpolation
  render/            canvas city, owls, camera
  ui/                React screens
scripts/             build, dev server, bots, load test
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
5. **Everyone keeps playing.** No mode may leave a player watching for more
   than a few seconds.
6. **Drinking is never part of the rules.** Prompts are optional, private to
   skip, and never affect results.
7. **Original work only.** Log every asset in ASSET_LICENSES.md.
8. **No secrets.** The repository is public and the game needs none.

## Conventions

- TypeScript strict mode. Relative imports include `.ts` or `.tsx`.
- Comments explain why, not what.
- Text players see follows the wording rules in ART_DIRECTION.md.
- New colours and sizes go in the tokens at the top of `styles.css` or `PAL`
  in `render/iso.ts`.
- Work on a branch and open a pull request. Keep `main` deployable.
- Update PROGRESS.md in the same change. Add a DECISIONS.md entry when you
  pick one approach over another for a reason someone may question later.

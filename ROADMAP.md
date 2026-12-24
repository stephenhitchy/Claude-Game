# Roadmap

Each phase ends playable, tested and merged.

| Phase | Goal | State |
| --- | --- | --- |
| 0 | Architecture, docs, setup | Done |
| 1 | Online lobby and synchronised test arena | Done |
| 1.5 | PC first. Combat, chaos physics, deaths, comedy, destruction | Done, needs a real game night |
| 2 | Sabotage Speedway: one full course | **Next** |
| 3 | Minigame framework and three minigames | |
| 4 | Last Call Racing: one track, items, drifting, pit stops | |
| 5 | More tracks and championship scoring | |
| 6 | Bar Crawl city and economy | |
| 7 | Getaway heist | |
| 8 | Last Elevator and more minigames | |
| 9 | Unified After Hours championship | |
| 10 | House rules, rivalries, statistics, awards | |
| 11 | Art, music, transitions, cinematics | |
| 12 | Performance, balance, accessibility, security, release | |

## What every mode inherits

Each planned mode keeps its original goal and gets the Phase 1.5 systems:
`ChaosWorld` for objects and blame, the weapon registry, death films, the
announcer, awards and certificates. A mode is ready when it has produced at
least one death nobody planned.

## Phase 2 in more detail

1. `SpeedwayRound` implements `Round`: three lanes, auto-run, jump, slide,
   seeded obstacle segments, checkpoints, finish order. Keyboard first.
2. Obstacles are `THINGS`, so they can be knocked loose into the runners behind.
3. Weapons from the registry, with `modes: ['speedway']` where they fit.
4. Falling behind respawns you a little ahead of the camera, never out.
5. A course scene for `Stage`.

## Growing Phase 1.5

These can happen between phases, in any order:

- More Questionable Decisions, one at a time (WEAPONS.md)
- More rare deaths (ANIMATION.md)
- A second district with its own things to break
- Controller support: `input.ts` already turns every device into the same
  actions, so this is one more reader
- **Replays and highlights** (COMBAT.md has the plan). Rounds are already
  repeatable from a seed and inputs, and certificates already store the tick

## Later technology

Three.js, Rapier, Tiled, Blender and pre-rendered cinematics are not in use.
Reconsider Tiled when there are several maps to edit (Phase 5 or 6) and
cinematics in Phase 11.

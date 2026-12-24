# Roadmap

Each phase ends playable, tested and merged.

| Phase | Goal | State |
| --- | --- | --- |
| 0 | Architecture, docs, setup | Done |
| 1 | Online lobby and synchronised test arena | Done, needs testing on real phones |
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

## Phase 2 in more detail

1. Mode picker in the lobby; `Room.start` takes a mode.
2. `RoundSnapshot` becomes a union by mode.
3. `SpeedwayRound`: three lanes, auto-run, jump, slide, swipe controls,
   seeded obstacle segments, checkpoints, finish order.
4. Two sabotage items through a small item registry that Phase 4 can reuse.
5. A course scene for `Stage`.

## Later technology

Three.js, Rapier, Tiled, Blender and pre-rendered cinematics are not in use.
Reconsider Tiled when there are several maps to edit (Phase 5 or 6) and
cinematics in Phase 11.

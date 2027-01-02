# Roadmap

Each phase ends playable and tested. **Nothing has been merged yet**: every phase so far is an open pull request (HANDOFF.md). The next task is in
[PROGRESS.md](PROGRESS.md), "Next".

| Phase | Goal | State |
| --- | --- | --- |
| 0 | Architecture, docs, setup | Done |
| 1 | Online lobby and synchronised test arena | Done |
| 1.5 | PC first. Combat, chaos physics, deaths, comedy, destruction | Done, needs a real game night |
| 1.6 | 3D rendering, a camera each, playable visual prototype | Done. Owner: "a big jump in the right direction" |
| 1.7 | The full 3D cast, exaggerated animation, customisation | Done |
| 1.8 | Complete 3D environment, effects, Hoot Loot, display, readability | Done |
| 1.9 | Interactive lobby, bigger map, multiplayer playtesting | Built. Never played by two people |
| **FFA** | **Free-for-all as the main mode** (FREE_FOR_ALL.md), and one exceptional map for it at a time | **Now.** Dead Letter's greybox is approved and paused. Bellcap Hollow has a greybox on Codex's branch |
| 1.95 | Identity, personality and game feel (IDENTITY.md, PHASE_BRIEF.md) | Paused for the above |
| 2.1 | Weapon feel: how everything is held, kicks, lands and leaves marks (WEAPON_FEEL.md) | Done: all fourteen famous weapons, and twelve ways to be knocked out by them |
| | The weapon rework: thirteen kept, six redesigned, two given to maps, seven retired (WEAPON_ROSTER.md) | **Planned, not started.** When he says so |
| 2.0 | The Hall of Fame: fourteen items after famous ones in other games (HALL_OF_FAME.md). A number, not Phase 2 | Built. Sounds to come |
| 2 | Sabotage Speedway: one full course | **Not until the owner approves all of 1.95** |
| 3 | Minigame framework and three minigames | |
| 4 | Last Call Racing: one track, items, drifting, pit stops | |
| 5 | More tracks and championship scoring | |
| 6 | Bar Crawl city and economy | |
| 7 | Getaway heist | |
| 8 | Last Elevator and more minigames | |
| 9 | Unified After Hours championship | |
| 10 | House rules, rivalries, statistics, awards | |
| 11 | Art, more music, transitions, cinematics | One tune is in already |
| 12 | Performance, balance, accessibility, security, release | |

## 1.95: whose game is this

Eight checkpoints, A to H. One at a time, each looked at by him before the next.

| | What | State |
| --- | --- | --- |
| A | Audit and baseline | Done (PR 4) |
| B | See yourself, see the danger | Done (PR 4). **He likes the camera** |
| C | The cast, one owl at a time | Not started |
| D | A street that joins in | Most of it built (PR 5), and every map has gone further since. Left: roof decorations, balconies as such, traffic lights, karaoke machines |
| E | The Guest List, then Act Natural | The Guest List is **approved and postponed** until he has reviewed the maps. Neither is started |
| F | Paper from a night out: menus | Not started |
| G | Comedy that knows what happened | Not started |
| H | The Incident Report | Half: highlights are built (PR 7). Following a chain link by link, security-camera styling and an incident report are not |

On 25 December 2026 he put **the ground, the maps and the events** ahead of the rest. What came of that:

| | What | State |
| --- | --- | --- |
| D1 | Jumping, gliding, falling, landing | Built (PR 6) |
| D2 | Floors at any height, and things that move, bounce, carry, blow, break and open | Built (PR 6, 10, 15). Left: one table saying what every material does, and escalators |
| D3 | The Roost District, and then maps of other kinds | Built: thirteen maps (PR 9, 11, 13, 14, 15). Left from his first list: an outdoor concert, an underground station |
| D4 | Weapons that use the terrain | Built (PR 22). Swinging from the grapple is left to try |
| D5 | What it looks like | Built for every map (PR 13 to 15) |
| D6 | Balance across all of it | Needs people |

Also asked for since, and built: highlights, 300 health and food, the kill cam, a better display (PR 7, 8), big events on every map (PR 12).

## More weapons, and things that meet things

His brief of 26 December 2026: "The most memorable moments should come from unexpected combinations and physical chain reactions." **ITEM_CATALOG.md is the list of every item**, with what each is like and how far it has got.

| | What | State |
| --- | --- | --- |
| W1 | Every item written down; the old ones finished against the terrain; the **Suspicious Umbrella** and the **Shopping Cart** | Built (PR 22) |
| W2 | **Office Chair** | Built (PR 25) |
| W3 | **Return Label** and the **Emotional Support Goose** | Built (PR 25) |
| HoF | The **Hall of Fame**: fourteen serious items after famous ones in other games. His spring glove became the Piston Fist | Built. Sounds to come |
| W4 | From the seventeen, if he says so: Fire Extinguisher (the chair is waiting for it), Industrial Banana Peel with Bar of Soap, Boomerang, Giant Magnet, Portable Tornado | Proposed |
| W5 | The rest that look worth it: Chicken Cannon, Body Swap Remote, Alien Abduction, Call Your Mother, Bear Trap, Instant Wall, Paparazzi Camera, Spare Tire | Proposed |
| W6 | Hard ones: Portable Hole, Refund Receipt. And Gambling Addiction, under another name | Proposed, and doubtful |

More kinds of item never means more items: the platforms and how fast they fill do not change (`supply.test.ts`).

## What is left from earlier phases

- The first hand-made Blender model, to prove that path (1.7)
- Real measurements on real PCs (PERFORMANCE.md), then a real game night (1.9)

## What every mode inherits

Each planned mode keeps its original goal and gets the shared systems: `ChaosWorld` for objects and blame, the weapon registry, deaths, the announcer, awards,
certificates, highlights, and the 3D renderer, camera and cast. A mode is ready when it has produced at least one death nobody planned.

## Phase 2 in more detail

1. `SpeedwayRound` implements `Round`: three lanes, auto-run, jump, slide, seeded obstacle segments, checkpoints, finish order. Keyboard first.
2. Obstacles are `THINGS`, so they can be knocked loose into the runners behind.
3. Weapons from the registry, with `modes: ['speedway']` where they fit.
4. Falling behind respawns you a little ahead of the camera, never out.
5. A course scene for `Stage3`.

## Any time

- More Questionable Decisions, one at a time (WEAPONS.md)
- More rare deaths (ANIMATION.md)

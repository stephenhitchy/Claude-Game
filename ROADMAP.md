# Roadmap

Each phase ends playable, tested and merged.

| Phase | Goal | State |
| --- | --- | --- |
| 0 | Architecture, docs, setup | Done |
| 1 | Online lobby and synchronised test arena | Done |
| 1.5 | PC first. Combat, chaos physics, deaths, comedy, destruction | Done, needs a real game night |
| 1.6 | 3D rendering, a camera each, playable visual prototype | Built. Owner: "a big jump in the right direction" |
| 1.7 | The full 3D cast, exaggerated animation, customisation | **Built.** Lighter models and all deaths included |
| 1.8 | Complete 3D environment, effects, Hoot Loot, HUD redesign, readability | Done, bar a minimap |
| 1.9 | Interactive lobby, bigger map, performance, multiplayer playtesting | **Built, unplayed**: lobby, bouncer, ending, The Strip, cash van, falling duck, small map, music |
| 1.95 | Identity, personality and game feel (IDENTITY.md) | **Now.** A, B and most of D built, and the ground (TERRAIN.md) begun |
| 2 | Sabotage Speedway: one full course | Not until the owner approves 1.95 |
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

## 1.7: the cast

Done: Vex, Big Tony, Kevin, Windows 98 and Pablo; a slip, flight, landing, reel,
swing, run and ending for each of the eight; limbs with weight; every death in 3D;
lighter models for shadows and distance. Still to do:

- The first hand-made Blender model, to prove that path

## 1.8: the city and the screen

Done: the HUD (portrait and health bottom left, weapon and cooldowns bottom right,
placement and loot top left, faces in the knock-out feed), wreckage that loses its
colour, loot piles, rings to capture (GAME_DESIGN.md), and people inside the shop
windows. Left over:


## 1.9: the place

Done: a lobby you can walk around in, something there for each owl to do, a dressing
room, the bouncer, an ending outside The Roost, a second and bigger street with a small
map, and a cash van that takes turns with the ring. Still to do:

- Real measurements on real PCs (PERFORMANCE.md), then a real game night

## 1.95: whose game is this

Eight checkpoints, A to H, in IDENTITY.md. What the game lacked before it, in AUDIT.md.
Built: A, B, and most of D with eleven weapons.

**On 25 December 2026 the owner put terrain ahead of everything else.** The order now, one checkpoint at a time, each
looked at by him before the next (TERRAIN.md, TERRAIN_BRIEF.md):

1. D1, jumping and falling, and the smallest useful part of D2, floors and ramps, in a test yard. **Built, waiting for him.**
2. The rest of D2: materials, bouncy and moving surfaces, going underground.
3. D3, The Roost District: a new map of about 40 by 32, in plain boxes. Plaza, garage and one landmark first.
4. D4, weapons that use all that. D5, what it looks like. D6, balance.
5. **Then E, The Guest List**: approved, postponed, not cancelled (GUEST_LIST.md).
6. The rest of 1.95: C, F, G and H.

No racing and no other new mode before he has reviewed the terrain.

## What every mode inherits

Each planned mode keeps its original goal and gets the shared systems:
`ChaosWorld` for objects and blame, the weapon registry, deaths, the announcer,
awards, certificates, and the 3D renderer, camera and cast. A mode is ready when
it has produced at least one death nobody planned.

## Phase 2 in more detail

1. `SpeedwayRound` implements `Round`: three lanes, auto-run, jump, slide,
   seeded obstacle segments, checkpoints, finish order. Keyboard first.
2. Obstacles are `THINGS`, so they can be knocked loose into the runners behind.
3. Weapons from the registry, with `modes: ['speedway']` where they fit.
4. Falling behind respawns you a little ahead of the camera, never out.
5. A course scene for `Stage3`.

## Any time

- More Questionable Decisions, one at a time (WEAPONS.md)
- More rare deaths (ANIMATION.md)
- Controller support: `input.ts` already turns every device into the same
  actions, so this is one more reader
- **Replays and highlights** (COMBAT.md has the plan)

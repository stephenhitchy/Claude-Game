# Dead Letter: where it stands

**Phase B, the playable greybox: approved. Phase C: the owner has played it once, and took C1 as a starting point for testing, its balance provisional ([COMBAT_C1.md](COMBAT_C1.md)). Checkpoint C2A, controls and pickups: built, waiting for him** ([COMBAT_C2.md](COMBAT_C2.md)). **Do not start C2B, C2C, another checkpoint, final art, or another map until he says so**, in words about it.

| Phase | State |
| --- | --- |
| A. Research and design | Done and approved, 27 December 2026: **The Well** |
| A.1. What free-for-all changes | Done: [FREE_FOR_ALL.md](FREE_FOR_ALL.md) |
| B. Playable greybox | Done and approved, 27 December 2026 |
| **C. Combat, movement and gameplay validation** | C1, combat identity, power and pacing: taken as a starting point, not yet approved as balance. **C2A, E, fire and Shift: built, waiting.** C2B (finding a weapon) and C2C (being thrown about) are written down in [COMBAT_C2_BRIEF.md](COMBAT_C2_BRIEF.md) and **not started** |
| D. Art direction vertical slice | |
| E. Signature interactions | Three are prototyped already, because he asked for that in B |
| F. Full environment art | |
| G. Destruction and polish | |
| H. Final validation | |

## Branch

C2A is on `feat/map-01-phase-c2a`, a draft pull request into C1's. C1 is on `feat/map-01-phase-c1`, a draft pull request into the next one. Phases A and B are `feat/map-01-dead-letter`, from `feat/phase-2.1-weapon-feel` at `a1deb80` (PR 31), which has the Hall of Fame (PR 30), weapon feel and ChatGPT's audio up to PR 29. Pull request 32 into `feat/phase-2.1-weapon-feel`, as a draft. **Not merged, not deployed. No old map or mode is changed or removed.**

## Read, in this order

1. This page. 2. [FREE_FOR_ALL.md](FREE_FOR_ALL.md), the mode. 3. [DEAD_LETTER.md](DEAD_LETTER.md), the map. 4. [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md) before touching a number. 5. [MAP_DESIGN_STANDARDS.md](MAP_DESIGN_STANDARDS.md). His words: [DEAD_LETTER_BRIEF.md](DEAD_LETTER_BRIEF.md), then [FREE_FOR_ALL_BRIEF.md](FREE_FOR_ALL_BRIEF.md).

## What he has to decide

1. **The trial**: heavier power weapons that only come up in the Well. Keep it, keep part of it, or not. COMBAT_C1.md.
2. **Pull request 33** has the second weapon feel milestone and is not in this branch. He says when the two are put together. Until then the big hits do not look as big as they are.
3. **Whether a new room starts on free-for-all.** One word in `server/room.ts`.
4. **Textures and stored light**, before Phase D. DECISIONS.md 126.

## Built in Phase B

- **The mode**, as a class of its own: points, sudden death, a scoreboard on Tab, who gets the point for a fall or a machine, fresh starting places every match, computer players that hunt.
- **The map**, four floors and two ways under and over the middle, every room with a reason to go and a reason to leave.
- **Three things that move**: a sorter that turns round, parcels that go round on it, and a container on the crane that somebody can drop. Also a freight lift, and a belt out through the wall.
- **Tools**: `npm run ffa`, `npm run arrivals`, `scripts/ffa/plans.ts`, and film scenes `load`, `sorter`, `lockers`, `freight`, `fence`.
- **For the overhead camera and the flat view**: floors above you are taken off, and walls in front of you go thin, on this map only.

## Decisions since Phase A

DECISIONS.md 128 to 150. "What changed from the approved design, and why" in DEAD_LETTER.md is the list for the map.

## Rejected on the way

- **Low cover between 0.6 and 1.9.** It shows a head that cannot be hit.
- **Trenches 1 deep**, for the same reason.
- **Slopes out of the Well on four sides.** They ended in a lip. Now one slope that finishes, and a jump anywhere else.
- **Fewer platforms for two players.** Four instead of six made the longest waits shorter (one in ten took over 11 to 14 s to meet, against 27) and eliminations no more frequent. 30 matches each, so the first may be luck. An empty platform with no reason to be empty is a worse thing to explain, so all six stay on.
- **A cleverer way of choosing where people start**, without moving the places. It barely helped (DECISIONS.md 131).
- **A shorter or longer time out than 3 seconds.** 1.5 gave 0.68 eliminations a player a minute and 5 gave 0.60, against 0.59. Nothing to choose, so his number stays.
- **Closing part of the map for two players.** Tried in Phase A, and worse.

## Known issues

"What is weak" in DEAD_LETTER.md. In the code:

- `Hunter` cannot use the best of the map: no riding parcels, no baiting under the load.
- The map has no ambience, no weather and no recorded sound for its machinery (AUDIO_EVENTS.md).
- In the flat 2D view, tall things now and then come out in strips where they stand in front of a belt. It can be played and read.

## What the owner has said

- 27 December: the brief. Quality before speed. One phase, then stop.
- 27 December, evening: **he approves the greybox and The Well**, "extremely happy with the direction", and asks for C1. Weapons of clearly different power, some of them frightening; no permanent change to balance before he has seen it; stop after C1.
- 27 December: **free-for-all is the main mode. The Well is approved. No capture rings on it.** Prototype the conveyor, the moving cover and one more. "I want quality to determine when this phase is complete."

## Next checkpoint

His answer about C1. Then, if he agrees, people play it with the checklist in COMBAT_C1.md, and what they say decides C2. Nothing is decorated.

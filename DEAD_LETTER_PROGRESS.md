# Dead Letter: where it stands

**Phase B, the playable greybox: built, waiting for the owner.** You can choose it in a room and play free-for-all on it. **Do not start Phase C, final art, or another map until he says so**, in words about it.

| Phase | State |
| --- | --- |
| A. Research and design | Done and approved, 27 December 2026: **The Well** |
| A.1. What free-for-all changes | Done: [FREE_FOR_ALL.md](FREE_FOR_ALL.md) |
| **B. Playable greybox** | **Built, 27 December 2026. Not yet approved** |
| C. Combat and movement validation | Not started, not approved |
| D. Art direction vertical slice | |
| E. Signature interactions | Three are prototyped already, because he asked for that in B |
| F. Full environment art | |
| G. Destruction and polish | |
| H. Final validation | |

## Branch

`feat/map-01-dead-letter`, from `feat/phase-2.1-weapon-feel` at `a1deb80` (PR 31), which has the Hall of Fame (PR 30), weapon feel and ChatGPT's audio up to PR 29. Pull request 32 into `feat/phase-2.1-weapon-feel`, as a draft. **Not merged, not deployed. No old map or mode is changed or removed.**

## Read, in this order

1. This page. 2. [FREE_FOR_ALL.md](FREE_FOR_ALL.md), the mode. 3. [DEAD_LETTER.md](DEAD_LETTER.md), the map. 4. [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md) before touching a number. 5. [MAP_DESIGN_STANDARDS.md](MAP_DESIGN_STANDARDS.md). His words: [DEAD_LETTER_BRIEF.md](DEAD_LETTER_BRIEF.md), then [FREE_FOR_ALL_BRIEF.md](FREE_FOR_ALL_BRIEF.md).

## What he has to decide

1. **The greybox.** Go on to Phase C, or change something first.
2. **300 health and first to 20.** Between computer players nobody has ever reached 20 in six minutes. I would start with harder hits, which is very nearly 240 health, and first to 10. Both are already in the room settings (FREE_FOR_ALL.md, "Do the numbers work").
3. **Whether a new room starts on free-for-all.** One word in `server/room.ts`.
4. **Textures and stored light**, before Phase D. DECISIONS.md 126.

## Built in Phase B

- **The mode**, as a class of its own: points, sudden death, a scoreboard on Tab, who gets the point for a fall or a machine, fresh starting places every match, computer players that hunt.
- **The map**, four floors and two ways under and over the middle, every room with a reason to go and a reason to leave.
- **Three things that move**: a sorter that turns round, parcels that go round on it, and a container on the crane that somebody can drop. Also a freight lift, and a belt out through the wall.
- **Tools**: `npm run ffa`, `npm run arrivals`, `scripts/ffa/plans.ts`, and film scenes `load`, `sorter`, `lockers`, `freight`, `fence`.
- **For the overhead camera and the flat view**: floors above you are taken off, and walls in front of you go thin, on this map only.

## Decisions since Phase A

DECISIONS.md 128 to 136. "What changed from the approved design, and why" in DEAD_LETTER.md is the list for the map.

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
- 27 December: **free-for-all is the main mode. The Well is approved. No capture rings on it.** Prototype the conveyor, the moving cover and one more. "I want quality to determine when this phase is complete."

## Next checkpoint

His answer. Then Phase C: people play it, the measures in DEAD_LETTER_TESTING.md are met or argued with, and nothing is decorated.

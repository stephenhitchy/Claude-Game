# Dead Letter: where it stands

**Phase A, research and design: finished, waiting for the owner.** Nothing in the game has changed. **Do not start Phase B until he says so**, in words about Phase B.

| Phase | State |
| --- | --- |
| **A. Research and design** | **Done, 27 December 2026. Not yet approved** |
| B. Playable greybox | Not started, not approved |
| C. Combat and movement validation | |
| D. Art direction vertical slice | |
| E. Signature interactions | |
| F. Full environment art | |
| G. Destruction and polish | |
| H. Final validation | |

## Branch

`feat/map-01-dead-letter`, from `feat/phase-2.1-weapon-feel` at `a1deb80` (PR 31), which has the Hall of Fame (PR 30), weapon feel and ChatGPT's audio up to PR 29. The changes from PR 25 came in with PR 27, and those from PR 28 with PR 29. Pull request 32 into `feat/phase-2.1-weapon-feel`, as a draft. **Not merged, not deployed. No old map is changed or removed.**

## Read, in this order

1. This page. 2. [DEAD_LETTER.md](DEAD_LETTER.md), the design. 3. [ART_DIRECTION.md](ART_DIRECTION.md), first half. 4. [MAP_DESIGN_STANDARDS.md](MAP_DESIGN_STANDARDS.md). 5. [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md) before touching a number. His words: [DEAD_LETTER_BRIEF.md](DEAD_LETTER_BRIEF.md).

## What he has to decide

1. **The layout.** The Well, or something else. Phase B builds it in plain boxes.
2. **Two rules**, both only for maps that ask: starting places chosen afresh each round, and a list of places the capture ring may land. The first would be good for the older maps too, if he wants it there.
3. **Textures and stored light**, before Phase D. DECISIONS.md says the game has none.

## Decisions so far

| | Why | Instead of |
| --- | --- | --- |
| The premium weapon is at the bottom, in the Well | On the kit's high rail it was 4% of what was taken, and the strongest place would hold the best reward | The rail; Control; the crane |
| Upstairs is 3.6 above the floor | Out of reach of a flap (3.02), and room for the camera | 2.8, which is reachable by 0.22 |
| Trenches and well are 1 deep | At 1.9 the camera was squeezed to 1.8 tiles | A deeper, more dramatic pit |
| The sorter is stepped on to, not climbed | It is a floor that moves, and everybody will use it | A waist-high belt |
| 34 x 29 | Worst walk 6.6 s against 8.4 | 42 x 32 |
| The building is shut, with two openings | Bat hits that leave the map: 19% to 3% | Open south and east, like every older map |
| Nothing on the crane | It is already the best view and the fastest way | A weapon up there |
| Not a mirror | You need to know where you are | The kit's left and right |

## Rejected

- **Three other layouts**: The Loop, Cross-Dock, The Stack. Compared in DEAD_LETTER.md, still in `scripts/study`.
- **Shutting the yard and plant for two players**: first blow went from about 10 seconds to 31.
- **A cleverer rule for coming back**: no better than today's in three tries.
- **Driving forklifts, scanners that do something, shutters, tubes, a glass walkway**: DEAD_LETTER.md says why for each.

## Known issues

See "Risks" in DEAD_LETTER.md and "What is weak" in DEAD_LETTER_TESTING.md. The first three to settle in a greybox: an owl drawn at 1.7 to 2.0 going under a belt with 1.13 of room; the camera in the yard; two rooms nobody visits.

**Found in the game on the way, not fixed, because Phase A changes nothing**: a map with no drains stops the round with an error (`oddities.ts`, `holes[0]!`). No current map has none.

## What the owner has said

- 27 December: the brief. The kit is a proposal to be criticized. Quality before speed. One phase, then stop.
- Nothing yet about this design.

## Next checkpoint

His answer. Then Phase B: the recommended layout as a real map that is **left out of Auto**, plain colors, the two rules above if approved, footage from behind and from overhead, and a stop.

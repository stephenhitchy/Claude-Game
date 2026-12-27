# How we design maps

The standard for every map from Dead Letter on. **One map at a time, one phase at a time, and stop after each for the owner.** He would rather have one exceptional map than a dozen average ones.

The numbers come from the game's own code, measured on 27 December 2026. If movement, the camera or a weapon changes, measure again (`npm run jump`, `scripts/study/measure.ts`) and change this page.

## Phases

| | | Ends with |
| --- | --- | --- |
| A | Research and design | Three layouts compared, one recommended, floor plans, art direction, risks, what to measure |
| B | Playable greybox | Footage from behind and from overhead. Plain boxes, no art |
| C | Combat and movement, tested | The measures below, against older maps on the same settings, and what people said |
| D | One finished corner | Three screenshots and a video from the real cameras. Nothing else decorated until he says yes |
| E | What moves and breaks | Each one shown to be understood, wanted and in step on every screen |
| F, G, H | All of the art; destruction and polish; final checks | Each its own stop |

General approval of the project is not approval of the next phase.

## The sizes

| What | Number | So |
| --- | --- | --- |
| Running | 5.4 tiles a second. A dash is 13.5 for 0.17 s, every 1.8 s | Nowhere should be more than about 7 seconds from anywhere |
| Stepping up | 0.28 without jumping | Kerbs, belts and platform edges stay under it |
| A jump | 1.89 up, 4.9 along. Gets on to 2.16 | **Plainly possible: up to 1.7** |
| With a flap | Gets on to 3.02 | **A shortcut that takes skill: 1.9 to 2.7. Plainly not: 3.3 or more.** Nothing between those |
| Upstairs | 3.6 above the floor below | 3.35 of room under it. The camera rides 2.4 above your feet |
| An owl | **Collides as 1.1 tall, is hit up to 1.3, is drawn 1.7 to 2.0** | Low cover 1.2 to 1.4 hides what can be hit and shows a head. Cover that hides you: 2.2. Passages: 2.3, or owls need a pose for it |
| Corridors | 1.3 is the least. 2.5 is the least for a fight, and 4 for a good camera | |
| Doors | 2.4 to 3.6 wide | One is a choke, two are a room |
| A trench or a well | 1 deep, no more | The camera clears the lip. At 1.9 it did not, and was squeezed to 1.8 tiles away |
| Ramps | 0.6 up for each tile along | Steeper than 0.8 and computer players will not |
| The bat | 15 tiles on open ground | The main room wants 15 clear in one direction. That is what makes a hit funny |

**How far things reach**: fists and bats under 2, maul 3, mic and piston 5.6, magnum 16, gold rifle 17, bow 22, Sunlance 34, Longwatch 44. So: rooms under 8 for the first four, a hall of 12 to 20 for the middle, and **one** long line that is broken by cover.

## Rules

1. **Everything has a reason to be there.** Start from how the real building works, then make it fight well. Simpler than the real one: rooms nobody needs are rooms people get lost in.
2. **Every room has a job no other room has.** If two rooms can swap names, one of them goes.
3. **Not a mirror.** This is everyone for themselves. A mirror is for two teams, and here it only makes both ends look alike.
4. **Three ways into anything worth holding**, and at least one that whoever is holding it cannot watch.
5. **No place sees everything.** At most 5 of the pickups from any one spot, and about half of the map from the very best.
6. **The strongest place and the best reward are not the same place.**
7. **The full heal is far from the premium weapon.**
8. **Two ways round the main fight, and one through it.**
9. **A dead end needs a reward worth the risk.**
10. **The edge is a place, not a side.** Shut the building. Leave a few openings that everybody can see are openings. On our older maps a fifth of all bat hits leave the map, wherever you stand.
11. **If the map changes, it warns, it stays changed, and everybody can still get everywhere.**
12. **Danger shows before it hurts**: paint, light, sound, then the thing.
13. **What an interaction does must be useful on purpose.** If nobody would ever set it off to win, it is decoration.
14. **The place is serious. What happens in it is not.** No joke props. See ART_DIRECTION.md.

## Pickups

Six weapon platforms, one of them premium, four heals and a full one, for a map of 1,000 tiles. Change it when testing says so. Nothing scattered on the floor. A platform that is empty shows how long until it is not.

## Starting places

- At least 16, all level, clear and with a way out in two directions.
- **Different every round, and not by slot.** Until the rule changes, slot n starts at place n: then at least make the first four far apart.
- No two of the first places in sight of each other. Seven to ten tiles apart is right: enough to breathe, not enough to be bored.
- Nobody starts next to the premium weapon.

## Before calling a layout good

    npx tsx scripts/study/measure.ts deadletter                      the plan alone, 10 seconds
    npx tsx scripts/study/measure.ts deadletter bots 16 proposed     and rounds between computer players
    npx tsx scripts/study/measure.ts casino bots 16                  an old map, the same way
    npx tsx scripts/study/slots.ts                                   who starts where on every map
    npx tsx scripts/study/draw.ts docs/dead-letter /tmp/st           the drawings, from the same numbers

- A new study is a file like `scripts/study/deadletter.ts`. Nothing in the game imports it.
- **Sixteen rounds, not six.** With six, two sets of rules on nearly the same layout looked twice as different as they were: 0.36 and 0.71 knock-outs, against 0.49 and 0.55 with sixteen.
- Every map needs at least one drain in `holes`. The game stops without one.
- `block()` takes the height of the **top**, not of the wall.
- Computer players say whether people meet, where they go and what they pick up. **They do not say whether it is fun.** Neither does a test that passes.
- Say what was not tested, every time.

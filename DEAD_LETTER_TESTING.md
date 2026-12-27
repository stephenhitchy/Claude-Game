# Dead Letter: testing

What has been measured, how, and what the next phases have to reach. The design: [DEAD_LETTER.md](DEAD_LETTER.md).

## How

`scripts/study/measure.ts` takes a layout and asks the game's own code about it: `Nav` for walking, the real walls for sight, `Chase` for the camera, `stepBody` for a hit with a bat, and whole `Mayhem` rounds between `Bot`s. It is the same code that runs on the server. The layouts are not registered as maps.

| Measure | What was asked |
| --- | --- |
| On foot | 160 random pairs of places, and every starting place to every pickup |
| Seen from one place | A grid of 238 places, each against each, chest to eye |
| Camera | The same places, eight directions, medium zoom, the pitch everybody starts with. "Squeezed" is under 2.1 tiles, where your owl starts to fade |
| Being hit | The same places, eight directions, a bat on Party, unhurt |
| Rounds | 16 of two minutes, for each of 2, 4, 6 and 8 computer players, seeds 7 to 112. Party rules, Balanced supply |

**How much is luck.** Eight players for 16 rounds is 256 minutes of play and about 140 knock-outs, so 0.55 a minute is give or take 0.05. For two players there are about 15, and that number means very little.

## The recommended layout

| | 2 | 4 | 6 | 8 | For Phase C |
| --- | --- | --- | --- | --- | --- |
| First blow, usual | 11.5 s | 7.2 s | 5.5 s | 5.2 s | 8 s for two, 4 s for eight |
| Nine in ten have fought by | 28 s | 17 s | 12.5 s | 12 s | 20 s, 10 s |
| Knock-outs a minute each | 0.28 | 0.40 | 0.39 | 0.55 | 0.7 or more at eight |
| Of those, over an edge | 44% | 55% | 24% | 21% | 15 to 25% at any number |
| Nobody within 8 tiles | 58% | 41% | 31% | 26% | 22% at eight |
| A long gap between fights (one in ten is longer) | 14 s | 13 s | 10 s | 9.6 s | 9 s at eight |
| Time upstairs | 22% | 19% | 20% | 20% | 20 to 35% |
| Hit within 4 s of coming back | 31% | 26% | 14% | 26% | 15% |

With today's rules for starting places and the ring in place of the proposed ones: 0.17, 0.25, 0.48 and 0.49 knock-outs, and 46%, 35%, 35% and 37% of the time upstairs.

| | Now | For Phase C |
| --- | --- | --- |
| Room nobody goes to | Lockers 1%, hand sorting 2% | Every room at least 3%, none over 30% |
| Any one platform's share | 10% (lockers) to 23% (plant) | 10 to 25%, and the premium at least 15% |
| Knock-outs for each death, in any place people spend 3% of their time | At most 2 for 1 (workshop, 4 for 2). The east gallery is 10 for 2, in 2% of the time: watch it | Under 2 |
| Camera squeezed | 20% of poses. Yard 2.8 tiles on average, lockers and customs 3.1 | 15%, and no fighting room under 3.3 |
| Longest walk | 6.6 s | 7 s |

![Where computer players went, and where they were knocked out](docs/dead-letter/bots.svg)

*Lighter is more time. Crosses are knock-outs, all four crowd sizes together. The rows along the south and east sides are people going over the edge; most go over the yard's fence rather than through the gap in it.*

| Seen from here | Room for the camera |
| --- | --- |
| ![](docs/dead-letter/sight-1.svg) | ![](docs/dead-letter/camera-1.svg) |

*Lighter is more of the map in sight, and more room.*

## What is weak, and known

1. Two players take too long to meet. Shutting the yard and the plant for them was tried and was worse (31 s to the first blow). Next idea: start them on the same loop.
2. Lockers and hand sorting. If people avoid them too, make them one room.
3. The yard is where most falls happen, and tight for the camera behind the trailers.
4. The trenches: whether a head that shows and cannot be hit feels like a cheat.
5. The proposed rule for coming back was no better than today's.

## Not tested at all

Anything drawn by the game. The layout in either camera, in motion. Any of the moving parts except the belts themselves. Real players, lag, sound, a graphics card. **Nobody knows whether it is fun.**

## Phase B: to look for in the greybox

- Film the same minute from behind and from overhead: a crossing on the sorter, a fight in the Well, an escape down a trench, a jump from the crane, two players.
- Under the sorter by trench: what does the owl look like?
- Every jump in "Ways round", ten times each, by a script and by hand. A shortcut that works nine times in ten is a shortcut. Five in ten is a bug.
- `npm run pads -- check`, `npm run reach`, and the map tests.

## Phase C: people

Four to eight friends, three rounds, nobody told anything first. Ask each of them:

1. Draw the map. Which rooms are missing from the drawing?
2. Where did you go when you were losing? Did it work?
3. What killed you last, and could you have seen it coming?
4. Which room did you avoid, and why?
5. Another round here, or somewhere else?

**Change something if**: somebody cannot say how to get back upstairs; one place wins every time somebody stands in it; the same person gets the premium weapon twice in a row without a fight; two people out of eight name the same thing as unfair. One change at a time.

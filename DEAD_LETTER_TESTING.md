# Dead Letter: testing

What has been measured, how, and what Phase C has to reach. The map: [DEAD_LETTER.md](DEAD_LETTER.md). The mode: [FREE_FOR_ALL.md](FREE_FOR_ALL.md).

**Everything here is computer players and arithmetic. No person has played this map.** The numbers say whether people would meet, what they would pick up and where they would go out. They do not say whether it is fun.

## Since then: checkpoint C1

**The newest numbers are in [COMBAT_C1.md](COMBAT_C1.md)**: 512 matches with the owner's fourteen items and first to 10, played with `npm run lab`. The tables on this page are from Phase B, with every item switched on and first to 20, and are kept to compare maps with. The fourteen made more difference than anything tried since: with eight players **1.19** eliminations each a minute, where all the items gave 0.78 and this page asks for 0.9. With two, 0.73 where it was 0.50.

Learned about the map on the way: the crane lever cannot see who is under the load, but the camera behind whoever pulls it can; nobody who is awake is ever hit by the load; the load shuts a third of the lines into the Well for seven seconds; Control is still 2.5% of the time and the whole of upstairs 11%.

## Who is playing

The first ones, in Phase A, wanted coins and knew where everybody was. These do not. A `Hunter` (`src/shared/sim/ffa/hunter.ts`):

- **knows only what it could**: what is in front of it and not behind a wall, what has just hit it, and noise nearby. It goes to look where it last saw you, and gives up after eight seconds;
- picks up a weapon when it has none, and walks to it by the shortest way on foot;
- leaves a fight it is losing, to heal, and comes back;
- comes round the side if it is the kind that does. There are eight kinds, one for each slot;
- pulls a lever when it can see somebody standing in what the lever does.

It does not ride parcels, wait under the load for anybody, use the crane on purpose, or remember who it is annoyed with. **People will be better at finding each other and worse at aiming.**

## Whole matches

`npm run ffa -- deadletter players=8 rounds=12`. The rules as they ship: 300 health, first to 20, six minutes. 27 December 2026, on the map as it is now.

| Players | 2 | 4 | 6 | 8 | For Phase C |
| --- | --- | --- | --- | --- | --- |
| Matches | 30 | 16 | 12 | 12 | |
| **First blow**: middle, and one in ten takes longer than | 4.8 s, 32 s | 4.8 s, 6.0 s | 2.8 s, 3.7 s | 2.4 s, 2.7 s | For two: 5 s, 15 s |
| Between one fight and the next: middle, and one in ten | 6.4 s, 16 s | 6.0 s, 16 s | 5.3 s, 12 s | 5.1 s, 12 s | 9 in 10 under 10 s at eight |
| **Eliminations a player a minute** (give or take 0.04) | **0.50** | **0.62** | **0.75** | **0.78** | 0.9 at eight |
| The same, with Phase A's players and layout | 0.28 | 0.40 | 0.39 | 0.55 | |
| Winner has, usually, and the most ever | 3.8, 7 | 5.8, 8 | 7.8, 11 | 8.6, 16 | See FREE_FOR_ALL.md |
| Changes of leader in a match | 0.3 | 1.6 | 2.3 | 2.5 | |
| Nobody in sight | 49% | 31% | 19% | 13% | |
| Ten seconds and more with nothing happening | 17% | 12% | 7% | 6% | Under 5% at eight |
| Awake with nobody about and nothing to do | 7% | 1% | 0% | 0% | |
| Seconds to a weapon after coming back, middle | 4.7 | 4.4 | 4.4 | 3.4 | |
| Nothing in your wings | 40% | 51% | 52% | 55% | |
| **Gone again within 5 s of coming back** | 0% | 0.5% | 0% | 0% | Under 5% |
| Somebody could see you as you came back | 3% | 13% | 27% | 31% | |
| Somebody could see you at the very start | 0% | 0% | 0% | 4% | |
| **By way of the building**: falls, walls, machines, things thrown | 51% | 51% | 52% | 49% | |
| Of all of them, over an edge | 25% | 18% | 19% | 12% | 15 to 25% |
| Your own doing | 2% | 5% | 6% | 4% | |
| Up a floor, times a player a minute | 4.7 | 4.8 | 4.9 | 4.8 | |
| Levers pulled in a match: sorter, load | 3, 3 | 6, 4 | 11, 8 | 18, 9 | |

"By way of the building" counts being knocked into a wall hard enough to finish you, which is the largest part of it.

**The meeting problem.** Phase A's two players took about 11.5 seconds to trade a blow. Now half of them have by 4.8, without shutting anything. What did it: starting places chosen by walking distance and not by ruler, a weapon near every one of them, and computer players that listen. **One match in ten still takes more than half a minute**, when both set off round the same loop the same way.

### Where they go

| | 2 | 4 | 6 | 8 | Knocked somebody out from here : were knocked out here, all sizes |
| --- | --- | --- | --- | --- | --- |
| Sorting hall | 14% | 15% | 17% | 17% | 211 : 172 |
| Sorter | 13% | 13% | 12% | 13% | 162 : 140 |
| Yard | 13% | 12% | 12% | 12% | 177 : 180 |
| Plant | 10% | 10% | 11% | 9% | 137 : 93 |
| Hand sorting | 8% | 9% | 7% | 9% | 86 : 78 |
| Workshop | 6% | 6% | 6% | 7% | 87 : 89 |
| The Well | 7% | 6% | 6% | 6% | 56 : 71 |
| Trenches | 6% | 5% | 6% | 6% | 78 : 81 |
| Customs | 5% | 5% | 5% | 5% | 56 : 56 |
| Lockers | 4% | 4% | 5% | 5% | 48 : 66 |
| Break room | 3% | 3% | 3% | 3% | 32 : 18 |
| Control | 2% | 2% | 2% | 2% | 4 : 1 |
| Galleries, both | 3% | 4% | 5% | 4% | 32 : 41 |
| Crane walk | 2% | 2% | 2% | 2% | 13 : 16 |

**No room is dominant.** The best of those anybody spends time in is the plant, at 1.5 to 1. **Control is the opposite of what we feared**: with no weapon and no healing, hardly anybody has a reason to go. The premium weapon in the Well is taken about as often as any other platform (16 to 26% of what is taken, where one in six is even), and more people go out in the Well than score from it, which is the bargain it was meant to be.

![Where they went, on the ground](docs/dead-letter/moves-0.svg)
![Where they went, upstairs](docs/dead-letter/moves-1.svg)

*Lighter is more time. All four crowd sizes together, 70 matches. The crane walk: [moves-2](docs/dead-letter/moves-2.svg).*

![Who went out where, on the ground](docs/dead-letter/fights-0.svg)

*Lighter is where more people were standing when they hit somebody. Red: somebody went out here. The row along the bottom is people going over the yard's fence, all along it and not only at the gap. Upstairs: [fights-1](docs/dead-letter/fights-1.svg), [fights-2](docs/dead-letter/fights-2.svg).*

**Ways they take**, of every time somebody went from one room to another, eight players: hall to sorter 19%, sorter to Well 9%, then hall to plant, trenches, workshop, hand sorting and trench to Well at 5% each, and nothing else over 4%. Under the fight by trench is 14% of all of it. Lockers to break room, by the hole or the crates, is 3%.

### Arriving

![How often each place was used](docs/dead-letter/starts.svg)

*Rings, and the first number: at the start of a match. Solid, and the second: coming back. Blue is on the ground and amber upstairs. If all were even, each would say 5%. They are not: the corners bring people back more often, because the corners are where nobody is.*

`npm run arrivals` tries the opening 150 times for each size without playing it: somebody in sight 0%, 0%, 0% and 3%; the nearest person 9, 14, 11 and 9 tiles away; every place used from six players up. 12% of all pairs of places can see each other.

## The place by itself

`npx tsx scripts/study/measure.ts deadletter`

| | Now | Approved design | For Phase C |
| --- | --- | --- | --- |
| Across the map on foot: usual, worst | 4.0 s, 7.6 s | 3.3, 6.6 | 4, 7.5 |
| Any starting place to the nearest weapon | 0.5 to 2.9 s | 0.7 to 2.7 | |
| To the premium one | 2.1 to 4.7 s | 1.7 to 4.6 | |
| Seen from the best place on the map | 47%, from the hall floor and not from upstairs | about half | Half |
| Pickups one place can cover | 5 of 11 | 4 of 11 | 5 |
| Bat hits that leave the map | 3% | 3% | |
| Camera so close that your owl fades | 22% of poses | 20% | 15% |
| Camera distance: trenches, yard, small rooms, hall, crane | 2.4, 2.8, 3.0 to 3.3, 3.4, 4.3 tiles | | No fighting room under 3 |

It got a little bigger to cross and a little worse for the camera, and that is the trenches: 1.9 deep instead of 1, so that nobody's head sticks out of them.

## Attacks against floors, walls and glass

In `tests/unit/depot.test.ts`, with every pair on this map: fists, maul and microphone do nothing through the floor of Control, up or down, or through the sorter into a trench. A shot stops at a wall, passes a doorway, and goes down over a rail. A blast in hand sorting is not felt upstairs, and one on the sorter is not felt underneath.

## The shortcuts

Nine, forty tries each: DEAD_LETTER.md, "Getting about". All of them worked every time.

## What is weak, and known

1. **Upstairs.** The break room, Control, both galleries and the crane walk are a third of the floor and 11% of the time.
2. **A long tail for two players**: above.
3. **Coming back in somebody's sight** nearly a third of the time with eight. Nobody was gone within five seconds of it, but people aim better than these do.
4. **Bare wings half of the time.** Weapons run out faster than anybody walks to the next one.
5. **The camera** in trenches and the yard.
6. **The yard's fence.** 2.6 tall, and people are knocked over it anywhere along it.
7. **The hall and the sorter are nearly a third of everything.** That is what they are for. Watch that it is not more with people.

## Not tested at all

People. Lag, between real houses. A graphics card. Sound, by ear. Whether anybody understands the sorter's lever without being told, sees the load coming, or finds the way through the lockers. **Nobody knows whether it is fun.**

## Phase C: to find out, with people

- Does anybody go to Control twice? If not, it needs a reason, and not a weapon.
- Do people use the trenches to get away, or die in them?
- Is the load a trap, an accident or furniture? The numbers to turn are 130, 0.95 s and 7 s.
- First to 20, or fewer. FREE_FOR_ALL.md.
- Ask each of them to draw the map afterwards.

# Dead Letter

Map 01 of the new lineup: an overnight mail distribution facility, 2:37 AM, in a thunderstorm. The night shift has gone and the machinery has not.

**It is a greybox you can play, for free-for-all** ([FREE_FOR_ALL.md](FREE_FOR_ALL.md)). The shapes are meant. The surfaces, the light and most of the props are not. In a room: Free-for-all, then Dead Letter. The rules are in `src/shared/sim/chaos/deadletter.ts`.

Where it stands: [DEAD_LETTER_PROGRESS.md](DEAD_LETTER_PROGRESS.md). What was measured: [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md). How it should look one day: [ART_DIRECTION.md](ART_DIRECTION.md). His words: [the brief](DEAD_LETTER_BRIEF.md), then [the approval](FREE_FOR_ALL_BRIEF.md).

## The idea in one paragraph

**The Well.** A sorter goes round and round a hole in the floor. Everything nobody could deliver ends up in the hole, and so does the best weapon on the map. **Height gives you sight and depth gives you the prize**: from upstairs you see most of the fight and hold nothing worth having, and whoever drops in for the good weapon is, for a few seconds, below everybody, with a container hanging over them that anybody can let go of.

## As it is built

34 x 29. **Trenches 0, yard 0.9, the Well 0.95, main floor 1.9, sorter 2.18, upstairs 5.5, crane walk 7.6.**

| | |
| --- | --- |
| ![Low](docs/dead-letter/plan-0.svg) | ![Main floor](docs/dead-letter/plan-1.svg) |
| ![Upstairs](docs/dead-letter/plan-2.svg) | ![Crane walk](docs/dead-letter/plan-3.svg) |

Star: premium weapon. Diamonds: the five others. Crosses: healing, and the ringed one is all of it. Numbers: places to arrive. Red squares: levers, **S** for the sorter and **L** for the load. Arrows on a slope point up. Tan: cover. Red bars: the only ways out on foot. Drawn from the map's own data by `scripts/ffa/plans.ts`.

![North to south](docs/dead-letter/section-ns.svg)
![West to east](docs/dead-letter/section-ew.svg)

White: how tall an owl is drawn. Red box: the part that can be hit.

| | | |
| --- | --- | --- |
| ![](docs/dead-letter/greybox-match.jpg) | ![](docs/dead-letter/greybox-load.jpg) | ![](docs/dead-letter/greybox-hall.jpg) |
| A real match between computer players, from one player's camera | Staged: the load is about to come down | Staged: on the crane walk, over the hall |

All three are the game's own renderer. Film more with `npm run film -- ffa --map=deadletter --players=8 --seed=3 --you=7 --camera=behind --from=16 --seconds=15`, or `staged:load`, `sorter`, `lockers`, `freight`, `fence`.

### Every room, and what it is for now that there is nothing to capture

Ways out are counted by the game's own route finder: on foot, then by dropping. Time is each room's share of everybody's, eight computer players.

| Room | Why anybody goes | Why anybody leaves | Ways out | Time |
| --- | --- | --- | --- | --- |
| **Sorting hall** | Everything crosses it. The one place big enough for a bat to be itself | No weapon, no healing, seen from upstairs on three sides | 8, 7 up | 17% |
| **Sorter** | A floor that moves you: 8.8 tiles a second with it, 2 against it. Five parcels to hide behind that will not wait | Whoever is at a lever can turn it round | 2 on foot, 4 off the side, 2 up | 12% |
| **The Well** | **The premium weapon** | You are below everybody, under a load | 5 on foot, 4 up | 5% |
| **Trenches** | A heal, and the way under the fight that nobody upstairs can see into | A corridor. A blast in one is a bad place to be | 7, 7 up | 5% |
| **Hand sorting** | A weapon, and the freight lift up into Control | Four doors | 4, 7 up | 8% |
| **Lockers** | A heal, and a climb into the break room | Two doors | 2, 6 up | 4% |
| **Customs** | **The full heal**, two rooms and a corner from the Well | It takes a while to come back. Stairs behind you | 4, 5 up | 5% |
| **Workshop** | The back way: yard, trench, stairs and hall all meet | Nothing to have | 7, 8 up | 6% |
| **Plant** | A weapon. A belt that takes people out through the wall | The belt | 6, 1 up | 9% |
| **Yard** | Two weapons and a heal, outside. The long line, broken by trailers | Tight for the camera. The gap in the fence | 4 | 12% |
| **Break room** | A weapon upstairs | Its heal is downstairs, through the hole | 2, and 6 drops | 5% |
| **Control** | Sees the hall through three windows that break. **A lever for the sorter and nothing else** | No weapon, no healing, a lift that opens in the floor behind you | 3, and 9 drops | 3% |
| **Galleries** | The way round upstairs | | 3 and 5, 9 or 10 drops | 2% each |
| **Crane walk** | A heal in full view, the lever for the load, the fastest way across | Everybody can see you | 2, and 11 drops | 2% |

### What changed from the approved design, and why

| Was | Is | Because |
| --- | --- | --- |
| Rings on the plan | None | He said so |
| Trenches 1 deep, 1.13 of room under the sorter | 1.9 deep, 2.06 of room, 2.4 wide | **An owl is drawn 1.7 to 2.0 tall and hit to 1.3.** At 1 deep a head stuck out that could not be shot, and went through the belt. The camera pays for it |
| The Well, a pit with a step | 0.95 deep. A slope out on the south side that ends level with the belt, a trench at three corners, and one plain jump anywhere else | The first slopes ended level with the floor, and stopped everybody dead against the edge of the belt. Found by trying it forty times |
| Low cover, 1.2 to 1.4 | None between 0.6 and 1.9 | The same head |
| Upstairs at 4.6 | 3.6 above the floor, as before. The numbers moved because nothing may be lower than 0 | |
| A weapon **and** a lookout in Control | A lever | You asked whether Control and the break room gave too much. Control gave a view, a weapon and the sorter. Now you come to look, or to pull, and go |
| A weapon in the lockers, a heal in the break room over it | The other way round, with a hole between them | You arm upstairs and heal downstairs. The lockers were 1% of everybody's time, and are 4% |
| Nothing on the crane | A heal, at the west end | Upstairs was a detour with nothing at the end of it. In full view, so it is a dare |
| 18 places to arrive | 20, all new | FREE_FOR_ALL.md |

### Getting about

| | How | Worked, of 40 tries |
| --- | --- | --- |
| Up on foot | Three stairs (workshop, plant, customs), then two to the crane walk | |
| Up by skill | The lockers: two hops, then a jump through the hole into the break room | 40 |
| Up by skill | From the scanner's roof, through a broken window into Control | 40 |
| Up by timing | The freight lift, 2.4 s, into the back of Control | |
| On to a parcel | Against the belt, and up as it arrives. 1.65 higher than the belt, and it takes you with it | 40 |
| Out of a trench | Over the side, anywhere, with one jump | 40, both of them |
| Out of the Well | Up the south slope and on to the sorter | 40 |
| In from the yard | Up into a trailer | 40 |
| Down | Off the crane walk on to the platform in the Well, or on to the load, which hangs level with the walk and holds you | 40 |
| Down | West gallery, over the rail, on to the sorter | 40 |

A script presses the buttons (`npx tsx scripts/ffa/climbs.ts`), starting half a tile and two seconds differently each time. So the shapes allow it. How it feels is for people. **There is no hanging from ledges and no separate climb**: you jump, flap, and if your feet are within 0.28 of the top you are on it. That has been the rule on every map, and a real mantle would be a change to movement everywhere, so I have not made one.

## What moves

Three were asked for first: the conveyor, the moving cover, and one more. All three are in, with no art.

| | What it does | Warning, and the way out | Who gets the point |
| --- | --- | --- | --- |
| **The sorter turns round** | Two levers, in Control and in the hall. 7 s the other way, then back. Everything on it goes too, parcels and owls | 0.9 s. Step off anywhere | Whoever pulled it, if being carried is what did for you |
| **Parcels** | Five of them, 1.65 tall, always moving, at one speed. Cover, a step, and a wall that arrives | They never stop and never hurry | Whoever knocked you into one |
| **The load** | Hangs over the Well. Two levers, on the crane walk and in the hall. 130 to whoever is under it, and then it is cover in the Well for 7 s | 0.95 s of creaking, and a ring on the floor where it will land | Whoever pulled it |
| **The freight lift** | Always going, hand sorting to Control | It is a lift | |
| **The overflow belt** | Takes whatever is on it out through the wall. 3 tiles a second against your 5.4 | Always running, always the same way. Walk off the side | Whoever put you on it |
| **Glass** | Control's three windows | Cracks first | |

**Not made, still worth it later**: a truck that drives off with whoever is in the trailer.

### Express Delivery, evaluated and not built

Worth proving, for three reasons: it starts with a hit on a conveyor, which is already the heart of the map; the scanner is standing in the right place; and the box is a loose object, so umbrellas, bats and the Graviton Caster work on it without a rule. **What would sink it is downtime.** So, before anything is built, these are the terms:

- **Never more than 3 seconds** from the machine closing to being out, and mashing jump gets you out in 1.2.
- **It never kills by itself.** The box takes your falls and hits first, and breaks. What it hits is hurt, and that is the packer's doing.
- Whoever put you on the belt gets the credit, until somebody changes the address. Then it is theirs.
- Three destinations, shown on a board everybody can see: yard, plant, back to the Well.
- Once each 12 seconds, and a lamp says when it is ready, so it is a thing you use and not a thing that happens to you.

## What is weak

Said plainly, worst first. The numbers are in [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md).

1. **The owner has played it once** (27 December 2026; which build, and with how many people, is not confirmed). Everything measured here is computer players. Ones that hunt are a better stand-in than the ones that collected coins, and still a stand-in. They never laugh, plan or bear a grudge.
2. **Upstairs is passed through, not fought over.** Control, the galleries and the crane walk are 11% of everybody's time between them, and the lift and the levers do not change that.
3. **The camera is tight.** In the trenches it comes in to 2.3 tiles, in the yard to 2.8, against 4.3 when free. One pose in five it is close enough that your own owl fades.
4. **Two players** still spend a third of their time with nobody in sight.
5. **It is all right angles.** Every wall runs north or east. That is the greybox, and it should not outlive it.
6. **Computer players do not use the best of it**: they do not ride parcels, bait anybody under the load, or drop from the crane on purpose.
7. **The yard's fence** is where most falls happen, through the gap and over it.

## Risks

| Risk | How bad | What I would do |
| --- | --- | --- |
| **The look needs what the pipeline does not have**: textures, and light worked out in advance | High | Prove it in one corner (Phase D) before anything else is decorated. DECISIONS.md 126 |
| Never drawn on a graphics card. Nobody knows the frame rate of anything | High, for every map | A PC has to run it once before Phase F |
| The trenches: fun to escape down, or a place to be shot in the back | Medium | Watch people. The fix is a hop out halfway, or none under the south side |
| The load: exploited, or ignored | Medium | It is one number each: 130, 0.95 s, 7 s |
| Snapshots are bigger with five parcels and two levers | Low | The parcels are worked out from the clock, not sent |

**Budgets**: 460,000 triangles and 400 draw calls, as now. The three live lights that weapons use stay theirs.

# How it was chosen (Phase A)

*Kept as it was written, before free-for-all. "Recommended" is what was approved and has since been built and changed as above.*

## What was tried

![The supplied kit](docs/dead-letter/concept-kit.svg) | ![A](docs/dead-letter/concept-a.svg) | ![B](docs/dead-letter/concept-b.svg) | ![C](docs/dead-letter/concept-c.svg)
--- | --- | --- | ---
**The kit**, repaired | **A. The Loop** | **B. Cross-Dock** | **C. The Stack**
42 x 32, a mirror | 38 x 31, a sorter round a pit | 44 x 26, three lanes from inbound to outbound | 28 x 27, floors round a shaft

| | Kit | A | B | C | **Recommended** | All In, for scale |
| --- | --- | --- | --- | --- | --- | --- |
| Across the map, usual and worst, s | 4.5, 8.4 | 4.1, 8.7 | 4.1, 8.3 | 4.0, 7.6 | **3.3, 6.6** | 3.4, 7.1 |
| Pickups one place can cover | 5 of 11 | 5 of 11 | 5 of 11 | 7 of 11 | **4 of 11** | 11 of 17 |
| Bat hits that leave the map | 19% | 16% | 21% | 22% | **3%** | 22% |
| Camera squeezed | 18% | 21% | 19% | 17% | **20%** | 12% |
| Eight computer players: first blow, s | 5.7 | 5.1 | 6.5 | 5.8 | **5.2** | 3.1 |
| Knock-outs a minute each | 0.55 | 0.53 | 0.46 | 0.43 | **0.55** | 0.77 |
| Of those, over an edge | 18% | 50% | 55% | 55% | **21%** | 24% |
| Premium platform's share of what is taken | 4% | 12% | 17% | 16% | **16%** | 15%, of nine |

**Read this honestly.** Between computer players **the kit and the recommendation are equally lively**: 0.55 and 0.55, and a difference under about 0.05 would be luck. Both are behind All In and The Scrapyard (1.02). Some of that is that these are empty boxes, with no machines, no loose
objects and six platforms where those maps have nine: All In with six platforms drops from 0.77 to 0.69. The recommendation also had the two rule changes below, and without them it does 0.49. **So the case for it is not the pace.** It is the rows above and below that one, and the list that follows.

| | Good | Bad |
| --- | --- | --- |
| **A. The Loop** | Best single idea: a moving ring round a prize. Different on every side | Too big. The fight leaks upstairs and into the yard. Half of all knock-outs were falls |
| **B. Cross-Dock** | Easiest to learn, most like a real building, best docks | Three straight lanes reward sitting at the end of one. The offices took 30% of the time. Slowest to a first fight |
| **C. The Stack** | Smallest, most vertical, somebody always near | One place covers 7 of 11 pickups. Floors over floors are the worst case for both cameras. Doesn't feel like a depot |
| **Recommended** | A's ring and Well, the kit's one big hall, B's trailers, close to C's size | Lockers and hand sorting are hardly used. The yard is tight for the camera. Two players take too long to meet |

## The supplied kit, reviewed

**Right, and kept**: the place, the hall with rooms round it, conveyors as the heart of it, a glass thing that breaks, six platforms and five heals, the full heal far from the premium, sixteen or more starting places, first places that cannot shoot each other, and its insistence on evidence.

**Wrong, with the evidence**

1. **Its upstairs walls do not exist.** `block()` wants the height of a wall's top. The kit gives it the height of the wall, so every wall upstairs is less than nothing tall: -0.5 on Dispatch and -3.2 on the Express Rail. "Staggered cover shelters each approach" describes cover nobody can hide behind, and its own checks pass
   because an absent wall blocks nothing. Everything above was measured on a repaired copy (`kitfix`).
2. **It stops the game.** `holes: []` makes the first Mystery Button or street event that wants a drain fail with an error (`oddities.ts`). Every study stopped on it in its first batch of rounds, until I gave them drains. Any new map needs at least one. The game should also survive a map with none.
3. **The premium weapon is where nobody goes.** On the rail it was 4% of what computer players took, where one in six would be fair. It is up to 12 seconds away, at the top of two ramps, in the strongest place on the map. If people do go, whoever has it also has the high ground.
4. **A mirror that is not one.** Left and right are the same rooms with other names, so there is nothing to find your way by. But the game shuts the west and north sides of every map and leaves the east and south open. So Returns is a cliff and Intake is not, and the kit does not mention it. 19% of bat hits leave the map.
5. **2.8 is the wrong height for an upstairs.** A jump with a flap reaches 3.02. So 2.8 can be reached from the floor, by 0.22, on a good day. A height should be plainly reachable or plainly not. It also leaves 2.55 underneath, and the camera rides at 2.4.
6. **One idea of what a wall is.** Every wall is 0.4 thick and 2.55 tall, every room an empty rectangle, and the conveyors are two short strips that end at a wall.

## Studied

Principles only. Nothing copied.

- Deathmatch flow, from designers at 343, Respawn and Certain Affinity: [Game Developer](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow). Three ways into anything worth defending; gaps plainly possible or plainly not; paper first
- Black Ops 7: [Xbox Wire](https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/). Every lane has a job; no single place sees it all
- Halo 3, High Ground: [PC Gamer](https://www.pcgamer.com/uk/what-made-halo-3s-high-ground-a-great-map-according-to-the-people-who-made-it). Routes were added until there were enough; damage makes paths
- The Finals: [their level team talking](https://www.thefinals.wiki/wiki/Meet_The_Makers%CB%90_Maps). Simpler rooms than real ones; falling off was their biggest early complaint
- Team Fortress 2: [Valve's paper](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf). Sifu: [its art director](https://www.gamedeveloper.com/design/from-inspiration-to-coherence-building-the-world-of-i-sifu-i-)
- Real sorting: [loop sorters](https://en.wikipedia.org/wiki/Cross_belt_sorter), and [where undeliverable mail goes](https://en.wikipedia.org/wiki/Dead_letter_mail)

Deep Rock Galactic, Quake and GTA V were thought about from memory and general articles, not studied from a source that taught me anything specific enough to cite.

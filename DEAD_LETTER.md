# Dead Letter

Map 01 of the new lineup: an overnight mail distribution facility, 2:37 AM, in a thunderstorm. The night shift has gone and the machinery has not.

**This is the design. Nothing here is built.** Where it stands and what may happen next: [DEAD_LETTER_PROGRESS.md](DEAD_LETTER_PROGRESS.md). The owner's words, whole:
[DEAD_LETTER_BRIEF.md](DEAD_LETTER_BRIEF.md). How it was measured: [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md). How it should look: [ART_DIRECTION.md](ART_DIRECTION.md).

Distances are tiles and seconds. The layouts are data in `scripts/study`, which the game does not load.

## The idea in one paragraph

**The Well.** A sorter goes round and round a hole in the floor. Everything nobody could deliver ends up in the hole, and so does the best weapon on the map. **Height gives you sight and depth gives you the prize**: from upstairs you
see most of the fight and hold nothing worth having, and whoever drops in for the good weapon is, for a few seconds, below everybody. That is the opposite of putting it on the highest ledge, where the strongest place and the best reward are the same place.

## The recommended layout

34 x 29. Four heights: **yard, well and trenches 0, main floor 1, upstairs 4.6, crane 6.7.** The sorter is 1.28, as high as anybody steps without jumping.

| | |
| --- | --- |
| ![Yard, Well and trenches](docs/dead-letter/plan-0.svg) | ![Main floor and sorter](docs/dead-letter/plan-1.svg) |
| ![Upstairs](docs/dead-letter/plan-2.svg) | ![Crane](docs/dead-letter/plan-3.svg) |

Star: premium weapon. Diamonds: the five others. Crosses: healing, and the ringed one is all of it. Numbers: places to start. Red dashes: where the capture ring may land. Red bars: the only ways out of the map on foot.

![North to south](docs/dead-letter/section-ns.svg)
![West to east](docs/dead-letter/section-ew.svg)

White: how tall an owl is drawn. Red box: the part of it that can be hit.

### Every room, and why it is there

Ways out are counted on the plan by the game's own route finder: on foot, and by dropping.

| Room | What it is for | Ways out | Cover | Pickups | How far you can see | Light |
| --- | --- | --- | --- | --- | --- | --- |
| **Sorting hall** | The main fight. Big enough to be hit across | On every side: three doors north, three west, two east, open to the docks | Columns, two parcel cages, whatever is on the sorter | | 12 to 20 | Warm high-bay lamps, cold storm from the skylights |
| **The sorter** | A floor that moves you. With it you run at 8.8 tiles a second, against it at 2 | Step off anywhere | Parcels going round, the scanner | | 12 to 20 | Red inside the scanner |
| **The Well** | The prize, and the worst place to be seen in | Three trenches, or hop out over the rim anywhere | Two crates, and the rim | **Premium** | Under 6 | One work lamp, and the weapon's own light |
| **Trenches** | The quiet way in. West from the workshop, south from the yard, east by a ramp | Hop out anywhere | The sides: 1 deep hides all that can be hit | | Along it only | Nearly none |
| **Hand sorting** | Close fights between sorting frames. Where you go to heal in the middle of one | 4 | Two rows of frames | Heal | 6 to 9 | Fluorescent, one tube failing |
| **Lockers** | A small room with one good thing in it and two doors. The ambush | 2 | A bank of lockers | W1 | Under 7 | Fluorescent, half of it off |
| **Customs** | Farthest from the Well, so the full heal is here. Stairs to Control | 4 | A cage, 1.9 tall | **Full heal** | 8 to 13 | Cold white, over-lit |
| **Workshop** | The back way: yard, trench, stairs and hall all meet here | 5 | Bench, tool cage | | 8 to 15 | Sodium orange |
| **Plant** | The dark side. The overflow line runs out through the wall, and takes people with it | 6 | Machine housings | W3, heal | 8 to 15 | Cyan, and an emergency red |
| **Yard** | Outside, in the rain. The long line, broken twice by trailers | 5 doors, two of them through a trailer, a ramp, the south trench | Two trailers, two containers | W2 in a trailer, W5, heal | Up to 33 along the fence, 13 anywhere else | Cold masts, orange over the doors, red and green dock lights |
| **Control** | Sees the hall through three windows that break. A strong place, so it has three doors, three windows and nothing to heal you | 3, and 7 drops | Two desks | W4 | Down on the hall | Fluorescent, screens |
| **Break room** | Upstairs, out of the way. Where you go when you are losing | 2, and 5 drops | A table | Heal | Under 7 | A vending machine |
| **West and east galleries** | The way round upstairs, and the stairs to the crane | 3 and 5, and 9 drops or more each | A pallet on the west one | | Down on the hall | What comes up from the hall |
| **Crane** | The fastest way across and the most exposed. **Nothing up there on purpose** | 2, and off either side | The hook block | | All of the hall | Its own warning lamp |

### Ways round

![The ways round](docs/dead-letter/routes.svg)

The hall, the rooms round it, the yard, upstairs, and two shortcuts through the middle: under it by trench and over it by crane. Every one of them meets another at least twice. It is **not a mirror**: each side has its own shape, light and job, so you know where you are when you come back.

**What takes skill**: riding the sorter and jumping off it with its speed; container, then the roof of trailer 2, then a flap through the high window above it and down into the hall; dropping from the crane on to the premium platform.

**Getting away from somebody stronger**: down a trench where a rifle loses you, through a window, off the gallery, or on to the sorter and out the other side.

### Pickups

Six platforms, four heals and one full heal, as asked. The premium one is first in the list, so it starts empty, comes at 12 seconds and takes 27 to come back on Balanced.

| | Where | From any starting place |
| --- | --- | --- |
| Premium | The Well | 1.7 to 4.6 s |
| W1 to W5 | Lockers, trailer 1, plant, Control, yard | nearest of them 0.7 to 2.7 s |
| Heals | Break room, hand sorting, plant, yard | nearest of them 0.5 to 3.0 s |
| Full heal | Customs, two rooms and a corner from the Well | 0.9 to 8.5 s |

From no single place can you see more than **4 of the 11**. On All In it is 11 of 17 and on Quiet Hours 9 of 16.

An empty platform should show when it fills again: a ring that closes, and the last three seconds as a pulse. The plinth becomes a delivery locker and the heal a wall-mounted medical cabinet with the same green cross. Same size, same place, same rules.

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

## What moves, breaks and kills

Chosen because each changes where people stand, and because most of the parts already exist. **None before the layout is proven fun (Phase C).**

| | What it does | Warning and way out | Made of | Order |
| --- | --- | --- | --- | --- |
| **The sorter, and turning it round** | Hit the lever in Control or by the scanner and it runs the other way for 6 s | 1 s of amber lamps and a klaxon. Step off | `belt`, `gives`, `opens`. Used in The Canal and All In | 1 |
| **Parcels going round** | Moving cover, steps, and something to be shoved into | They are always moving, at one speed | `path.loop`, as in Gate 13 | 1 |
| **The overflow line** | Knock somebody on to it and it takes them out through the wall. Yours, for the credit | Hazard paint, a flap of strip curtain, 3 tiles a second against your 5.4. Walk off the side | `belt`. The last person to hit you gets a fall already | 1 |
| **Control's windows, and the high one** | Shoot, sing or be thrown through them | Cracks at half | `glass` | 1 |
| **The load on the crane** | A container over the Well. Release it from the crane or the east gallery | 0.85 s of chain, a shadow that grows | `chandelier`, made general. **Some new code** | 2 |
| **The truck leaves** | A minute in, trailer 2 drives off with whoever is in it. Its door is then a drop, and the east half of the yard is one long lane, for good | 4 s of reversing beeps and a red dock light | A one-way `path`. **New code** | 2 |
| **Express Delivery** | See below | | **New code, the most of any** | 3, if it earns it |

**Not in this map, and why.** *A glass walkway*: the windows do the job, and a hole upstairs over the hall is what the galleries are already. *Forklifts that drive*: the cart and the chair are the vehicles, and a driverless one is The Building Site's digger again. One parked forklift is a landmark. *Fans*: a good second hazard for the plant if the overflow line is not enough. *Security scanners that
do something to you*: that is Gate 13. *Emergency shutters*: tried as a way to shrink the map for two players, and computer players met later, not sooner. *Pneumatic tubes*: Express Delivery is the better version of the same joke. *Breakable railings*: worth it as part of the look, later.

### Express Delivery, evaluated and not built

Worth proving, for three reasons: it starts with a hit on a conveyor, which is already the heart of the map; the scanner is standing in the right place; and the box is a loose object, so umbrellas, bats and the Graviton Caster work on it without a rule. **What would sink it is downtime.** So, before anything is built, these are the terms:

- **Never more than 3 seconds** from the machine closing to being out, and mashing jump gets you out in 1.2.
- **It never kills by itself.** The box takes your falls and hits first, and breaks. What it hits is hurt, and that is the packer's doing.
- Whoever put you on the belt gets the credit, until somebody changes the address. Then it is theirs.
- Three destinations, shown on a board everybody can see: yard, plant, back to the Well.
- Once each 12 seconds, and a lamp says when it is ready, so it is a thing you use and not a thing that happens to you.

## Starting places

18 places. Today **slot n starts at place n, every round, on every map** (`addFighter` in `world.ts`), and that is as unfair as you suspected: with four players, everybody starts inside 2% of The Roost District, 3% of All In and The Penthouse and 15% of The Scrapyard. Only The Corner and The Strip do better than 20%.

**Proposed for the opening**: pick as many places as there are people, at random, each time; keep them about 7 to 10 apart and out of each other's sight. Tried on this layout: pairs that see each other go from 25% to at most 9%, and all 18 places are used. For two players it goes by walking distance and not by ruler.

**For coming back**, today's rule looks only at how far away living owls, lit fuses and hazards are, on a flat map: a player one floor up counts as standing on you. I tried a rule that also counts line of sight, height and recent deaths. **It was never better.** In two pairs of runs it was level, and in the last one people were hit within four seconds of coming back 26% of the time against 13%. So that part is a Phase C question and not a recommendation.

**The ring** always lands on the topmost floor under it. On any map with an upstairs, that pulls the fight upstairs: 62% of rings here, and with them the hall falls from 25% of everybody's time to 15%. Proposed: a map may list where rings may land, and maps without a list stay as they are.

## Risks

| Risk | How bad | What I would do |
| --- | --- | --- |
| **Owls are drawn 1.7 to 2.0 tall and collide as 1.1.** Where the trenches go under the sorter there is 1.13. The rules let you through and the picture would show your head through the belt. In a trench your head shows and cannot be hit | High. It is a fairness and a looks problem | First thing to try in the greybox. Either owls duck there, which is only a pose, or the trenches stop at the rim and you hop |
| **The look needs what the pipeline does not have.** Today there are no textures at all and light is worked out live, plus shading painted on the corners of shapes. Worn concrete from 4 tiles away needs detail between the corners | High | The vertical slice (Phase D) proves it: light worked out in advance and stored with the model, and a few small repeating surfaces made by our own code. About 2 to 4 MB more to download for this map. **Your decision**, because "no textures" was one |
| Never drawn on a graphics card. Nobody knows the frame rate of anything | High, for every map | Budgets below. A PC needs to run it once before Phase F |
| Camera in the yard and the small rooms | Medium | Greybox: yard one tile deeper, lockers one tile wider, and measure again |
| Overhead camera and an upstairs | Medium | Upstairs is only on the north, west and part of the east, which are the far sides from up there. The hall and yard have nothing over them but the crane |
| A closed building on all sides | Medium | Every map so far is open to the south and east for the overhead camera. The walls here are drawn from the inside only, as ceilings are now |
| Bots and moving floors | Low | They walk as if a belt were a floor. Good enough to test with, not to tune the sorter with |
| Server | Low | 115 pieces, against 141 on All In and 181 on Gate 13 |

**Budgets**: 460,000 triangles and 400 draw calls, as now. The three live lights that weapons use stay theirs. Everything else that glows is in the stored light.

## Studied

Principles only. Nothing copied.

- Deathmatch flow, from designers at 343, Respawn and Certain Affinity: [Game Developer](https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow). Three ways into anything worth defending; gaps plainly possible or plainly not; paper first
- Black Ops 7: [Xbox Wire](https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/). Every lane has a job; no single place sees it all
- Halo 3, High Ground: [PC Gamer](https://www.pcgamer.com/uk/what-made-halo-3s-high-ground-a-great-map-according-to-the-people-who-made-it). Routes were added until there were enough; damage makes paths
- The Finals: [their level team talking](https://www.thefinals.wiki/wiki/Meet_The_Makers%CB%90_Maps). Simpler rooms than real ones; falling off was their biggest early complaint
- Team Fortress 2: [Valve's paper](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf). Sifu: [its art director](https://www.gamedeveloper.com/design/from-inspiration-to-coherence-building-the-world-of-i-sifu-i-)
- Real sorting: [loop sorters](https://en.wikipedia.org/wiki/Cross_belt_sorter), and [where undeliverable mail goes](https://en.wikipedia.org/wiki/Dead_letter_mail)

Deep Rock Galactic, Quake and GTA V were thought about from memory and general articles, not studied from a source that taught me anything specific enough to cite.

# Game design

## Pillars

1. **Everybody, all the time.** No turns. Dying costs about two seconds.
2. **Learn it in one round.** Move, aim, click. The rest is discovery.
3. **Grudges are the content.** Rules should make people blame each other.
4. **Skill wins most rounds, luck makes stories.**
5. **Funny on purpose, by accident.** The rules are serious physics. The
   results are not. See HUMOR.md.

The world: a miniature city block at night. Players are night owls trying to
get into a club called The Roost.

## Fowl Play: Mayhem (the default)

**Hoot Loot** is all over the street. Hold the most when time runs out. Other
owls would like it, and there are weapons.

A **gold token** is worth 1 and a **purple casino chip** 3. Walk over them. A
dropped fortune lands as up to eight piles that show what they are worth. Code
and file names still say `lastSlice`.

You have **300 health**. Pizza gives it back. Knocked out is ten seconds, and you watch how it happened. A round is **two minutes** unless
the host says otherwise (COMBAT.md, "Staying alive, and not").

### The ring

The best loot has to be **captured**: a **diamond** worth 5, and at last call a
**golden feather** worth 10. Each lands in a VIP ring after a 2.6 second warning.

| Rule | Value |
| --- | --- |
| Alone in the ring | The band fills: 2.4 s for a diamond, 3.2 s for the feather |
| Anybody else in it | Contested. It stops for everyone and takes nothing away |
| Empty | Drains slowly. A quick trip outside is forgiven |
| Taking over | Knocks a tenth off, keeps the rest. The last second is the worst one to be knocked out in |
| Does not count | Knocked out, stunned, in the air, or still protected after arriving |
| When | From 11 s, taking turns with the cash van. The feather lands exactly at last call, and replaces a diamond nobody has won yet |
| Time runs out | The feather goes to whoever has the ring |

Rules in `sim/prize.ts`, timing in `mayhem.ts`. Tuned with simulated rounds of 2,
4 and 8 bots: 2 to 3 rings are won a round, 4 to 10 seconds of fighting each,
worth a quarter to a third of all points with four or more owls. *People have not tried it.* Diamonds
and feathers never appear anywhere else, so seeing one always means a fight.
Classic does not have rings.

### The cash van

Rings reward holding still. The **Nest Egg van** rewards the opposite. It rolls in,
breaks down in the middle of the road, and pays out for being hit.

| Rule | Value |
| --- | --- |
| Hitting it | Every 20 damage shakes a coin loose, 12 in all, landing near whoever did it |
| Anything counts | Wings, bats, thrown owls, ducks, other explosions, a taxi |
| Beaten | The doors go and 5 more fall out of the back. About 7 s for a crowd |
| Ignored | It gets going again after 15 s and takes the rest with it |
| One owl, bare wings | Nearly manages it. A frying pan does |
| Where | A live traffic lane. Taxis still come, do not see it, and explode |
| When | 11 s in or 8 s after a ring, turn and turn about. The first turn is random |

Rules in `sim/chaos/van.ts`. In simulated rounds about half of a full street goes for it.
*People have not tried it.*

| Rule | Value | Where |
| --- | --- | --- |
| Health | 100. Each token you pick up heals 6 | `settings.ts`, `mayhem.ts` |
| Dying | Drop half your loot, back in 2.5 s | `MAYHEM_RULES` |
| Arriving | 1.6 s of protection, ended early by attacking | `MAYHEM_RULES` |
| Arrival point | Of 12, the one farthest from owls, live ducks and hazards | `world.ts` |
| Stuns | For a second after one ends, new ones last a quarter as long | `world.ts` |
| Picking on someone | After two knockouts in 25 s, 40% less damage to that owl | `world.ts` |
| Taxi | Horn 1.5 s before. Then it is 100 damage | `world.ts` |
| Weapons | Dropped from above, onto a marked spot. See WEAPONS.md | `weapons.ts` |

The full combat rules are in COMBAT.md.

**Chaos presets** change physics for the whole room. The host can move any
single value; the server refuses anything outside its range.

| | Gravity | Knockback | Ricochets | Toughness | Blast | Weird | Events/min |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Competitive | 1 | 1 | 2 | 1.3 | 0.9 | 0 | 0 |
| Party | 1 | 1.15 | 3 | 1 | 1 | 14% | 1 |
| Absolute Chaos | 0.85 | 1.5 | 5 | 0.7 | 1.3 | 28% | 3 |
| What The Hell | 0.55 | 2.1 | 8 | 0.45 | 1.6 | 50% | 6 |

**Awards** come from 32 candidates measured during the round, five at most and
one per owl. **Death certificates** record up to six of the most remarkable
deaths and wait on the results screen.

### The big events

At a random time, on any map, one of five things happens to everybody. A siren and a banner first, always, and marks on the ground that say where.

| Event | Warning | What it does | The way out, and the joke |
| --- | --- | --- | --- |
| **Goose air strike** | A line of crosses, 3 s | Five geese in goggles fly the line and drop eggs that explode. Then they turn round and do it again | Get off the crosses. An egg can be batted back up |
| **Somebody has aimed the laser show** | A closing ring, 3 s | A beam from space walks after whoever is nearest, slightly slower than they are, and sets fire to things | It cannot see through a roof. Or run past somebody else |
| **Zombie pigeons** | Hands, so to speak, out of the ground | A dozen, slow, and they bite. The last is a big one | One hit each, and they carry change |
| **Care package** | A ring, then a parachute | Two legendary weapons, an epic and more, once somebody breaks it open | Standing under it is how it kills people |
| **You woke his mother** | A shadow, 1.5 s each | A slipper the size of a van, five times, on somebody different each time | Keep moving. It stops following a moment before it lands |

One or two a round normally, three in Chaos, up to five by house rule, none in Competitive. Whoever sets one off with a rooftop button is blamed for it.
Rules in `sim/chaos/shows.ts`. *People have not tried them.*

### The regulars

Seven owls who are always outside The Roost (`server/regulars.ts`). The host adds as
many as there are places, from the guest list. They are always ready, they wait and
fight like anybody else, and they are a bit slower and worse at aiming than the bots
everything is tuned with. They count towards Auto picking The Strip.

People come first: when the room is full a regular leaves for each person who joins,
and one who clashes with a person's name or colour is the one who changes. They cannot
run the room or keep it open. They get what a player's screen gets and nothing more.

### The bouncer

A very large owl stands in the doorway of The Roost (`sim/chaos/doorman.ts`). He has
no health and cannot be moved. He throws everybody within reach into the road when

- somebody hangs about in the doorway for about 2.8 seconds,
- he has been hit twice in a short while, or
- somebody hits him hard, for instance by being thrown at him.

There is a 0.45 second wind-up to get out of the way. The throw does 15 damage and a
lot of distance. **Whoever sent you there gets the credit**, because the cause
chain runs through him like through everything else. He is in Mayhem and the lobby,
not in Classic.

### Weapons and the street

Eleven weapons in five tiers, announced before they land (WEAPONS.md). Anything loose can be picked up with E and thrown.
The street answers back: neighbours, manholes, fire, current, machines with things in them (COMBAT.md).

Forty simulated rounds each, eight owls: knock-outs a minute stayed where they were (45 to 43 on The Corner, 31 and 31 on The
Strip), each has a longer story behind it (2.1 links to 2.5 on The Strip), and there are 47 ways to go instead of 26. About 20
things are thrown, 10 people landed on and 5 trips made through the sewer in a round. *People have not tried any of it.*

## The lobby

Waiting happens on the same street with the same physics (`sim/hangout.ts`): walk,
dash, slap, throw, tease the bouncer. No loot, clock or score, health never runs
down for good, two weapons at most, and whatever breaks is quietly put back. Left alone for
five seconds, your owl walks to its own place and does the one thing it does there
(CHARACTER_BIBLE.md). `Change owl` brings the camera over: every change is worn at
once, in front of everybody.

## How a round ends

First **three awards, played back**: Most Killed, Most Damage Done and Top Killer, worth **two points each**, before anybody knows who won
(COMBAT.md, Highlights).

The picture closes on the winner and opens outside The Roost, everybody lined up by
place. The bouncer checks the list, lets the winner in, and throws them out about five
seconds later. Second place cries. Last place stands alone under its own
raincloud. It is all drawn by your own screen after the scores are final
(`render3d/finale.ts`), so *Play again* can cut it short at any moment.

## Fowl Play: Classic

The Phase 1 rules, untouched: no health, no weapons, no deaths.

| Rule | Value | Where |
| --- | --- | --- |
| Players | 1 to 8. Solo is practice and earns no wins | `room.ts` |
| Round | 45, 60, 90 or 120 s | `constants.ts` |
| Run speed | 5.4 tiles/s on an 18 x 13 street | `movement.ts` |
| Dash | 13.5 tiles/s for 0.17 s, every 1.8 s. Space or Shift: Classic has no jumping | `movement.ts` |
| Bump | Dash into an owl: it drops 1, stunned 0.35 s | `lastSlice.ts` |
| Taxi | Horn 1.5 s before, then drops 3, stunned 0.65 s | `lastSlice.ts` |
| After a hit | 1.3 s when you cannot be hit again | `lastSlice.ts` |
| Purple chip | Worth 3. At 14 s, every 18 s, and at last call | `lastSlice.ts` |
| Last call | Final 10 s: loot appears twice as fast | `lastSlice.ts` |
| Tie | Everyone tied for first wins | `room.ts` |

Dropped loot stays on the street, so bumping moves it around and never destroys
it. The leader wears a crown, which is the comeback mechanic: the
person ahead is the person worth chasing. That is true in both versions.

Latecomers drop straight into a running round. A disconnected owl falls asleep
where it stands, keeps its loot, and cannot be robbed.

**Classic awards** (up to three per round, one each): Generational Choke, Certified
Menace, Hood Ornament, Professional Victim, Participation Trophy.

These numbers have been tuned by bots and arithmetic, not by people. Expect to
change them after the first real game night.

## Planned modes

All of them use the shared combat and chaos systems.

- **Sabotage Speedway** (Phase 2): auto-running lanes, jump, slide, sabotage.
- **Last Call Racing** (Phase 4): three-lap kart racing. Each player owes a set
  amount of stationary pit time after lap one, split however they like. Pit
  time runs on the game clock only.
- **Bar Crawl** (Phase 6): route-planning across the city with shops, events
  and alliances. Casino uses play money only.
- **Getaway** (Phase 7): a heist. More loot makes you slower.
- **Last Elevator** (Phase 8): a minigame per floor.
- **Championship** (Phase 9): 6 PM to 6 AM across all of the above, with
  points normalised between modes and kept separate from spendable cash.

## House rules on drinking

The whole game works without alcohol. Prompts, when they arrive in Phase 10,
are off by default, skippable, and can be hidden privately by any player. They
never affect results, never reward speed, never stack up, and never ask for
proof.

## Streets

| | The Corner | The Strip |
| --- | --- | --- |
| Tiles | 18 x 13 | 30 x 20.4, 2.6 times the area |
| Places | Club, pizza, karaoke, arcade | All of The Corner, a casino, a diner, a cinema, a park with a fountain, a car park full of cars |
| Nobody else near you (4 / 8 bots) | 11% / 3% | 34% / 15% of the time |
| Knock-outs a minute (4 / 8 bots) | 4 / 12 | not measured / 5 |

**The Roost District** is for six or more: 40 x 32, on three floors (TERRAIN.md).

**The Building Site** (it was called The Yard) has ramps, a lift and a scaffold (TERRAIN.md).

**The Penthouse** (26 x 20) is a hotel roof with a pool, and **The Canal** (28 x 24) is two quays with moving water between them. Neither is
on the corner, so they have no taxis, no van and no bouncer. Everybody waits outside The Roost, and is back there for the ending.

**Further out**, and nothing to do with the club: **Fool's Gold** (26 x 20), a mine; **The Understory** (28 x 22), a rain forest with a gorge across it; and
**Quiet Hours** (26 x 20), a haunted guest house, all of it indoors. They are the owner's idea ("anything you think is a unique area that is very fun"), and our own
take on it. An airport, a desert and a casino floor are next in line.

**Holes.** A hole in the floor is a fall like any other: 120 of 300 health, whoever pushed you gets the credit, and you come out of a drain somewhere else. Things that
go in do not come back. Computer players look before they walk, and still get pushed.

**Auto goes somewhere else every round**, and round again after seven. The three lists, by how many people turned up, are `TURNS` in `sim/chaos/maps.ts`. The results
screen says where next.

**Water.** Dropping in from high enough is a splash that throws everybody near you, and from higher still a CANNONBALL. Landing in water never hurts.

**What only this street does.** Every street has at least two, and `gigs.test.ts` fails if one ever does not. They follow the
same rules as everything else: they can be hit, thrown at and blamed on somebody.

| Street | Tricks of its own |
| --- | --- |
| The Corner | **The claw**: every 13 to 21 seconds the arcade's claw picks somebody, shows a ring, comes down and carries them off. Hit it and it lets go. Hit the machine by the arcade and it comes now, on your account. **The night train**: three gratings in the ground blow for 1.3 seconds out of every 13, and lift whoever is on them to 4.6 |
| The Strip | **The slot machine**, outside the casino: hit it for nothing (26%), four coins (34%), fourteen (12%), three rubber ducks (18%) or a fridge at high speed (10%). **The golden duck** on the roof, below |
| The Building Site | **The wrecking ball** never stops swinging. Hit it and it swings harder, and what it does next is yours. **The conveyor belt** along the front carries people, bombs and coins off its far end |
| The Roost District | **The bass**: hit either speaker and, three quarters of a second later, everybody on the dance floor leaves it, upwards. **The valet**: hit the ticket machine and your car is brought round, by air |
| The Penthouse | **The pool**: chest deep, slow, and it conducts. A toaster, a broken lamp or a vending machine makes it live for 2.4 seconds, after a warning. **Boards, floats, parasols and the awning** throw you; hold jump to go higher. **Hot air** holds you up over three vents. Falling off costs 190 instead of 110 |
| The Canal | **The current** takes you to **the weir**, which puts you through a pipe and out over the far quay. **The bridge** goes up for **the barge** every eleven seconds, whoever is on it, and the barge has right of way over anybody in the water. The water conducts here too |
| Fool's Gold | **The carts**: three of them, round and round the hole at 5.4 tiles a second. In front of one is bad. On top of one is free travel. **The hole**. **Seams of gold**: hit one and it pays two coins (66%), nine (12%), or drops some of the ceiling (22%). **Barrels** fizz for 0.9 seconds after they are hit and go off wherever they have got to. **The ceiling**: any bang brings four rocks down round it |
| The Understory | **The gorge**, with a log across it for the careful. **Mushrooms** throw whoever lands on them; hold jump to go higher, and it is possible to cross without touching the log. **Four plants** eat whoever comes within 1.25, chew for 1.15 seconds and spit them 13 tiles a second in a direction of their own. They eat ducks and bins as well, and spit those too |
| Quiet Hours | **The chandelier**: hit either bell pull, or make a bang near it, and after 0.85 seconds of creaking and a ring on the floor it comes down on the ballroom, then is wound back up. **The first owner**: every 7 to 13 seconds something near somebody is lifted, thought about, and thrown at them. **Beds** are beds |

The host can choose any. Waiting happens on the street the round will use, once
the host has picked one. The Strip has a **small map**: you, the ring, the van, the
taxi's lane, whoever is winning, and anybody within 8.5 tiles. It does not show
everybody, because finding people is half of it and being found is the other half.

**The duck.** The Strip has a four metre golden duck on the casino roof. Every
explosion loosens it, near ones most. It creaks, it leans, and it comes down, usually
between 25 and 50 seconds in. It picks somebody, rolls through lamps and hydrants,
bounces off cars (which explode, and send it somewhere else), and stops. Then it is a
large obstacle that bats, blasts and taxis can start again. Whoever does gets the
credit for what it hits. Rules in `sim/chaos/mascot.ts`.

Targets for later ones, against The Corner's area:

| Players | 2 | 3-4 | 5-6 | 7-8 | 9-12 |
| --- | --- | --- | --- | --- | --- |
| Area | 1x | 1.5-2x | 2-3x | 3-4x | 4-6x |

Never big and empty. A **rotating objective** pulls everyone to one place for
twenty seconds, then lets them scatter. The ring and the cash van do this now. Next in
line: the casino hits a jackpot, a legendary weapon lands, a nightclub opens, one district loses power,
somebody gets a bounty, a vault unlocks. Exploring, chasing, fighting, chaos, and
round again.

Ideas for places: the docks, the rooftops, the subway below the tunnel.

A new street is one entry in `sim/chaos/maps.ts` (what stands where, and where people
arrive), its buildings in `scripts/models`, and a flat drawing in `render/flatStrip.ts`.
`tests/unit/maps.test.ts` checks that everything fits, nothing overlaps, every corner
can be walked to, and a round of bots finds fights, weapons and taxis on it.

# Game design

## Pillars

1. **Everybody, all the time.** No turns, and nobody is ever out of a round. Being knocked out
   costs ten seconds, spent watching how it happened (the owner's choice).
2. **Learn it in one round.** Move, aim, click. The rest is discovery.
3. **Grudges are the content.** Rules should make people blame each other.
4. **Skill wins most rounds, luck makes stories.**
5. **Funny on purpose, by accident.** The rules are serious physics. The
   results are not. See HUMOR.md.

The world: a miniature city block at night. Players are night owls trying to
get into a club called The Roost.

## Free-for-all (the main mode)

The owner, 27 December 2026. Everybody against everybody: first to a number of eliminations, or most of them when the time is up. A fall, a machine or a thing you threw counts the same as a shot. No money, no rings, no vans. The rules, who gets the point, and what has been measured: [FREE_FOR_ALL.md](FREE_FOR_ALL.md). The first map made for it is [Dead Letter](DEAD_LETTER.md).

**Everything below about money is the older mode**, which is kept, still plays, and is still what a new room starts on until he says to switch.

## Fowl Play: Mayhem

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
| Health | 300. A slice of pizza gives back 100, each coin 3 | `settings.ts`, `food.ts`, `mayhem.ts` |
| Dying | Drop half your loot, back in 10 s | `MAYHEM_RULES` |
| Arriving | 2.2 s of protection, ended early by attacking | `MAYHEM_RULES` |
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

### The last twenty seconds

"The machines have had enough." Every second or two one of the map's levers, bells, speakers or slot machines goes off by itself until the round is over, so each place ends its own way:
dice in the casino, waves on the hotel roof, the magnet in The Scrapyard. Off when big events are set to none, which includes Competitive.

### The regulars

Seven owls who are always outside The Roost (`server/regulars.ts`). The host adds as
many as there are places, from the guest list. They are always ready, they wait and
fight like anybody else, and they are a bit slower and worse at aiming than the bots
everything is tuned with. They count towards which maps Auto picks from.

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

Sixteen weapons in five tiers, on platforms that never move (WEAPONS.md). Anything loose can be picked up with E and thrown.
The street answers back: neighbours, manholes, fire, current, machines with things in them (COMBAT.md).

When this was new (PR 5, before 300 health), forty simulated rounds each, eight owls: knock-outs a minute stayed where they were (45 to 43 on The Corner, 31 and 31 on The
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

Thirteen, all in [MAPS.md](MAPS.md): shapes, floors, rooms, what only each one does, and how to make another.

**Holes.** A hole in the floor is a fall like any other: 110 of 300 health, or whatever the map says (`drop`: 120 on four of them, 190 off The Penthouse), whoever pushed you gets the credit, and you come out of a drain somewhere else. Things that
go in do not come back. Computer players look before they walk, and still get pushed.

**Auto goes somewhere else every round.** The three lists, by how many people turned up, are `TURNS` in `sim/chaos/maps.ts`. The results
screen says where next.

**Water.** Dropping in from high enough is a splash that throws everybody near you, and from higher still a CANNONBALL. Landing in water never hurts.

**Away from the corner** there are no taxis, no van and no bouncer. Everybody waits outside The Roost, and is back there for the ending.

The host can choose any. Waiting happens on the street the round will use, once
the host has picked one. Every map but The Corner has a **small map**: you, the ring, the van, the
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

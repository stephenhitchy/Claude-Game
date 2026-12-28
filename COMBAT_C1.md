# Combat on Dead Letter: checkpoint C1

**27 December 2026. Built, tried and measured, and waiting for the owner. Nothing here has changed the game by default.** What he asked for, whole: [COMBAT_C1_BRIEF.md](COMBAT_C1_BRIEF.md). The map: [DEAD_LETTER.md](DEAD_LETTER.md). The mode: [FREE_FOR_ALL.md](FREE_FOR_ALL.md).

Every number says where it came from: **measured** (on the rules, or in matches between computer players), **seen** (in a film or a picture), **on trial** (built, off until a host picks it), or **a suggestion** (not built, not tried).

## The short version

1. **My recommendation is D: heavier power weapons, and only on the gold platform in the Well.** They hit like something to be afraid of, there are half as many of them about, and nobody has one by accident. It is one press in the room settings, and off until somebody presses it.
2. **It does not make matches quicker, and with a full room it may make them a shade slower**: -0.06 eliminations each a minute with eight, give or take 0.06, so somebody reaches ten in 75% of matches and not 84%. With two or four players there is no difference. What changes is who gets them with what: with eight players, power weapons are in the wings of 31% of the people who eliminate somebody, where it is 49% now.
3. **"Harder hits" is the thing that makes matches quicker**: 0.96 to 1.19 eliminations each a minute with four players, 1.19 to 1.45 with eight. But it makes everything harder, so nothing is special, and it is where most of the deaths with no answer come from. **It should not be added to D**: a Sunlance into a wall would then kill from full.
4. **The Thunder Maul is the most powerful thing in the game already.** It finishes 21% of everybody at the damage it has now. D brings it to 15% while making it hit harder.
5. **The bat was not touched, and it does put people on the gallery**: one hit in six, once they are down to half their health.
6. **Nobody had played any of this when it was written.** It is all computer players. The owner has since, once ([COMBAT_C2.md](COMBAT_C2.md)); which build and which settings are not confirmed, so none of the numbers below have been checked against a person.

## Try it

In a room: **House rules, Free-for-all, then "Set up the Dead Letter playtest".** That one button puts on Dead Letter, first to 10, six minutes, 300 health, Party, Balanced supply, Panic Flap, his fourteen items, and the trial below. "On trial" next to it goes back to "As they are", which is the game without any of this.

- **Alone, on a phone**: `after-hours.html`, which `npm run portable -- --playtest` makes. It opens with all of that already on.
- **With friends**: it has to be online, and it is not. [DEPLOYMENT.md](DEPLOYMENT.md) does it from an iPhone in about ten minutes, free, and is the owner's to do or to ask for.

## What was in the build that was measured

`feat/map-01-phase-c1`, from pull request 32 at `5ccd83e`: the mode and the greybox as he approved them, the Hall of Fame weapons, the first weapon feel milestone, and ChatGPT's audio up to pull request 29. **Pull request 33 is not in it**, and nothing was merged, rebased or copied from it. So these matches had none of: owls that tumble, twelve ways of being knocked out, gold numbers for a clean shot, colours by weapon, fuses you can see, the new hornets and shield, or `WEAPON_ROSTER.md` itself, which was read as a design reference. **It changes nothing under `src/shared` or `src/server`**, so it is all how things look, and none of these numbers should move when he has it merged. The two branches still have to be put together, and he decides when.

### Left over from Phase B, and done

- Pull request 32 passes on GitHub (`test` and `phone-layout`, on `5ccd83e`).
- **Two people, two browsers, one in each camera, in 3D**: a whole match, the same names, scores, deaths and assists on both screens and in the server, then Play again, with the map, the mode, the limit, the trial and the item switches as they were (`tests/e2e/deep-pair.spec.ts`). Both load the same build, and a page from another version is told to reload (`rooms.test.ts`).
- Not done: two real computers, a graphics card, a real connection.

## What each weapon is for

| | Weapons | What they should do to you |
| --- | --- | --- |
| **Power** | Sunlance, Longwatch, Thunder Maul, Aurum | Make you change where you are going. Two thirds to three quarters of a full bar, when done properly, and never all of it |
| **Heavy** | Comet Charge, Midnight Magnum, Graviton Caster | Punish you for being in a bad place. A quarter to a half |
| **Standard** | Moonstring Bow | A fair fight |
| **Utility** | Baseball Bat, Piston Fist, Frying Pan, Double Plunger, Return Label | Little by themselves. The building does the rest |
| **Defence** | Aegis Flask | One big hit you can live through |

One at a time, with what beats each of them: [at the end](#the-weapons-one-at-a-time).

## Damage, now and on trial

One hit on somebody standing still in the open, 300 health, free-for-all's rules. **Measured**, with `scripts/ffa/arsenal.ts`. "With a wall" is the same hit with a wall three tiles behind them.

| | | Now | Harder hits | **On trial** | Hits to finish, now and on trial | Sends them |
| --- | --- | --- | --- | --- | --- | --- |
| Bare wings | slap | 12 | 15 | the same | 25 | 1.9 |
| Baseball Bat | from the front | 24, 45 with a wall | 30 | the same | 13 | 14.5 |
|  | from behind, or in the air | 34, 64 with a wall | 42 | the same | 9 | 18.3 |
| Frying Pan | from the front | 24 | 30 | the same | 13 | 3.7 |
|  | from behind, or in the air | 34 | 42 | the same | 9 | 4.8 |
| Piston Fist | punch | 24, 42 with a wall | 30 | the same | 13 | 9.1 |
| Double Plunger | the cup itself | 8 | 10 | the same | 38 | 0 |
| Moonstring Bow | a snapped shot, 0.2 s | 21 | 26 | the same | 15 | 0.7 |
|  | a full draw, 0.85 s | 76, 91 with a wall | 95 | the same | 4 | 6.8 |
| Comet Charge | on the wall beside them | 52 | 64 | the same | 6 | 10.8 |
|  | stuck to them | 123, 147 with a wall | 154 | **173, 201 with a wall** | 3, 2 | 16.4 |
| Midnight Magnum | body | 56, 68 with a wall | 70 | **75, 88 with a wall** | 6, 4 | 6.7 |
|  | in the air | 76, 113 with a wall | 95 | **101, 141 with a wall** | 4, 3 | 11 |
| Aurum Rifle | each round, steadied | 15 | 19 | the same | 20 | 0 |
| Longwatch Rifle | from the hip | 100, 128 with a wall | 125 | the same | 3 | 11.6 |
|  | through the scope | 165, 195 with a wall | 206 | the same | 2 | 13.6 |
|  | through the scope, in the air | 223, 270 with a wall | 278 | **248, 295 with a wall** | 2 | 17.8 |
| Thunder Maul | at the rim | 37, 47 with a wall | 46 | the same | 9 | 7.5 |
|  | right under it | 91, 121 with a wall | 114 | **118, 148 with a wall** | 4, 3 | 20.8 |
|  | from the air, on top of them | 89, 119 with a wall | 111 | **201, 231 with a wall** | 4, 2 | 19.8 |
| Sunlance | the beam | 190, 220 with a wall | 238 | **225, 255 with a wall** | 2 | 18.6 |
| Graviton Caster | with nothing in it | 12, 27 with a wall | 15 | the same | 25 | 7.8 |
|  | launches a bin | 65, 137 with a wall | 81 | **69, 142 with a wall** | 5 | 16.3 |
|  | launches a table | 66, 96 with a wall | 83 | **75, 105 with a wall** | 5, 4 | 19.1 |
|  | launches a mailbox | 91, 121 with a wall | 114 | **115, 145 with a wall** | 4, 3 | 21.4 |
|  | launches a barrel | 96, 126 with a wall | 120 | **139, 169 with a wall** | 4, 3 | 21.5 |
|  | launches the vending machine | 92, 122 with a wall | 115 | **230, 260 with a wall** | 4, 2 | 21.4 |

**How a number gets bigger.** Everything is multiplied by Hits (1, 1.25 or 1.5). Magnum and Longwatch hit 1.35 times as hard somebody who is off the floor. Bat, pan and piston 1.4 times, off the floor or from behind. The Maul is worth most right under it, and falls to half at the rim. A wall adds up to 30, a floor the same, and being thrown into somebody else up to 30 to both.

**What is on trial ("Heavy") is seven numbers** (`src/shared/sim/ffa/trials.ts`): Sunlance 190 to 225. Longwatch in the air 1.35 to 1.5. Maul right under it 93 to 120, and 210 from above. Comet stuck to you 55 to 105 on top of its blast. Magnum 56 to 75. And what a Graviton throws counts for more by weight, up to 230 where it was 130. **Aurum, bow, bat, pan, piston, plunger, label, flask and wings are not touched**, and neither is how far anything sends anybody.

**Does "Harder hits" really do that?** Yes, and it is worth knowing that the old bench never passed it on: asking `npm run ffa` for harder hits did nothing. It does now, and so does the lab. 100 becomes 125 and 150, and there is a test.

**Why nothing takes all 300.** With Heavy the worst single thing in the game leaves 5 (a Longwatch, in the air, into a wall). **With Heavy and Harder hits together a Sunlance into a wall is 318**, and that is a death with nothing to be done about it. So the two are not meant to be used together. If he wants a weapon that kills from full, it should be one, on purpose, and tried by itself.

## The configurations

`npm run lab`: whole matches between eight kinds of computer player that hunt, Dead Letter, his fourteen items, first to 10, six minutes, 300 health, 3 s out, 2 s protected, Party, Balanced. 32 matches for every number of players and every configuration, and the same 32 draws of places, dice and players each time. **512 matches.**

| | |
| --- | --- |
| **A** | As it is, normal hits |
| **B** | As it is, harder hits (1.25) |
| **C** | Heavy, normal hits |
| **D** | Heavy, and the four power weapons come up only on the gold platform, which has nothing else |

| 8 players | A | B | C | D |
| --- | --- | --- | --- | --- |
| Minutes a match | 5.0 | 4.1 | 4.3 | 5.0 |
| Somebody reached 10 | 84% | 100% | 100% | 75% |
| Sudden death | 6% | 3% | 3% | 9% |
| **Eliminations, each, a minute** | 1.19 | 1.45 | 1.29 | 1.12 |
| give or take | 0.04 | 0.05 | 0.05 | 0.04 |
| First sight of somebody, s | 0.5 | 0.5 | 0.5 | 0.5 |
| First damage, s | 2.4 | 2.4 | 2.4 | 2.2 |
| First blow to gone, s | 4.5 | 3.7 | 4.2 | 4.0 |
| Nearly whole to gone, s | 20 | 16 | 18 | 21 |
| Gone inside a second | 0.5% | 1.7% | 0.7% | 0.3% |
| From nine tenths or more, by one blow | 0.0% | 0.6% | 0.2% | 0.1% |
| Fights both walked away from | 57% | 51% | 55% | 57% |
| Fights with an answer | 38% | 35% | 36% | 42% |
| Won by whoever was hit first | 29% | 26% | 31% | 29% |
| A life, s | 36 | 30 | 33 | 37 |
| Gone within 4 s of coming back | 0.0% | 0.3% | 0.0% | 0.0% |
| Pick-ups, each, a minute | 2.2 | 2.4 | 2.3 | 2.2 |
| Bare wings | 45% | 46% | 45% | 49% |
| Damage from a pick-up | 169 | 182 | 177 | 162 |
| Eliminations from a pick-up | 0.46 | 0.51 | 0.48 | 0.43 |
| By the weapon itself | 60% | 58% | 64% | 59% |
| By the building, sent by a weapon | 36% | 36% | 31% | 36% |
| By a lever | 4.5% | 6.6% | 4.8% | 5.3% |
| With a power weapon in hand | 49% | 45% | 50% | 31% |
| Time a power weapon is held, each | 21% | 20% | 20% | 10% |
| Power weapons a match: winner | 4.8 | 3.8 | 4.4 | 2.6 |
| everybody else, each | 3.7 | 3.3 | 3.2 | 1.8 |
| Trips to the gold platform that paid, a minute | 2.0 | 2.0 | 2.0 | 2.1 |
| Changes of leader | 3.0 | 3.6 | 2.7 | 3.0 |
| First and last, points | 9.8, 2.4 | 10.0, 2.2 | 10.0, 1.7 | 9.7, 1.6 |
| Won by the leader at half time | 52% | 30% | 33% | 53% |
| Points after half time: bottom half, top half | 2.9, 3.0 | 3.2, 2.9 | 2.8, 2.9 | 2.8, 2.8 |
| Another before dying, after one | 42% | 47% | 46% | 45% |
| Best run | 5.2 | 4.5 | 5.3 | 5.1 |
| Time upstairs or higher | 12% | 12% | 12% | 11% |

| 4 players | A | B | C | D |
| --- | --- | --- | --- | --- |
| Minutes a match | 5.8 | 5.6 | 5.7 | 5.8 |
| Somebody reached 10 | 22% | 50% | 50% | 28% |
| Sudden death | 25% | 16% | 9% | 16% |
| **Eliminations, each, a minute** | 0.96 | 1.19 | 1.05 | 0.99 |
| give or take | 0.06 | 0.06 | 0.05 | 0.05 |
| First sight of somebody, s | 0.9 | 0.9 | 0.9 | 0.9 |
| First damage, s | 3.6 | 3.6 | 3.6 | 3.4 |
| First blow to gone, s | 5.0 | 4.4 | 4.8 | 4.7 |
| Nearly whole to gone, s | 22 | 18 | 20 | 21 |
| Gone inside a second | 0.3% | 3.6% | 0.4% | 1.0% |
| From nine tenths or more, by one blow | 0.0% | 1.4% | 0.0% | 0.1% |
| Fights both walked away from | 59% | 54% | 57% | 58% |
| Fights with an answer | 43% | 42% | 41% | 44% |
| Won by whoever was hit first | 27% | 31% | 29% | 35% |
| A life, s | 44 | 37 | 38 | 42 |
| Gone within 4 s of coming back | 0.0% | 0.7% | 0.1% | 0.1% |
| Pick-ups, each, a minute | 2.1 | 2.1 | 2.2 | 2.1 |
| Bare wings | 42% | 43% | 42% | 43% |
| Damage from a pick-up | 168 | 187 | 171 | 158 |
| Eliminations from a pick-up | 0.41 | 0.48 | 0.43 | 0.41 |
| By the weapon itself | 56% | 57% | 57% | 53% |
| By the building, sent by a weapon | 40% | 38% | 39% | 41% |
| By a lever | 3.6% | 5.1% | 3.9% | 5.4% |
| With a power weapon in hand | 49% | 47% | 49% | 35% |
| Time a power weapon is held, each | 22% | 22% | 23% | 14% |
| Power weapons a match: winner | 5.1 | 4.6 | 5.6 | 2.8 |
| everybody else, each | 3.9 | 4.1 | 4.0 | 2.4 |
| Trips to the gold platform that paid, a minute | 1.3 | 1.2 | 1.3 | 1.3 |
| Changes of leader | 2.2 | 2.3 | 2.3 | 2.2 |
| First and last, points | 8.1, 2.5 | 9.2, 3.8 | 9.1, 2.6 | 8.4, 2.8 |
| Won by the leader at half time | 70% | 55% | 65% | 60% |
| Points after half time: bottom half, top half | 2.4, 3.2 | 3.7, 3.0 | 2.6, 3.1 | 2.7, 3.0 |
| Another before dying, after one | 44% | 43% | 43% | 46% |
| Best run | 3.5 | 4.2 | 4.7 | 3.9 |
| Time upstairs or higher | 11% | 11% | 11% | 10% |

<details><summary>Two and six players</summary>

| 2 players | A | B | C | D |
| --- | --- | --- | --- | --- |
| Minutes a match | 6.1 | 6.0 | 6.0 | 6.0 |
| Somebody reached 10 | 0% | 6% | 3% | 0% |
| Sudden death | 16% | 9% | 3% | 6% |
| **Eliminations, each, a minute** | 0.73 | 0.87 | 0.88 | 0.73 |
| give or take | 0.06 | 0.09 | 0.07 | 0.06 |
| First sight of somebody, s | 1.2 | 1.2 | 1.2 | 1.2 |
| First damage, s | 5.4 | 5.4 | 5.4 | 6.3 |
| First blow to gone, s | 7.5 | 6.7 | 7.6 | 6.7 |
| Nearly whole to gone, s | 23 | 17 | 18 | 17 |
| Gone inside a second | 0.3% | 3.2% | 1.1% | 0.7% |
| From nine tenths or more, by one blow | 0.3% | 0.6% | 0.3% | 0.3% |
| Fights both walked away from | 60% | 56% | 57% | 59% |
| Fights with an answer | 55% | 53% | 51% | 53% |
| Won by whoever was hit first | 34% | 39% | 40% | 37% |
| A life, s | 52 | 41 | 42 | 48 |
| Gone within 4 s of coming back | 0.0% | 0.6% | 0.0% | 0.0% |
| Pick-ups, each, a minute | 1.9 | 1.9 | 1.9 | 1.8 |
| Bare wings | 31% | 33% | 30% | 33% |
| Damage from a pick-up | 169 | 188 | 196 | 179 |
| Eliminations from a pick-up | 0.37 | 0.42 | 0.45 | 0.37 |
| By the weapon itself | 52% | 62% | 58% | 61% |
| By the building, sent by a weapon | 46% | 35% | 40% | 35% |
| By a lever | 2.8% | 2.9% | 1.1% | 3.6% |
| With a power weapon in hand | 52% | 50% | 56% | 48% |
| Time a power weapon is held, each | 31% | 26% | 31% | 26% |
| Power weapons a match: winner | 4.3 | 4.0 | 4.7 | 3.8 |
| everybody else, each | 4.8 | 4.0 | 4.8 | 2.8 |
| Trips to the gold platform that paid, a minute | 0.9 | 0.8 | 0.9 | 0.9 |
| Changes of leader | 0.8 | 0.6 | 0.7 | 0.6 |
| First and last, points | 5.4, 3.3 | 6.5, 3.5 | 6.5, 3.6 | 5.2, 2.8 |
| Won by the leader at half time | 71% | 78% | 83% | 79% |
| Points after half time: bottom half, top half | 2.2, 1.9 | 2.4, 2.7 | 2.8, 2.8 | 2.2, 2.2 |
| Another before dying, after one | 40% | 45% | 39% | 46% |
| Best run | 3.1 | 3.6 | 3.6 | 3.2 |
| Time upstairs or higher | 11% | 12% | 11% | 11% |

| 6 players | A | B | C | D |
| --- | --- | --- | --- | --- |
| Minutes a match | 5.4 | 4.4 | 4.9 | 5.6 |
| Somebody reached 10 | 66% | 100% | 81% | 47% |
| Sudden death | 3% | 3% | 3% | 9% |
| **Eliminations, each, a minute** | 1.06 | 1.33 | 1.20 | 1.02 |
| give or take | 0.04 | 0.06 | 0.06 | 0.04 |
| First sight of somebody, s | 0.7 | 0.7 | 0.7 | 0.7 |
| First damage, s | 3.0 | 3.0 | 3.0 | 3.0 |
| First blow to gone, s | 4.4 | 4.0 | 4.3 | 4.3 |
| Nearly whole to gone, s | 21 | 16 | 17 | 20 |
| Gone inside a second | 0.2% | 3.6% | 0.6% | 0.4% |
| From nine tenths or more, by one blow | 0.0% | 0.6% | 0.0% | 0.0% |
| Fights both walked away from | 57% | 53% | 56% | 58% |
| Fights with an answer | 40% | 36% | 38% | 42% |
| Won by whoever was hit first | 26% | 28% | 29% | 29% |
| A life, s | 40 | 33 | 35 | 39 |
| Gone within 4 s of coming back | 0.0% | 0.2% | 0.0% | 0.0% |
| Pick-ups, each, a minute | 2.1 | 2.3 | 2.3 | 2.2 |
| Bare wings | 44% | 44% | 43% | 45% |
| Damage from a pick-up | 171 | 184 | 179 | 162 |
| Eliminations from a pick-up | 0.45 | 0.51 | 0.47 | 0.41 |
| By the weapon itself | 54% | 58% | 63% | 55% |
| By the building, sent by a weapon | 41% | 38% | 33% | 40% |
| By a lever | 4.2% | 3.8% | 3.8% | 4.5% |
| With a power weapon in hand | 49% | 48% | 52% | 30% |
| Time a power weapon is held, each | 21% | 22% | 22% | 11% |
| Power weapons a match: winner | 4.6 | 4.6 | 4.5 | 2.7 |
| everybody else, each | 3.9 | 3.7 | 3.7 | 2.0 |
| Trips to the gold platform that paid, a minute | 1.6 | 1.6 | 1.7 | 1.6 |
| Changes of leader | 2.4 | 2.9 | 2.4 | 2.8 |
| First and last, points | 9.5, 2.7 | 10.0, 2.4 | 9.8, 2.2 | 9.1, 1.8 |
| Won by the leader at half time | 54% | 58% | 52% | 58% |
| Points after half time: bottom half, top half | 2.8, 3.0 | 2.7, 3.1 | 3.1, 2.7 | 2.6, 3.1 |
| Another before dying, after one | 43% | 46% | 44% | 49% |
| Best run | 4.6 | 4.7 | 4.9 | 4.8 |
| Time upstairs or higher | 11% | 11% | 12% | 11% |

</details>

"Nearly whole to gone" is from the last moment they had nine tenths of their health. "Fights with an answer": both of them lost at least a wing's worth. "Give or take" is a 95% margin on the row above it. Where a box has two numbers, they are in the order the row says.

**What it says.**

- **B is the quick one.** With four players it takes a match that reached 10 in 7 of 32 to 16 of 32. It also has by far the most eliminations inside a second of being nearly whole: 3.6% with four players, against 0.3% as it is, 0.4% in C and 1.0% in D.
- **C is quicker as well**, by 0.10 each a minute with eight and 0.10 with four, and nothing else about a match moves much. But half of everybody still goes to four weapons out of fourteen, and the Maul alone takes 26%.
- **D gives that pace back and gets something for it.** Power weapons are held 10% of the time and not 21%, and every one of them is worth more to whoever has it. The rest of the fourteen are used more: the bow, the bat, the comet and the fist go from 21% of eliminations to 29%.
- **More fights have an answer in D** (42% with eight, against 38%, 35% and 36%).
- **Nobody runs away with it, in any of them.** After half time the bottom half of the board scores about as much as the top half, and somebody who has just eliminated somebody does it again before dying a little under half of the time, whatever the rules. "Won by the leader at half time" jumps about too much between configurations to mean anything with 32 matches.
- **Coming back is safe in all of them**: at most 0.7% go out again within four seconds.
- **With two to four players, six minutes is the real limit** in A and D, and with six it is half and half. First to 10 is for a full room. Something like first to 6 for four players is a suggestion, and is not in the settings today.

### His other session's 64 matches, checked

| | It said (16 matches each) | Here (32 each) |
| --- | --- | --- |
| 4 players, normal | 2 of 16 reached 10, 6:03 | 7 of 32, 5:49 |
| 4 players, harder | 11 of 16, 5:27 | 16 of 32, 5:35 |
| 8 players, normal | 15 of 16, 4:48 | 27 of 32, 4:59 |
| 8 players, harder | 16 of 16, 4:03 | 32 of 32, 4:08 |

The same story. Its fours are a little further apart than mine, which is about what 16 matches can do by luck.

### Weapon by weapon

In each box: A, C, D.

| 8 players | Taken, each, a minute | Held, of the time | Damage a pick-up | A minute held | Eliminations a pick-up | Of all eliminations | Of those, by the building |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sunlance | 0.15, 0.13, 0.07 | 4%, 3%, 2% | 217, 182, 296 | 818, 769, 1120 | 0.76, 0.64, 0.91 | 9%, 7%, 6% | 18%, 7%, 14% |
| Longwatch Rifle | 0.21, 0.21, 0.10 | 6%, 6%, 2% | 257, 261, 263 | 1004, 1083, 1158 | 0.87, 0.82, 0.94 | 15%, 14%, 8% | 19%, 15%, 16% |
| Thunder Maul | 0.28, 0.26, 0.13 | 10%, 9%, 5% | 313, 387, 420 | 912, 1192, 1176 | 0.88, 1.28, 1.36 | 21%, 26%, 15% | 40%, 27%, 28% |
| Aurum Rifle | 0.15, 0.17, 0.08 | 3%, 3%, 1% | 226, 214, 238 | 1317, 1295, 1473 | 0.49, 0.40, 0.42 | 6%, 5%, 3% | 8%, 3%, 2% |
| Comet Charge | 0.16, 0.13, 0.17 | 2%, 2%, 2% | 61, 66, 66 | 1115, 1275, 1106 | 0.16, 0.17, 0.20 | 5%, 4%, 7% | 29%, 22%, 17% |
| Midnight Magnum | 0.14, 0.15, 0.18 | 2%, 3%, 3% | 238, 303, 252 | 1407, 1890, 1514 | 0.57, 0.83, 0.80 | 7%, 10%, 13% | 43%, 35%, 29% |
| Graviton Caster | 0.21, 0.26, 0.22 | 9%, 10%, 10% | 160, 161, 199 | 409, 463, 468 | 0.33, 0.38, 0.40 | 6%, 8%, 8% | 83%, 80%, 89% |
| Moonstring Bow | 0.09, 0.13, 0.16 | 3%, 3%, 5% | 232, 203, 225 | 852, 824, 840 | 0.58, 0.38, 0.52 | 5%, 4%, 8% | 30%, 39%, 32% |
| Piston Fist | 0.10, 0.13, 0.15 | 4%, 4%, 5% | 246, 218, 229 | 747, 735, 772 | 0.72, 0.52, 0.56 | 6%, 5%, 8% | 70%, 57%, 60% |
| Baseball Bat | 0.15, 0.15, 0.21 | 5%, 5%, 8% | 135, 132, 142 | 406, 420, 422 | 0.40, 0.30, 0.35 | 5%, 4%, 7% | 54%, 68%, 59% |
| Frying Pan | 0.27, 0.25, 0.34 | 2%, 2%, 3% | 46, 41, 50 | 670, 626, 714 | 0.08, 0.09, 0.08 | 2%, 2%, 3% | 37%, 48%, 46% |
| Double Plunger | 0.18, 0.19, 0.19 | 4%, 4%, 4% | 30, 29, 30 | 146, 152, 146 | 0.09, 0.05, 0.08 | 1%, 1%, 1% | 81%, 90%, 62% |
| Return Label | 0.13, 0.16, 0.16 | 1%, 2%, 2% | 62, 60, 53 | 665, 644, 561 | 0.10, 0.15, 0.10 | 1%, 2%, 2% | 56%, 50%, 50% |
| Bare wings | | 45%, 45%, 49% | | 140, 128, 146 | | 6%, 5%, 7% | 44%, 48%, 55% |

**The Longwatch and the Maul do come up too often**, as his roster page suspected: 0.28 and 0.21 times each a minute, against 0.15 for a bat. There are only two Epic weapons left among the fourteen, so each of them gets half of Epic's share.

**The first version of Heavy was too much.** With 165 from the floor the Maul finished 29% of everybody with eight players, so it went to 120 and C and D were measured with that. Computer players almost never land one from above, so 210 is a number nobody has tested in a fight.

**How to read the small ones.** Plunger, label and pan look useless here, and mostly it is the players: a computer player throws a pan away after four seconds, and has no imagination for a rope.

## Where they come up

**What the platforms do now.** Six of them. Five give anything, by rarity. The gold one, in the Well, gives anything Rare or better, so **half of what lands there is a Graviton, a Magnum, a Plunger or a Label**, and power weapons turn up everywhere else as well. In a match of eight everybody gets three or four of them, the winner nearly five. That is not a power weapon, that is a weapon.

**What is on trial in D**: the gold platform has Sunlance, Longwatch, Aurum and Maul and nothing else; the other five have the other ten and never those. When it comes back is as it was: 1.5 times as long as the others, first at 12 seconds. So with eight players one comes up about every 15 seconds and with four about every 24, in one place, under the load, that everybody can see from three sides.

**Two other ways, also tried**, 32 matches each:

| | Reached 10 | Eliminations, each, a minute | With a power weapon in hand | Bare wings |
| --- | --- | --- | --- | --- |
| D, 4 players | 9 of 32, 5:50 | 0.99 | 35% | 43% |
| **F**: Heavy, and only one of each of the four at a time, wherever it lands, 4 players | 11 of 32, 5:48 | 1.02 | 40% | 44% |
| **G**: D, with "Generous" supply, 4 players | 11 of 32, 5:52 | 1.00 | 40% | 40% |
| D, 8 players | 24 of 32, 5:02 | 1.12 | 31% | 49% |
| F, 8 players | 21 of 32, 4:59 | 1.10 | 30% | 49% |
| D, 2 players | 0 of 32, 6:03 | 0.73 | 48% | 33% |
| G, 2 players | 0 of 32, 6:00 | 0.84 | 51% | 30% |

**One of each at a time comes out the same as D, in every number.** So it is scarcity that does it, and not the place, and the matches cannot choose between the two. I would still take D: you know where to go, everybody else does too, and the Well gets a reason to exist. With one at a time a Sunlance turns up in the break room because it can. That is an opinion, and question 1 of the checklist is there to test it.

**Refilling sooner helps two people** (0.12 more eliminations each a minute, give or take 0.08) **and does nothing for four.** It is the Supply setting there already is. Worth switching on for two.

**The rules I would keep, if he likes D** (a suggestion):

1. Power only from the gold platform, on Dead Letter. Other maps wait until he has seen this one.
2. Never a Utility weapon on gold. A long walk for a plunger is an insult.
3. Let what is dropped lie where it falls, as now. Taking a Sunlance off somebody is the best way to get one.
4. Say when it is coming. Nothing does yet, and it is the first thing I would build next.

## The building

**Measured**, with `scripts/ffa/building.ts`, `scripts/ffa/upstairs.ts` and the matches above. Staged films are `cover`, `belts`, `tow`, `hoist`, `balcony` and `leapup` in `scripts/film/fights.ts`, and `tests/unit/fights.test.ts` plays them all, `cover` and `belts` again with nobody at the lever, and `balcony` again from full health.

- **The load is a wall that can be dropped, and hardly a weapon.** Somebody walking can notice it a whole second late and still get out from under it, from every place there is to stand; dashing, later still. In 512 matches it was let go 2,142 times and finished 61 people, which is 4 in every thousand eliminations. **As a wall it does more**: each time it came down it stood between two people who would otherwise have seen each other for 1.7 seconds on average, and one time in four it came down in front of somebody on the way to the weapon under it. Down, for 7 seconds, it shuts a third of the lines into the Well from the hall, the sorter and both galleries, and 28% of those across it. It stops everything, a Sunlance included. In the film six shots go into it and none into her.
- **Everybody can see it coming, and whoever pulls it can see them.** From the lever on the crane walk an owl's own eyes see nobody down there, because the walk itself is in the way; the camera behind the owl sees all of it. So a person can use that lever and a computer player cannot, and "nobody uses the crane" is about them.
- **Turning the belt moves somebody 7 to 12 tiles** from where they would have been, in three seconds. In 2,755 turns there were 823 people on it, 604 of them went more than three tiles somewhere they had not meant to, and 48 were out within three seconds.
- **Control has the best lever and nobody in it**: 2.5% of the time, with 403 of those 2,755 turns made from it. The batted owl in the film lands next to it. For people it is worth more than for these players, who never think of the belt as a weapon. **It still needs a reason**, as after Phase B.
- **A rope to a parcel is a tow** of 20 tiles in six seconds, and that was in the game already. To the load is new.
- **A bat puts somebody upstairs** in 0 of 306 hits at full health (one touched it and slid off), 6% at three quarters, **16% at half**, and the same at a quarter, from everywhere in the hall and in eight directions. Nothing about the bat was changed. If he wants it more often, it has to be a different thing (a lip on the gallery that catches people), because the distance is his and stays.
- **The Maul is the only weapon that gets its owner up a floor by itself**: jump, slam, flap, from the hall to the west gallery, in all 36 timings tried. The east one is hardly possible (1 in 24). It costs one of its ten blows. I would keep it: a height that is plainly reachable by one thing is a reason to want the thing.

## The camera

**Measured**, with every player's own camera through a whole match of eight (`scripts/ffa/camera-match.ts`). The building is all corners, and the camera behind you comes in when there is a wall in the way. It comes in at once, on purpose, or it is inside the wall for a moment.

- **While you are being thrown about it no longer does it in one frame.** Batted past a doorpost it used to jump up to 5 tiles at once, 16 times a minute; that is the moment you most need to see yourself. It takes a tenth of a second now, and the big jumps are down to 4 a minute. The price is that it is inside something for 1.2% of that time and not 0.8%. No physics was touched.
- **In the open it never lost anybody**: Maul, Sunlance, barrel and Longwatch all keep you on the screen from start to finish.
- **Not fixed, and worth deciding**: when you are walking, it still jumps in more than 2.5 tiles about 14 times a minute here. Computer players turn their heads faster than people, so for people it is less, and I do not know how much less. Making it gentler everywhere is one line, and it is the camera he has approved, so I have not.
- With your back against a wall you see over your own head and not yourself. That is how it was designed.

## What it looks and sounds like

**One lever, one caption.** The sorter has four sides, so turning it round said WHOOSH in four places at once. Now the side nearest to you says it, and all four still turn their arrows round (checked in both views).

What the big weapons still need, none of it built, in the order I would do it:

1. **An exceptional hit has to look like one.** 225 and 24 get the same sort of number. Pull request 33 has gold numbers for clean shots, and the same thing at 150 and over would do it.
2. **The gold platform has to be an event** if D is kept. "Sunlance, in the Well" for everybody, a few seconds before it lands. It is the reason to go.
3. **Different ways of being knocked out by different weapons.** Pull request 33 has twelve. Merge before making more.
4. **The room should react.** Dust off the load, papers off the belt, when the Maul or the Sunlance goes off near them. Phase D and after.
5. **A direction for whoever was hit**, by the size of the hit. There is an arc on the display already and it is the same for everything.
6. **Shake only for people nearby**, and less for everybody else. It goes by distance now.

For ChatGPT: twelve moments with when, how many layers and what outranks what, in [AUDIO_EVENTS.md](AUDIO_EVENTS.md), "Combat on Dead Letter". No recording, playback or build step was changed.

## Put right on the way

- A plunger on the crane load stayed in the air when the load went up. Now it goes up, and so does whoever is on it.
- The same for a Comet Charge or an arrow stuck in the load or in a parcel. The charge's own description says that it goes with what it touches.
- `npm run ffa` ignored harder hits.

## Checks

On this branch, 27 December 2026: types clean, 927 unit and network tests (this page said 1,062 at first, which had counted the 135 groups they are in as well), the production build, and every browser test (38 passed, 2 skipped as they always are: phone layouts on a desktop). The one-file game was opened at the size of an iPhone and started on the playtest by itself. One browser test failed once while the lab was using the whole machine, and passed when it was run again on its own machine time. **None of it had a graphics card, speakers, or people.**

## When people play it

1. **When the gold platform filled, did you go?** Did anybody else? Was it worth it?
2. **Did you ever go out without knowing what did it?** With what?
3. **Was there a moment you were afraid of somebody because of what they were holding?** Which weapon? If nobody can name one, the trial has failed.
4. **Sunlance**: did anybody get out of the way of one? If nobody ever does, 1.5 seconds is too short, or too quiet.
5. **Longwatch**: did people stop crossing the yard?
6. **Did anybody come down on somebody with the Maul, on purpose?** Computer players never do. This is the one number I know least about.
7. **Did somebody pull a lever on purpose**, and did it work?
8. **When you were thrown, could you see yourself all the way?**
9. **Whoever came last**: was it still any good after four minutes?
10. **Did the match end about when you wanted it to?** With two to four of you it will usually be the clock that ends it.

## What this cannot say

- **Nobody has played it.** These are computer players. They aim too well with a Longwatch and too badly with nearly everything that takes imagination, they never swap a weapon they have for a better one, and they never jump in order to come down on somebody with a Maul: the 210 has only ever been measured on somebody standing still, and in the staged film.
- **They use the building badly.** 2% to 3% of their time in Control, no traps, no baiting under the load. "Low" there means "not by these".
- **Discards could not be measured** for the same reason: a computer player drops nothing until it is empty.
- **How frightening something is** could not be measured at all. That is question 3 above.
- Two players: one match in ten still has a long wait for the first blow.
- Whether any of this is fun.

## The weapons, one at a time

Damage is out of 300. The numbers are measured; the rest is what I think each of them is for, and people will correct it.

### Sunlance (power)

The end of a corridor. A beam through everybody in it.

- **Takes off** (of 300): 190, nothing makes it more. On trial: 225. Everybody in the line takes all of it. It has no critical hit.
- **From** 34 tiles, best from 6 to 20. **Skill**: high. A second and a half of light and noise, aiming, in the open.
- **Best**: somebody in a doorway, on the belts, or asleep at the far end of the hall. **Worst**: anybody beside you. A hit while it charges stops it. Five shots.
- **What to do about it**: break the line: you get 1.5 s of light to see it by. Or hit whoever is holding it: they can hardly walk, and it stops.
- **With the building**: the load stops it, and so does a parcel. The belts carry its owner while they aim.
- **What people will talk about**: two people, one line, and somebody who thought the queue was safe. **Why pick it**: nothing else ends an argument from there.

### Longwatch Rifle (power)

The long line. One clean shot, then a bolt to work.

- **Takes off** (of 300): 100 from the hip, 165 through the scope, 223 through it at somebody in the air. On trial: 100, 165 and 248. Scoped for 0.17 s, or it is a hip shot. In the air means off the floor by more than a step.
- **From** the whole map. **Skill**: very high for people. Far too easy for computer players.
- **Best**: the yard, the galleries across the hall, anybody jumping. **Worst**: close up, and in the 1.25 s after a shot. Eight shots.
- **What to do about it**: the glint: whoever is scoped can be seen looking at you. Break the line. Do not jump.
- **With the building**: 34 tiles of yard. The load, parcels and pillars all stop it.
- **What people will talk about**: somebody batted off the crane walk who never comes down. **Why pick it**: it is the only thing that makes the yard frightening.

### Thunder Maul (power)

Be right on top of somebody. And a way upstairs.

- **Takes off** (of 300): 80 to 91 right under it, about 37 at the rim. On trial: 118 on the floor, 201 from the air, 37 at the rim as before. Right under it is within a tile of where it lands. From the air is off the floor.
- **From** 3.1 tiles round it. **Skill**: medium to swing, high to land from above.
- **Best**: dropping off a gallery, a trench, a crowd round a platform. **Worst**: anybody with a gun and six tiles. 0.4 s of wind-up and a second after. Ten blows, and missing in the air costs one.
- **What to do about it**: back off as it goes up. It is the rim you want to be at.
- **With the building**: the one weapon that jumps a storey: hall floor to gallery. Knocks loose things flying.
- **What people will talk about**: up from the hall and straight down on to the person with the rifle. **Why pick it**: two jobs, and both of them make people look up.

### Aurum Rifle (power)

Hold the trigger and hold your nerve.

- **Takes off** (of 300): 15 a round. On trial: 15, as it is. Steadied, it climbs less. 9.5 rounds a second.
- **From** 4 to 11 tiles. **Skill**: high: it climbs and spreads, and all of it is learnable.
- **Best**: one person, in the open, already looking elsewhere. **Worst**: a burst does little. 51 rounds is five seconds.
- **What to do about it**: break the line. It needs more than two seconds of you, without a miss.
- **With the building**: parcels passing between you eat rounds. Nothing sends people anywhere.
- **What people will talk about**: three people round the Well and one magazine. **Why pick it**: the fastest finish there is from full, if you do not miss: 2.2 s.

### Comet Charge (heavy)

Put it on somebody, and walk away.

- **Takes off** (of 300): 123 stuck to them, 52 beside them. On trial: 173 stuck, 52 beside. Stuck to a person it adds to the blast. On the wall it does not.
- **From** 3 to 8, thrown tiles. **Skill**: high: it has to touch them.
- **Best**: a doorway, the lift, somebody busy with somebody else. **Worst**: 1.7 s before anything happens. Five of them.
- **What to do about it**: you have 1.7 s and it is on you: go and stand next to whoever threw it.
- **With the building**: sticks to parcels, the lift and the load, and goes where they go.
- **What people will talk about**: sent up in the freight lift to whoever is in Control. **Why pick it**: the victim gets to choose who else is hurt.

### Midnight Magnum (heavy)

Six heavy arguments. A hand cannon for people who aim.

- **Takes off** (of 300): 56, 76 in the air. On trial: 75, 101 in the air. In the air, 1.35 times.
- **From** 16 tiles, best from 4 to 11. **Skill**: medium to high.
- **Best**: a duel in the hall, finishing somebody who has been thrown. **Worst**: it kicks its owner back. Ten shots, 0.56 s apart.
- **What to do about it**: get in close, or get a parcel between you.
- **With the building**: shoots levers. That is not a joke, it works.
- **What people will talk about**: shot off a parcel by somebody who was falling off one. **Why pick it**: four good shots. No waiting, no scope, no excuses.

### Graviton Caster (heavy)

Whatever is lying about is your ammunition.

- **Takes off** (of 300): 12 empty. Bin 65, table 66, mailbox 91, barrel 96, vending machine 92. On trial: 12 empty. Bin 69, table 75, mailbox 115, barrel 139, vending machine 230. Weight now counts for more, and there is a limit of 230.
- **From** reaches 9.5, throws about 10. **Skill**: medium. It is a question of knowing the room.
- **Best**: near the barrels, the mailboxes, and the machine in the break room. **Worst**: an empty corner. Bins and tables drop short.
- **What to do about it**: look at what they are standing next to.
- **With the building**: the most of any weapon. 8 mailboxes, 8 bins, 4 barrels, 3 tables, 1 machine on this map.
- **What people will talk about**: the vending machine. **Why pick it**: it gets better the better you know the building.

### Moonstring Bow (standard)

Patience, quietly.

- **Takes off** (of 300): 21 snapped, 76 drawn. On trial: as it is. The whole draw takes 0.85 s.
- **From** 5 to 13 tiles. **Skill**: high: it drops, and it has to be led.
- **Best**: from a gallery on to the belts. **Worst**: rushed. Sixteen arrows is plenty, time is not.
- **What to do about it**: keep moving, and not in a straight line.
- **With the building**: an arrow that misses goes round with whatever parcel it hit.
- **What people will talk about**: one arrow through the scanner. **Why pick it**: the best thing on an ordinary platform for somebody who can shoot.

### Piston Fist (utility)

Hit somebody from across the room, away from you.

- **Takes off** (of 300): 24, about 42 with a wall behind them. On trial: as it is. 34 from behind or in the air.
- **From** 5.6 tiles. **Skill**: low.
- **Best**: a ledge, a rail, a trench. **Worst**: in the open it is a slap with reach.
- **What to do about it**: do not stand with your back to anything.
- **With the building**: walls and edges are what does the damage.
- **What people will talk about**: off the crane walk, by a fist on a spring. **Why pick it**: safe, simple, and 13 goes at it.

### Baseball Bat (utility)

Where they end up is the weapon.

- **Takes off** (of 300): 24, about 45 with a wall. On trial: **Not touched.** 15.1 tiles, as approved. 34 from behind or in the air, and further.
- **From** 1.5 tiles. **Skill**: medium: it is all in the angle.
- **Best**: below half health, when they go up as well as out. **Worst**: anybody who will not come near. Swings are slow.
- **What to do about it**: stay away, or stay between it and a wall you like.
- **With the building**: of 306 hits all over the hall: none from full health landed upstairs, 6% at three quarters, 16% at a half.
- **What people will talk about**: through the window into Control, next to the lever for the belt you are standing on. **Why pick it**: the best stories.

### Frying Pan (utility)

Straight up, and then somebody else's problem.

- **Takes off** (of 300): 24. On trial: as it is. 34 from behind or in the air.
- **From** 1.4 tiles. **Skill**: low.
- **Best**: setting up a Longwatch or a Magnum, which hit harder in the air. **Worst**: everything further than an arm.
- **What to do about it**: they are in the air for a second. So is their patience.
- **With the building**: under a low ceiling it is a different weapon.
- **What people will talk about**: pan, then rifle, by two people who hate each other. **Why pick it**: quick, and it makes the next hit a better one.

### The Double Plunger (utility)

Two things that were apart are now together.

- **Takes off** (of 300): 8. On trial: as it is, and it can now hold on to the crane load. What it is tied to does the damage.
- **From** 12 tiles. **Skill**: high, and mostly imagination.
- **Best**: the sorter: a parcel tows somebody most of the way round. **Worst**: an empty room.
- **What to do about it**: pull it tight and dash, twice.
- **With the building**: parcels, the lift, the load, each other. The rope rules are not touched.
- **What people will talk about**: up with the load, on the end of a rope, in front of everybody. **Why pick it**: nobody ever forgets who did it.

### Return Label (utility)

Whatever you were going to do to me, have it back.

- **Takes off** (of 300): Sends back up to 120. On trial: as it is. **The limit matters more with heavy weapons, and is one to try next**. Works once.
- **From** yourself. **Skill**: high: it is a guess about somebody else.
- **Best**: walking at a Sunlance. **Worst**: nobody hits you.
- **What to do about it**: hit them with something small first.
- **With the building**: falls and machines do not count unless somebody sent them.
- **What people will talk about**: the look on the owl with the Longwatch. **Why pick it**: the only thing that makes a power weapon a risk to its owner.

### Aegis Flask (defence)

A second chance, if you find 1.2 seconds to drink it.

- **Takes off** (of 300): Adds 75, up to 150. On trial: as it is. Takes the shove down as well.
- **From** yourself. **Skill**: low. When, not how.
- **Best**: before going down into the Well. **Worst**: halfway through drinking it.
- **What to do about it**: interrupt it.
- **With the building**: a drink behind the load is the safest drink there is.
- **What people will talk about**: drunk while being towed. **Why pick it**: the one item that answers one big hit.

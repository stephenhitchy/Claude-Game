# Free-for-all

The main mode from here on: everybody against everybody, first to a number of eliminations. His words, whole: [FREE_FOR_ALL_BRIEF.md](FREE_FOR_ALL_BRIEF.md). The map made for it: [DEAD_LETTER.md](DEAD_LETTER.md). What the matches measured: [DEAD_LETTER_TESTING.md](DEAD_LETTER_TESTING.md).

**It is playable, on its own, next to the old mode.** In a room: Free-for-all, then Dead Letter. Mayhem is still what a new room starts on, because that is one line to change and his to change (`server/room.ts`). The owner has played it once (27 December 2026, COMBAT_C2.md). Everything below about pace comes from computer players.

## The rules

| | Asked for | Built | |
| --- | --- | --- | --- |
| Players | 2 to 8 | 2 to 8 | |
| Wins | First to 20 | First to 20. 10, 15, 25 and 30 in the room settings | See "Do the numbers work" |
| Length | 6 minutes at most | 6. 3, 4, 5 and 8 in the room settings | |
| Health | 300 | 300, no slow healing | "Hits: Harder" in the room settings is nearly the same as 240 |
| Out for | 3 s | 3 s, and the replay is cut to fit | |
| Protected | 2 s, gone when you attack | The same | |
| Starts with | Standard melee | Bare wing, 12 a hit (it was 9) | |
| A point | Any elimination | Any, however arranged. Full credit | |
| Doing it to yourself | -1 | -1, and it can go below zero | |
| An assist | Counted, not scored | 40 damage or a real shove in the last few seconds | |
| Tied at the end | Sudden death between the leaders | Next point wins, up to 60 s, then it is shared | |

**Weapons, updated 28 December 2026.** Keep your primary until you swap or die. Only the Rare Aurum has to reload. Its 32 rounds refill in two seconds, automatically on empty or on R, with unlimited reserves. Consumables still have limited uses. See [COMBAT_C2.md](COMBAT_C2.md).

The bare wing, resupply timing, exclusion of Zero Hour, tiebreak length and assist rules remain in `src/shared/sim/ffa/rules.ts`.

## What the old mode does that this one does not

`Mayhem` (`src/shared/sim/mayhem.ts`) owns everything about money. The street, the weapons and the physics (`ChaosWorld`) have never heard of it, which is why a new mode could be a new class and not a set of switches.

| System | Where | In free-for-all |
| --- | --- | --- |
| Coins on the ground, picking up, dropping, taking | `mayhem.ts` | Not made. Nothing ticks |
| The capture ring and its golden duck, the cash van | `prize.ts`, `van.ts`, `mayhem.ts` | Not made. **Dead Letter has no ring places at all** |
| Healing from what coins drop | `mayhem.ts` | Not made. Heals are places you go |
| Grudges: more damage to whoever took your money | `world.ts` | Off |
| Random street events, shows, weapons that go wrong by themselves | `settings.ts` | Off. What a match throws at you, somebody threw |
| Placed by money held | `mayhem.ts`, `Results.tsx` | By points, then assists, then who got there first |
| Purse, coin list, arrow to the ring, minimap | `Hud.tsx`, `Minimap.tsx` | Not drawn. Clock and leader at the top, everything else on Tab |
| Computer players that forage for coins and stand in rings | `bot.ts` | A new one, `Hunter`, that never thinks about either |
| Awards and films about money | `awards.ts`, `highlights.ts` | The rest of the awards, certificates and films work as they did |
| Classic, and its paint | `lastSlice.ts` | Untouched |

Nothing is deleted. Every older map and mode plays as before, and their tests say so.

## Where things are

| | |
| --- | --- |
| `src/shared/sim/ffa/rules.ts` | Every number |
| `ffa/round.ts` | The match: points, sudden death, stock, statistics, films |
| `ffa/blame.ts` | Who gets the point |
| `ffa/places.ts` | Where you start and where you come back |
| `chaos/reach.ts` | What E takes, for the server and for the words on the screen |
| `ffa/hunter.ts` | The computer player. It knows only what it has seen, heard or been hit by |
| `src/client/ui/Ffa.tsx` | The bar at the top, and the board on Tab |
| `npm run ffa` | Whole matches between computer players, counted. `npm run ffa -- deadletter players=8 rounds=8` |
| `npm run arrivals` | Who can see whom, from every place to start |

The server decides all of it. The protocol went from 20 to 21 (`m`, `st` and `ln` in a snapshot, `with` on a knock-out), to 22 with trials, and to 23 with what E and Shift do here ([COMBAT_C2.md](COMBAT_C2.md)), so a page and a server have to be the same age, as always. An older page is told to reload.

## Trials

Numbers that are being tried and that the owner has not agreed to are **a setting in the room, and off** (`src/shared/sim/ffa/trials.ts`, "On trial" on the Rules page). With it off not one number is different, and a test says so. One button, "Set up the Dead Letter playtest", puts on everything he asked for at once: this map, his fourteen items, first to 10 in six minutes, and the trial that [COMBAT_C1.md](COMBAT_C1.md) recommends. When he has decided, what he keeps goes into `weapons.ts` or `supply.ts`, and the trial goes.

## Who gets the point

The old log already followed a chain: throw a barrel, it hits a man, he falls on another, and both are yours. That answers most cases. `blame.ts` answers the four it got wrong, and each has a test:

- **A fall** goes to whoever did most of the sending, not to whoever scratched them in the air.
- **A scratch** (under 20, from somebody who has done under 40 lately) does not take the point from a load, a belt or a bang that just did 60 or more.
- **Their own hand**: nearly finished, and blown up by their own rocket, still goes to whoever nearly finished them.
- **Nobody's hand**: walking off by yourself costs you a point. Being put there does not, and somebody gets it.

Turning the sorter round makes whoever pulled the lever the hand behind what it carries off. Dropping the load is the same.

## Starting, and coming back

Both pick from places written by hand and checked by a test, on the server, and differently.

- **The opening** draws 60 sets at random and keeps one that is spread out, where nobody sees anybody and everybody is about as far from a weapon.
- **Coming back** scores every place: how far the nearest opponent is, against a distance that suits the number of players; who can see it; who went out there lately; who used it last; anything lit or in the air or on the ground nearby; how far to a weapon. Then it picks at random among the best few, so it cannot be learned.

## Do the numbers work

Computer players that hunt, on Dead Letter, 27 December 2026. Eight players unless it says otherwise, ten to thirty matches each. "Rate" is eliminations a player a minute, give or take 0.04. The first row is **your numbers with nothing of mine added**.

| | Rate | Winner after six minutes | Nothing in your wings |
| --- | --- | --- | --- |
| Exactly as asked | 0.61 | 6.7, and never more than 9 | 73% of the time |
| **As it ships** (a stronger bare wing, more ammunition, supply that follows the crowd, no Zero Hour) | **0.78** | 8.6, once 16 | 55% |
| The same with **240 health** | **1.04** | 10.5, at most 14 | 53% |

| Players | 2 | 4 | 6 | 8 |
| --- | --- | --- | --- | --- |
| Rate, as it ships | 0.50 | 0.62 | 0.75 | 0.78 |
| With 240 health | 0.59 | 0.82 | not run | 1.04 |
| Winner after six minutes, as it ships | 3.8 | 5.8 | 7.8 | 8.6 |

What I make of each number you gave:

| | Verdict | Why |
| --- | --- | --- |
| **First to 20** | **Too many** | In 70 matches nobody got there, and one in 70 got past 11. Every match ends on the clock, so the number on the bar means nothing. **10** is reached before time with eight in about three matches of four, once the hits are harder |
| **300 health** | **Too much** | A third more eliminations at 240 with four or eight, a fifth more with two, and still nobody gone within five seconds of coming back. 300 is five hits with the maul or twenty-five with a bare wing. 240 is four, or twenty |
| Six minutes | Right | Long enough for the lead to change two or three times with eight. With two it is about four eliminations, which is short of a story: 8 is in the settings |
| Three seconds out | Right | 1.5 gave 0.68 and 5 gave 0.60, against 0.59 on the same day's map. No reason to move it |
| Two seconds of protection | Right | Gone the moment you attack, and hardly anybody dies early |
| Standard melee to start with | Right, and it was too weak | At 9 a hit it takes 34 hits. At 12 it takes 25 |
| No slow healing | Right | People get back 142 a minute from the crosses against 386 lost. That is a reason to go somewhere, and hiding is not |
| One off for your own | Right | 2 to 6% of the time |

**What these cannot say**: people aim differently, hold grudges, and will find each other sooner or later than this. If friends turn out twice as quick, 20 is right after all. Both are settings in the room (First to, and Hits), so it can be tried both ways in one evening.

## What I would do differently

1. **240 health and first to 10**, to begin with. A limit that is a little low ends a match on somebody's shot. One that is too high ends every match on a clock. Yours are still what it starts with: they were yours to give and are yours to change.
2. **Do not put it on the older maps yet.** They were built round rings in the middle of open streets. It runs on all of them, and it is the wrong first impression of it.
3. **A strong place should have nothing in it.** You asked whether Control and the break room gave too much. I took the weapon out of Control and left a view and a lever, and now almost nobody goes there: 2% of the time. That is an answer to the question, and it went too far. Phase C should give it a reason that is not a weapon.
4. **"Minor damage must not steal credit" will feel wrong to somebody.** The one who fires last and gets an assist will say so. The feed names what it was given for ("bat, off the edge"), which is the best I can do about it.
5. **Tied after a minute of sudden death, it is shared.** You did not say. Two people hiding from each other is not an ending.

## Not done

- The older maps can be chosen, and work, but they were laid out for rings. Nobody has tuned them for this.
- No sound of its own. What it needs is in [AUDIO_EVENTS.md](AUDIO_EVENTS.md), for ChatGPT.
- Accuracy counts shots that hit anybody. A bang that hits three is one hit.
- Friends, lag and a graphics card. None of these has been near it.

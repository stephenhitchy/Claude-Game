# Combat on Dead Letter: checkpoint C2

**What the owner asked for, whole: [COMBAT_C2_BRIEF.md](COMBAT_C2_BRIEF.md).** It is three checkpoints and he gives the word for each. **C2A is built and waiting for him. C2B and C2C are not started.** The numbers C1 left are still provisional, and none of them moved here: damage, knockback, platforms, refill times and which weapons there are.

Every number says where it came from: **measured** (on the rules), **tested** (in a browser, against the real server), **seen** (in a film or a picture) or **not checked**.

## The first owner playtest

27 December 2026. **These are his notes. The build, how many were playing and which preset was on are not confirmed**, so nothing here says which version he saw. He sent them as a file with three prompts in it.

| What he ran into | Where it goes |
| --- | --- |
| Picking up a Sunlance from beside the gold platform sometimes gave him something to carry and not something to shoot | C2A, 1 and 2 |
| Holding fire straight after picking it up sometimes did nothing | C2A, 1 |
| Shift in the air, and a bare-winged attack in the air, threw him at the floor | C2A, 3 |
| Finding a weapon after coming back took too long | C2B |
| "My playtest problem was being repeatedly thrown around without a chance to decide anything." | C2C |

He also says to take C1 as a starting point for testing, with its balance provisional, and to keep both cameras.

## What was reproduced

Separate from the above. On `2ebcfcb`, the end of C1, with the shared rules and nothing else: four players, Dead Letter, the Well trial, a bat with 5 left, a full Sunlance on the gold platform.

| What was pressed | On `2ebcfcb` (measured) | Now (measured) |
| --- | --- | --- |
| E from 0.65 or 0.94 to the side | Sunlance in hand | The same |
| E from 0.96, 1.05 or 1.29 | **Bat still in hand, Sunlance carried overhead like a chair** | Sunlance in hand, bat on the floor |
| Fire held from 0, 1, 2, 3 or 4 ticks after E | **Nothing, for as long as it is held** | One beam, one charge |
| Fire held from 5 ticks after E | One beam | The same |
| Fire held, from long after E, with one message in five arriving late | **Nothing** (over real sockets) | One beam, one charge |
| Shift in the air, pushing sideways | **Going up at 2.2, then down at 15.6** | Sideways at 13.5, still going up as it was |
| Attack in the air with bare wings | **The same dive** | A slap |

`tests/unit/hands.test.ts` was also run against `2ebcfcb`: the eleven tests of the Sunlance fail there in exactly the cases above and pass in the others.

**Why.** E had two owners. Taking a weapon reached 0.95 tiles; lifting loose things reached 1.3 and did not mind what the thing was. And taking hold of something is a wait of 0.15 s, in which a press was thrown away, while a charge only started on a fresh press.

**A third reason, which nobody had reported.** The two-browser test found it on a busy machine. When a message from a player came late, the server took it that they had let go of everything for that tick. So a hiccup called off a charge, and the finger that had never moved counted as a new press, in the wait after calling it off, and was thrown away: holding on did nothing for as long as it was held. The same hiccup could turn a held jump into a Panic Flap. It fits "sometimes"; whether it is what he saw is not known. In free-for-all, what is down now stays down until the page says otherwise, or for a quarter of a second of silence.

In the air, `movement.ts` cleared a dash the moment there was one, and `world.ts` turned the button into a dive instead.

## C2A: what E, fire and Shift do now

**In free-for-all, on every map and in every trial, and in the lobby of a free-for-all room.** Mayhem and Classic are as they were. One switch: `arcade` in `ffa/rules.ts`.

### E

- **One rule decides, and the screen uses the same one** (`src/shared/sim/chaos/reach.ts`). Bottom middle: the key, what it will take, what it will put down for it, and how many goes are in it. The key is whatever the owner of the keyboard has set it to, or the button on a pad.
- It takes the **nearest weapon within reach**: 1.15 tiles and a bit for its size, one tile up or down, nothing solid in between. That is as far as E ever reached.
- **Weapons before furniture.** With one in reach E never lifts a bin, and a weapon can never be carried overhead. With a bin overhead already, it puts that down and takes the weapon.
- What is flying, lit, stuck to somebody or in somebody's wings cannot be taken.
- Empty wings still help themselves at 0.95. The flask has its own slot and swaps by itself.
- Two taps in a third of a second are one.

### What is left behind

- **Where you stood**, on the floor, not moving, with what was in it and how big it was. Half off an edge, it is moved back until it is not. Anybody can have it, and so can you.
- **Four seconds**, by the server's clock, from a swap or from dying. It fades in the last one. Somebody standing over it does not keep it there any more.
- For its first 0.3 s nobody can have it, so that whoever was too late for the Sunlance does not get a used bat for it by accident.
- What you *throw* is not left behind: it lies about for as long as it did (16 to 28 s). Platforms are not touched by any of this and start counting once.
- With the street as full as it gets, there is still room for it: it is not a new thing.

### Fire

- **A press during a wait is kept, for as long as you hold it**, and starts as soon as it may: while you are getting hold of something, after calling a charge off, and after a shot. The waits and the charge are as long as they were. He asked for the first of those. The other two were the same dead button, so they went with it.
- **Held down since before a swap, it was for the old one.** Nothing goes off until you let go, whatever the new one is.
- Letting go, being hit, dying or taking something else forgets it. One hold is one beam.

### Shift

- **In the air, one more dash, whichever way you are pushing**, as fast as the one on the ground (13.5 tiles a second for 0.17 s, then no more than 9). With nothing pushed, the way you are looking, and that goes for the ground as well now.
- **Level.** The height of a jump is the same to the last digit with one and without.
- **A floor gives it back and nothing else does**: not a wall, a bounce, a flap, a wire or holding the button. The one on the ground counts separately. The disc by your weapon shows whichever applies.
- **It goes past people.** No damage, no shove, no protection. On the ground it is still a shoulder.
- **After a hit**, it works once you are in charge of yourself again, and takes something off the flight. Flat ground, a bat, from full health (measured, bounces included): 17.8 tiles with nothing pressed, 16.0 leaning back, **13.3 with a dash back as well**. The first 0.77 s of it is the bat's, whatever anybody presses.
- On a rope it is a tug. It does not work one loose, which the kind on the ground still does.

## How it was checked

| | |
| --- | --- |
| The rules | CHECKS_RULES |
| Your screen against the server | The real client and the real match, 1, 4 and 8 ticks apart: the dash starts on the press, is never taken back, and is never more than 0.12 of a tile out (`arcade.test.ts`) |
| Two people | Two separate browsers and the real server, real keys and a real mouse (`tests/e2e/hands.spec.ts`): both press E for one Sunlance; one gets it; fire held straight after is one beam; the other keeps what they had; one takes what the other put down, with what was in it; what nobody wants is gone in four seconds; a dash in the air; the end, and the same again after Play again. After each step the display and the server hold the same thing. **Where everybody stands was arranged.** In the flat view, because there is no graphics card here |
| The rest | CHECKS_REST |

## What is not known

UNKNOWN


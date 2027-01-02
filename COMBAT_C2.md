# Combat on Dead Letter: checkpoint C2

## 28 December 2026 · Weapon changes after C2A

From `feat/map-01-ffa-ammo` on C2A commit `e0f9b21`. The owner played again and asked for unlimited weapons, a reload for the assault rifle, Rare rarity and continuation into C2B. The exact build played and whether E or fire ever misbehaved remain unconfirmed.

- In free-for-all, a primary lasts until you swap it or die. Throws still land hits. Throwing a bat or pan leaves no extra pickup. Separate consumables such as Aegis still run out. Swap and death drops last four seconds.
- The Aurum Rifle has a 32-round magazine and unlimited reserves. Press R (remappable) or click the left stick to reload early. It reloads automatically when empty. The server counts 60 ticks, two seconds. Keep holding fire to resume. A dropped rifle keeps its rounds. Picking up an empty one starts a full reload. These settings are a starting point for testing.
- Rare is the shared Aurum tier, including in Mayhem. Mayhem keeps its finite ammunition. In the Well trial, the rifle is now in the ordinary pool. The Sunlance, Longwatch and Thunder Maul stay on gold. Damage, recoil, knockback, map geometry, pad timers and audio assets are unchanged.
- Try holding fire through two reloads, tapping R partway through a magazine, and swapping with an empty rifle. Check that the replacement fires normally and the old rifle still needs a reload. Verify the Sunlance fires once per hold and can charge again after release.

## Claude · Continue C2B only

The owner has authorized the C2B supply experiment. Branch from the verified tip of `feat/map-01-ffa-ammo` and follow the C2B section of [COMBAT_C2_BRIEF.md](COMBAT_C2_BRIEF.md) with the following updates. Stop after C2B. No C2C, merge or deployment.

1. Use the current fourteen pickups and the revised three-weapon gold pool above. Hold unlimited weapons, rifle reload, C2A controls and four-second drops constant. Keep the Well at 12 seconds initially and 24 after pickup at four players, independently of ordinary refills.
2. Rerun all four conditions from this build. Use the same 12 four-player seeds for six versus eight total platforms crossed with 16 versus nine seconds for ordinary refills. Verify the workshop and customs coordinates in the original brief. Keep this host-selectable and leave the defaults alone.
3. Count actual attacks for swapped-without-use. The lab records `Equip.attacks` from the simulation's swing counter, including misses. A reload does not count. An empty rifle becomes usable only after reloading. Track the three gold weapons together and the Aurum separately. Include failed pickups, censored waits and the other metrics in the brief.
4. Verify the platform display, two clients and rematch. Return the settings, matched results, playable build, short traversal and resume line for review.

## C2B: paused, unfinished (1 January 2027)

The owner played C2A and wrote "When i played it everything felt good" (which build, how many players and which preset are not stated). He chose to start C2B from PR 36, and then paused Dead Letter the same evening. **This is a saved state and not a checkpoint. He has not reviewed any of it.**

**Built.** A room setting, "Platforms on trial", on Dead Letter in free-for-all only: as they are, 9-second refills, two more platforms, or both. Every room starts on "as they are". The two extra ones are at the spots he gave, [3.6, 18.3, 1.9] and [26.8, 3.85, 1.9]. The gold one keeps 12 and then 24 seconds in all four. An empty platform shows one light for each second left. "Set up the Dead Letter playtest" picks two more platforms.

**Measured, computer players only**, four players, the same 48 draws in each, by players who trade up for something better:

| | as they are | 9 s | two more | both |
| --- | --- | --- | --- | --- |
| Wait for a weapon after a death, median / nine in ten | 2.5 / 9.7 s | 2.2 / 8.4 s | 1.9 / 6.6 s | 1.7 / 6.5 s |
| Wait at the start, median / nine in ten | 5.7 / 26.1 s | 5.7 / 20.8 s | 4.9 / 22.5 s | 4.9 / 20.6 s |
| Time without a weapon | 14.3% | 12.9% | 10.8% | 10.6% |
| Deaths with bare wings | 4.7% | 3.8% | 2.9% | 3.0% |
| Swapped without being used | 2.3% | 2.8% | 4.1% | 4.1% |
| Ended by reaching ten | 92% | 90% | 81% | 88% |

Two more platforms took 3.5 points (give or take 1.4) off the time without a weapon. Faster refills on top of that changed it by 0.2 (give or take 0.8), so the smaller change is the one to try first. A spot farther north in the workshop did as well, within the noise, so his was kept.

**Earlier computer-player figures for bare wings are too high, in C1 and C2A as well.** They used to pick up boxes, and somebody with a box overhead does not take a weapon by walking on to it. They now press E, as the screen says to. In the same 12 draws that alone took time without a weapon from 16.5% to 13.7%. A person with a box still has to press E.

**Not done.** The browser tests, two-browser rematch, and the whole unit suite have not been run on this. Three pictures of the lights were taken and nobody has looked at them. There is no clip, no playable file and no pull request. To repeat the numbers: `npx tsx scripts/ffa/lab.ts name=X players=4 rounds=48 trial=well shelves=more trades=1`, then `scripts/ffa/supply-report.ts`.

## Original C2A report at e0f9b21

The report below documents the earlier finite-use build. For the current rules and comparison baseline use the update above.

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
| The rules | Everything above, one at a time, in a real free-for-all match with C1's Well trial (`hands.test.ts`, `dodge.test.ts`): all fourteen items from arm's length and closer; walls and floors; projectiles and lit charges; both of two people pressing E on the same tick; a street with no room left in it; the platform's own clock; the lift, the belts, ropes, ledges, a bat and the maul's way upstairs |
| Your screen against the server | The real client and the real match, 1, 4 and 8 ticks apart: the dash starts on the press, is never taken back, and is never more than 0.12 of a tile out (`arcade.test.ts`) |
| Two people | Two separate browsers and the real server, real keys and a real mouse (`tests/e2e/hands.spec.ts`): both press E for one Sunlance; one gets it; fire held straight after is one beam; the other keeps what they had; one takes what the other put down, with what was in it; what nobody wants is gone in four seconds; a dash in the air; the end, and the same again after Play again. After each step the display and the server hold the same thing. **Where everybody stands was arranged.** In the flat view, because there is no graphics card here |
| Over real sockets | One message in five missing: one swap, one beam, one charge, and a held jump is still a glide (`tests/integration/hands.test.ts`) |
| The rest | On 28 December 2026: types clean, all 998 unit and network tests (71 more than C1), the production build, and every browser test: 39 passed, 2 skipped as they always are (phone layouts on a desktop). The one-file game was opened at the size of an iPhone and started on the playtest |

### What it did to matches

He asked for the balance to stay where it is, and no number was moved. But the controls are part of it, so the same 48 matches between computer players were played on `2ebcfcb` and on this, with four players and with eight (measured; C1's Well trial; computer players do not dash in the air).

| | 4 players, before | after | 8 players, before | after |
| --- | --- | --- | --- | --- |
| Eliminations, each, a minute | 0.94 | 1.05 | 1.12 | 1.18 |
| Time with bare wings | 44% | 38% | 49% | 43% |
| Weapons picked up, each, a minute | 2.07 | 2.26 | 2.19 | 2.47 |
| Reached ten before time | 17% | 27% | 77% | 88% |
| Eliminations with a power weapon in hand | 35% | 36% | 31% | 27% |

**A little quicker** (with four, 0.11 more each a minute, give or take 0.05). The likely reason is that they no longer walk about with a weapon over their heads; that was not taken apart. The new weapon rules require a fresh comparison.

## What is not known

- **Nobody has held the controls.** Whether a dash of this length feels right, whether four seconds is right, and whether being hit still feels like being thrown about: people only. The last one is C2C.
- No graphics card, no speakers and no real connection here. The film was made one frame at a time.
- **Computer players do not dash in the air**, so nobody practising alone will meet one that does.
- Two presses in the same thirtieth of a second go to whoever has the lower seat in the room. It is the same for everybody and it is not fair. It has to be that close to matter.
- Something left on a belt goes where the belt goes. It was put down where you stood.
- A weapon that is thrown and lands still lies about for 16 to 28 s. He asked for four for what is swapped or died with, so that is all that changed.
- In a room on free-for-all with any map but Dead Letter the same rules hold. They were tested on Dead Letter and, for the bat, on The Scrapyard.

## Try it

1. **House rules, Free-for-all, "Set up the Dead Letter playtest".** With friends it has to be online, and it is not; alone, `after-hours.html` opens on it.
2. With a part used bat, walk up to the side of the gold platform. Read what it says at the bottom. Tap E and hold fire at once: one beam, about a second and a half later.
3. Have a friend take the bat. It should have what you left in it. Leave another one alone and count to four.
4. Jump off a gallery, look at somebody, and tap Shift while holding A or D. Then again without landing: nothing. Then on the ground.
5. Get hit by a bat, and tap Shift away from where you are going, as soon as you can.

**What to say afterwards**: did E ever do something you did not mean; did holding fire ever do nothing; is the dash in the air too far, too short, or right.

## How it was filmed

`npm run record -- hands`: the built game in a browser, the real server, real key presses, everybody's clock held still between one frame and the next. **Staged**: where people stand and what they press is written down in `scripts/record.ts`. One take, no cuts, no sound.

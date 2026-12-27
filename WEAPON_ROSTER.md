# The weapon roster

**The owner's direction for items, set on 27 December 2026.** It replaces every older plan for items in these documents. It came with the restart of the maps (Dead Letter), and the two share one idea: the world is mature and believable, and the comedy is what people do in it.

> Weapons should feel powerful, satisfying and mechanically interesting. The consequences of using them should be hilarious.

So comedy comes out of decisions, physics, the place, and things nobody saw coming. **An item whose whole identity is a joke somebody wrote for it is what we are moving away from.**

**This is a plan and nothing else.** While the maps are being designed: no new weapons, no redesigns, no interrupting Dead Letter. Nothing in the game reads this page or `scripts/catalog/roster.ts`, and every item works as it did.

## What becomes of each

| | Items | What that means |
| --- | --- | --- |
| **Priority**, 13 | Midnight Magnum, Longwatch Rifle, Aurum Rifle, Thunder Maul, Sunlance, Graviton Caster, Moonstring Bow, Comet Charge, Piston Fist, Baseball Bat, Frying Pan, Double Plunger, Return Label | Where the time goes. The Plunger keeps its ropes exactly, and one day gets the look of a heavy industrial launcher. The Label is a strong candidate for being found only in Dead Letter |
| **Always there** | Wing | Stays |
| **Optional, by map** | Nightjar Gunship, Zero Hour | Kept. Left out of the first Dead Letter tests |
| **To be redesigned, later** | Rubber Duck into **Huntsman**, a mechanical explosive that tracks people. Energy Drink into **Overdrive**, a strong experimental stimulant. Umbrella into a **riot shield**. Veil Potion into an **electronic camouflage module**. Aegis Flask into a **personal shield battery**. Hornet Nest into an **aggressive microdrone swarm** | Keep the mechanics that are worth keeping. Until then they stay as they are |
| **To be part of maps, later** | Office Chair, Shopping Cart | Things to find where such things are, not things on a platform |
| **Retired** | Googly Eyes, Party Balloons, Disco Grenade, Emotional Support Goose, Mystery Button, Karaoke Mic, Shaken Soda | No more models, animation, balancing, sound or mechanics. **Nothing is deleted.** Code, assets and ChatGPT's recordings stay |
| **Cancelled ideas** | Industrial Banana Peel, Bar of Soap, Chicken Cannon, Portable Tornado, Paparazzi Camera, Body Swap Remote, Portable Hole, Alien Abduction, Refund Receipt, Call Your Mother, Gambling Addiction | No more time. Kept in ITEM_CATALOG.md so that nobody proposes them again |
| **Not mentioned** | Fire Extinguisher, Bear Trap, Giant Magnet, Instant Wall, Boomerang, Spare Tire | Still only ideas, still not approved. They have to answer the questions below first |

## Rules for whoever works on this

- **The order of the ids never changes**, and none is reused: they travel by position, and old replays read them. A redesigned item keeps its id (`duck` stays `duck` in the code, whatever it says on the screen).
- **Leave things out with the item switches the game already has** (`rules.off`, the switches in the room). Do not take working things out.
- **Every recording and all of ChatGPT's audio work stays.** Nobody asks it for a new sound for a retired item.
- Tests, films and computer players go on covering retired items, because the code is still there and has to go on working.

## Ten questions for any new weapon

1. What decision does it give people that nothing else does?
2. Does something else already do it?
3. Does it do anything interesting with the ground, walls and heights?
4. Is it satisfying the hundredth time?
5. Can the other person see it coming, and answer it?
6. Can something funny happen with it that nobody wrote?
7. Does it fit the mature direction?
8. Is it worth one of very few platforms?
9. Is it still good when it is no longer new?
10. Does it make After Hours more itself?

**Never add one to make the number bigger.**

## The first Dead Letter greybox

The thirteen, and the Aegis Flask as it is today. Fourteen things, and the wing. Switch these off:

    duck button soda mic disco balloons eyes drink umbrella trolley chair goose gunship zerohour veil hive

`GREYBOX` and `GREYBOX_OFF` in `scripts/catalog/roster.ts` are the same two lists, and a test keeps this page honest. **Tried: the switches do it already.** Nothing has to be written, and in 11,700 deliveries nothing came that should not have.

What platforms would hand out, on Party:

| | |
| --- | --- |
| Ordinary platform | Maul 10%, Longwatch 10%, Aegis 9%, Comet 8%, Plunger 8%, Graviton 8%, Magnum 7%, Label 7%, Aurum 7%, Sunlance 6%, Pan 6%, Piston 6%, Bow 5%, Bat 5% |
| Premium platform | Maul 16%, Longwatch 16%, Graviton 13%, Magnum 13%, Plunger 12%, Label 11%, Aurum 10%, Sunlance 9% |

What it does to The Well, the layout proposed for Dead Letter, measured with that branch's own tool, computer players, 16 rounds each:

| | All items | These fourteen |
| --- | --- | --- |
| Knock-outs a minute each, 8 players | 0.55 | 0.63 |
| The same, 4 players | 0.40 | 0.54 |
| Over an edge, 8 players | 21% | 25% |
| First blow, 8 players | 5.2 s | 5.5 s |
| Usual distance of a blow | 1.5 tiles | 1.6 tiles |
| Finished by the Longwatch, 8 players | 4 of about 140 | **20 of about 160** |
| Taken from the premium platform | 86 | 76 |

Give or take 0.05 on the knock-outs, so eight players are a little livelier, if at all, and four probably are. Computer players do not aim like people.

## Worries, and what this depends on

In the order they matter. None of them has been acted on.

1. **"Premium" is only half premium.** That platform gives anything Rare or better, and four of these fourteen are Rare. So half of what lands in The Well, which is the whole reason to go down there, would be a Graviton, a Magnum, a Plunger or a Label. Either it should give Epic and Legendary only on that map, or four things need to be worth the trip.
2. **The Longwatch will be too common and too good.** Odds are by rarity and then by item, and with two Epics left each of them comes up twice as often as a bat. It finished five times as many people as before, and the players were computers. The yard in The Well is a 34-tile straight line.
3. **The Thunder Maul can reach upstairs.** Swung in the air it lifts its owner 3.55 tiles, on top of the jump, and upstairs in The Well is 3.6. That design says a height should be plainly reachable or plainly not. Fine as a trick only the Maul has. It should be decided and not discovered.
4. **Dead Letter's targets were measured with everything switched on.** Phase B and C should be measured with these fourteen, or they will be tuning for the wrong game.
5. **Huntsman and the microdrones are both things that chase people by themselves.** Question 2. Suggestion: build one, play it, and then decide about the other.
6. **The riot shield and the shield battery both stop damage.** They can be different (one is a wall you point, the other is more health), and should be made so on purpose. The umbrella also lets people fall slowly today. A riot shield would not, so somebody should say whether that is missed.
7. **The Return Label only in Dead Letter** takes one of thirteen away from every other map. Suggestion: start by making it come up more often there. It needs nothing from a map, so it works anywhere.
8. **"Questionable Decisions" ends with this.** Only the Button and the Soda are in it, and Competitive leaves that category out. When they go for good, so should the category and its text in the menus.
9. **Comic captions are not covered by this.** Ordinary explosions still say QUACKABOOM. The new art direction says no comic words over the scenery. His to decide, and not only about weapons.
10. **Huntsman** is also the name of a well known bow in somebody else's game. Worth having a second name ready.
11. **A retired item still turns up** in an ordinary match until somebody switches it off.

## What was already done when this arrived

The weapon feel milestone (WEAPON_FEEL.md) was finished that afternoon, and includes a new look for the hornets and the shield. Not wasted: each hornet flies itself and picks somebody, which is most of what a drone does, and the shield already takes blows from a direction and wears out. **Nothing more goes into either until they are redesigned.** The duck, soda and disco ball got the shared throwing arm along with the Comet Charge, and nothing of their own.

## Branches

This page is on `feat/phase-2.2-more-feel`. Dead Letter's design is on `feat/map-01-dead-letter`, and both come from `feat/phase-2.1-weapon-feel`. **Before Phase B, merge this one into the map branch**, or the greybox is built without the roster and with last week's weapons. Only documents overlap.

# Every item there is, will be, and might be

The one list. **Made by `npm run catalog`**: the numbers come out of the registry, so they cannot go out of date, and a test fails if this file does. Change the words in `scripts/catalog/items.ts`.
**What becomes of each of them was settled by the owner on 27 December 2026: [WEAPON_ROSTER.md](WEAPON_ROSTER.md).** Read that before working on any item. The *Direction* column here comes out of `scripts/catalog/roster.ts`.
How things work is in WEAPONS.md. What makes a noise is in AUDIO_EVENTS.md. When it happens is in ROADMAP.md.

**Implemented**: in the game, finished, tested. **Partially implemented**: in the game, and part of what was asked for is not. **Approved**: the owner has said build it. **Proposed**: an idea that has been looked at. Nobody has said yes. **Cancelled**: he has said no.

| Item | Id | Rarity | Status | Direction |
| --- | --- | --- | --- | --- |
| **Wing** | `wing` | Always there | Implemented | Always there |
| **Frying Pan** | `pan` | Common | Implemented | Priority |
| **Baseball Bat** | `bat` | Common | Implemented | Priority |
| **Explosive Rubber Duck** | `duck` | Uncommon | Implemented | To be redesigned |
| **Mystery Button** | `button` | Rare | Implemented | Retired |
| **The Double Plunger** | `plunger` | Rare | Implemented | Priority |
| **Shaken Soda** | `soda` | Rare | Implemented | Retired |
| **Karaoke Mic** | `mic` | Epic | Implemented | Retired |
| **Disco Grenade** | `disco` | Epic | Implemented | Retired |
| **Party Balloons** | `balloons` | Epic | Implemented | Retired |
| **Googly Eyes** | `eyes` | Legendary | Implemented | Retired |
| **Expired Energy Drink** | `drink` | Legendary | Implemented | To be redesigned |
| **Suspicious Umbrella** | `umbrella` | Uncommon | Implemented | To be redesigned |
| **Shopping Cart** | `trolley` | Rare | Implemented | To be part of maps |
| **Office Chair** | `chair` | Uncommon | Implemented | To be part of maps |
| **Return Label** | `label` | Rare | Implemented | Priority |
| **Emotional Support Goose** | `goose` | Epic | Implemented | Retired |
| **Thunder Maul** | `maul` | Epic | Implemented | Priority |
| **Sunlance** | `lance` | Legendary | Implemented | Priority |
| **Comet Charge** | `comet` | Uncommon | Implemented | Priority |
| **Longwatch Rifle** | `sniper` | Epic | Implemented | Priority |
| **Nightjar Gunship** | `gunship` | Legendary | Implemented | Optional, by map |
| **Zero Hour** | `zerohour` | Legendary | Implemented | Optional, by map |
| **Moonstring Bow** | `bow` | Common | Implemented | Priority |
| **Veil Potion** | `veil` | Rare | Implemented | To be redesigned |
| **Midnight Magnum** | `magnum` | Rare | Implemented | Priority |
| **Graviton Caster** | `graviton` | Rare | Implemented | Priority |
| **Aurum Rifle** | `aurum` | Rare | Implemented | Priority |
| **Aegis Flask** | `aegis` | Uncommon | Implemented | To be redesigned |
| **Piston Fist** | `piston` | Common | Implemented | Priority |
| **Hornet Nest** | `hive` | Uncommon | Implemented | To be redesigned |
| Industrial Banana Peel | `banana` (kept for it) | Common | Cancelled |  |
| Fire Extinguisher | `extinguisher` (kept for it) | Common | Proposed |  |
| Bear Trap | `trap` (kept for it) | Uncommon | Proposed |  |
| Bar of Soap | `soap` (kept for it) | Uncommon | Cancelled |  |
| Giant Magnet | `attract` (kept for it) | Rare | Proposed |  |
| Instant Wall | `instant` (kept for it) | Rare | Proposed |  |
| Boomerang | `boomerang` (kept for it) | Rare | Proposed |  |
| Chicken Cannon | `chicken` (kept for it) | Rare | Cancelled |  |
| Portable Tornado | `tornado` (kept for it) | Epic | Cancelled |  |
| Paparazzi Camera | `camera` (kept for it) | Epic | Cancelled |  |
| Body Swap Remote | `swap` (kept for it) | Epic | Cancelled |  |
| Spare Tire | `spare` (kept for it) | Epic | Proposed |  |
| Portable Hole | `hole` (kept for it) | Legendary | Cancelled |  |
| Alien Abduction | `abduct` (kept for it) | Legendary | Cancelled |  |
| Refund Receipt | `refund` (kept for it) | Legendary | Cancelled |  |
| Call Your Mother | `mother` (kept for it) | Legendary | Cancelled |  |
| Gambling Addiction | `gamble` (kept for it) | Legendary | Cancelled |  |

In free-for-all, hand weapons last until a swap or death. The Aurum reloads from unlimited reserves. Charge counts below apply to legacy modes and consumables.

Damage is out of 300. Knockback is tiles a second along the ground, and up. The more hurt somebody is, the farther they go, up to 75% more.
Picking an item up (`take`) and a platform filling up (`drop`, one sound for each rarity) have ChatGPT's recordings for all of them, so *Audio events* only lists the rest.

# In the game

## Wing (`wing`)

*What you have when you have nothing.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Always there.** What you have when you have nothing. It stays |
| Rarity | Always there. It is what you have when you have nothing |
| Primary | A slap. In the air, or with a dash, a belly flop worth what it fell |
| Secondary | None. E picks things up, and with something in your arms the click throws it |
| Charges | No end of them |
| Damage | 9 |
| Knockback | 6.5 along, 2.4 up |
| Cooldown | 0.38 s, after a wind-up of 0.05 s |
| Mutations | none |
| With the world | Slaps loose things about. Kicks ducks. Ends a dance. Picks up anything up to a mailbox in weight |
| With other items | Slapping something with googly eyes makes it change sides |
| Counterplay | Anything at all. |
| Animations | Slap, carry, throw, belly flop |
| Audio events | `swing`, `hit` (`slap`), `flop` |
| Audio now | Recorded feather swing and slap |
| Left to do | Nothing |

## Frying Pan (`pan`)

*An uppercut with a handle. Straight up they go. Thrown, it ricochets, and it does not remember whose side it is on.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Common |
| Primary | A quick uppercut |
| Secondary | Throws it. It ricochets off walls and people |
| Charges | 8 |
| Damage | 24. 28 thrown |
| Knockback | 2.6 along, 14 up. Straight up, on purpose |
| Cooldown | 0.55 s, after a wind-up of 0.1 s |
| Mutations | giant, triplets |
| With the world | Sends falling things back up, a piano included, and turns away what is thrown. In the air it aims itself at something on another floor. Metal: the Scrapyard magnet takes it |
| With other items | Bounces a duck, a thrown pan or a bottle away |
| Counterplay | Short reach. Bat it back, or stand behind something. |
| Animations | Uppercut from the knees, the throw, the spin |
| Audio events | `swing`, `hit` (`clang`), `toss` |
| Audio now | **Recording** on the hit (`pan-hit`). Recorded swing |
| Left to do | Nothing |

## Baseball Bat (`bat`)

*A slow swing that sends owls, ducks and vending machines somewhere else.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Common |
| Primary | A slow swing that makes people into baseballs |
| Secondary | Throws it |
| Charges | 7 |
| Damage | 24. 18 thrown |
| Knockback | 17.5 along, 11 up. **The owner says it is perfect. Do not change how far it sends people, by any route** |
| Cooldown | 0.95 s, after a wind-up of 0.27 s |
| Mutations | giant, triplets |
| With the world | Sends anything that is in the air back the way it is facing, up or down a floor if somebody is there. Topples lamps, trees and toilets. Four hits bring the Scrapyard tower down |
| With other items | Hits ducks, bottles, pans and carts. A cart hit with one goes where the bat says, with whoever is in it |
| Counterplay | The wind-up is huge. Dash through it. |
| Animations | Wind-up, swing, follow-through |
| Audio events | `swing`, `hit` (`crack`), `toss` |
| Audio now | **Recording** on the hit (`bat`). Recorded swing |
| Left to do | Nothing. Leave it alone |

## Explosive Rubber Duck (`duck`)

*Throw it, or set it down and let it waddle to the nearest owl. That may be you.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be redesigned.** Into **Huntsman**, a mechanical explosive that finds its own way to people |
| Rarity | Uncommon |
| Primary | Throws it. It goes off two seconds later |
| Secondary | Sets it down. It walks to the nearest owl, who may be you |
| Charges | 2 |
| Damage | 74. 3 thrown |
| Knockback | 17 along, 13.5 up |
| Cooldown | 0.7 s, after a wind-up of 0.08 s |
| Mutations | giant, triplets |
| With the world | Takes the legs out from under scaffolding, and what stood on it comes down. Lights fires. Breaks ropes near it. Bursts hydrants and toilets |
| With other items | Can be kicked, batted, panned, sent back by an umbrella, or carried off by balloons while it ticks |
| Counterplay | It squeaks for two seconds. Kick it, bat it, or leave. |
| Animations | Throw, waddle, squeak, swell |
| Audio events | `toss`, `boom` |
| Audio now | **Recording** as it is thrown or set down (`duck`). Recorded squeak and blast |
| Left to do | Nothing to it as it is: it is to become something else. Before that was decided: Nothing |

## Mystery Button (`button`)

*Something happens. Nobody can say what, including the manufacturer.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Rare, and a Questionable Decision (never in Competitive) |
| Primary | Q presses it. One of nine things happens (`oddities.ts`) |
| Secondary | None |
| Charges | 2 |
| Damage | 0 |
| Knockback | None of its own |
| Cooldown | 1.2 s, after a wind-up of 0.45 s |
| Mutations | none |
| With the world | Depends which. Ducks from the sky, a fridge, no gravity, everybody trades places, taxis, hydrants, raccoons, magnetism, or nothing you would want |
| With other items | What it brings can be hit, tied, thrown, floated and given eyes like anything else |
| Counterplay | Watch who is holding it. Then watch the sky. |
| Animations | The press, and whatever comes of it |
| Audio events | `odd` |
| Audio now | **Recording** on the press (`button`) |
| Left to do | Nothing. It is retired |

## The Double Plunger (`plunger`)

*Two plungers. One rope. A legally complicated situation.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep, ropes and all. In time, the look of a heavy industrial launcher |
| Rarity | Rare |
| Primary | Two charges. Ties whatever it hits to whatever it likes best near that, by itself. Things that move come first |
| Secondary | **Hold** and let go: the Pressure Washer, one charge, stronger the longer. **Tap**: the grapple, one charge. It takes you up whatever you are pointing at, or brings something light to you. Jump lets go |
| Charges | 8 |
| Damage | 8. The washer does 8 to 32 |
| Knockback | None of its own |
| Cooldown | 0.7 s, after a wind-up of 0.14 s |
| Mutations | none |
| With the world | Sticks to owls, things, vehicles, machines, moving floors, walls and the ground. The grapple finds the edge above you, roofs and decks included, and never goes through a floor. The water puts out fires, works levers, tips up and down floors, and carries current |
| With other items | Tie a cart to a taxi. Tie anything to anything with balloons on it. In a cart, the washer is an engine |
| Counterplay | Pull it tight and dash, twice. Or stand near somebody else’s explosion. An umbrella stops all three. |
| Animations | Two shots, the rope, the pump and the jet, hauling yourself up hand over hand |
| Audio events | `tether`, `stuck`, `snap`, `jet`; `act` `hook`, `reel`, `arrive` |
| Audio now | **Recordings** on both plungers landing (`plunger-first`, `plunger-second`), and the first one again as the grapple bites. Hook, reel and arrival have recordings. Recorded pump, jet, rope strain and release |
| Left to do | Swinging from the grapple like a pendulum was "explore" in his brief. It climbs and does not swing. Try it if people ask |

## Shaken Soda (`soda`)

*Two litres, well shaken. Take the cap off and it goes wherever it likes. Hold on, and so do you.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Rare, and a Questionable Decision (never in Competitive) |
| Primary | Lets go of it. A bottle rocket with no opinions about direction |
| Secondary | Holds on to it. You go where it goes, and you can lean |
| Charges | 2 |
| Damage | 0. 17 thrown |
| Knockback | 15 along, 8 up |
| Cooldown | 0.8 s, after a wind-up of 0.2 s |
| Mutations | giant |
| With the world | Holding on takes you across gaps and up onto things. Loose, it hits whatever it hits |
| With other items | In a cart it is an engine. An umbrella sends it back |
| Counterplay | It has no idea where you are. Neither does whoever let go of it. |
| Animations | Shaking, the spray, being dragged along behind it |
| Audio events | `toss`; `act` `cling` |
| Audio now | **Recording** on both (`soda`) |
| Left to do | Nothing. It is retired |

## Karaoke Mic (`mic`)

*One held note. Glass breaks, fire moves, everybody in front of you leaves.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Epic |
| Primary | One held note, in a cone. Everybody in front of you leaves |
| Secondary | None |
| Charges | 4 |
| Damage | 6 |
| Knockback | 20 along, 7 up |
| Cooldown | 1.15 s, after a wind-up of 0.32 s |
| Mutations | none |
| With the world | Breaks windows and glass walls, sets off car alarms, blows fire along, wakes the neighbours, pushes people off edges, brings the chandelier and the wrecking ball down, sets the claw off and starts a cave-in in a mine |
| With other items | Pushes ducks, bottles and carts away. From in a cart it is an engine |
| Counterplay | You can hear the breath in. Get behind the singer. An umbrella does not care for music. |
| Animations | The breath in, the note |
| Audio events | `blare` |
| Audio now | **Recording** (`mic`) |
| Left to do | Nothing. It is retired |

## Disco Grenade (`disco`)

*Wherever it lands is a dance floor. Dancing is not optional.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Epic |
| Primary | Throws it. Where it lands is a dance floor |
| Secondary | None |
| Charges | 1. Dancing lasts 1.6 s, and then not again for 4 |
| Damage | 0. 4 thrown |
| Knockback | 3 along, 0 up |
| Cooldown | 0.9 s, after a wind-up of 0.1 s |
| Mutations | giant, triplets |
| With the world | Works on slopes and on any floor, and only on the floor it is on. On a slope the dancers slide |
| With other items | Dancers can be tied, floated and run over |
| Counterplay | Leave before the beat drops. A slap also ends the song. |
| Animations | Throw, ball, floor, everybody dancing their own way |
| Audio events | `toss`; the floor is a zone, not an event |
| Audio now | **Recording** as it opens (`disco`), plus throw and party cues |
| Left to do | Nothing. It is retired |

## Party Balloons (`balloons`)

*Tie them to an owl, a car, a street light or yourself. It goes up. Then it does not.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Epic |
| Primary | Ties them to whoever or whatever is in front of you. Up it goes, for 3 to 4 seconds |
| Secondary | Ties them to you. If you are standing on something that can go up, to that instead |
| Charges | 3 |
| Damage | 2 |
| Knockback | None of its own |
| Cooldown | 0.6 s, after a wind-up of 0.12 s |
| Mutations | none |
| With the world | Lifts cars, dumpsters, trees, lamps and toilets, out of the ground if need be. What goes up is a floor you can stand on and steer. It comes down as whatever it is |
| With other items | A cart with balloons flies, with everybody in it. A rope hung from something floating takes people along |
| Counterplay | You can still steer up there. Attack to pop them and land on somebody. |
| Animations | Tying, dangling, popping |
| Audio events | `fx` (`balloons`), `fx` (`pop`) |
| Audio now | **Recording** as they are tied (`balloons`), plus pop and flight wind |
| Left to do | Nothing. It is retired |

## Googly Eyes (`eyes`)

*Stick them on anything. It can see now, and it does not like what it sees.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Legendary |
| Primary | Whatever is in front of you comes alive for 9 seconds and goes for somebody else |
| Secondary | None |
| Charges | 3 |
| Damage | 1 |
| Knockback | None of its own |
| Cooldown | 0.8 s, after a wind-up of 0.15 s |
| Mutations | none |
| With the world | Works on nearly anything loose. **What it does depends on what it is**: a lamp gives shocks, a hydrant or a toilet sprays, a car honks, a cart scoops people up. It jumps when they are upstairs |
| With other items | A cart with eyes and somebody in it goes where the eyes want |
| Counterplay | Hit it and it changes sides. |
| Animations | Eyes, waking up, hopping, biting |
| Audio events | `fx` (`eyes`), `hit` (`bite`) |
| Audio now | **Recording** as they go on (`eyes`) |
| Left to do | Nothing. It is retired |

## Expired Energy Drink (`drink`)

*You become enormous. You can pick up a car. It wears off all at once.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be redesigned.** Into **Overdrive**, a strong experimental stimulant |
| Rarity | Legendary |
| Primary | Q drinks it. Enormous for 7 seconds, and then not |
| Secondary | None. E lifts things nobody should lift |
| Charges | 1 |
| Damage | 0. Walking into people. A car, thrown, is a car |
| Knockback | None of its own |
| Cooldown | 1.2 s, after a wind-up of 0.4 s |
| Mutations | none |
| With the world | Lifts and throws cars, up a floor or down one. Walks through lamps. Hits more than twice as hard against scaffolding and floors that can break |
| With other items | Too big to be scooped by a cart: it stops the cart |
| Counterplay | Seven seconds. Be somewhere else, then be right there. |
| Animations | Drinking, growing, stomping, lifting, shrinking |
| Audio events | `grow`, `toss` |
| Audio now | **Recording** on the drink (`drink`), plus heavy steps and shrink |
| Left to do | Nothing to it as it is: it is to become something else. Before that was decided: Nothing |

## Suspicious Umbrella (`umbrella`)

*Closed, it is a stick with a point on it. Open, nothing gets in from the front, and the wind has opinions about you.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be redesigned.** Into a tactical riot shield |
| Rarity | Uncommon |
| Primary | Shut: a poke with a long reach |
| Secondary | **Hold**: open. Nothing gets in from the front, and you walk slowly |
| Charges | 9. They are ribs. Blocking uses them up, faster for bigger things. A taxi turns it inside out at once |
| Damage | 16 |
| Knockback | 9 along, 3.5 up. Only shut |
| Cooldown | 0.5 s, after a wind-up of 0.09 s |
| Mutations | giant |
| With the world | Falling under it is slow, and you can steer. Fans, vents and explosions lift you. Stops water, songs, plungers and taxis, once. Metal: the magnet takes it |
| With other items | What is thrown at it goes back to whoever threw it, and it is yours then. In a cart it is the nearest thing to a brake. A bang in the face is a way up |
| Counterplay | It only covers the front. Go round the back. You cannot attack while it is open. |
| Animations | Poke, opening, bracing, flinching as it is hit, drifting, turning inside out |
| Audio events | `swing`, `hit`; `act` `open`, `shut`, `block`, `send`, `catch`, `broke` |
| Audio now | Recorded spring, fabric, deflection and break cues on all six actions |
| Left to do | Nothing to it as it is: it is to become something else. Before that was decided: Check levels in a crowded PC match |

## Shopping Cart (`trolley`)

*One bad wheel and no brakes. Get in, or send it to somebody who was not expecting it. Whoever it meets is now in it.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be part of maps.** Something to find where carts are, and not something on a platform |
| Rarity | Rare |
| Primary | Gets in and goes. It has no brakes. Dash kicks off again, jump gets out |
| Secondary | Sends it without you. The next person it meets is in it |
| Charges | 1. One cart. It stays about for 24 seconds and anybody may get in (E). It holds two |
| Damage | 12. More the faster it is going. Hitting a wall costs whoever is in it |
| Knockback | 14 along, 7 up. You are not knocked anywhere. You are in it |
| Cooldown | 0.6 s, after a wind-up of 0.16 s |
| Mutations | giant, triplets |
| With the world | Rolls downhill by itself. Goes off edges and over ramps. Bursts hydrants, toilets and stalls. A wall stops it and does not stop you |
| With other items | Balloons fly it. The mic, the washer, the soda and a duck push it. A plunger tows it. Eyes drive it. An umbrella slows it |
| Counterplay | It cannot turn and it cannot stop. Step aside, or give it a wall. An umbrella, a bat or somebody enormous stops it. |
| Animations | Pushing, sitting in it with your feet up, kicking off, being scooped, the crash |
| Audio events | `act` `board`, `shove`, `scoop`, `kick`, `crash`, `bail`, `roll` |
| Audio now | Recorded cart cues. Board and shove share a clip. Wheel pitch and crash volume follow speed |
| Left to do | Nothing to it as an item. Before that was decided: Check levels in a crowded PC match |

## Office Chair (`chair`)

*Five wheels, and none of them agree. Send it at somebody and they are in a meeting. Sit in it, and everything you do pushes you the other way.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be part of maps.** Something to find where chairs are, and not something on a platform |
| Rarity | Uncommon |
| Primary | Sends it off. Whoever it meets is in it, going round and round, and still going |
| Secondary | Sit down. It goes any way you push, a bit at a time. Dash is a proper push, jump gets out |
| Charges | 1. One chair, one seat. It stays about for 24 seconds and anybody may sit down (E) |
| Damage | 8. More the faster it is going, for whoever it meets and for whoever is in it when it stops |
| Knockback | 10 along, 5 up. You are not knocked anywhere. You are in it |
| Cooldown | 0.5 s, after a wind-up of 0.12 s |
| Mutations | giant, triplets |
| With the world | Goes downhill, over edges, and off floors that are not finished. Two of them stand about on The Building Site and two at Gate 13 |
| With other items | Everything you do in it pushes you the other way: the mic, the washer, a soda, a slap. A plunger tows it, balloons fly it, googly eyes drive it |
| Counterplay | It is light. Slap it and it spins, or jump out as soon as you are in. An umbrella or a bat sends it off again. |
| Animations | Pushing, sitting, spinning, leaning, the crash |
| Audio events | `act` `board`, `shove`, `scoop`, `kick`, `crash`, `bail`, `roll`, `spin` |
| Audio now | **Recordings** for all eight (`detail-chair-*`), its own and not the cart's |
| Left to do | Nothing to it as an item. Before that was decided: A Fire Extinguisher, if he says yes to it. This is what it is for |

## Return Label (`label`)

*Put it on yourself, and the next thing that hits you goes back to whoever sent it. Nobody sent it? Then it is left with a neighbour.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep. A strong candidate for being found only in Dead Letter |
| Rarity | Rare |
| Primary | On yourself, for 9 seconds. The next thing that hits you is sent back to whoever did it |
| Secondary | On somebody else, for 10 seconds: the next thing they do to anybody, they do to themselves. On a thing: it is delivered, through the air, to whoever had it last, and otherwise to the nearest other owl |
| Charges | 2 |
| Damage | 1. Whatever was sent, up to 120. A car is a car |
| Knockback | None of its own. The sender's own |
| Cooldown | 0.5 s, after a wind-up of 0.12 s |
| Mutations | none |
| With the world | What nobody sent (a taxi, a crane, a chandelier) is left with the nearest neighbour. Fire, current, falling and your own doing are not post |
| With other items | A thrown thing goes back as that thing. A punch, a bang or a song goes back by post, a moment later. Two people with labels send it to and fro until there are none |
| Counterplay | It shows. Hit them with something small first. It works once. |
| Animations | Putting it on, the label on front and back, the stamp, things leaving |
| Audio events | `act` `sign`, `tag`, `return`, `post`, `lapse` |
| Audio now | **Recordings** (`detail-label-*`). Launch pitch follows the mass of the object |
| Left to do | Check light and heavy launches in a full room |

## Emotional Support Goose (`goose`)

*It is here for you. It is against something else every few seconds, and it wears a sign that says what. Sometimes the sign says you.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Retired.** No more work of any kind. Code and assets stay |
| Rarity | Epic |
| Primary | Lets it out. It follows you for 15 seconds, and is against something, which changes every few seconds and is written on the sign it wears |
| Secondary | Lets it out at whoever you are pointing at. It nearly always listens |
| Charges | 1. One goose |
| Damage | 13. 5 for the honk |
| Knockback | 9 along, 4.5 up. The honk pushes 11, in front of it only |
| Cooldown | 0.6 s, after a wind-up of 0.14 s |
| Mutations | giant, triplets |
| With the world | Comes upstairs after people. The sign can be about wheels, weapons, empty wings, jumping, running, loitering, looking well, music, rubbish, whoever hit you last, birds (everybody is a bird), or you |
| With other items | Goes for carts and chairs when it is about wheels. Can be batted, tied, floated and posted. An umbrella keeps the honk off |
| Counterplay | Do not be what is on the sign. Slap it and it thinks again. One slap in three and it likes the slapper better. |
| Animations | Waddle, run with the neck out, flap, honk, bite, going home |
| Audio events | `act` `arrive`, `mind`, `breath`, `honk`, `nip`, `leave`; `hit` (`bite`) |
| Audio now | **Recordings** (`detail-goose-*`). The 280 ms intake precedes the honk |
| Left to do | Nothing. It is retired |

## Thunder Maul (`maul`)

*A war hammer with a storm shut inside its head. It clears the ground around you, and turns back anything in the air.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Epic |
| Primary | Up over the head and down in front. Everybody within three tiles is thrown, whoever is right under it hardest of all. In the air it goes off under you, and you go up |
| Secondary | None |
| Charges | 6 |
| Damage | 64 |
| Knockback | 21 along, 12 up. Outward from where it lands, less at the edge |
| Cooldown | 0.85 s, after a wind-up of 0.4 s |
| Mutations | giant |
| With the world | Whatever was flying at you goes back the way you are facing: ducks, bottles, arrows, charges, cars. Knocks over lamps, breaks floors that can break, sets off drains |
| With other items | Turns back anything thrown. Used from a chair, it sends the chair |
| Counterplay | It takes nearly half a second to land. Jump over the wave, or stay out of reach. |
| Animations | The wind-up over the head, the slam, lightning along the ground, a crack in the road |
| Audio events | `swing`, `act` `slam`, `hit` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Sunlance (`lance`)

*A shoulder cannon that takes a second and a half to charge, and then burns through everything in front of it.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Legendary |
| Primary | Hold for a second and a half with a line of light on the target, and then it burns through them, whoever is behind them, and everything loose in between. Letting go early costs nothing |
| Secondary | None |
| Charges | 3 |
| Damage | 190 |
| Knockback | 23 along, 8 up |
| Cooldown | 0.9 s, after a wind-up of 1.5 s |
| Mutations | none |
| With the world | Goes through people and things and stops at walls. Whatever it hits is burnt, broken or on its way |
| With other items | An umbrella takes about half of it. Knocks ducks and bottles off course |
| Counterplay | A line of light marks the target while it charges. Break the line, or hit them first. |
| Animations | Held level and shaking, the line getting brighter, the beam |
| Audio events | `act` `charge`, `beam`, `lapse` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | The hum should stop when somebody lets go early. The stand-in does not |

## Comet Charge (`comet`)

*Burns onto whatever it touches and goes with it. The blast follows in less than two seconds.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Uncommon |
| Primary | Throws it. It sticks to whoever or whatever it touches first, and goes off 1.7 seconds later |
| Secondary | None |
| Charges | 3 |
| Damage | 78. 55 more for whoever is wearing it |
| Knockback | 16 along, 12 up |
| Cooldown | 0.65 s, after a wind-up of 0.1 s |
| Mutations | giant, triplets |
| With the world | Sticks to people, cars, carts, lamps, walls and floors, and goes wherever they go |
| With other items | Water takes it off. It rides on a cart, a chair or a goose until it does not. The bat, the pan, the maul and the umbrella turn it round while it is in the air |
| Counterplay | If it is on you, get to water, or take it back to whoever threw it. |
| Animations | The throw with fire behind it, and a pulse that gets faster |
| Audio events | `toss`, `act` `stuck`, `lapse`, `boom` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings. The blast is a recording |
| Left to do | Nothing |

## Longwatch Rifle (`sniper`)

*A bolt-action rifle with the reach of the whole map. Two clean hits through the scope end a fight.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Epic |
| Primary | One very straight shot, through one owl and into the next. Then more than a second before another |
| Secondary | Hold it for the scope: two and a half times closer from behind, and the camera leans down the street from above. A sixth of a second after it is up it is exact, and hits for 65% more. You walk slowly |
| Charges | 5 |
| Damage | 100. 165 through the scope. A third more for somebody in the air |
| Knockback | 17 along, 6 up |
| Cooldown | 1.25 s, after a wind-up of 0.03 s |
| Mutations | none |
| With the world | Stops at walls. Knocks loose things over from across the map. Aims itself at somebody on another floor |
| With other items | An umbrella stops it. Knocks ducks, bottles and charges off course |
| Counterplay | The scope glints when it is up. Close the distance and it is at its worst. Without the scope it is not accurate. |
| Animations | Held up to the eye, the recoil, a trail that hangs in the air, a glint on the lens that everybody else can see |
| Audio events | `swing`, `act` `scope`, `shot`, `hit` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Nightjar Gunship (`gunship`)

*Calls a gunship over the battlefield. You are on its cannon for nine seconds.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Optional, by map.** Keep. Not in the first Dead Letter tests |
| Rarity | Legendary |
| Primary | Q calls it. For nine seconds you stand where you are, moving aims its cannon, and holding the click fires, six rounds a second |
| Secondary | Jump leaves it early |
| Charges | 1 |
| Damage | 25. Each round. Less at the edge of the circle |
| Knockback | 2.6 along, 2.4 up |
| Cooldown | 1.2 s, after a wind-up of 0.7 s |
| Mutations | none |
| With the world | It fires from above, so a floor over somebody's head keeps them safe. It can be sent anywhere on the map, indoors as well |
| With other items | Knocks loose things about, ducks included |
| Counterplay | Get under a roof. Or find whoever called it, and hit them. Fourteen damage, or one good shove, and whoever called it loses it. |
| Animations | The handset, the gunship and its light, the cannon. The one who called it sees through its sights |
| Audio events | `act` `air`, `shot`, `lapse`, `hit` (`object`) |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Zero Hour (`zerohour`)

*Ten seconds after it is set off, nobody else is left standing.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Optional, by map.** Keep. Not in the first Dead Letter tests |
| Rarity | Legendary |
| Primary | Q starts it. Everybody sees who, with a column of red light on them and a countdown. Ten seconds later everybody else is out |
| Secondary | None |
| Charges | 1 |
| Damage | 420. More than anybody has. A full Aegis Flask and all of your health together survive it, just |
| Knockback | 27 along, 17 up |
| Cooldown | 1.2 s, after a wind-up of 0.9 s |
| Mutations | none |
| With the world | Throws every loose thing on the map outward. Once a round, and never in the first 45 seconds |
| With other items | Nothing stops it but knocking out whoever started it |
| Counterplay | Everybody can see who started it. Knock them out before zero and it stops. |
| Animations | The case, the light, the wave going out |
| Audio events | `act` `toll` (once a second), `lapse` (it was stopped), `last` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Moonstring Bow (`bow`)

*A recurve bow with a string of cold light. The longer the draw, the harder and straighter it flies.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Common |
| Primary | Hold to draw, let go to loose. A full draw is 0.85 seconds, and hits and flies three and a half times as hard as hardly any |
| Secondary | None |
| Charges | 10 |
| Damage | 66 |
| Knockback | 13 along, 4.5 up |
| Cooldown | 0.22 s, after a wind-up of 0.85 s |
| Mutations | triplets |
| With the world | Arrows drop a little on the way, stay in walls for a few seconds, and catch fire going through one |
| With other items | Arrows are things: an umbrella sends them back, and so does the maul |
| Counterplay | You can see the draw. Sidestep the arrow, or send it back. |
| Animations | The string going back with the arrow on it, the streak of light, the arrow in the wall |
| Audio events | `act` `draw`, `loose`, `lapse`, `clank` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Veil Potion (`veil`)

*Drink it and your body disappears. What you wear and what you carry do not.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be redesigned.** Into an electronic camouflage module |
| Rarity | Rare |
| Primary | Q drinks it. For nine seconds nobody else can see your body, your name or your shadow. They can see your hat and whatever you are holding |
| Secondary | None |
| Charges | 1 |
| Damage | 0 |
| Knockback | None of its own |
| Cooldown | 1 s, after a wind-up of 0.45 s |
| Mutations | none |
| With the world | Dust and splashes still show |
| With other items | Hitting somebody, being hit, or holding a trigger shows you for half a second. Hornets and bots lose you too, unless they are right beside you |
| Counterplay | Watch for a weapon with nobody behind it, and for dust and splashes. |
| Animations | Drinking it, fading out |
| Audio events | `act` `vanish`, `seen` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing to it as it is: it is to become something else. Before that was decided: Nothing |

## Midnight Magnum (`magnum`)

*It kicks like nothing else its size.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Rare |
| Primary | One heavy round. It opens up if you go on without waiting, and it pushes you back |
| Secondary | None |
| Charges | 6 |
| Damage | 56. A third more for somebody in the air |
| Knockback | 12.5 along, 5 up |
| Cooldown | 0.56 s, after a wind-up of 0.04 s |
| Mutations | giant |
| With the world | Breaks windows, bins, benches, lamps and car windows. Aims itself at somebody on another floor, or at whatever is lying there if there is nobody |
| With other items | An umbrella stops it. Pushes a chair or a cart you are sitting in the other way |
| Counterplay | Use the gap between shots to close in. |
| Animations | The kick, the flash, the smoke |
| Audio events | `swing`, `act` `shot`, `hit` (`crack`) |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Graviton Caster (`graviton`)

*Bends gravity. Take hold of anything loose, keep it in front of you, and launch it.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Rare |
| Primary | With something held: launches it. With nothing: a pulse that pushes people and things away |
| Secondary | Hold it at something loose and it comes to you and stays in front of you. Let go and it drops. Hold it at something planted for long enough and it comes up |
| Charges | 10 |
| Damage | 12. What it launches hurts as much as it weighs and as fast as it goes |
| Knockback | 15 along, 6 up |
| Cooldown | 0.5 s, after a wind-up of 0.05 s |
| Mutations | none |
| With the world | Anything up to a street light in weight. Bins, benches, mailboxes, tires, cones, raccoons. Not cars |
| With other items | Catches ducks, pans, charges and bottles out of the air, and gives them back. What it holds takes the hits for you |
| Counterplay | What they are holding covers their front, and only their front. Flank them. What is held is only in front of them. |
| Animations | The rings, the pull, the thing hanging there with light round it |
| Audio events | `act` `suck`, `grip`, `fling`, `punch`, `lapse` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | People cannot be picked up with it, only pushed. Being carried about with nothing to do about it would be a bad half minute |

## Aurum Rifle (`aurum`)

*Solid gold, fully automatic, and as accurate as whoever is holding it.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Rare |
| Primary | Hold to fire. Spread grows with sustained fire. In free-for-all, reload manually or automatically after 32 shots. Reloading takes two seconds |
| Secondary | Hold it to steady it. Half as near again, and you walk slowly |
| Charges | 32 |
| Damage | 15 |
| Knockback | 1.5 along, 0 up |
| Cooldown | 0.11 s, after a wind-up of 0.01 s |
| Mutations | none |
| With the world | Breaks windows, bins, benches and lamps. Loose things are pushed about |
| With other items | Knocks a charge or a bottle off course. An umbrella stops it, for as long as the umbrella lasts |
| Counterplay | It climbs the longer they hold it down. Break the line of sight, and count to thirty-two. |
| Animations | The recoil, the tracers, the flash |
| Audio events | `swing`, `act` `scope`, `shot`, `hit` (`object`) |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing |

## Aegis Flask (`aegis`)

*Puts a shield round you that breaks before you do. Two draughts, and they add up.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be redesigned.** Into a personal shield battery. As it is, it is in the first Dead Letter tests |
| Rarity | Uncommon |
| Primary | Q, and hold still for a second and a bit. 75 of shield, twice, and never more than 150 |
| Secondary | None |
| Charges | 2 |
| Damage | 0 |
| Knockback | None of its own |
| Cooldown | 0.4 s, after a wind-up of 1.2 s |
| Mutations | none |
| With the world | None |
| With other items | The shield goes before your health does, and takes a quarter off the shove as well |
| Counterplay | It takes over a second to drink. One good hit stops it. |
| Animations | Drinking it, the plates closing round you, the plates breaking |
| Audio events | `act` `gulp`, `pop` |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing to it as it is: it is to become something else. Before that was decided: Nothing |

## Piston Fist (`piston`)

*A steel fist on a coiled spring. It hits something five metres away as if you were standing next to it.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **Priority.** Keep |
| Rarity | Common |
| Primary | It goes five and a half tiles, hits whatever is there, and comes back |
| Secondary | None |
| Charges | 8 |
| Damage | 24 |
| Knockback | 16 along, 6.5 up |
| Cooldown | 0.85 s, after a wind-up of 0.13 s |
| Mutations | giant |
| With the world | At a wall or anything that will not move, you are the one who goes. That works at the ground under a jump, and across a gap |
| With other items | Knocks thrown things out of the air. In a chair it moves the chair |
| Counterplay | It goes out in a straight line, and it has to come all the way back. |
| Animations | The spring going out, the fist, the spring coming back |
| Audio events | `swing`, `act` `punch`, `hit` (`object`) |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | A version to leave lying about as a trap was his first idea for it. This is the one in your hand |

## Hornet Nest (`hive`)

*Break it, and the swarm hunts whoever is closest.*

|  |  |
| --- | --- |
| Status | Implemented |
| Direction | **To be redesigned.** Into an aggressive swarm of very small drones |
| Rarity | Uncommon |
| Primary | Throws it. It breaks, and for seven and a half seconds there is a swarm that goes for whoever is nearest |
| Secondary | None |
| Charges | 1 |
| Damage | 12. 12 a sting, two or three a second while they have you |
| Knockback | None of its own |
| Cooldown | 0.8 s, after a wind-up of 0.14 s |
| Mutations | giant, triplets |
| With the world | Water and smoke finish them off quickly |
| With other items | A blast scatters them. They leave whoever threw them alone for the first second or so, and not after that |
| Counterplay | Water and smoke drive them off. Or run past somebody else. |
| Animations | The throw, the nest breaking, the swarm |
| Audio events | `toss`, `act` `swarm`, `sting`, `lapse`, `hit` (`bite`) |
| Audio now | **Stand-ins** in `sfx.act`. Waiting for recordings |
| Left to do | Nothing to it as it is: it is to become something else. Before that was decided: Nothing |

# Things lying about that work like weapons

| What | How it is used | What it does |
| --- | --- | --- |
| Anything loose, up to a mailbox in weight | E, then click | Thrown. Hurts as much as it weighs and as fast as it goes |
| Anything up to a car | With an energy drink | The same, and then some |
| **A shopping cart** (`basket`) | E gets in | The same cart as the item, left by somebody |
| **An office chair** (`swivel`) | E sits down | The same chair as the item. The Building Site and Gate 13 have two each |
| **A portable toilet** (`loo`) | Knock it over, tie it, float it, give it eyes | Stays where it is until something serious happens. Then water, a puddle, and now and then whoever was living in it |
| Hydrants | Break them | Water up, and a puddle that carries current |
| Lamps, toasters, vending machines | Break them by a puddle | Everybody in the puddle finds out |
| Banana peels (from bins and food) | Walk on them | You do not stay up |
| Barrels | Hit them, burn them | They go off |
| Dumpsters | E | Rubbish, boots, raccoons |
| Levers, cranes, claws, chandeliers, drawbridges, trains | E, or hit them, or sing at them | Each map has its own. TERRAIN.md |
| Green crosses | Walk over them | Health, not a weapon. 100, or all of it from the big one |
| Care packages | Break them open | Some of what is switched on |

Everything loose that can be knocked about, heaviest first (weight, then how much it takes to break): truck 60/never, statue 60/never, ore 60/never, flytrap 60/never, armor 60/never, dog 60/never, slots 50/never, speaker 50/never, dumpster 40/never, scaffold 40/150, cabinet 40/never, ticket 40/never, bell 40/never, lever 40/never, car 30/70, taxi 26/95, tree 24/64, lamp 20/48, hydrant 20/38, piano 18/50, vending 16/42, planter 14/80, post 14/34, newsstand 12/60, loo 12/55, fridge 11/60, sign 8/60, basket 7/80, bench 6/45, crate 5/12, rock 5/20, swivel 3.4/46, lid 3/never, barrel 3/6, plank 2.6/30, mailbox 2.2/46, window 2/8, honker 1.9/420, tire 1.8/never, table 1.6/20, pot 1.4/7, trash 1.3/22, toaster 1.1/9, pigeon 1/20, raccoon 0.9/24, boot 0.7/never, egg 0.6/never, cone 0.4/40, can 0.35/never, arrow 0.12/never, peel 0.1/never, bees 0.1/never.

# How things meet

He asked for "shared physical properties" and no pairs written by hand. This is where each property is, honestly:

| Property | Where it is | State |
| --- | --- | --- |
| Mass, momentum | `mass` in `THINGS`. Every push, rope and crash divides by it | Everywhere |
| Weight in the air | Balloons, by mass: heavy things go up slower | Everywhere. **Water does not float things**: puddles and canals push, they do not hold up |
| Magnetic | `MAGNETIC` in `scrap.ts` for what people hold | Only the Scrapyard magnet. The Giant Magnet would need a mark on every thing |
| Burns | `burns` in `THINGS` | Everywhere |
| Conducts | Water does, and broken things with a plug | Everywhere there is a puddle |
| Breaks | `hp`, `onBreak`, `holds` in `THINGS`; `glass` on walls | Everywhere |
| Can be sent back | The umbrella, the bat and the pan, for anything in the air | Everything that is a thing. The washer and the mic are stopped, not sent back |
| Can be tied | `tether.ts`, by what it is and how fast it goes | Everything |
| Can be ridden | `seat` in `THINGS` | Carts, chairs, and anything heavy with balloons on it |
| Rolls | `wheels` in `THINGS`, and `castors` if it goes any way. Slopes and recoil do the rest | Carts and chairs |
| Has a sender | Everything that happens keeps whose doing it was (`causes.ts`) | Everything. The label only reads it |
| Can be lifted | By mass: 2.4 for anybody, more with a drink | Everything |
| Can wake up | `eyes`, with a habit by what it is | Everything loose |
| Holds something up | `leg` and `stands` in a map | Scaffolding and the Scrapyard tower. Not buildings |

| His examples | What happens | State |
| --- | --- | --- |
| Shopping Cart + Party Balloons | A flying cart you can steer, with a passenger | Works |
| Office Chair + Fire Extinguisher | The chair is in, and recoil is a rule: the mic, the washer and the soda already drive it | Waiting for the extinguisher |
| Googly Eyes + Portable Toilet | It hunts people, spraying | Works |
| Giant Magnet + vehicles |  | Waiting for the item |
| Tornado + ducks |  | Waiting for the item |
| Double Plunger + flying vehicles | Tie somebody to a car with balloons on it, or a cart. The helicopter and the airliner do not fly yet | Works, for what flies |
| Graviton Caster + anything thrown | Caught in the air, and sent back | Works |
| Comet Charge + a cart, a chair or a goose | It goes where they go | Works |
| Return Label + a thrown car | The car goes back over to whoever threw it, as a car | Works |

# Proposed

**Not approved, not started, and not mentioned in the new direction.** Each would have to answer the ten questions in WEAPON_ROSTER.md first. *Work* is how much there is to do next to what already exists: small is a day's checkpoint shared with others, medium is a checkpoint, large is more than one. *Funny* is out of five, and a guess, and was asked for when being funny was the point.

| Item | Rarity | What it would do | Already here | Work | Funny | Goes well with | What I said about it |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Fire Extinguisher** | Common | Foam in a cone: puts fires out, hides you, and pushes you backwards | The washer does the fire and the push | Small | 4 | Office Chair, cart, fire | **Yes, next.** The chair is in and this is what it is missing. It is all recoil. The washer is all aim |
| **Bear Trap** | Uncommon | Holds a foot. You can hop, with it on | The flytrap in The Understory does | Small | 2 | Edges, taxis | Later. Being held is the least funny thing here. Hopping off with it on is the part worth keeping |
| **Giant Magnet** | Rare | Pulls metal to you. Turned round, sends it off | The Scrapyard has one, and only it | Medium | 5 | Cars, carts, pans, dumpsters | **Yes.** Best combination of all of these. Needs a mark on every metal thing, which the other half of it is |
| **Instant Wall** | Rare | A wall comes up in front of you for some seconds, lifting whoever is on it | The walls of Quiet Hours move | Medium | 3 | Carts, doorways | Later. Your own screen has to know about a new wall at once |
| **Boomerang** | Rare | Goes out, comes back, and brings what it met | A thrown pan ricochets | Small | 3 | Ducks, balloons | Yes, if it **brings things back**. Otherwise it is a pan |
| **Spare Tire** | Epic | Wear it and bounce off everything, or roll it | Tires lie about already | Medium | 3 | Slopes, bats | Later, and not as an Epic |

# Cancelled

**The owner has called these off. No more time goes into them.** They are here so that nobody proposes them again as something new, and the ids stay kept.

| Item | Rarity | What it would do | Already here | Work | Funny | Goes well with | What I said about it |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Industrial Banana Peel** | Common | One very large peel. Things on wheels go too | Peels are (`peel`), small ones, out of bins | Small | 4 | Carts, chairs, edges | **Yes.** Must be big enough to be seen from the camera |
| **Bar of Soap** | Uncommon | Makes ground slippery, or an owl, whom nothing can hold or tie | Peels, one step at a time | Small | 3 | Slopes, plungers, carts | Yes, in one go with the peel |
| **Chicken Cannon** | Rare | Fires live chickens, who then live here | Raccoons, pigeons | Medium | 5 | Eyes, carts, magnets | Yes. The goose shows how. At most a dozen chickens at once |
| **Portable Tornado** | Epic | Wanders off, taking things and people round and round | High Noon has draughts, and nothing that wanders | Medium | 5 | Ducks, cars, umbrella | **Yes.** Draughts already carry people and things. Short, so that nobody is only watching |
| **Paparazzi Camera** | Epic | A flash that makes people pose | Dancing takes control away as well | Small | 4 | Taxis, edges | Maybe. Make them **strike a pose and keep sliding**. The photo belongs in the highlights |
| **Body Swap Remote** | Epic | You are where they were, and they are where you were | The button does it to everybody | Small | 4 | Falling, carts, ducks | Yes. Swap places, not bodies: nobody finds themselves if the owls change |
| **Portable Hole** | Legendary | Put one down, and another. In one, out of the other | Manholes | Large | 5 | Taxis, trains, carts | Later. Wonderful, and the hardest here: every floor, rope and prediction would have to agree |
| **Alien Abduction** | Legendary | A light from above takes whatever is in it, and gives it back somewhere else | Balloons lift, the magnet carries | Medium | 5 | Cars, carts, eyes | Yes, later. **Not an original idea by itself**, so the saucer must be ours |
| **Refund Receipt** | Legendary | Undoes the last few seconds, for you | The kill cam remembers them | Large | 4 | Everything | Later, and only for yourself: where you were and what you had. Winding everybody back is a different game |
| **Call Your Mother** | Legendary | She comes, and she is not happy with one of you | The neighbours throw things | Large | 5 | Everything | Yes, if the goose makes people laugh. She needs a model, a voice and lines |
| **Gambling Addiction** | Legendary | Bet what you hold on a wheel. Better, worse, or a car | The button, and All In’s machines | Medium | 4 | All In | Maybe, **under another name**: it is an illness, and the joke works as well about one bad idea |

There are 49 things in `ACTS` (`round.ts`) that a weapon can say it is doing. A new item adds its own there, and the sounds, the words and the replays follow.

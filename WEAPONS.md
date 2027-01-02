# Weapons

**What becomes of each one: [WEAPON_ROSTER.md](WEAPON_ROSTER.md).** This page is how they work today.

A weapon is one entry in `src/shared/sim/chaos/weapons.ts`, one drawing and one model.
What the odd ones do is in `tricks.ts`. How they arrive is in `supply.ts`.
**What each of the fourteen on Dead Letter is for, what it does to somebody, and what is being tried: [COMBAT_C1.md](COMBAT_C1.md).** The numbers below are the ones the game has. **Everything about every item, including the ones that are only ideas, is in ITEM_CATALOG.md.** `npm run catalog` makes it.

## In the game

| Weapon | Tier | Click | What it does | Beaten by |
| --- | --- | --- | --- | --- |
| Frying Pan | Common | Swing. Right click throws | Quick, from below. **Straight up.** Ricochets when thrown | Distance |
| Baseball Bat | Common | Swing. Right click throws | Slow, and people become baseballs | Dashing through |
| Rubber Duck | Uncommon | Throw. Right click sets it walking | Explodes. Takes the legs from under scaffolding | Kicking it back |
| **Suspicious Umbrella** | Uncommon | Poke. **Hold** right click: open | Nothing gets in from the front, and what is thrown goes back. Falling is slow. Explosions are lifts | Going round it, or hitting it until the ribs give up |
| Mystery Button | Rare | Q | Nobody knows | Leaving |
| **The Double Plunger** | Rare | Fire. **Hold** right click, let go: water. **Tap** it: grapple | Ties two things together. Washes one of them. Climbs the building | Pull tight and dash, twice. Any explosion |
| Shaken Soda | Rare | Let go. Right click does not let go | A bottle rocket with no opinions about direction. With you on it, if you like | Luck |
| **Shopping Cart** | Rare | Get in and go. Right click sends it without you | Whoever it meets is in it. Dash kicks off, jump gets out, a wall gets you out | Stepping aside. An umbrella, a bat |
| Karaoke Mic | Epic | Sing | A cone. Glass breaks, fire moves, people leave, neighbours wake | Being behind it |
| **Office Chair** | Uncommon | Send it. Right click sits down | Whoever it meets is in it, going round. In it yourself, everything you do pushes you the other way | Jumping out. A slap |
| **Return Label** | Rare | On yourself. Right click: on somebody, or on a car | The next thing that hits you goes back to whoever sent it. Nobody? A neighbour gets it | It shows. Something small first |
| **Emotional Support Goose** | Epic | Let it out. Right click: at somebody | Follows you, and goes for whatever its sign is about just now. Sometimes that is you | Not being on the sign. A slap |
| Disco Grenade | Epic | Throw | A dance floor. 1.6 seconds of dancing, then 4 of immunity | A slap ends the song |
| Party Balloons | Epic | Tie on. Right click: to you, or what you stand on | It goes up for 3 to 4 seconds. A car that goes up is a floor you can steer. Then it comes down as whatever it is | Attack pops them |
| Googly Eyes | Legendary | Stick on | The nearest object comes alive for 9 seconds and goes for somebody else, each in its own way | Hit it: it changes sides |
| Energy Drink | Legendary | Q | Enormous for 7 seconds. Lifts cars, walks through lamps. Ends all at once | Waiting |

**The Hall of Fame.** Fourteen that feel like famous ones in other games, and are the only serious things here (HALL_OF_FAME.md).

| Weapon | Tier | Click | What it does | Beaten by |
| --- | --- | --- | --- | --- |
| Moonstring Bow | Common | Hold to draw, let go | The longer the draw, the harder it hits | Watching the draw. An umbrella |
| Piston Fist | Common | Punch | Five and a half tiles. At a wall, you are the one who goes | It has to come back |
| Comet Charge | Uncommon | Throw | Sticks, then goes off | Water |
| Aegis Flask | Uncommon | Q | 75 of shield, twice | A hit while they drink |
| Hornet Nest | Uncommon | Throw | A swarm, after whoever is nearest | Water, smoke |
| Midnight Magnum | Rare | Fire | Six heavy rounds | Counting |
| Graviton Caster | Rare | Launch. **Hold** right click: grab | Anything loose, and some things that are not | Going round what they are holding |
| Veil Potion | Rare | Q | Nine seconds unseen, except for your hat and your weapon | Watching for those |
| Thunder Maul | Epic | Slam | Clears the ground round you. In the air, launches you | Half a second of warning |
| Longwatch Rifle | Epic | Fire. **Hold** right click: scope | Any distance | The glint. Getting close |
| Sunlance | Legendary | Hold 1.5 seconds | Through everything | The line. Breaking it |
| Aurum Rifle | Legendary | Hold. Right click steadies it | Thirty-two rounds, nine a second | Cover |
| Nightjar Gunship | Legendary | Q | Nine seconds on its cannon | A roof. Finding who called it |
| Zero Hour | Legendary | Q | Ten seconds, then nobody else is standing | Knocking them out first |

Bare wings do 9 and never run out. As weirdness rises, some also turn up **giant** or in **triplets**.

**The more hurt somebody is, the farther they go**, up to 75% (`SPENT` in `world.ts`). How far that is, before and after: TERRAIN.md.
Nothing reaches through a floor.

## The Double Plunger

"Two plungers. One rope. A legally complicated situation." His design (MOVEMENT_BRIEF.md 5 to 10). `tether.ts` ties, `sim/rope.ts` pulls, `washer.ts` washes, `render3d/ropes.ts` draws.

**Left click, two charges.** A plunger flies 12 tiles and sticks to whatever is first: an owl, a thing, a machine, a moving floor, a wall, the ground. The second one then looks round it, 7 tiles, and picks. Whoever fired it is never on the rope.

| It would rather have | Points | And |
| --- | --- | --- |
| A taxi, the cash van, something rolling | 100, 95, 90 | + 3 for each tile a second, up to 30 |
| A cart, a barge, a gondola | 82 | + up to 12 for weight, if it can be moved |
| Somebody else (+60 if the first one is on something that is going somewhere) | 75 | - 5 for each tile away, and for each tile up |
| Biscuit | 72 | + up to 14 of luck, from the round's own seed |
| Other machines, turning floors, loose things, fixed things, a wall, the ground | 58, 55, 40, 28, 18, 6 | Never through a wall or a floor, never the same thing twice |

**The rope** is 2.6 to 4.6 tiles. Nearer than that it does nothing. Farther, it pulls both ends, by weight, harder the more it is stretched; at 1.6 past its length it stops stretching and at 3.4 it breaks. It never makes anybody
faster than 22 tiles a second or moves them more than a quarter of a tile a tick by itself. **Your own screen does the same sums as the server**, so being towed does not stutter. Trains, taxis, cranes and carts do not notice it.
Loose things do. Things that are bolted down come out of the ground if the other end has an engine.

**It lasts** 4 seconds to a wall, 5 to something loose or a vehicle, 6 between two owls or to a machine, 8 between two things. **It ends early** when either end breaks, leaves or is knocked out, when it is pulled too far, when anything
explodes near any part of it, or when somebody pulls it tight and **dashes twice**. Then nobody can tie them up again for 1.6 seconds. One rope for each shooter, two at most on any owl. You can still walk, jump, swing and shoot on one.

**Right click, one charge: the Pressure Washer.** Hold it to pump (0.2 to 1.2 seconds), let go to fire: 8 to 32 damage, 20 tiles, narrow, no stun, a shove you would hardly notice unless there is an edge behind you, twice that if you are
standing in water. E puts the handle down, and so does being hit; nothing is used up. It tips up or down at somebody on another floor, puts out fires, sends loose and flying things somewhere else (they are yours then), works levers, and leaves a puddle, which carries current. It does not let go of a rope.
Eight charges. The rope outlives the weapon, and whatever happens at the end of it is still the shooter's doing.

**Tap right click, one charge: the grapple** (26 December 2026; TERRAIN_BRIEF.md D4 asked for one, and he asked that nothing be taken away for it). Under 0.2 seconds is a tap. It finds the best thing to hold within 12 tiles of where you point: the edge of a roof or a deck above you first,
then something heavy, then something light, which comes to you instead. You go up hand over hand and step over the edge. Never through a floor. Jump lets go. One at a time, and while it holds you, you can be hit. It climbs; it does not swing.

**What it sticks to, map by map**, from what is really simulated: The Corner: taxis, the claw. The Strip: gondolas, taxis, the car wash as a wall. The Scrapyard: the magnet, the wrecking ball, Biscuit, the crane beam, the lift; on the belt it is
only stuck to the floor under it. The Roost District: dance floor, disco ball, beam, lift. The Penthouse: the rotor, the window-cleaning cart, the pool floats, the revolving bed. **The helicopter itself is parked: nothing flies there yet**, so nobody can hang under it. The Canal: barge hull, boats, containers,
drawbridge, crane beam, carousel. Fool's Gold: carts, lift, beam. The Understory: the boulder, the falling leaf. Quiet Hours: the chandelier, the dumbwaiter lift, the armor. The Building Site: wrecking ball, beam, digger arm, carts, mixer. Gate 13: luggage carts, the radar,
the chandelier-like sign; **the aircraft is scenery with floors and does not move**. High Noon: the train, the bull, the tumbleweed, the chandelier. All In: roulette, dice, flippers, chandelier; **pinball bumpers and slot reels count as walls**.
A test fires eight of them at random for 14 seconds on every map.

## The Suspicious Umbrella

`brolly.ts`. Open it covers 1.25 radians either side of where you face, against everything that arrives: blows, blasts, notes, water, plungers, bites, taxis. Not fire, live water or whatever you are standing in. Each 24 of damage costs a rib, and there are nine. Anything over 80 at once turns it inside out, and you still do not get hit that time. What is pushed at it still pushes you
a little. Things in the air turn round, go back at whoever sent them, and are yours. You walk at 62%, cannot attack, and the first 0.08 seconds do not count. Falling is held to 1.9 tiles a second. A fan, a vent or an explosion under it lifts you.

## The Shopping Cart

`rides.ts`, by properties and not by name: anything with `wheels` rolls down slopes and is pushed by whatever its rider does, anything with a `seat` can be got into. An owl in one cannot walk, only lean (it turns less the faster it goes), kick off with dash, or jump out. It holds two. **Whoever it meets
at 4.6 tiles a second or more is in it**, at the front. Anything it meets that is solid at 5.8 or more throws everybody out over the front, and hurts by how fast. You are not put back in one for a second after leaving it. It stays about for 24 seconds after the last person, and anybody may take it.
Over an edge in one is over an edge, and whoever launched it did it.

What pushes it: the slope, a dash, the mic, the washer, a held soda, a bat, a duck, a rope to a taxi. What steers it when nobody does: Googly Eyes. What makes it fly: balloons, and then it can be steered in the air.

`npm run usage` counts what bots do with all thirteen. Two rounds on each of the thirteen maps, eight bots: 13.6 knock-outs a round, the same as the day before they were added.

## The Office Chair

Also `rides.ts`: `wheels`, a `seat` for one, and `castors`. Castors take a push from any side and do not care which way anything faces, so it steers like ice where the cart steers like a cart. Sent off at 12.5, or sat down in at 5.5; feet take it to 4.9 and a dash adds 7, up to 14. Whoever is sat down in it by
somebody else spins at 15 radians a second, and that wears off by itself. They can steer and jump out all the while. Anybody it meets while it is occupied is hit by it, and that is the doing of whoever sent it. Two stand about on The Building Site and two at Gate 13.

## The Return Label

`post.ts`. Two labels. On yourself it lasts 9 seconds and works once; the same blow cannot then find you for 1.1 seconds, because a taxi is still standing there. A thing goes back as that thing: light ones straight, heavy ones up and over. A punch, a bang or a song goes by post, 0.2 to 0.6 seconds, with everything it
had in it. If nobody is to blame it goes to the nearest other owl within 15 tiles. Fire, current, falling and your own doing are not returned. On somebody else (10 seconds), their next hit is on themselves. On a thing up to 45 in weight, it waits 0.8 seconds and is thrown at whoever had it last, or the nearest other owl.

## The Emotional Support Goose

`goose.ts`. Fifteen seconds. Every 2.6 to 4.2 it is against something else, and only ever something there is some of: `GRUDGES` has fourteen, and adding one is a line. About one in eight is you, and now and then it is birds, which is everybody. It runs at 7.1, a little faster than people do, comes up floors after them,
bites for 13 and honks for 5 with a push of 11 in front of it. A slap makes it sulk for 0.7 seconds and choose again, and one time in three it belongs to the slapper from then on. Sent at somebody, six times in seven it goes for them, and otherwise it has thought about it, and it is you.

`npm run usage`, the same two rounds a map: 12.9 knock-outs a round with all sixteen, against 13.6 with thirteen. With all thirty, about 15.

## How often

The tier is drawn first (`rarityOdds`), then something from it. Percent:

| | Common | Uncommon | Rare | Epic | Legendary |
| --- | --- | --- | --- | --- | --- |
| Before checkpoint 2, Party | 63 | 23 | 14 | | |
| Competitive | 40 | 25 | 20 | 11 | 4 |
| **Party** | 20 | 16 | 30 | 22 | 12 |
| Absolute Chaos | 15 | 14 | 30 | 25 | 16 |
| What The Hell | 8 | 10 | 30 | 30 | 22 |

Competitive never gets anything questionable. The lobby is generous on purpose: it is where people learn.

## How many, and where

**Every weapon and item lives on a platform, in the same place every round** (26 December 2026, he asked for it). Nothing comes from the sky any more. A platform is a low dark step with claws at the corners; the thing on
it floats and turns, inside **an aura in the color of its rarity**: gray, green, blue, purple, gold. Taller, brighter and with more pips the rarer it is. An empty one is dim, with a ring that fills up as the next one comes.

- **Where**: `PLACES` in `chaos/pads.ts`, four on The Corner to ten on the biggest maps. `npm run pads -- check` measures every one: level, clear, off the road, not on or under anything that can be knocked
  down or that moves, and reachable. `npm run pads -- move yard 9.1 6.4` finds the nearest places one could go instead without blocking a way through. A test holds them all to it.
- **The good one.** One platform on each map has a gold crown: never anything common, a wait half as long again, and further to go. It is empty for the first twelve seconds, so that nobody is born next to it.
- **On the small map**: a dot for each, in the color of what is on it, hollow while it is empty.
- What people drop lies where they dropped it, with a ring of its color, until somebody takes it or it goes.

The host picks how quickly a platform fills up again ("Weapons" in House rules, `SUPPLY` in `supply.ts`):

| Bare Knuckle | Scarce | **Balanced** (default) | Generous | Weapons Everywhere |
| --- | --- | --- | --- | --- |
| never | 45 s | **18 s** | 9 s | 4 s |

Counted between computer players on all thirteen maps, Balanced, one round each:

| | 4 players | 8 players |
| --- | --- | --- |
| Platforms with something on them, at any moment | 68% | 48% |
| Picked up in a round | 15 | 27 |
| Time with something in hand | 40% | 30% |
| Knock-outs | 5.5 | 17.9 |

**Variety** works as it did: something that has just come has an eighth of its usual chance and gets it back over six more; one already lying about or in somebody's wings halves it again; one not seen tonight gains. All from the round's own seed.

**Other places they come from**: the Scrapyard's compactor turns one into a better one, a care package has some in it, and people drop them. Dumpsters and vending machines give boots and cans. Bare Knuckle stops all of it.

**What to watch.** With eight players half the platforms are empty when you get there. If that annoys people, shorten `back`; more platforms would only make them matter less.

### Switching them off

He asked for "an item selector where you can turn on or off items before starting a game" (26 December 2026). `RoomSettings.off` is the list of what is off, so anything added later starts on. **Off means off**: not from a platform, a care package, the
compactor, the slot machine or a rain of ducks (`Supply.allows`, `Supply.choices`; `items.test.ts` empties the shelves for a while and looks). The gold platform has the best of what is on. With everything off the platforms are empty, and so is Bare
Knuckle, whatever is switched on. It works on the street outside as well, at once.

### Health

**A green cross, not food**, also because he asked. Its platform is smaller, round and white, so you cannot mistake one for the other. A small cross gives 100 back in 20 s, the one big cross on each map gives all of it. Two to seven small
ones a map (`health` and `full` in `PLACES`), always in the same places. In code it is still called food (`food.ts`, `Larder`): the names travel, and nobody sees them.

## Without a weapon

- **E picks up** the nearest loose thing up to a mailbox in weight. Click throws it, E puts it down. Being hit makes you drop it.
  Lit ducks keep ticking. Raccoons object after 1.3 seconds.
- **Attack in the air**, with bare wings or a dash, is a belly flop, worth what it fell. With a weapon it is a swing. **Not in free-for-all**, where a slap is a slap and Shift goes along.
- **In free-for-all E takes weapons first** and swaps the one you have, and the screen says which before you press it. What you put down stays where you stood for four seconds. All of that: [COMBAT_C2.md](COMBAT_C2.md).
- **Two swings that meet** clash: both bounce off, nobody is hurt, and one weapon may go flying. Then not again for 2.5
  seconds, or two people who mash would never hurt each other.

## Adding one

1. Append it to `WEAPONS`. **Never reorder**: the position is the wire format. Same for `THINGS`.
2. Give it a `counterplay` line. If you cannot write one, it is not ready. Give it a `hint` too.
3. Draw it in `render/gear.ts` (also used by the display) and sculpt it in `scripts/models/props.ts`.
4. Give it a `DamageKind` with its own look and sound, or reuse one honestly.
5. Say what it does to objects, not only owls. **It must not care which object.**
6. Add an outcome test to `tricks.test.ts` or `meet.test.ts`, and a line to `tempted` in `bot.ts` or no bot will use it.
7. Whatever it does besides hitting people is an `act` event (`ACTS` in `round.ts`, `ACT_LOOK` in `acts.ts`), with a line in AUDIO_EVENTS.md. Then fill in `scripts/catalog/items.ts` and run `npm run catalog`.

One finished weapon beats five that only do damage.

## Questionable Decisions

A category of its own (`category: 'questionable'`): the button and the soda. You can recognise it before touching it,
you cannot predict it, it is sometimes your fault, it is never a dud, and it is bounded by the same limits as everything else.
The button's nine outcomes are in `oddities.ts`. Keep them out of menus and patch notes. Finding out is the feature.

### Ideas, best first

All five that he approved are in. Eighteen more, which are only ideas, are in ITEM_CATALOG.md with a verdict on each.

Build them one at a time and only when the last one makes people laugh.

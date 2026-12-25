# Weapons

A weapon is one entry in `src/shared/sim/chaos/weapons.ts`, one drawing and one model.
What the odd ones do is in `tricks.ts`. How they arrive is in `supply.ts`.

## In the game

| Weapon | Tier | Click | What it does | Beaten by |
| --- | --- | --- | --- | --- |
| Frying Pan | Common | Swing. Right click throws | Quick, from below. **Straight up.** Ricochets when thrown | Distance |
| Baseball Bat | Common | Swing. Right click throws | Slow, and people become baseballs | Dashing through |
| Rubber Duck | Uncommon | Throw. Right click sets it walking | Explodes | Kicking it back |
| Mystery Button | Rare | Q | Nobody knows | Leaving |
| Plunger on a Rope | Rare | Fire | Sticks to anything. The lighter end travels | Something in the way |
| Shaken Soda | Rare | Let go | A bottle rocket with no opinions about direction | Luck |
| Karaoke Mic | Epic | Sing | A cone. Glass breaks, fire moves, people leave, neighbours wake | Being behind it |
| Disco Grenade | Epic | Throw | A dance floor. 1.6 seconds of dancing, then 4 of immunity | A slap ends the song |
| Party Balloons | Epic | Tie on | It goes up for 3 to 4 seconds. Then it comes down as whatever it is | Attack pops them |
| Googly Eyes | Legendary | Stick on | The nearest object comes alive for 9 seconds and goes for somebody else | Hit it: it changes sides |
| Energy Drink | Legendary | Q | Enormous for 7 seconds. Lifts cars, walks through lamps. Ends all at once | Waiting |

Bare wings do 9 and never run out. As weirdness rises, some also turn up **giant** or in **triplets**.

**The more hurt somebody is, the farther they go**, up to 75% (`SPENT` in `world.ts`). How far that is, before and after: TERRAIN.md.
Nothing reaches through a floor.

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

## How they arrive

Every one is announced where it will land: a beam and a closing ring in the tier's colour, for 0.6 seconds
(common) up to 2.3 (legendary). **Epic and legendary come in a crate**, which is an object like any other. It can
be batted out of the air, and it can land on you, for about 50 damage: it hurts, it does not kill from full health. Good ones
keep a light over them while they lie there, show on the small map, and a legendary one also gets a banner and an arrow
at the edge of the screen. The first two times you pick something up, a card says what to do with it.

## Without a weapon

- **E picks up** the nearest loose thing up to a mailbox in weight. Click throws it, E puts it down. Being hit makes you drop it.
  Lit ducks keep ticking. Raccoons object after 1.3 seconds.
- **Attack in the air**, with bare wings or a dash, is a belly flop, worth what it fell. With a weapon it is a swing.
- **Two swings that meet** clash: both bounce off, nobody is hurt, and one weapon may go flying. Then not again for 2.5
  seconds, or two people who mash would never hurt each other.

## Adding one

1. Append it to `WEAPONS`. **Never reorder**: the position is the wire format. Same for `THINGS`.
2. Give it a `counterplay` line. If you cannot write one, it is not ready. Give it a `hint` too.
3. Draw it in `render/gear.ts` (also used by the display) and sculpt it in `scripts/models/props.ts`.
4. Give it a `DamageKind` with its own look and sound, or reuse one honestly.
5. Say what it does to objects, not only owls. **It must not care which object.**
6. Add an outcome test to `tricks.test.ts`, and a line to `tempted` in `bot.ts` or no bot will use it.

One finished weapon beats five that only do damage.

## Questionable Decisions

A category of its own (`category: 'questionable'`): the button and the soda. You can recognise it before touching it,
you cannot predict it, it is sometimes your fault, it is never a dud, and it is bounded by the same limits as everything else.
The button's nine outcomes are in `oddities.ts`. Keep them out of menus and patch notes. Finding out is the feature.

### Ideas, best first

Suspicious Umbrella (blocks everything from the front, catches the wind). Shopping Cart (ride it, no brakes). Office Chair
(shove somebody in it and they are a vehicle). Emotional Support Goose (defends you from a list of things that changes).
Return Label (the next thing that hits you goes back to its sender).

Build them one at a time and only when the last one makes people laugh.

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

## How many

He played it and said there were too many: people walked past ten weapons to the one they liked. So there are fewer, and the good ones come as often among them as before. The host picks
(`SUPPLY` in `supply.ts`, "Weapons" in House rules), separately from chaos and from how good they are.

| | Bare Knuckle | Scarce | **Balanced** (default) | Generous | Weapons Everywhere (as it was) |
| --- | --- | --- | --- | --- | --- |
| Most lying about, 2 / 4 / 6 / 8 players | none | 1 / 1 / 2 / 2 | **2 / 3 / 4 / 5** | 4 / 5 / 7 / 8 | 6 / 8 / 9 / 11 |
| Seconds between, 2 / 4 / 6 / 8 | | x 1.7 | **8-11 / 6-9 / 5-7 / 4-6** | x 0.6 | 2.3 |
| Waits for somebody, common to legendary | | as Balanced | **16, 18, 20, 24, 28 s** | 20 to 36 | 24 to 45 |

- **What counts**: lying about, falling, in a crate, and announced. What somebody is holding does not, nor does an ordinary crate that came with the map (it used to, so Gate 13 and All In were short).
- **One at a time.** If everybody helps themselves at once, the next is still one, after an ordinary wait. Only the first few of a round come quicker. With nothing lying about, the wait is nearer the short end.
- **Variety.** Something that has just come has an eighth of its usual chance and gets it back over six deliveries; one already on the street or in somebody's wings halves it again; one not seen tonight
  gains. It does not land where the last one of it landed. All from the round's own seed.
- **Nothing disappears from under your nose**: up to six seconds more if somebody is within about three tiles.
- **Other places they come from.** A dumpster or a vending machine has one in it and then boots and cans for 45 seconds (you could stand there and farm them). The Scrapyard's belt is one of the deliveries.
  The compactor, the care package, and whatever people drop are as they were, and count while they lie there. Bare Knuckle stops all of it.

Counted with `npm run arms`, twelve rounds each on four maps, **between computer players**:

| Before, then after | 2 players | 4 | 6 | 8 |
| --- | --- | --- | --- | --- |
| Sent in a round | 27 → 11 | 40 → 16 | 45 → 21 | 51 → 26 |
| Picked up | 9 → 6 | 21 → 11 | 32 → 17 | 41 → 23 |
| Nobody wanted | 13 → 4 | | → 5 | 7 → 4 |
| Lying about, on average | 4.9 → 1.3 | 5.8 → 1.7 | 5.8 → 1.9 | 5.5 → 2.1 |
| Time with bare wings | 45 → 69% | 54 → 74% | 60 → 78% | 64 → 77% |
| Different ones used | 5.9 → 4.8 | 9.1 → 7.6 | 10 → 8.8 | 10.6 → 10.4 |
| Bits of street thrown | 3 → 7 | 13 → 15 | 14 → 20 | 18 → 24 |
| Same one again within three | 25 → 9% | 29 → 11% | 26 → 7% | 26 → 10% |
| Knock-outs | 2.1 → 2.2 | 5.9 → 4.5 | 10.7 → 8.7 | 16.8 → 12.2 |

**What to watch.** Bare wings for three quarters of the time is a lot. Bots use a weapon up in seconds and do not go looking for the next, so people should do better, but if it feels like a slapping contest the wait is what to
shorten, not the cap: with eight there are two lying about, not five. Some of the fall in knock-outs is the higher jump (about 8%), and some of the furniture is that bots were told to pick more of it up.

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

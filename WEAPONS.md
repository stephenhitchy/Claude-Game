# Weapons

A weapon is one entry in `src/shared/sim/chaos/weapons.ts` plus one drawing.
Three shared behaviours read the numbers: `swing`, `lob` and `press`.

## In the game

| | Frying Pan | Baseball Bat | Rubber Duck | Mystery Button |
| --- | --- | --- | --- | --- |
| Left click | Quick swing | Slow, huge swing | Throw | |
| Right click | Throw, ricochets | Throw | Set down, it waddles | |
| Q | | | | Press |
| Damage | 26, thrown 30 | 24, thrown 18 | 74 at the centre | Nobody knows |
| Knockback | 8 | 14 | 13 | |
| Wind-up | 0.10 s | 0.27 s | 0.08 s | 0.45 s |
| Uses | 8 | 7 | 2 | 2 |
| Beaten by | Distance | Dashing through | Kicking it back | Leaving |

Bare wings do 9 and never run out. As weirdness rises, weapons also turn up
**giant** or in **triplets**.

## Adding one

1. Append it to `WEAPONS`. **Never reorder**: the position is the wire format.
2. Give it a `counterplay` line. If you cannot write one, it is not ready.
3. Draw it in `render/gear.ts`, at rest and in the hand.
4. Give it a `DamageKind` with its own look (`effects.ts`) and sound
   (`audio.ts`), or reuse one honestly.
5. Say what it does to objects, not only owls. `shove` covers most of it.
6. Add an outcome test to `mayhem.test.ts`. The fuzz test picks it up by itself.

One finished weapon beats five that only do damage.

## Questionable Decisions

A category of its own (`category: 'questionable'`). The deal with the player:

- You can **recognise it before touching it**: a pulsing hazard ring.
- You **cannot predict it**. The result is drawn when it is used.
- It is **sometimes your fault**. `malfunction` sets how often.
- It is **never a dud**. Every outcome changes the round for a few seconds.
- It is **bounded**. Outcomes use the same limits as everything else.

The Mystery Button has nine outcomes in `oddities.ts`, two of which are aimed
at whoever pressed it. Keep the list out of menus and patch notes. Finding out
is the feature.

### Ideas, best first

| Idea | Why it would be funny |
| --- | --- |
| Leaf Blower | No damage at all. Moves owls, ducks, cans and fire |
| Suspicious Umbrella | Blocks everything from the front. Catches the wind |
| Shopping Cart | Ride it. No brakes |
| Office Chair | Shoving someone in it turns them into a vehicle |
| Emotional Support Goose | Follows you. Defends you from things it dislikes, a list that changes |
| Expired Fire Extinguisher | Propulsion, mostly |
| Portable Trapdoor | Works both ways, eventually |
| Return Label | The next thing that hits you goes back to its sender |

Build them one at a time and only when the last one makes people laugh.

# Combat and chaos

Everything here lives in `src/shared/sim/chaos`, runs on the server, and knows
nothing about loot. Any mode can use it by creating a `ChaosWorld`.

## The one rule

**No pair of objects has its own code.** Things have mass, bounce, drag,
durability and sometimes a fuse. Contact turns speed into damage. A sign is
dangerous because it is heavy and falls, not because there is a sign event.

If you catch yourself writing "when the taxi hits the hydrant", stop, and give
the hydrant a property.

## What a thing can have

Set in `things.ts`. Leave out what it does not need.

| Property | Means |
| --- | --- |
| `mass`, `bounce`, `drag` | How it moves and what it does to others |
| `hp` | How much it takes before it breaks. `Infinity` for tires |
| `value` | What the landlord wants for it |
| `hurt` | How much it hurts for its weight. Cans punch above theirs |
| `onBreak` | Cans, peels, a geyser, sparks, a blast |
| `stands` | Still an obstacle when broken |
| `weapon`, `explosive`, `ttl` | Can be picked up, goes off, tidies itself away |

| `metal` | Carries current. Standing in sparks or a live puddle makes it live too |
| `burns` | Catches fire from a fire, burns down, passes it on. Water ends it |
| `holds` | Snacks or rubbish. Something falls out when it is hit hard enough |
| `alarm` | Goes off when hit, and is loud |

## What happens when things meet

1. Movement is 2.5D: `x`, `y` in tiles and `z` for height, with gravity.
2. Speed at contact, times the root of mass, becomes damage.
3. Momentum is shared. The heavier one mostly wins.
4. Breaking runs `onBreak`, which makes more things.
5. **Hazards mix.** Water puts out fire. Sparks electrify any water they touch.
   Geysers throw owls and cans alike.

## What the block does by itself: `block.ts`

- **The neighbours.** Explosions, singing, breaking glass and car alarms add up, less so far from the houses, and are forgiven
  slowly. Past the limit a light goes on, and 0.9 seconds later somebody throws a boot, a flowerpot, a toaster, and once in a while a
  fridge or a piano. Whoever was loud gets the credit, or the blame.
- **The sewer.** A bang lifts a manhole cover, which is a steel frisbee. Whatever goes down one hole comes up another, at speed:
  owls, ducks, trash cans. Coming up under a closed lid opens it.
- **Fire** spreads between things that burn. Five fires at most, and water stops it.
- **Current** runs through metal. Hitting a live dumpster with a pan is a mistake.
- **Things bolted down are not bolted down very well.** Balloons, googly eyes or somebody enormous can lift anything in `ROOTED`. Where
  it stops moving, it is bolted down again, and in the way there. Browsers know (`strayed` in `net/things.ts`).

## Falling, and what is under you

Everything has a height, and floors stop swings, songs, blasts, sparks and bumps (`floorBetween`). Things thrown between floors
land on whichever is there. A scaffold needs more than half of its legs: `sag` counts them, `collapse` turns it into planks
that fall and hurt, and whoever broke the last leg is answerable for all of it. Rolling a car off a roof works for the
same reason everything else does.

## Who gets the blame

Every deliberate act and every consequence is a `Cause` with a parent
(`causes.ts`). From any death you can ask:

| Question | Answer |
| --- | --- |
| `credit` | The last player to touch the chain. They get the knockout |
| `starter` | Whoever began it. Certificates like to point this out |
| `hands` | Everyone involved. They get assists |
| `chain` | The whole story, for the certificate |

Pushing someone into a taxi is your knockout. So is kicking someone else's
duck back at them.

## What keeps it fair

- The wind-up is the warning, and being hit cancels it.
- A hit counts if it was on your screen, up to 250 ms back.
- Protection on arrival, short stuns, and less damage to a favourite victim.
  Numbers are in GAME_DESIGN.md.
- The taxi honks and paints its lane first. Anything falling, sign
  or fridge, has a shadow where it will land.

## What keeps it finite

`LIMITS` in `settings.ts`. No preset or slider can raise them.

| Limit | Value |
| --- | --- |
| Things that turn up during a round | 38, on top of what the street starts with |
| Hazards | 14 |
| Speed of anything | 30 tiles/s |
| Links in one chain | 12. Past that, things move but cause nothing new |
| Explosions, hits per tick | 4, 24 |
| Remembered causes | 512, oldest forgotten first |

`tests/unit/fuzz.test.ts` plays nights of random inputs, weapons and objects at
absurd speeds, and checks these on every tick.

## Chain reactions we can prove

`tests/helpers/chains.ts` describes a starting position and a story. The test
passes only if physics tells that story by itself.

| Name | Story |
| --- | --- |
| `flowchart` | Duck, taxi, hydrant, water, owl, sign, bystander. Also taxi, tire, vending machine, can, and the owl who threw the duck |
| `bathtime` | Duck, hydrant and street light, live puddle, innocent owl |
| `litter` | Bat, trash can, banana peel, taxi, crash, owl on the pavement |
| `saturdayNight` | Nothing staged. Eight bots until nine links hurt four owls |

They depend on exact numbers, so **changing physics will break them**. That is
expected. Run `npm run chains`; it searches for a new setup and saves it. The
flowchart can take a few minutes and more than one run.

## Same input, same night

The world draws luck from a seed and never from `Math.random` or a clock. The
same seed and inputs give the same round, on Node 22 and 24 alike. A second
random stream feeds jokes and death choices, so adding a joke cannot move a
taxi.

## Replays and highlights: planned, not built

The pieces are in place. What is left:

1. **Record.** Keep the seed, settings and every input per tick. That is about
   10 bytes per player per tick before compression, so under 1 MB a round.
2. **Pick.** `notability` already ranks deaths and each certificate stores its
   `tick`. A highlight is six seconds before the best one.
3. **Play.** `LocalRound` (`client/net/local.ts`) already runs a round in the
   browser from a function that supplies inputs. Hand it recorded ones.
4. **Direct.** `npm run film` shows the camera and slow motion can be driven
   from outside. Follow the causal chain: cut to each link's position.
5. **Version it.** A replay is only valid for the build that made it. Store the
   protocol version and keep replays for the evening, not forever.

# Terrain

The street has a third dimension. This is the plan the owner asked for on 25 December 2026 ([TERRAIN_BRIEF.md](TERRAIN_BRIEF.md),
his words, in full), how far it has got, and how it works.

**Order of work, set by him:** terrain first, then The Guest List (approved, **postponed, not cancelled**: GUEST_LIST.md).
No racing and no other new mode until he has looked at the terrain and said so.

## The plan

*25 December, evening: he likes the District and wants it to be **one of several maps**. The places on his list become maps of their own: the
hotel pool is The Penthouse and the canal is The Canal (PR 11). Market, concert and station can follow the same way.*

| | Checkpoint | State |
| --- | --- | --- |
| 0 | See PR 5 in the real 3D view and fix what looks wrong | **Half done.** Filmed on GitHub, checks pass, **nobody has watched the films** |
| D1 | Movement in three dimensions: jump, glide, falling, landing | **Built** (PR 6), unplayed |
| D2 | A terrain system, and a yard to test it in | **The smallest useful part is built** (PR 6) |
| D3 | The Roost District: a new, bigger, many-levelled map, as a greybox | **First playable version** (PR 9), sculpted in PR 13: plaza, garage, the Perch, and rough versions of the market and the building site |
| D4 | Weapons that use the terrain | Not started, except that they hit much harder |
| D5 | What the district looks like: business names, signs, lighting, materials | Not started |
| D6 | Testing and balance across all of it | Goes on throughout |

**D2, what is left:** underground passages, balconies as such, escalators, weak
railings, breakable floors, and the **material table** (concrete, glass, metal, wood, rubber, ice, oil, water, fabric, wet
cement, inflatables). Metal, glass, wood and water already behave, each in its own code. The next step is one table that says
what each material does, and a `made` on every piece of terrain.

**D3, what is left:** neon food market, outdoor concert, and last the underground station, once the camera copes with being indoors.

**D4, in his order:** plunger as a grapple and a swing, balloons as a platform, soda as a rocket across gaps, mic that breaks glass
and pushes people off edges, disco on slopes (and look again at how long it holds people), more things that can grow eyes,
throwing cars between floors, a bat that returns what is in the air, a pan that turns away what falls, a duck that takes out supports.

## What he asked the first demo to show

Each is a scene in `scripts/film/yard.ts`, with only the buttons decided. `tests/unit/demo.test.ts` plays them and checks that
what it is called is what happens. `tests/unit/sync.test.ts` plays them again on two screens, up to 170 ms from the server.

| Asked for | Scene |
| --- | --- |
| Walking up a ramp | `ramp` |
| On to a parked car, and from the car to something higher | `climb` |
| Walking underneath another player | `under` |
| Jumping from a rooftop, gliding to a landing point | `glide` |
| Belly flop from above | `flop` |
| Throwing between elevations, up and down | `toss` |
| Destroying a platform and falling with it | `collapse` |
| Synchronised between players | the tests above |
| Also | `lift`, `homer` (bat), `uppercut` (pan), `boom` (duck) |

`npm run film -- staged:climb --you=0` films one. **`npm run portable`** puts all of them and a playable yard with seven
computer players in one HTML file, with the real 3D view, to open on any machine with a graphics card. It also says how fast it ran.
To play it with friends: House rules, Street, **The Building Site**. The lobby moves there too.

## The Roost District

40 by 32 tiles, five and a half times The Corner and twice The Strip, on three floors (1.2 is one jump, 2.4 is upstairs, 4.8 is the roof). It
grows out of The Strip at the same coordinates, so the shops, the park and The Roost are where they were. `sim/chaos/district.ts` is the
floor plan, with a map in the comment at the top. `client/plan.ts` is what is painted on the ground and what stands behind it.

- **The plaza**: the old park and fountain, a stage, a dance floor. The whole pizza turns up in the middle of the floor, in full view.
- **The garage**: three floors round a hole with a car lift in it. Three ramps to the first floor, two more to the roof, cars on every level.
- **The Perch**: three big steps and an AFTER HOURS sign. Stairs, a bridge from the garage roof, a bridge from the kitchen roof across the road.
- **The container market** and **the building site**: rough, but climbable. The site's floor stands on four poles.

**Rules it keeps**, all tested: nowhere is a trap; everywhere upstairs can still be reached whichever ramp you take away; no arrival point is far
from another. **Being knocked off something high hurts** (14 a tile, 60 at most) and jumping off does not, so the best view is also the biggest risk.

| Computer players, two minutes | District, 8 | Strip, 8 | Corner, 8 |
| --- | --- | --- | --- |
| Knock-outs a round | 6 | 12 | 23 |
| Time until your first fight, typically | 3.5 s | 3.0 s | 2.3 s |
| Nobody within 8 tiles | 27% of the time | 19% | 7% |
| Off the ground floor | 19% | 3% | 2% |
| Server, a tick | 0.67 ms | 0.23 ms | 0.14 ms |

On foot from an arrival point, typically and at worst, at 5.4 tiles a second without dashing: The Roost 27 and 44 tiles, the dance floor 23 and 36, the
garage roof 33 and 40, the top of the Perch 29 and 46.

Nowhere wins more fights than it loses by much, so no camping spot has shown itself, but computer players hardly fight upstairs, so that proves little.
**Knock-outs are rare with this much room.** People may put that right by themselves. If not: fewer pizzas, or the van and the ring closer together.
`tsx scripts/crowd.ts district 8` prints all this. **Auto** picks it for six or more, The Strip for four or five.

Not there yet: a hotel, a pool, a canal, a concert, tunnels, railings that break, cars that roll, a glass canopy, a VIP balcony, and any proper art.

## Moving about

| | Asked for | Built |
| --- | --- | --- |
| Height of a jump | 1.3 to 1.5 tiles | 1.32 |
| Time in the air | about 0.7 s | 0.70 s |
| Distance at a run | 3.5 to 4 tiles | 3.96, or about 5 holding on to glide |
| Speed upwards | about 8 a second | 8 |
| Too late off an edge | about 100 ms | 4 ticks, 133 ms counting the one you leave on |
| Too early before landing | about 120 ms | 4 ticks, 133 ms |

- **Space jumps, and holding it glides**: a slower fall for up to 0.87 s, filled up again by landing, taken away by being hit.
  **Shift dashes.** In the air, a dash is a dive. On a controller A jumps and X dashes. Touch has a Jump button.
- Settings from before are moved over once (`rekey` in `client/keymap.ts`). Whatever somebody chose for themselves stays put.
- In Classic, Space still dashes. It has no upstairs.
- **Everybody jumps exactly the same.** How they feel about it is in `render3d/hops.ts`: Greg flaps once, the trench coat is a
  parachute, Windows 98 has wings that do not agree, Kevin is late.
- A jump lands on its feet. Only somebody who was *sent* bounces.
- Nobody can jump over the railing at the edge of the street. Being hit over it is another matter.
- **A belly flop is worth what it fell**: from 0.85 up, more damage and a wider splash with every tile, up to a limit, a ring on
  the ground first, and a rest afterwards.

## How hard things hit

He asked for everything to be over the top. Tiles along flat, empty ground:

| | Before, any health | Now, unhurt | Now, badly hurt |
| --- | --- | --- | --- |
| Baseball bat | 9 | 14 | 22 |
| Frying pan | 2, hardly off the ground | 4 along, **6 up** | 6 along, **9 up** |
| Karaoke mic | 5 | 7 | 13 |
| Rubber duck, close by | 7 | 11 | 17 |

**Up like a shot, down more slowly** (`FALL` in `movement.ts`). He asked for floatier, with a fast launch and a slower way back, and said
**the bat is perfect: do not change how far it sends people.** Coming down takes 18% less gravity off a jump and 35% less after a hit, and
the air holds you back more on the way down, so everybody still lands where they did.

The last column is new: **the more hurt you are, the farther you go**. The pan is swung from below now, and thrown objects, taxis and
bottles hit harder as well. The Corner is 18 tiles long, so people leave it: a third of knock-outs there are now over the edge (it was
one in ten), and one in eight on The Strip. *Since PR 8 the edge costs 110 of 300 health instead (COMBAT.md).* There are no guns in the game.

## How it works

**One list.** Terrain is ordinary entries in a map's `layout`, the same list that holds lamps and bins. An entry with a `size` is a box
with a `z` (its underside), and maybe a `slope`, a `path` or a leg it `stands` on. `footprint()` in `chaos/things.ts` turns it
into a `Solid`, and that one solid is what the server, your browser's prediction, computer players and both views all use. There is no second,
visual map to disagree with it.

| File | Does |
| --- | --- |
| `sim/ground.ts` | Every question about height: what is under these feet, over this head, in the way, between these two |
| `sim/movement.ts` | Jumping, gliding, falling, landing, stepping up (0.28), riding |
| `sim/chaos/things.ts` | `deck`, `ramp`, `lift`, `scaffold`, `post`, `plank`; `along()` says where a moving floor is at a tick |
| `sim/chaos/maps.ts` | The Yard |
| `sim/nav.ts` | How computer players find the stairs |
| `render3d/slabs.ts`, `terrain.ts` | The meshes, made from the same numbers. No Three.js in the first, so it can be tested |
| `render3d/landing.ts`, `client/landing.ts` | The ring where somebody is about to come down |
| `render/slabs.ts` | The same places in the flat view |

- **Lifts are never sent.** Where one is depends on the round clock and nothing else, so every screen knows already.
- **Floors stop things.** Swings, songs, explosions, throws and bumps ask `floorBetween`. Two owls can stand in the same spot on different floors.
- **Aiming up and down is done for you**, towards somebody you are pointing at who is on another floor.
- **A pale edge means you can stand on it.** Nothing else in the city has one.
- **Legs.** Break more than half the posts of a scaffold and it comes down with everything on it, in planks, and the blame goes to
  whoever broke the last one.
- **Money, deliveries, the ring and people coming back** only appear on floors.

### Floors that do something

Any slab can also have `spring` (you bounce; hold jump to go higher), `belt` (it carries you, and everything else on it), `gust` (air:
how high, how often, for how long; `every: 0` never stops), `slow` (wading) and `fill` (how deep the water on it is). All of it is worked out from the round's clock,
so your browser, the server and everybody else already agree (`sync.test.ts` checks a train and a belt over a bad connection). Machines
with a mind of their own, like the claw, live in `sim/chaos/gigs.ts` and a map says where they are in its `gigs`. A scene for each is in
`scripts/film/tricks.ts`: `npm run film -- staged:claw --you=1`.

### A map that is not on the corner

`away: true` on the map hides the shops, the neighbours and the bouncer, and everybody waits on The Corner until the round starts. What it has
instead is a `Plan` in `client/plan.ts`: paint on the ground, what stands behind, what the outside is made of, and what is past the edge (a city a
long way down, or water). Both views draw from it. Floor plans are written with `floor`, `block` and `ramp` from `sim/chaos/build.ts`; start from
`penthouse.ts` or `canal.ts`. Then: an id in `MAP_IDS`, an entry in `MAPS`, a turn in `TURNS`, sizes in `render/city.ts`, and two tricks nobody else has.

| Computer players, eight of them, two minutes | Penthouse | Canal | District | Strip |
| --- | --- | --- | --- | --- |
| Knock-outs a round | 9 | 10 | 7 | 14 |
| Time in the air | 45% | 40% | 28% | 28% |
| Nobody within 8 tiles | 13% | 15% | 22% | 18% |
| Server, a tick | 0.36 ms | 0.35 ms | 0.86 ms | 0.28 ms |

### Building with it

Everything is one line in a layout:

    slab('deck', 10.2, 5.05, 2.15, 1.5, 4.5, 0.25, { look: 'bridge' })      // x, y, underside, width, depth, thickness
    slab('ramp', 6.75, 1.5, 0, 4.5, 1.4, 0, { slope: { x: 0.533, y: 0 } })  // rises 0.533 for every tile east

`tall: true` on the map gives computer players a route map. `tests/unit/terrain.test.ts` walks every map for places that trap people.
Ramps are drawn rising along x. Floors want 1.2 of headroom.

## Measured

Computer players, 16 rounds each, PR 5 against this. They say what the rules allow, not what is fun.

| | The Corner, 8 | The Strip, 8 | The Yard, 8 |
| --- | --- | --- | --- |
| Knock-outs a round | 43 to 38 | 31 to 26 | 26 |
| Of those, over the edge | 5% to 28% | 2% to 13% | |
| Time in the air | 11% to 16% | 13% to 24% | 41% |
| Time stunned | 14%, the same | 14%, the same | |
| Server, a tick | 0.060 to 0.071 ms | 0.158 to 0.202 ms | 0.21 ms, once 50 |
| Sent to each player | 12.9 to 13.1 KB/s | 14.4 to 14.7 KB/s | |

A tick may take 33 ms. The 50 is the first route map, made once as a yard opens.

## Not done, not known

- **Nobody has seen any of it move in 3D**: no session has yet had the 3D library and a pair of eyes. GitHub type-checks it, plays a
  round of it, films every scene and opens the single file at desktop and phone size, with no errors. That is not the same as
  somebody looking. The flat view and the shapes have been looked at.
- Floors hide you a little more often than streets do (PERFORMANCE.md).
- **No person has jumped.** Every number for feel is the brief's, checked by a machine.
- Pablo has no companion to react by itself, so his tie does.
- No ledge grabbing, wall jumps or swinging. `ceiling`, `wallAt` and `footing` are what they would be built on.
- `npm run bots` does not know the way upstairs. The computer players a host adds do.
- The yard has The Corner's walls and shop fronts round it. It is a test site, not a map to keep.
- Pressing Shift five times quickly makes Windows ask about Sticky Keys. Dash can be moved in Settings.

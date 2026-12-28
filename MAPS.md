# Maps

Thirteen of them, all from before free-for-all became the main mode, and **Dead Letter**, a greybox (34 x 29, floors at 0, 0.9, 1.9, 5.5 and 7.6), which has its own pages: [DEAD_LETTER.md](DEAD_LETTER.md). It is left out of Auto, has no ring places, and has none of the art that this page says every map has. New maps follow [MAP_DESIGN_STANDARDS.md](MAP_DESIGN_STANDARDS.md).

Each of the thirteen is a floor plan (`src/shared/sim/chaos/<id>.ts`), art sculpted from that same plan
(`scripts/models/<id>.ts`, `npm run models -- <id>`), and a plain version for the flat view (`client/plan.ts`).
`npm test` checks every one: nothing overlaps, everywhere can be walked to, nowhere is a trap, nobody arrives in front
of something that is coming, rings land where people can get to them, and each has at least two tricks no other has.

The owner asked (26 December): unique layouts and shapes, different numbers of levels, rooms and walls that divide
things, and as many mechanics and odd ideas as possible. That is the standard for a new one.

| Map | Tiles | Shape | Floors (heights) | Rooms |
| --- | --- | --- | --- | --- |
| **The Corner** `corner` | 18 x 13 | One street | Ground, awnings | |
| **The Strip** `strip` | 30 x 20 | A street, a park and a car park | Ground, 2.4, a wheel up to 5.7 | A hedge maze |
| **The Scrapyard** `yard` | 36 x 28 | A lot, and the land next door | Eight, up to 4.9 | A maze of cars, a bus, a press |
| **The Roost District** `district` | 40 x 32 | Four blocks, one corner fallen away | 1.2, 2.4, 3.6, 4.8 | A garage, a market |
| **The Penthouse** `penthouse` | 36 x 28 | Two towers with a gap between | Deck, 2.6, 5.0 | The owner's bedroom, safe, freezer, laundry |
| **The Canal** `canal` | 36 x 30 | Three quays, water between | 1.2, 2.3, 3.4, 4.7 | A warehouse, a pub with a cellar |
| **Fool's Gold** `mine` | 36 x 28 | A ring round a hole | 1.2, 2.4, 4.8 | An office, a store, a cart tunnel |
| **The Understory** `forest` | 36 x 30 | Two banks of a bent river | 1.2, 2.6, 5.0, 7.6 | A temple, a hut |
| **Quiet Hours** `manor` | 34 x 28 | A house with two wings | Cellar, ground, 2.6, 4.9 | Eleven doors' worth |
| **The Building Site** `site` | 34 x 28 | A trench round a slab | 0, 2.4, 4.8, 7.2 | A show home made of plasterboard |
| **Gate 13** `airport` | 38 x 30 | A terminal, an apron, one airplane | 0.9, 1.6, 2.4, 5.6 | Check-in, security, a cabin, a tower |
| **High Noon** `desert` | 38 x 30 | A town, a canyon, a railway | 1, 2.4, 3.6, 4.8 | Saloon, bank, sheriff, motel, tomb |
| **All In** `casino` | 36 x 30 | A gaming floor with its corners cut off | 1.2, 2.4, 3.2, 4.4 | A theater, a vault, the high rollers |

## What only this one does

- **The Corner.** The arcade's **claw** picks people up. The **night train** blows through three gratings. Awnings bounce. Two
  **phone boxes** are the same phone box. A lever calls a taxi
- **The Strip.** The **golden duck** comes off the casino roof. The **slot machine** pays in coins, ducks or a fridge. A **big wheel** you ride
  round and jump off. A **car wash** that does not check you are a car. A footbridge over the traffic, a car parked upstairs
- **The Scrapyard.** **Biscuit**, a dog on a chain: loud noises wake him, and he goes exactly as far as the chain does. **Throw him anything and he is
  your dog** for 18 seconds, and what he bites is your doing. **The compactor** comes down every nine seconds: what is under it is flattened, and a weapon comes out
  **one tier better**, including the one in your hand. The belt brings it a frying pan or a bat every 27 seconds; get to it first. **The magnet** takes anything metal and whoever is holding it, and drops it in the compactor; you can always
  let go. An **ejector seat** puts you on the highest roof. A shredder, a wrecking ball, a bus with a horn
- **The Roost District.** The **bass** clears the dance floor. The **valet** throws cars. The dance floor is a **record** and goes round. The **disco ball** hangs on one
  string. A subway with three doors. A corner of rotten boards
- **The Penthouse.** An **infinity pool** with a wave machine and no far side. It conducts. Three diving boards. A **helicopter** nobody switched off. A glass bridge
  that breaks. A window cleaner's cradle. A bed that turns round, a freezer that is a skating rink, a safe
- **The Canal.** The **weir** and its pipe, the **bridge** that goes up for the **barge**, a **lock** with a lever that empties it over everybody, a crane, a carousel with a
  "faster" lever on the end of a pier, a bouncy castle, a cellar under the pub
- **Fool's Gold.** **Carts** that never stop. **Gas** that drifts to the nearest lamp. Gold seams, barrels, a ceiling that comes down, rotten boards, a plunger that sets off the charges
- **The Understory.** Bouncy **mushrooms**, **vines**, plants that eat people, a temple that **rolls a boulder** at whoever touches things, a gust that sneezes you into the river, a hollow tree
- **Quiet Hours.** Bookcases that fall like dominoes, **suits of armor** that swing, portraits you can climb through, a **midnight** when all the lights go, a piano that makes everybody
  dance, a chandelier, a kitchen trapdoor, and the first owner, who throws furniture
- **The Building Site.** **Plasterboard** you can run through or be knocked through. A digger that goes round with nobody in it, a cement mixer to stand on, wet cement, three
  **portable toilets** that are one toilet, a chute, dumper trucks
- **Gate 13.** Moving walkways, a **baggage carousel**, **random screening**, an airplane with an **emergency slide that ends in front of the engine**, a radar dish, a control tower
- **High Noon.** A **tumbleweed** the size of a car, dust storms, a mechanical **bull**, a **cannon** that takes passengers, quicksand, worms, a train that does not stop, a tomb
- **All In.** A **roulette wheel** to stand on, **dice** to run from, a **pinball machine** in which you are the ball, a magic cabinet, a trapeze, a vault, somebody being sawn in half

Every map also gets the five big events (GAME_DESIGN.md), weapons, food, rings and, where there is a road, taxis and the cash van.

## The parts they are made of

Everything is a property of a piece of the plan (`Placed` in `things.ts`) or an entry in the map's `gigs`. Nothing knows which map it is in.

| In the plan | Does |
| --- | --- |
| `pit` | No floor. Falling in is a fall like any other, and whoever pushed you gets the credit |
| `gives` | Not always there: `near` (doors), `stood` (rotten boards), `hit` (glass, plaster, hollow walls, bookcases with `topples`), `pull` (anything with a name) |
| `pulls` | Hitting this lever, or standing on this plate, sets off everything with that name |
| `opens` | What a gate does while it is open instead of vanishing: a wave, a faster turntable |
| `turns`, `slip`, `belt`, `slow`, `spring`, `gust` | A floor that goes round, is ice, carries, sticks, bounces, or blows up or sideways |
| `path` | Moves: there and back, round a `loop`, or up and over on a `wheel` |
| `leg` and `stands` | Falls down when half its legs are gone |

| In `gigs` | Does |
| --- | --- |
| `passages`, `rides` | Ways through that are on no plan. Vines, wires, a trapeze. Bots know them all |
| `spinners`, `bumpers` | Long things that go round. Round things that go ding |
| `boulder` | Rolls along these points when its name is pulled: a boulder, a disco ball, dice, a tumbleweed |
| `press`, `magnet`, `dog` | The Scrapyard's three (`scrap.ts`) |
| `charges`, `gas`, `midnight`, `recital`, `clock` | Bangs, bad air, the dark, dancing, and pulling a name by itself |
| `claw`, `ball`, `bass`, `valet`, `water`, `weir`, `barge`, `bridge`, `carts`, `cavein`, `flytrap`, `chandelier`, `poltergeist`, `wheel` | One or two maps each (`gigs.ts`) |

Computer players see levers, bells and hollow walls (`toys.ts`) and cannot leave them alone, so every machine gets used even when you are playing by yourself.

## Making another

1. Write the plan with the words in `build.ts`: `floor`, `block`, `ramp`, `pit`, `across` and `along` for walls with gaps in them.
2. Add it to `MAPS` and `TURNS` (`maps.ts`), `PLANS` (`client/plan.ts`), `BLOCKS` and `BOUNDS` (`client/render/city.ts`), `PLACES` (`render3d/library.ts`) and `LAMPS` (`street.ts`).
3. `npm test`. It says what cannot be walked to.
4. Sculpt it: copy `scripts/models/site.ts`. Floors, walls and things that move come from the plan by themselves; a new `look` needs one function in `floors3.ts` or `floors4.ts` and a colour in both `slabs.ts`. Under 260,000 triangles.
5. Five or six things to try, in `client/tips.ts`. They are shown before a round and while you wait to come back, best first.
6. A scene for each trick in `scripts/film/tricks.ts`, what should happen in `tests/unit/demo.test.ts`, a caption in `scripts/portable/page.ts`.

Limits that have bitten: a ledge needs to be about 1.4 wide for a bot to believe in it; steps up to 1.9 can be jumped (2.1 at a stretch, 3.0 with a flap); a corridor needs 1.3 between its walls; edges of holes go on quarters of a tile.

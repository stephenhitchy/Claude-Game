# Map quality

What each map is worth, what is wrong with it, and in what order to fix it. For [MAP_QUALITY_BRIEF.md](MAP_QUALITY_BRIEF.md). Written 26 December 2026.

**What this is based on.** Two to six pictures of each of the thirteen maps from behind a player, in different directions, by the real renderer in software, during rounds between computer players. Plus what computer players do on
them (`npm run crowd -- <map> 8`). **Nobody has walked round any of them with a friend.** "Best moment" is what the rules can do, not what people have been seen enjoying.

## Done so far

| | What | Checked by |
| --- | --- | --- |
| **Ceilings** | Quiet Hours, All In, Gate 13, High Noon's three buildings and Fool's Gold have a roof and walls up to it (`render3d/roof.ts`). One high hall each and not a lid on every room, because you can jump over the walls. One draw call. Not there for the overhead camera | Pictures of all five, a test |
| **The Scrapyard, first pass** | Below. He saw it: "those are big improvements the game is in a great state right now". **That is the standard** | Pictures, film, tests, rounds between computer players |
| **Quiet Hours, first pass** | Below | The same |

## The thirteen

| Map | What it has going for it | Best moment | Weakest thing | Next |
| --- | --- | --- | --- | --- |
| **The Corner** | The best looking. Neon on every side you usually face | The claw, and the night train under the grate | Turn round and it ends: a railing, a drop, and offices a long way off. Four platforms is all it has room for | Something across the drop: the other side of the street |
| **The Strip** | Long, clear, easy to find your way: everything is left or right of the road | Taxis, and the slot machine | Same empty side as The Corner. The park end is dark and flat | The other side of the street, once, for both |
| **The Scrapyard** | Now looks like what it is. The magnet, Biscuit, the compactor, and a tower that comes down | The tower across the gate | The lower right (bus, shredder) is still quiet: 82% of the time is spent on the ground, mostly in the middle | A second machine that changes something down there |
| **The Roost District** | Most to do of any map; the cinema and the square are landmarks | The speakers in the square | Signs, coins, feathers and crosses all shout at once. Stairs in every direction look alike | Take things away. Make the three neighborhoods three colors |
| **The Penthouse** | HOOTEL, the pool, the helipad | Being knocked off it: the longest fall in the game | Between those three it is purple tiles. Doesn't feel high until you fall | Cloud below, wind, a helicopter that leaves |
| **The Canal** | LOCK 8 and a proper street front. Holds together from every side | The lock filling | The near quay is a clutter of small decks, and items are close together there | Two of the small decks into one |
| **Fool's Gold** | Mood. Carts that do not stop | A cave-in with somebody else in it | Brown on brown. Walls of the same block | One seam of something that shines, all the way through |
| **The Understory** | Nothing else looks like it. Mushrooms you can cross on | The flytrap | The ruin is gray boxes inside a green map. The ground is bare close up | Moss and roots over the ruin |
| **Quiet Hours** | The staircase, with the clock over it, is the best single view in the game | The walls leaving at midnight | Still on the dark side. The corridor by the bedrooms is only a corridor | A cellar under it, and a dumbwaiter somebody can ride |
| **The Building Site** | The digger, the show home | The cement mixer | Looks like The Scrapyard's poor cousin, with the same offices behind it. Nothing to steer by | A tower crane you can see from everywhere |
| **Gate 13** | The airplane is a landmark and a place to fight in | The slide into the engine | Two maps that hardly meet: a busy terminal and an empty apron | Reasons to be on the apron |
| **High Noon** | SALOON, now with a roof; the canyon | The train, and the bull | Small rooms: the camera is mostly wall | Wider doors, fewer inside walls |
| **All In** | With curtains, rings of light and a ceiling it is the biggest change of all. Giant chips | Being the ball | The craps end is plain next to the rest | Leave it. It is good now |

**True of most of them**

- **Eight of the thirteen have the same offices on the horizon.** The Scrapyard shows what a horizon of its own does. Next cheapest thing that would help everywhere.
- **The two open sides are where a map stops.** Falling is now a big part of the game, so that is where people look.
- Backs are still plain: vending machines, signs, dumpsters.
- Bright green crosses are the loudest thing in every picture. That is what they are for, but on the small maps there may be one too many.

## The Scrapyard, first pass

| He asked for | |
| --- | --- |
| Irregular mountains of crushed vehicles, large silhouettes | Fourteen heaps round it, higher than the fence, with a claw crane, two chimneys and floodlights. The offices only show between them |
| Collapsible vehicle stacks | Every stack is cars now: buckled bonnets, bent chrome, wheels, a door hanging off, none of them quite straight. **The tall one by the gate comes down** |
| A transformation that changes the routes | A minute into the round, or as soon as it has been hit enough (four swings of a bat). 2.4 seconds of creaking and LOOK OUT, one second of falling, 120 damage to whoever is on the yellow arrows. After that **the gate is a wall you can climb and the fence has a hole in it**, for the rest of the round. Computer players replan |
| Bent fencing, oil stains, wet metal | Leaning sheets, 26 puddles, rust, tire marks |
| Suspended vehicles | Two, on the magnet's rail |
| **Not done** | An excavation pit, a second conveyor off the ground, steam and more sparks, a crane somebody can drive, anything new for Biscuit |

**Cost**: 331,000 triangles became 422,000 (the limit is 460,000), and 1.7 MB as sent became 2.5. No new draw calls to speak of: heaps and hanging cars are part of pieces that were there. **Not measured on a graphics card.** Working out where
computer players can walk happens once more when the tower lands, from an answer prepared before the round, so nobody waits for it.

**Honestly:** it looks a great deal better, and the tower is a real moment. It makes the middle of the map more interesting and does nothing for the corners. The old one is in the history: `git show 8cb43db:public/models/yard.glb`.

## Quiet Hours, first pass

| He asked for | |
| --- | --- |
| A dramatic entrance hall and a recognizable grand staircase | A red runner with brass rods, two golden owls on pillars at the foot of it, and **a clock two tiles across over the top**. It is a real one: the hands say how long until midnight |
| Distinct room identities | One thing in each that is taller than the walls. Library: books to the ceiling, ladders, green lamps. Dining room: laid for eight under a cartwheel of candles. Kitchen: a copper hood the size of the room. Bedrooms: posts at every corner of the beds. Bathroom: a copper boiler and its pipes. Greenhouse: a palm that has reached the roof |
| A midnight transformation where the house wakes | At the second midnight, 52 seconds in: **the walls round the front hall go down into the floor for good**, so that hall, ballroom and greenhouse are one room (the greenhouse door is left standing, shut), and two very large books come up in the library that get you to the landing |
| **Not done** | A cellar, a dumbwaiter you ride, an attic with weak boards, paintings that react |

**Cost**: 412,000 triangles (the limit is 460,000), 2 MB as sent. **Honestly:** the hall is now the best looking place in the game. The bedrooms side is better dressed and plays as it did.

## Standards

- Look at it from behind, from four directions, at eye height, before calling it finished. Then from overhead.
- Three layers, and you should be able to tell them apart with your eyes half shut: far away (dull), where you walk (clean edges), what you can use (moves, stripes, light).
- One thing on every map that can be seen from everywhere and tells you where you are. **And a horizon that belongs to it.**
- Nothing on a wall that is only a box from behind.
- **Anything that will hurt you says so on the ground first**, in yellow and black.
- If the shape of a map changes, it warns, it stays changed, and everybody can still get everywhere: a test asks.

## Order

1. The Penthouse, the third flagship.
2. The quiet corners of the first two: a second machine in The Scrapyard, a cellar under Quiet Hours.
3. Horizons for The Building Site, Gate 13 and The Penthouse, and the other side of the street for The Corner and The Strip.
4. The rest, from the last column above.

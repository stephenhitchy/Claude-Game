# Art direction

**Two pages in one.** The first half is the direction for **places**, set by the owner on 27 December 2026: mature, stylized, believable. It replaces "a lovingly built scale model" for every map from Dead Letter on, and older maps keep their look until he
says otherwise. The second half, from "The idea" down, still holds for **owls, menus, the display, signs of danger and wording**.

# Places

## What he said

The old look is "too childish, toy-like and generically colorful". **"The environment should take itself seriously."** An industrial forklift should look and sound like a powerful industrial forklift, and the comedy is when it launches an owl through an office window. The owls stay exactly as they are: eccentric owls in a believable place is the joke.

## What was wrong, from our own pictures

1. **One light everywhere.** All thirteen maps are the same violet dusk, so none has a time or a weather.
2. **Everything is outlined in white.** Every edge you can stand on has a pale line. It reads as a board game.
3. **Everything glows.** Neon, crosses, coins, rings and signs all shout, so nothing is loud.
4. **Everything is new.** No dirt, no wear, no water. One plastic for wood, steel and stone.
5. **Maps end.** An edge, a drop, and the same offices behind eight of them.

## The six rules

1. **Dark, dull, then bright, in that order.** Four fifths of any picture is steel, concrete and shadow, with little color in it. One fifth is a color that means something.
2. **Light says where you are.** Each room has its own lamp, its own warmth and its own darkness. You should know the room with the sound off and your eyes half shut.
3. **Owls are the most colorful thing in the picture.** Light from behind on their edges, and never a wall behind them as bright as they are. No white outlines on floors.
4. **Everything has been used.** Wear is where hands, wheels and boxes go: edges, corners, the bottom meter of a wall, the middle of a belt. Never all over.
5. **Real shapes, simplified.** Square and heavy, with a bevel and not a curve. Big things first. Detail at hand height and by doors, where people stop. Plain in the middle of a fight.
6. **It goes on.** Trusses, pipes and rooms you cannot reach. Beyond the yard a railway cutting, and the rest of the works with its lights on.

**Say no to**: rainbow color, soft plastic, round corners, floating platforms, clean surfaces, props for the sake of props, bloom on anything that is not a lamp, comic words over the scenery, jokes on more than one sign in ten.

## Dead Letter

2:37 AM, a thunderstorm. **Cold comes from outside and warm from work.** The machinery has been left on.

![The sorting hall](docs/dead-letter/study-hall.jpg)
![Over the Well](docs/dead-letter/study-well.jpg)
![The yard](docs/dead-letter/study-yard.jpg)
![Control](docs/dead-letter/study-control.jpg)

*Lighting studies, 27 December 2026. **Not the game and not a promise.** The recommended layout as plain boxes, with our real owls, from the real camera behind you, drawn by a separate program that takes minutes for each picture. They are here to agree on light, color and dirt. The boxes are not the art.*

Made by `scripts/study/light/shot.sh`. Later, the same program could work out the light to store with a real model.

### Color

| | Hex | For |
| --- | --- | --- |
| Midnight navy | `#121B29` | Outside, shadow. Shadows go to this and never to black |
| Industrial steel | `#465563` | Structure, walls above head height |
| Worn concrete | `#777871` | Floors. The largest area in any picture, so the dullest color |
| Safety yellow | `#E5A52D` | **Things that move or can drop you.** Nothing else |
| Emergency red | `#B93432` | Danger that is on now, dock lights, one trailer |
| Fluorescent white | `#DCE7E5` | Offices, screens, rim light on owls |
| Cold cyan | `#58B6CB` | The plant, wet edges, weapon lockers |
| Sodium orange | `#E4833D` | Over doors, the workshop |

These are his. The one change I would make: **yellow means movement**. If every railing is yellow, the sorter is not. So railings upstairs go to steel with a yellow top bar, which the studies do not show yet.

### Light, room by room

| Room | Main light | Second | Dark |
| --- | --- | --- | --- |
| Sorting hall | Warm high-bay lamps, 8 up | Storm through the skylights; lightning, rarely, for everybody at once | Under the galleries |
| The Well | One work lamp | The premium weapon's own color | Everything else in it |
| Hand sorting, lockers | Fluorescent, one failing | What comes through the doors | Between the frames |
| Customs | Cold and over-lit, no shadows | | None. That is what is wrong with it |
| Workshop | Sodium | A welding lamp left on | The pit |
| Plant | Cyan | Red lamp by the overflow | Most of it |
| Control | Fluorescent and screens | The hall, from below, on the ceiling | |
| Yard | Two cold masts | Orange over each door, in the puddles | Between trailers |

### Materials

![Materials](docs/dead-letter/board.jpg)

*Left to right: grating, pallet wood, cardboard, belt, blue and red container, hazard paint, painted machinery, painted steel, wall, concrete.*

| | Looks like | Worn by | Sounds and feels like, for ChatGPT |
| --- | --- | --- | --- |
| Concrete | Dull, joints every 4 tiles, wet near the doors | Tire tracks, cracks, painted lines scuffed through | Hard, dead |
| Painted steel | Half dull | Bare metal at the edges, rust under bolts | Rings |
| Machinery yellow | Half shiny | Chips to black primer | Thick, hollow |
| Corrugated container | Ribs, faded | Rust from the bottom up | Booms |
| Belt | Nearly black, seams | Gray down the middle | Soft, humming |
| Cardboard | Tape, a label | Crushed corners | Thud |
| Glass | Wired, dirty at the edges | Cracks at half | Two sounds: crack, break |
| Wet asphalt | Mirrors the lamps | Puddles where trucks turn | Splash |

### Telling a story without telling a joke

A board by the lockers: DAYS SINCE LAST ACCIDENT, and it goes to 0 when somebody is knocked out. One coffee, still warm. Coats on hooks. A jacket on the back of the chair in Control. A shelf in hand sorting with letters from forty years. A thank-you on the PA after something terrible, once a round. That is enough.

## References, and what was taken from each

| | Taken | Left |
| --- | --- | --- |
| Team Fortress 2 ([paper](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf)) | Dull world with small strong accents; light on the edges of people and not lines round them; shadows that go cool and not black; suggest repetition, do not model it | Painterly brushwork, its characters, its two team looks |
| Sifu ([its art director](https://www.gamedeveloper.com/design/from-inspiration-to-coherence-building-the-world-of-i-sifu-i-)) | One ruling color for a place | Its settings |
| The Finals ([its level team](https://www.thefinals.wiki/wiki/Meet_The_Makers%CB%90_Maps)) | Believable over exact; structure you can see holding things up, so that breaking it makes sense | Photorealism |
| Deep Rock Galactic | Simple shapes made rich by light | Caves |

## What it takes, honestly

The game has **no textures**, and light is six lamps worked out live plus shading painted on the corners of shapes. The studies need more than that: light worked out beforehand and stored with the model, small repeating surfaces for concrete, steel and rust, made by our own code, and reflections in wet floors. That is
new work, more to download, and a change to a decision (DECISIONS.md). **Phase D is where it is proven on one corner or it is not**, and until then nobody should expect a map to look like the pictures above.

---

# Owls, menus and the display

## The idea

*For places, this has been replaced by the first half of this page.*

A lovingly built scale model of one city block, at night, with somebody's
kitchen light on. Isometric, 3D, chunky, warm windows against blue dusk. Things
look like painted vinyl toys: soft edges, thick shapes, a little shine. Every
menu is a piece of paper from a night out: a **ticket** gets you in, a **guest
list** is the lobby, a **receipt** is the damage at the end.

The one loud thing is the neon corner sign: AFTER on one face, HOURS on the
other, with a working clock for the O and one failing tube.

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| Ink | `#131c38` | Outlines, text, dark buttons |
| Night | `#22336a` | Sky and page background |
| Ticket | `#ffd45c` | Title panel, room code |
| Paper | `#f4f6ff` | Guest list, dialogs |
| Rose | `#ff5d8f` | The main action, neon, losses |
| Lamp | `#ffc857` | Street light, gains, the leader |
| Mint | `#6ff2cf` | Ready and switched on |

Text on Rose, Ticket, Lamp and Mint is always Ink. White on Rose is too faint.
Colour never carries meaning alone: owls also have names, hats and markers.

## Type

**Anton** for signs, buttons, codes and numbers. **Fira Sans** 500 and 700 for
everything you read. Nothing below 13 px. Text boxes stay at 16 px or more, or
iPhones zoom in.

## Owls

A cast, not a colour chart. Each has its own body, walk, face and way to die, and
must be recognisable as a black shape (CHARACTER_BIBLE.md). Player colour goes on
one thing they wear, never the whole bird. Eyes are big, glossy and do most of
the acting; brows and lids do the rest. How they move, panic and die is in
ANIMATION.md.

## Light and glow

Moonlight from the upper left, one shadow direction, cool fill. Warm pools under
street lamps. Neon for places that matter. Ground is a step darker than the owls,
so the owls win. Only things that are really lights may glow.

## Who gets to be loud

1. You: pin, outline, ring, aim arrow. 2. Danger: blast rings, the lane, your pin turning
into an exclamation mark. 3. Other owls. 4. Objectives: the ring, the van. 5. Loot, then
weapons. 6. Things you can break. 7. Buildings. 8. Wreckage, which goes dark and dull once
it settles. 9. Smoke, dust and sparks, which get out of everybody's way. White edges belong
to you and red rings to danger. Nothing else may use them. Damage numbers only for hits you gave or took, added together. Comic
words only for hits that deserve one. If a new effect breaks this order, turn the
effect down.

## Hoot Loot

Gold tokens with the house owl on both sides are worth 1. The purple casino chip
is worth 3. They hover, turn, sparkle a little and fly to whoever took them. A
richer pickup stands on the pile it is worth.

Diamonds and golden feathers live only in a **VIP ring**: red carpet, gold edge, a
beam of light, and a band that fills in the colour of whoever is holding it. Red
dashes mean it is being argued about.

## The display

Things from a bar. Your face leans out of a **bottle cap** in your colour, next to
your health; it flinches when you are hit, worries when you are low and goes grey
when you are out. What you are holding sits on a **coaster**, with its uses left as
notches round the rim. Both live in the bottom corners, which the diamond-shaped
street leaves empty. Top left is what you have and your place, then everybody's
face in order; overtaking somebody slides past them. Under the clock is one line,
and only one, about what matters right now.

## The lobby screen

The street is the screen. The **door list** hangs on the left under the ticket with the
room code; your owl is in the corner it will have in the round, with what the keys do;
bottom right is tonight's **flyer** with one big button stapled to it. Rules live in a
drawer behind *House rules*. Nothing sits in the middle.

People talk in white bubbles, one at a time. Only the bouncer does, so far.

## Things that break

Props are drawn whole, dented and broken, and the broken version stays all
round. Damage is loud and specific: a bent lamp still sparks, a wrecked vending
machine still leaks cans. By the last ten seconds the street should look like
it needs a meeting.

## Motion

Motion answers something the player did or needs to notice. 120 ms for button
presses, 380 ms with a small overshoot for things that arrive. The camera
moves between screens; screens do not fade.

Reduced motion (our setting, or the system's) removes shake, flicker and
confetti, and makes camera moves instant.

## Sound

Synthesised in `audio.ts`. Short, dry, slightly toy-like. Pickups climb in
pitch with your score. The music is below.

Every kind of hit has its own sound, varied a few percent each time and
limited, so a pile-up does not turn into noise. **Effects** are things you can
see. **Crowd** is everyone watching: gasps, laughter, stings. For the biggest
moments the effects duck to near silence just before the news arrives. Silence
is the funniest sound we have; use it rarely.

### Music

One original tune, "Two Drink Minimum": eight bars of slow noir funk in D minor,
worked out in code when the first click unlocks the sound (`music/compose.ts`). It
is what The Roost is playing, so what you hear depends on where you are.

| Where | What |
| --- | --- |
| Title, lobby | Through a wall. Walk up to the door and you can nearly make out the tune |
| Countdown | Everybody breathes in |
| A round | The band, out in the street. The hooting joins after 17 seconds |
| A ring being held, a van to hit | Clockwork, cowbell, brass |
| Last call | Two semitones up and that much faster |
| Flattened | Muffled until you are back |
| The ending | Quiet outside. The door opens and it is all there, for the winner |

It never plays over a hidden tab, and has its own slider. `npm run film` includes it
(`--music=0` leaves it out).

## Wording

Plain, short, a little dry. Buttons say what happens ("Start round"). Errors
say what went wrong and what to do. The jokes live in awards, signs and the kill
feed, never in errors or instructions. HUMOR.md covers the jokes.

## Technique

3D: RENDERING_3D.md. Models: ASSET_PIPELINE.md. No image textures; everything is
painted onto the shapes themselves.

The flat view paints the block once and blits it, slicing long props into strips
so owls sort correctly in front and behind. It is the fallback and is finished.

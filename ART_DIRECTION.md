# Art direction

## The idea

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

# Art direction

## The idea

A lovingly built scale model of one city block, at night, with somebody's
kitchen light on. Isometric, chunky, warm windows against blue dusk. Every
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

About 1.35 units tall, drawn by `render/owl.ts` at any size from vectors. Ear
tufts carry the silhouette and big eyes carry the mood. They turn on the spot,
so hats and faces must make sense from every side. An owl that is not ready
has heavy eyelids. How they move, panic and die is in ANIMATION.md.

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
pitch with your score. There is no music yet: that is Phase 11.

Every kind of hit has its own sound, varied a few percent each time and
limited, so a pile-up does not turn into noise. **Effects** are things you can
see. **Crowd** is everyone watching: gasps, laughter, stings. For the biggest
moments the effects duck to near silence just before the news arrives. Silence
is the funniest sound we have; use it rarely.

## Wording

Plain, short, a little dry. Buttons say what happens ("Start round"). Errors
say what went wrong and what to do. The jokes live in awards, signs and the kill
feed, never in errors or instructions. HUMOR.md covers the jokes.

## Technique

The block is painted once onto an offscreen canvas and blitted. Long props are
sliced into strips so owls sort in front of and behind them correctly. Glows
are layered strokes and one shared sprite, never `shadowBlur`. If a phone
cannot keep up, resolution drops by itself. Detail can also be set by hand.

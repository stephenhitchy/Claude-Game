# Camera

**There are two now.** On 26 December 2026 he asked for it to be "3rd person where the camera follows your character from behind like Fortnite". That is the default. The one overhead, which he had approved
before that, is still there: Settings, Picture, Camera, Overhead. Everything from "Overhead" down is about that one.

## Behind you

| | | Where |
| --- | --- | --- |
| Place | 4.3 tiles back at Medium (3.1 to 8.2 on the slider or the wheel), over the head and half a tile to the right, 58 degrees top to bottom | `render3d/chase.ts` |
| You | About a third of the picture's height | `chase.test.ts` |
| Turning | Mouse (the first click takes hold of it, Esc lets go and opens the menu), right stick, or a thumb on the side that does not steer | `gaze.ts`, `input.ts`, `gamepad.ts`, `Hud.tsx` |
| Walking | Forward is the way you are looking | `stickToWorld` |
| Aiming | A cross in the middle. What you hit is worked out from what is under it, because you are not standing where the camera is | `aimAhead` in `stage3.ts` |
| Up and down | Only looking. The rules aim along the ground, and tip shots at somebody on another floor by themselves | |
| Walls | It comes in close at once rather than go through one, and out again slowly. Lamp posts and bins do not count. With no room at all it looks over your head and you go see-through, unless there is a ceiling; names and health stay the size they were | `opaque` in `ground.ts`, `solidness` in `chase.ts` |
| Hidden things | The see-through hole round you still works. **Names and health do not show through walls**, which they did from overhead, where there are none | `overlay.ts` `inSight` |
| Launches | It drops back by up to half and widens a little | |
| When | In a round, on your feet. The lobby, the kill cam, the highlights, the title and the TV are still from overhead | `settle` in `main.tsx` |

It changed what a map has to have. **Every model used to have the faces taken off that the one camera could not see**, a third of all of them. They are back (`facing` in `scripts/models/floors.ts`), so the files are about 1.7
times the size. There is a sky with a horizon in it (`sky.ts`, four draw calls), and flat things face wherever the camera is (`audience` in `fx.ts`). What still looks wrong from here is in [MAP_QUALITY.md](MAP_QUALITY.md).

`npm run film -- round --map=casino --you=0 --camera=behind` films it. `--yaw=` and `--pitch=` hold it still.

# Overhead

It is orthographic, looks down at **40 degrees**, and
never turns, so "up" on the keyboard always means the same thing.

| Preset | Tiles top to bottom | Average owl, share of screen height |
| --- | --- | --- |
| Close | 6.6 | 16% |
| **Medium** (default) | 7.8 | 14% |
| Wide | 9.8 | 11% |

The slider and the mouse wheel go from 5.8 to 14. The choice is saved. In Phase 1.95 every
preset moved about 17% closer (Medium was 9.4), as the owner asked. Somebody who had picked a
preset still has it; a distance picked by hand was left alone (`resettle` in `view.ts`).
For the old picture, set the slider to 9.4.

## How it follows (`Follow` in `render3d/view.ts`)

- **Dead zone** of 0.32 tiles: small shuffles do not move the picture.
- **Lead** of up to 14% of the picture's height the way you are running, and up to 13%
  toward the cursor. A share, not a distance, so a close camera still looks where you are going.
- **Smoothing** is a critically damped spring, solved exactly, so it takes the
  same path at 30, 60 and 144 frames a second.
- **Launched**: follows more loosely, rises a little and opens up by 7 to 20%, so you see
  yourself go and where you will land. A leash keeps you on screen however hard you were hit.
- **Dead**: holds the shot, then glides to the new body. It never cuts.
- **Edges**: stops early, and earlier on the near side, where there is only a wall. What shows
  past the kerb is the rest of the city, a long way down (`below.ts`).
- **Reduced motion**: nearly rigid, no lead-in, no shake.

`Lens` turns pixels into places and back. Aiming goes through it, so the mouse
is right at every size and zoom. Shake is added after aiming, never before.

## Upstairs

- It follows the **floor** you are on, not your feet: a jump does not move it. A Panic Flap does, a little, or the pin over your head would leave the top of the picture. Stairs and lifts do, smoothly.
- Being sent somewhere opens the picture up by as much as a third, and it stops following you down until you are nearly there.
- **Coming back far away is a cut.** You are never off your own screen, at any size (`tests/unit/landing.test.ts`). It used to
  glide there for up to 0.7 seconds.
- A white ring shows where you will come down, and a red one where somebody means to land on you.
- Floors between you and the camera open up round you, as buildings do. Your outline is drawn through everything.
- In the flat view, whoever is under a floor is drawn faintly on top of it.

## Finding yourself

You, threats, opponents, objectives, pickups, street, effects. That is the order
(IDENTITY.md), and these are the means:

| | What | Where |
| --- | --- | --- |
| Pin | Over your head, in your colour, always on top. Bigger in a crowd, says YOU when you arrive, and turns into a red **!** when something is about to happen to you | `overlay.ts` `pin`, `clarity.ts` `peril` |
| Outline | White, the same width at any zoom, drawn through owls, smoke and walls, round your hat and your frying pan | `actor.ts` `outline`, by stencil |
| Making room | Owls in front of you thin to a third where they cover you. Trees and trucks open further. Smoke parts round every owl, widest round you | `toy.ts` `crowd`, `cutaway`; `blaze.ts` `keep` |
| Blast rings | How far a lit duck or a burning car reaches, with a second ring closing in as the fuse runs down. Lit up if you are inside | `danger.ts` |
| Names | The people you are fighting first. One that would overlap another, or you, goes without | `clarity.ts` `labels`, `Shelf` |
| Health | Over others only for four seconds after you two traded blows, or when they are nearly finished and near | `Grudges` |
| Numbers | What was done to you, then the four biggest things you did. Scratches are left out while something big is up | `overlay.ts` |
| Heaps | Coins within a wing's reach of each other are drawn as one pile with its total. Each is still its own pickup in the rules | `clarity.ts` `Heaps` |

**Effects on screen** (Settings, Picture) has three levels in `LEVELS`: *Everything* is exactly
how explosions looked before; *Clear*, the default, keeps the first bang whole, ends its smoke
a third sooner and thins the bangs that follow it; *Fewest* is for anybody who finds it too much:
no flashes, short thin smoke, few loose bits. It is separate from Reduced motion.

## Other shots

- **Highlights** have a director instead of a follower: both people if they fit, otherwise the one it happened to, in the part of the
  screen the card leaves free. It cuts between clips and holds still when somebody is knocked out.

The title frames the street beside the panel. The lobby shows the pavement outside
The Roost and stays put while you are with everybody else; wander off and it comes
along (`strolled` in `free.ts`). Dressing your owl brings it close. Results close in on
the winner, then cut to the line-up at the door. TV and spectators get `wholeMap`, which shows the entire block.

## Off-screen trouble

A badge at the edge points at taxis coming your way, lit ducks nearby, falling furniture, the
ring, the van, and any heap worth eight or more. Danger takes its place first and badges never
overlap. It never points at another player. Damage from off screen shows as an arc on the
side it came from.

Tests: `tests/unit/camera.test.ts`, `clarity.test.ts` and `tests/e2e/deep.spec.ts`.

# Camera

Everyone has their own. It is orthographic, looks down at **40 degrees**, and
never turns, so "up" on the keyboard always means the same thing.

| Preset | Tiles top to bottom | Average owl, share of screen height |
| --- | --- | --- |
| Close | 7.8 | 14% |
| **Medium** (default) | 9.4 | 11% |
| Wide | 12 | 9% |

The slider and the mouse wheel go from 6.8 to 14. The choice is saved. Medium is
about twice as close as the whole-map view.

**The brief also asked to see 25-40% of the arena.** That cannot happen together
with the owl size on this map: 18 by 13 tiles is small enough that a comfortable
camera sees more than half of it. Owl size won. The bigger maps in GAME_DESIGN.md
bring the share down without touching the camera.

## How it follows (`Follow` in `render3d/view.ts`)

- **Dead zone** of 0.32 tiles: small shuffles do not move the picture.
- **Lead** of up to 0.8 tiles the way you are running, and up to 0.75 toward
  the cursor.
- **Smoothing** is a critically damped spring, solved exactly, so it takes the
  same path at 30, 60 and 144 frames a second.
- **Launched**: follows more loosely and rises a little, so you see yourself go.
- **Dead**: holds the shot, then glides to the new body. It never cuts.
- **Edges**: stops early, so the void is never most of the picture.
- **Reduced motion**: nearly rigid, no lead-in, no shake.

`Lens` turns pixels into places and back. Aiming goes through it, so the mouse
is right at every size and zoom. Shake is added after aiming, never before.

## Other shots

The title frames the street beside the panel. The lobby shows the pavement outside
The Roost and stays put while you are with everybody else; wander off and it comes
along (`strolled` in `free.ts`). Dressing your owl brings it close. Results close in on
the winner, then cut to the line-up at the door. TV and spectators get `wholeMap`, which shows the entire block.

## Off-screen trouble

A badge at the edge points at taxis coming your way, lit ducks nearby and
falling furniture. It never points at another player. Damage from off screen
shows as an arc on the side it came from.

Tests: `tests/unit/camera.test.ts` and `tests/e2e/deep.spec.ts`.

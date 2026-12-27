# 3D rendering

Three.js r188, `WebGLRenderer`, WebGL 2. Plain Three.js inside the same
imperative loop the flat view uses; React only draws the panels on top. The
code is `src/client/render3d`, and nothing outside it imports Three.js.

It is a second renderer, not a second game. The server, simulation, protocol,
prediction and interpolation are the ones from Phase 1.5. Both renderers
implement `StageLike` (`src/client/stageTypes.ts`): they get the same
`WorldView` and events, and answer the same two questions, "where is the mouse
pointing?" and "which way is up?".

| File | Job |
| --- | --- |
| `stage3.ts` | The loop. Scenes, camera, owls, reactions to events |
| `view.ts` | Camera arithmetic. No Three.js, so it is tested in Node. See CAMERA.md |
| `library.ts` | Loads the GLB files once |
| `actor.ts` | One owl: facing, stride, face, weapon arm, recoil |
| `rig.ts` | Bones, springs, and the handover to a ragdoll |
| `personas.ts`, `cast/` | What makes Greg move like Greg. `cast/` has one file per newer character |
| `stunts.ts`, `limp.ts` | Slips, flights, landings, swings, and limbs with weight. See ANIMATION.md |
| `demise.ts`, `farewells.ts` | Deaths. See ANIMATION.md |
| `knockouts.ts`, `tumble.ts` | Deaths by the serious weapons: a thrown body. See WEAPON_FEEL.md |
| `street.ts` | Props, loot, hazards, lamps, taxi warnings |
| `fx.ts` | Pooled particles, stars, rings, cracks, scorch marks, explosions, one flash light |
| `blaze.ts` | Fire that turns into smoke, and dust: one instanced draw call, own shader |
| `mood.ts` | Wet neon on the ground, lamp cones, moths, string lights, televisions, steam, and the final colour grade |
| `clarity.ts` | Who gets to be seen when there is no room for everybody. No drawing, so it is tested |
| `overlay.ts` | Your pin, names, health, damage numbers and warnings, on a flat canvas |
| `danger.ts` | Blast rings round anything with a lit fuse |
| `below.ts` | The city past the kerb: one painted sheet |
| `vip.ts` | The capture ring |
| `extras.ts` | What has been done to the street: delivery beams, balloons, googly eyes, ropes, dance floors, manholes. Fed by `client/signals.ts`, which both views share |
| `neighbours.ts` | People in the windows: they duck, stare, and mark good knock-outs out of ten. `panes.ts` says which windows, written by `npm run models` |
| `outline.ts` | A character's shape as a line, for chalk and for stars |
| `lean.ts` | Cheaper copies of models, made in the browser |
| `toy.ts` | The one material everything is made of |
| `light.ts` | Moon, sky glow, generated reflections |
| `portrait.ts` | Character pictures for menus |

## Coordinates

The simulation is a flat map (x, y) with height z. The scene is (x, z, y), so
up is up. A heading of 0 points along +x; `facing(a)` turns it into a rotation.
Models face +Z, and their left is +X.

## Floors

`slabs.ts` makes decks, ramps, stairs and lifts from the same numbers the rules use, with plain arrays and no Three.js, so a test can look
straight down on each and find the floor where feet would be. `terrain.ts` hands them to the graphics card, once each. A thing's
`ground` is the floor beneath it, and shadows, rings, puddles and beams are drawn there and not at zero. The cut-away hole round
you leaves the floor you stand on alone (`uHoleFloor` in `toy.ts`).

## Playing things back

A source can hand a stage a `take` (a new number means a cut: forget everything), a `pace` (how fast time passes in the picture) and a `film`
(who to look at). Effects, skeletons and debris all slow down together because they share one clock. The flat view does the same.

## One material

`toyMaterial()` extends `MeshStandardMaterial`. Colour, roughness, metal, glow
and "this part takes the player's colour" are painted on the vertices, so there
are no textures and an owl is one draw call. It adds a moonlit rim, a hit
flash, soot, dithered fading, and the cutaway.

## Seeing yourself

1. Your owl has a pin, a ring, an aim arrow and a white outline that shows through everything.
2. Tall props open a dithered hole around you when you walk behind them.
3. Whatever still covers you shows your shape through it, in your colour. This
   uses the stencil buffer and only ever applies to your own owl.

## Light

The **moon** is the only light that casts shadows. Its shadow map follows the
camera in whole-texel steps so edges do not crawl. Four street lamps are small
unshadowed point lights with painted pools under them, and go out when broken.
Neon, windows and tokens are emissive. Contact shading is baked into the
models. Buildings cast from invisible boxes.

Glow is `UnrealBloomPass` at strength 0.2 with a threshold above white, so only
tubes, lamps and sparks bloom. Do not raise it to make something exciting.

## Explosions

One white frame, a star, a fireball, a stem and cap, a ring of dust along the
ground, comets, debris, a cracked road. The smoke is solid but shrinks and frays
from the outside in, and is gone in about a second: **big is good, hiding the
players is not.** Several stars or headlines at once get smaller each time.

The last pass (`GRADE` in `mood.ts`) adds contrast, darker corners, a brief flash
and a slight colour split on heavy hits. Reduced motion turns the last two off.

## Lean copies

`lean()` merges nearby vertices of a model and keeps its points and paint, so a
copy costs nothing to download. Owls and loot throw shadows from lean copies,
loot is always lean, and owls switch to one when the camera is far out or the
machine is struggling. `leanShadows()` swaps the shapes for exactly as long as
the shadow pass takes: the renderer has already listed what it will draw.

## Wreckage

Broken things keep their colour for a moment, then drain over about two seconds
(`uDrain`). Anything that can still hurt you stays bright.

## Budgets

Particles live in fixed pools and thin out when the street is busy. Six deaths
can play at once. `tests/unit/render3d.test.ts` limits triangles and draw calls.
Numbers are in PERFORMANCE.md.

## Settings and fallbacks

Settings, Picture: renderer, camera distance, detail, shadows, neon glow,
shake, reduced motion. If frames stay slow for a couple of seconds the stage
gives up resolution first, then glow, then shadow detail.

The flat view takes over by itself when WebGL 2 is missing or the graphics card
drops out mid-round; the round carries on. `?renderer=2d` forces it for one
visit. The flat view gets fixes, not features: it draws one kind of owl.

## Traps we already fell into

- r188 lets ambient and hemisphere light add highlights. Tune by eye.
- `THREE.Clock` is deprecated. The stage keeps its own time.
- Compile shaders with the render target you will use, or they compile twice.
- Rotating a left-hand brow by a positive z makes it angry. Negative is sad.
- Holes in small round smoke look like skulls. Shrink it instead.
- Noise shifted by the same amount on every axis is a mirror image about the diagonal, and the
  camera looks along the diagonal. Every cloud had a face. Shift each axis differently.
- Stencil bit 1 is any owl's body; bit 2 is everywhere *you* are, seen or hidden. The outline is
  drawn where bit 2 is not.
- Dark characters vanish into this street. `lit` on a persona adds moonlight.
- Headless Firefox has no WebGL at all. That is the test machine, not the user.

## Next

ROADMAP.md. Deliberately not here: React Three Fiber, Drei,
a physics engine, screen-space effects, texture atlases.

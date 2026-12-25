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
| `personas.ts` | What makes Greg move like Greg |
| `demise.ts` | Deaths. See ANIMATION.md |
| `street.ts` | Props, loot, hazards, lamps, taxi warnings |
| `fx.ts` | Pooled particles, rings, scorch marks, one flash light |
| `overlay.ts` | Names, health, damage numbers and warnings, on a flat canvas |
| `toy.ts` | The one material everything is made of |
| `light.ts` | Moon, sky glow, generated reflections |
| `portrait.ts` | Character pictures for menus |

## Coordinates

The simulation is a flat map (x, y) with height z. The scene is (x, z, y), so
up is up. A heading of 0 points along +x; `facing(a)` turns it into a rotation.
Models face +Z, and their left is +X.

## One material

`toyMaterial()` extends `MeshStandardMaterial`. Colour, roughness, metal, glow
and "this part takes the player's colour" are painted on the vertices, so there
are no textures and an owl is one draw call. It adds a moonlit rim, a hit
flash, soot, dithered fading, and the cutaway.

## Seeing yourself

1. Your owl has a ring, an aim arrow and a thin bright outline.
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
- Headless Firefox has no WebGL at all. That is the test machine, not the user.

## Next

Phase 1.7 and 1.8 in ROADMAP.md. Deliberately not here: React Three Fiber, Drei,
a physics engine, screen-space effects, texture atlases.

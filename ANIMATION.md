# Animation

Two rules: **players must be able to read it at 35 pixels**, and **it must
never lie about the simulation**. Exaggerate the drawing, not the position.

## Two halves

The **brain** (`render/animator.ts`) decides what an owl is doing, how it feels and
where it looks. Both renderers use it. The **body** differs: `render/owl.ts` draws
it flat, `render3d/actor.ts` and `personas.ts` give it bones.

## Living owls: `render/animator.ts`

One `Animator` per owl picks a state from what it can see, then pulls springs
toward a pose. Nothing is keyframed, so states blend and interrupt freely.

- **States**: idle, walking, running, sprinting, holding, panicking, doomed,
  taunting, celebrating, recovering, dashing, pressing, throwing, attacking,
  hurtLight, hurtHeavy, stunned, flattened, launched, respawning.
- **Springs**: squash, lean, hat lift, hat tilt, ears. Kick a spring when
  something happens and the follow-through comes free.
- **Attention**: owls look at whatever is most alarming nearby. Eyes widen in
  proportion. `doomed` is the half second when an owl works out that the taxi
  is for them.
- **Wear**: feathers ruffle, soot builds up and beaks droop as health falls.
- **Idles**: random, and more bored the longer nothing happens.

## Bodies: `render3d`

Each character is a `Persona`: tuning numbers plus a `pose()` that leans on bones.
Poses add up, so a character can walk, argue and flinch at once. `Rig.settle`
blends toward the total each frame.

- **Stride follows distance**, so feet never skate.
- **Springs** (`dangles`) carry ties, scarves, coat tails, tufts and hats. Speeding
  up or being hit throws them.
- **In the air**, limbs go loose in proportion to `rig.loose` and the body tumbles
  away from whatever did it.
- **Faces** are `FACES` in `actor.ts`: lids, lower lids, brows, beak, pupils.
- **Weapons**: the weapon goes where the swing says, then the wing reaches for it.
- **Business**: `acts` are idle bits a character does when nothing is chasing it.

### Ragdolls, prepared but not built

Every bone in a model has a `mass` and a `swing` limit. `rig.release()` stops the
animation and returns the bones with parents, masses and limits;
`rig.reclaim()` takes them back and blends out of wherever they ended up. A
physics body can live between those two calls. A unit test holds the handover in
place. It must stay cosmetic: never send a ragdoll's position to the server, and
never wait for one.

## Dying: `render/deaths.ts` and `render3d/demise.ts`

Each death is a **film**: a drawing function of time, 1.5 to 4.5 seconds long.
It belongs to the spot where the owl died and keeps playing after the owl is
back, so a joke can finish without anybody waiting for it.

The server picks one (`sim/chaos/deaths.ts`) from how the owl died, so every
screen shows the same ending. Odds: common 70, uncommon 20, rare 8, legendary
1.9, mythical 0.1, all adjustable. Chaos presets raise the rarer ones.

To add one:

1. Add an id, rarity and `fits` in `sim/chaos/deaths.ts`.
2. Perform it in `FILMS3` (3D). Three beats work best: the hit, a pause where
   everyone understands, then the topper. Draw it in `FILMS` too, or the flat view
   shows a stand-in.
3. Run the tests. They play every film in every hat and fail on a missing one.

15 of the 18 have a 3D performance; `chalk`, `constellation` and `lens` for
bystanders borrow one until 1.7. Three more belong to one character each:
Mochi compresses, Greg was expecting this, Two Guys separate. They replace a
generic ending two times out of three.

Rules: no blood, no gore, one gag each, readable among seven other owls. Rare
ones are found, not advertised: no menu or changelog may list them.

**Next candidates**: a tiny ambulance that takes the wrong owl, a coin counting
down from ten, a stage curtain, sweeping up one's own feathers, being returned
to sender.

## Hits

`effects.ts` draws bursts, words, numbers, feathers, rings, scorch marks and
debris from fixed-size pools. Every `DamageKind` has its own shape, colours and
words, so you can tell a pan from a taxi without the sound on.

Impact freezes and shake happen **on one screen only**. The server never waits.

## Settings that must keep working

- **Reduced motion**: no shake, tumbling, flicker, lens gags or confetti.
- **Camera shake**: 0 to 100%.
- **Detail**: low, medium, high. Scales particles and resolution.

## Looking at your work

`npm run film -- walk`, `attack:bat`, `damage` and `deaths:regret,cliff,soul` film
one thing at a time. `round --seed=7 --you=2` films a match as one player sees it.
`npm run sheet -- faces` shows every expression.

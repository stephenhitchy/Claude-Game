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

## Exaggeration

This is the house style: **every reaction is bigger than the thing that caused
it, and belongs to one character only.** Nobody shares a slip.

| Piece | File | What it does |
| --- | --- | --- |
| Stunts | `stunts.ts`, `cast/*.ts` | How each character slips, flies, lands, reels, swings and runs |
| Limp limbs | `limp.ts` | Wings and legs with weight, that stretch, trail behind and hit the street |
| Freeze and catch-up | `actor.ts` | On a hard hit the victim holds for a few frames where they were struck, then catches up |
| Rubber | `actor.ts` | Bodies stretch along the way they are going and squash where they stop |
| Cues | `stage3.ts` `read()` | A stunt asks for a slam, stars, papers or a poof; the stage draws it and plays the thud |

A `Stunt` is a `length` and a `play()` that fills in a `Body` (lift, pitch, roll,
spin, tall, wide...) and leans on bones. Rules:

- The body may do anything **around** the spot where the simulation says the owl
  is. The ring, shadow and hitbox stay put.
- Control comes back when the rules say so. A stunt still running when its owner
  moves is cut short.
- Freezes and catch-up are drawn on one screen and last at most 0.13 seconds.
- Reduced motion keeps the poses and drops the leaping, shaking and landing.

| | Slips | Lands | Gets walloped |
| --- | --- | --- | --- |
| Mochi | Spinning top, then a bouncing ball | Splat, bounce | Rolls with it |
| Greg | Cartwheels, looks bored at the top | On his back, paperwork follows | Folds |
| Two Guys | Lou goes, Ray hangs in the air | In two parts | Bend in the middle |
| Big Tony | Leaves the ground slowly, belly lands second | Belly flop, rocks on it | Ripples |
| Vex | Two perfect turns, holds the pose, then falls | On one knee. The knee gives | Head only. Remembers you |
| Kevin | Legs go. Notices a third of a second later | Head first, stays planted, legs still running | Hit now, hurts later |
| Windows 98 | Stops responding in mid-air, then catches up at once | Halfway through the floor, then ejected | Comes apart at the seams |
| Pablo | Pigeon goes up, suit goes round, head ends up backwards | Suit comes down on him like a tent | Big head spins, small one panics |

## Leaving the ground

`render3d/hops.ts` has a jump and a glide for each of the eight, and one belly flop. `willing` in `actor.ts` is the difference between
somebody who jumped and somebody who was hit: the first lands on their feet, the second tumbles and bounces. The rules know only
`hop`, `wings` and `flopping`, so nobody jumps higher for looking keener. The pan is swung upwards and followed through, and
whoever a bat catches properly spins like a ball.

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
- **Few frames**: a persona with `frames` (Windows 98: 12) holds each pose. Where
  he *is* still moves smoothly, so he is no harder to hit.
- **Business**: `acts` are idle bits a character does when nothing is chasing it.

### Ragdolls, prepared but not built

Every bone in a model has a `mass` and a `swing` limit. `rig.release()` stops the
animation and returns the bones with parents, masses and limits;
`rig.reclaim()` takes them back and blends out of wherever they ended up. A
physics body can live between those two calls. A unit test holds the handover in
place. It must stay cosmetic: never send a ragdoll's position to the server, and
never wait for one.

## Dying: `render/deaths.ts` and `render3d/demise.ts`

Twelve serious weapons throw a simulated body instead of playing one of these (`knockouts.ts`, WEAPON_FEEL.md). Everything below is for everything else.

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

All 18 have a 3D performance. `lens` has two: the victim hits the camera, and
everybody else sees a window nobody had noticed (`pane`). Eight more belong to one character each (`demise.ts`,
`farewells.ts`; CHARACTER_BIBLE.md says what happens). They replace a generic
ending two times out of three.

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

`npm run film -- walk`, `slip`, `launch`, `boom`, `attack:bat`, `damage` and
`deaths:regret,cliff,soul` film one thing at a time. Choose who with `@`:
`slip@tony,vex,kevin`. `round --seed=7 --you=2` films a match as one player sees it.
`npm run sheet -- faces` shows every expression.

## The bag

What you are worth hangs on your back from 3 Hoot Loot up (`render3d/swag.ts`). Its size is
the square root of your score, so the first few coins show and the fiftieth does not need
its own postcode. It is a pendulum: it trails when you run, overtakes you when you stop,
flails when you are thrown, pops when it fills and sags when you are robbed. It has an
owl's face on it, facing whoever is chasing you. Cosmetic, like everything here.
`npm run film -- rich` shows it from empty to unbearable.

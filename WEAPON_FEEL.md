# Weapon feel

The owner's brief of 27 December 2026, in one line: **the weapons should feel powerful, and the consequences should be hilarious.** His test: would somebody spend five minutes in an empty street just firing these?

This page is the state of that work. It is kept up to date as it goes, because it takes more than one session.

## Try it

    npm run portable -- --range        one file: every weapon, targets, slow motion, numbers. Works on a phone and on a PC
    npm run sheet -- --item=maul --from=70 --who=vex,tony      every pose of one weapon, in seven seconds
    npm run film -- staged:maul --you=0 --camera=behind --star=vex --yaw=0      a film. Start at 0: `--from=` starts with the weapon still being drawn
    npx tsx --test tests/unit/feel.test.ts

## What was wrong

1. Arms had elbows and nobody bent them. Every wing was pointed at the weapon like a stick, and the weapon hung off the middle of the owl.
2. One recoil number and one pose for every gun.
3. The maul came down *after* the hit had landed.
4. Nothing on a weapon moved.
5. The camera had one spring for everything. Whoever fired flashed white as if they had been hit.
6. Guns were in front of the owl, where nobody behind it could see them.

## How it works now

| File (`src/client/render3d`) | What it does |
| --- | --- |
| `feel.ts` | **Start here.** One row of numbers for each item: weight, kick, body, camera, bracing, pause, light, flash, smoke, air. No rules in it |
| `holds.ts` | Where each weapon is held: waiting, running and using, and how they stand. Worked out from each owl's own shoulders and arms |
| `handling.ts` | Puts the two together: stance under the persona's own walk, kicks straight into the bones, hands last. Also the maul's swing, and the works (cylinder, hammer, trigger, bolt, rails) |
| `arms.ts` | Two joints, an elbow direction, and arms that stretch a little before they give up |
| `parts.ts` | Finds the moving pieces inside the models we already download. Costs nothing extra |
| `spring.ts` | One spring, used for everything that comes back |
| `recoil.ts` | The camera: kick, shake, pull-back while something is being held back. Never moves the aim |
| `warp.ts` + `GRADE` in `mood.ts` | Three rings of bent air and one line of heat, in the pass that was already there |
| `flares.ts` | Three real lights, always three, and the brightest event gets them |
| `scars.ts` | Up to 190 burns, cracks, chips and furrows, in one draw call. They stay until the round ends |
| `muzzle.ts`, `sunbeam.ts`, `storm.ts`, `doom.ts` | The flash and smoke; the Sunlance; the Thunder Maul; Zero Hour |

**Rules of the house**

- All of it is for show. The server is not told, and a pause in the picture is not a pause in the game (there is a test).
- A new weapon gets a row in `feel.ts` and one in `holds.ts` before it gets any effects of its own.
- Comic words wait half a second after something heavy lands (`overlay.hold`).
- Settings, Camera shake, *Fewer flashes* (new) and Reduced motion each turn their own part of it down.

## Where each phase is

| | State |
| --- | --- |
| 1. Animation | **Done for 8**: Magnum, Longwatch, Aurum, Sunlance, Bow, Graviton, Piston, Maul. Two hands, elbows, weight, bracing, drawing, recoil and recovery. The older items got elbows and nothing else yet. No idle tricks (spinning a revolver, leaning on a hammer), and putting one away is not animated |
| 2. Feedback system | **Done.** Every item has a row. Only the first four have been tuned by looking at them |
| 3. Camera | **Mostly.** Shoulder offset by owl and weapon, clear crosshair, directional kick, widening, pull-back, distance-based blasts, pauses, settings. Seeing through scenery is what it was |
| 4. Weapons | **First four at the new standard.** Longwatch and Aurum have new handling, flash, smoke and casings. Bow has a real draw. Graviton, Comet, Hornet Nest, Aegis, Nightjar and Piston still have last week's effects |
| 5. Street | **Started.** Lasting burns, cracks and furrows; everything loose rattles; signs and lamps lose power. Not started: bench and sign damage, car alarms, suspension, a different reaction for each material |
| 6. Bodies | **Not started**, apart from kills holding for a moment. Ragdolls are what they were |
| 7. Sound | ChatGPT's. New here: the street and the band go quiet before Zero Hour, half a second of silence, and a few seconds of being deafened. Nothing of ChatGPT's was replaced |
| 8. Readability | **Started.** The clear crosshair, and nobody flashes white for firing. Damage numbers, outlines and the order of what matters are not redone |
| 9. Performance | Counted with 2, 4, 8 and 12 owls ([PROGRESS.md](PROGRESS.md)). Never timed on a real machine |
| 10. Tools | The range, the pose sheet, the tests, this page |

## Next, in order

1. Graviton, Comet, Hornet Nest, Aegis, Nightjar and Piston to the same standard as the first four. Then the older sixteen.
2. Phase 6, because it is where the jokes are: a different way of flying for a bullet, a hammer and a bomb, and hits on one limb.
3. Phase 5 by material: glass, metal, wood, leaves.
4. Phase 8: one number per person, bigger for a critical, and coins that dim during a fight.
5. Idle tricks, and putting things away.

## Performance

There is no graphics card where this was made, so **frame rates here mean nothing** and nobody has measured 1440p at 60. What can be counted is in the table in PROGRESS.md. The budget that was kept to: two more real lights than before (a cost on every pixel, and the first thing to take out if a real machine struggles), 34 burn meshes and 12 crack meshes replaced by one, and no new passes.

A room still holds **eight**. The brief says twelve. The range draws twelve, but raising the limit changes the lobby, the maps and the server, and that is the owner's decision.

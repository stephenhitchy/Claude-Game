# Weapon feel

The owner's brief of 27 December 2026, in one line: **the weapons should feel powerful, and the consequences should be hilarious.** His test: would somebody spend five minutes in an empty street just firing these?

This page is the state of that work. **This milestone is finished and the work is paused:** see *Next*.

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
| `well.ts`, `fuse.ts`, `swarm.ts`, `ward.ts`, `nightjar.ts` | The Graviton Caster's hole in the air; the Comet Charge; thirty hornets that each fly themselves; the Aegis shield; the gunship |
| `knockouts.ts`, `tumble.ts` | How somebody goes, by what did it |
| `../cues.ts` | Moments only the picture knows about, for sounds |

**Rules of the house**

- All of it is for show. The server is not told, and a pause in the picture is not a pause in the game (there is a test).
- A new weapon gets a row in `feel.ts` and one in `holds.ts` before it gets any effects of its own.
- Comic words wait half a second after something heavy lands (`overlay.hold`).
- Settings, Camera shake, *Fewer flashes* (new) and Reduced motion each turn their own part of it down.

## How each one knocks people out

`knockouts.ts` has a row for each of the twelve serious weapons that can finish somebody, and `tumble.ts` is the body: a stiff one, with a weight, a spin and three round places to land on. It is thrown once and then left alone, so it hits walls, slides, sits down or ends up on its head by itself. The server still says who and where. None of this delays a respawn, and it never touches anybody who is alive.

| Weapon | What happens |
| --- | --- |
| Midnight Magnum | Spins round like a top and drops |
| Longwatch | Folds in the middle, goes a very long way backwards, slides |
| Aurum | Kept on their feet by the bullets, then crumples |
| Sunlance | A charcoal owl. One blink. Ash. The eyes were never the flammable part |
| Moonstring Bow | Looks down, looks up, falls over. The arrow goes on humming |
| Thunder Maul | Straight up, five half turns, and planted head first. The legs carry on for a second |
| Graviton Caster | Floats, has a moment to think about it, and is dropped very hard |
| Comet Charge | Cartwheels away on fire |
| Hornet Nest | Swells up, one sting at a time, and bounces |
| Nightjar | Popcorn: it will not let them come down |
| Piston Fist | Flat out and spinning, like something thrown for a dog |
| Zero Hour | As far as the first wall, or the second |

The first half second belongs to the weapon and nothing in it is a joke. What they do once they have stopped (a leg goes up, one eye opens to see whether anybody is looking) is small and only sometimes. The older items keep their own endings, which were always comic, and the bat is as it was.

    npm run sheet -- --ko=maul,comet --who=vex,mochi      every knock-out as a strip, side on, in ten seconds
    npm run film -- staged:out-maul --eye=8,15.5,4.8,-90,14,54      the same in the street

**Being hit and living through it** bends them where it landed: over it, round it, the wing on that side, the head late, one knee. On springs, and different every time.

## Where each phase is

| | State |
| --- | --- |
| 1. Animation | **Done for all 14 famous ones.** Magnum, Longwatch, Aurum, Sunlance, Bow, Graviton, Piston and Maul are held and fired; Comet and Hornet Nest are thrown (so are the duck, the soda and the disco ball); flasks are drunk. The bat is held in both hands. Pan, umbrella, plunger and mic keep the owls' own swings. No idle tricks yet, and putting one away is not animated |
| 2. Feedback system | **Done.** Every item has a row and every row is used. The older sixteen have been set by reasoning and tests, not by playing with them |
| 3. Camera | **Mostly.** Now also: banking and a heat view in the Nightjar. Seeing through scenery is what it was |
| 4. Weapons | **All 14 famous ones at the new standard.** Longwatch and Aurum still have last week's idea of an impact on scenery (phase 5) |
| 5. Street | **Started.** Lasting burns, cracks and furrows; everything loose rattles, now also when somebody lands near it; signs and lamps lose power. Not started: bench and sign damage, car alarms, suspension, a different reaction for each material |
| 6. Bodies | **Done for the serious weapons**: twelve knock-outs and flinches. Not started: being knocked over and getting up again in a different way for each weapon |
| 7. Sound | ChatGPT's. Pictures now say things the server does not know (`cues.ts`); nothing listens yet, and nothing plays a stand-in |
| 8. Readability | **Mostly.** Clear crosshair, target brackets from the gunship, no captions over serious explosions, gold numbers for a critical, the last number struck out, coins that dim for three seconds after a blow. Outlines are not redone |
| 9. Performance | Counted with 2, 4, 8 and 12 owls. Never timed on a real machine |
| 10. Tools | The range (targets that go down in one hit, a few, or as many as ever), pose sheet, knock-out sheet, tests, this page |

## One build

1 January 2027, `feat/phase-2.3-one-build`. This work (pull request 33) and free-for-all (32, 34, 35, 36) grew apart from `feat/phase-2.1-weapon-feel` and are one again. Neither side lost anything.

| What met | What was decided |
| --- | --- |
| Crosshair after a shot | A round from the Nightjar opens its own mark. Everything else goes through `sights.fired`, which is what unlimited weapons use |
| The throwing arm, and weapons that are never used up | They agree: the Comet leaves the hand, the wing comes up empty, and the next one grows back into it |
| Knock-outs | The same people go out, with the same film for each, by either set of rules. `tests/unit/kept.test.ts` |
| The item roster | The plan's fourteen and the build's fourteen are the same fourteen, and a test says so |
| Computer players | They no longer pick up a box on the way to a weapon, and put one down to take it. `tests/unit/hunter.test.ts`. From the paused C2B branch, and the only thing that is |

`npm run film -- staged:ffa-comet` (or `ffa-out-comet`, for any famous weapon) plays a scene by free-for-all's rules.

**Found, not changed:** whoever is knocked out is shown the overhead view, and on a map with storeys the floors above are left on (`lift` in `stage3.ts` only takes them off for people who play from overhead). Over 262 knock-outs by computer players, something solid stood between that view and the body in 62% on Dead Letter, 28% in the District and 5% in the forest. That is arithmetic along the line of sight, not a count of pictures. It is older than this branch, and it hides most of the twelve knock-outs from the person they happen to.

## Next

**Nothing, until the owner says so.** He is redesigning the maps first, and has decided what becomes of every item: [WEAPON_ROSTER.md](WEAPON_ROSTER.md). When weapons come round again, only for the thirteen he wants most:

1. Glass, metal, wood and leaves that each break in their own way. Car alarms and suspension. This belongs with the new maps' materials.
2. Getting up again, by weapon. Idle tricks, and putting things away.
3. The Pan, the Plunger and the Label by hand, in the range, once somebody has played with them.

## Performance

There is no graphics card where this was made, so **frame rates here mean nothing** and nobody has measured 1440p at 60. What can be counted is in the table in PROGRESS.md. The budget that was kept to: two more real lights than before (a cost on every pixel, and the first thing to take out if a real machine struggles), 34 burn meshes and 12 crack meshes replaced by one, and no new passes.

A room still holds **eight**. The brief says twelve. The range draws twelve, but raising the limit changes the lobby, the maps and the server, and that is the owner's decision.

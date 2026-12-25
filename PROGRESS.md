# Progress

Last updated 25 December 2026. Everything in Phase 1.9 is built except measuring it on
a real PC and playing it with people. PR 3 (`feat/phase-1.9-map`) sits on top of PR 2.
The owner likes the look and the animation, asked for loot that has to be fought over,
and asked for work to continue overnight.

## Works now

Everything from Phase 1.5 (Mayhem, Classic, weapons, chain reactions, awards,
certificates) and 1.6 (3D city, your own camera, 2D fallback), plus:

- **Eight characters**: Mochi, Greg, Two Guys, Big Tony, Vex, Kevin, Windows 98 and
  Pablo. Each has its own body, walk, idle habits, faces and ending
- **Nobody shares a move.** Every character slips, flies, lands, gets walloped,
  swings and sprints in their own way (table in ANIMATION.md)
- **Hits feel heavier**: freeze-frame, rubber stretch, stars, cracked road, camera
  punch, eyes that leave the head, limbs with weight, a deep thud
- **Explosions** with a flash, fireball, mushroom, ground wave, comets and debris.
  The smoke clears in about a second so you can see who is left
- **The street**: wet neon, lamp cones, moths, string lights, televisions in
  windows, steam, and a final colour grade
- **The ring**: diamonds (5) and a golden feather (10) must be captured by holding a
  VIP ring alone. Bots fight over it too. Rules in GAME_DESIGN.md
- **New display**: your face and health bottom left, weapon and cooldowns bottom right,
  loot and place top left with everybody's face sliding past each other, one line
  under the clock saying what matters now, faces in the knock-out feed
- **Neighbours** in the windows duck when something explodes, peek back up, and hold
  up scores for spectacular knock-outs. One of the three is never impressed
- The display grows with the monitor. Broken lamps no longer leave the street black
- Loot piles show what they are worth. Wreckage loses its colour
- About 40% fewer triangles in a busy round
- **A lobby you can walk around in**, outside The Roost, on the real street with the real
  controls. Nothing counts and broken things are put back
- **A place for everyone**: left alone, each owl walks back to its own spot and does its
  own thing there. Vex leans on the lamp post, Kevin stares at a wall
- **The bouncer.** Loiter, hit him or get thrown at him and he throws everybody in reach
  into the road, in rounds as well. Whoever sent you gets the credit
- **Dressing room**: the camera comes to your owl, everyone sees each change at once
- **An ending**: the winner is let into The Roost for about five seconds
- **People in three shop windows**, who duck when something explodes

New in PR 3:

- **The Strip**, a second street 2.6 times the size: casino, diner, cinema, park, car
  park. The host picks, or Auto uses it for five or more. A small map comes with it
- **The cash van** breaks down in live traffic and pays out for being hit. It takes turns
  with the ring
- **The golden duck** on the casino comes loose as things explode, falls, and rolls
  through everybody. Bats, blasts and taxis start it again
- **Music**: one original tune, heard through The Roost's wall, out in the street, and
  faster at last call
- **The regulars**: seven computer players the host can add, so it can be played alone.
  A real person always takes a regular's place
- **Swag bags**: your loot is on your back, bigger the richer you are, and it swings
- **Awards** no longer repeat night after night, and three are new
- **Controllers**: sticks, triggers, menus and rumble (Settings, Controls)
- **Show speed** in Settings, Picture: frames a second, now and over the last round
- Owls look up and panic when something very large is coming

## Not verified

- **No real graphics card has run the 3D view.** Speed is unknown. PERFORMANCE.md
  says how to check in five minutes.
- 3D in Firefox and Safari. Tests there use the flat view.
- **No person has played it.** Fun, balance and sound need eyes, ears and hands.
  The thuds, the music and the rumble have never been heard or felt by anyone.
- A real controller. Tested with a pretend one that follows the browser's standard.
- Replacing a model with one from Blender. The path exists, untested.
- Not deployed.

## Known limitations

- The flat view draws the same owl for all eight characters.
- The Strip is thin with two or three people. That is what Auto is for.
- The flat view has the lobby and the bouncer, but not the routines or the ending.
- Falls are performed, not simulated: there is no true ragdoll (DECISIONS.md 25).
- Touch still works, untested in 3D.
- A server restart or a sleeping free server closes every room.
- One tune. No typing a name or a code with a controller.

## Open bugs

None known.

## Next

1. Owner: play a round on a real PC with Settings, Picture, **Show speed** on, and pass on
   the two numbers it shows afterwards. While there: whether holding a ring feels
   too long or too short (`HOLD` in `sim/prize.ts`), and whether the bouncer is funny
   or in the way (`PATIENCE` and `GRASP` in `sim/chaos/doorman.ts`).
2. Owner: merge PR 1, then PR 2, then PR 3, once each looks right.
3. A game night on The Strip with five or more. Watch for: people who cannot find a
   fight, whether the van dies too fast (`hp` of `van` in `things.ts`), whether the duck
   comes down often enough to be a treat and rarely enough to be a surprise
   (`mascot.ts`), and whether anybody turns the music off.
4. Then Phase 2, when the owner says so.

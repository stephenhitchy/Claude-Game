# Progress

Last updated 25 December 2026. Phase 1.8 done bar a minimap; 1.9 started. The owner
likes the look and the animation, asked for loot that has to be fought over, and
asked for work to continue overnight.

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

## Not verified

- **No real graphics card has run the 3D view.** Speed is unknown. PERFORMANCE.md
  says how to check in five minutes.
- 3D in Firefox and Safari. Tests there use the flat view.
- **No person has played it.** Fun, balance and sound need eyes, ears and hands.
  The new thuds and slide whistle have never been heard by anyone.
- Replacing a model with one from Blender. The path exists, untested.
- Not deployed.

## Known limitations

- The flat view draws the same owl for all eight characters.
- The street is small for this camera; you see more of it than the brief wanted.
- The flat view has the lobby and the bouncer, but not the routines or the ending.
- Falls are performed, not simulated: there is no true ragdoll (DECISIONS.md 25).
- Touch still works, untested in 3D.
- A server restart or a sleeping free server closes every room.
- No music, no controller support.

## Open bugs

None known.

## Next

1. Owner: play a round on a real PC. Check the frame rate, whether holding a ring feels
   too long or too short (`HOLD` in `sim/prize.ts`), and whether the bouncer is funny
   or in the way (`PATIENCE` and `GRASP` in `sim/chaos/doorman.ts`).
2. Merge Phase 1.5 (PR 1), then PR 2.
3. Phase 1.9: a bigger map with somewhere to go. It is being built on its own branch,
   `feat/phase-1.9-map`, and changes nothing here until it is ready.
4. A minimap, once there is a map that needs one.

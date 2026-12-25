# Progress

Last updated 24 December 2026, Phase 1.7 done, 1.8 started. The owner likes the
look and the animation, and asked for loot that has to be fought over.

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
- Lobby line-up with room for the large; picker for eight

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
- The walkable lobby is 1.9.
- Falls are performed, not simulated: there is no true ragdoll (DECISIONS.md 25).
- Touch still works, untested in 3D.
- A server restart or a sleeping free server closes every room.
- No music, no controller support.

## Open bugs

None known.

## Next

1. Owner: play a round on a real PC. Check the frame rate, and whether holding a
   ring feels too long or too short (`HOLD` in `sim/prize.ts`).
2. Merge Phase 1.5 (PR 1), then PR 2.
3. Finish 1.8: depth behind the shop windows, a minimap if needed.
4. Phase 1.9: a lobby you can walk around in, and a bigger map.

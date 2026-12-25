# Progress

Last updated 24 December 2026, Phase 1.7: the full cast and exaggerated animation.
The owner has seen 1.6 and called it a big jump in the right direction.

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
- The HUD layout is from Phase 1.5. Its redesign is 1.8, the walkable lobby 1.9.
- Falls are performed, not simulated: there is no true ragdoll (DECISIONS.md 25).
- Three deaths (`chalk`, `constellation`, bystander `lens`) borrow another's.
- Touch still works, untested in 3D.
- A server restart or a sleeping free server closes every room.
- No music, no controller support.

## Open bugs

None known.

## Next

1. Owner: watch the clips, then play it on a real PC and check the frame rate.
2. Merge Phase 1.5 (PR 1), then PR 2.
3. Finish 1.7: the three borrowed deaths, lighter models for shadows and distance.
4. Phase 1.8 (ROADMAP.md): HUD redesign, wreckage that loses its colour, loot piles.

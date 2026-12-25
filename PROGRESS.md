# Progress

Last updated 24 December 2026, end of Phase 1.6. **Waiting for the owner to review
the 3D look before anything else is built on it.**

## Works now

Everything from Phase 1.5 (Mayhem, Classic, weapons, chain reactions, awards,
certificates), now drawn in 3D:

- **Three.js city** at night, moonlit, isometric, with a flat 2D fallback
- **Your own camera**: follows, looks ahead, three distances, slider and wheel
- **Mochi, Greg and Two Guys**: own bodies, walks, faces, idle habits and one death
  each that nobody else has. Pick one on the title screen
- 15 of 18 deaths performed in 3D; the other three share one
- **Hoot Loot**: gold tokens and purple casino chips. The mode is now *Fowl Play*
- Hiding behind a truck no longer hides you from yourself
- Damage numbers only for your own hits; edge warnings for taxis, ducks and
  falling furniture; kill feed of three
- 3D portraits in the lobby, results and certificates
- Settings for renderer, distance, shadows, glow

## Not verified

- **No real graphics card has run the 3D view.** Speed is unknown. PERFORMANCE.md
  says how to check in five minutes.
- 3D in Firefox and Safari. Tests there use the flat view.
- **No person has played it.** Fun, balance and sound need eyes, ears and hands.
- Replacing a model with one from Blender. The path exists, untested.
- Not deployed.

## Known limitations

- Three characters. The flat view draws the same owl for all of them.
- The street is small for this camera; you see more of it than the brief wanted.
- The HUD layout is from Phase 1.5. Its redesign is 1.8, the walkable lobby 1.9.
- Limbs go limp in the air, but there is no true ragdoll.
- Touch still works, untested in 3D.
- A server restart or a sleeping free server closes every room.
- No music, no controller support.

## Open bugs

None known.

## Next

1. Owner: look at the pictures and clips, then play it on a real PC. Say what is
   wrong with the look while it is cheap to change.
2. Merge Phase 1.5 (PR 1), then this one.
3. Phase 1.7 (ROADMAP.md): Vex first, because a sleek one tests the kit hardest.

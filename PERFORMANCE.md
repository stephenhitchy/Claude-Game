# Performance

**Target**: 60 frames a second at 1080p on an ordinary gaming PC, playable on a
laptop with integrated graphics.

**Nobody has measured that yet.** Development and CI machines have no graphics
card, so 3D runs in software at a few frames a second. What can be measured
there is the work we hand over, not how fast a real card does it.

## Measured (24 December 2026, no graphics card)

| | Title | Lobby, 8 owls | Mayhem, 8 owls |
| --- | --- | --- | --- |
| Draw calls | 130 | 128 | 140-280 |
| Triangles, both passes | 0.7 M | 0.7 M | 1.0-1.6 M |

- The Strip, 8 owls: 205-265 draw calls, 1.3-1.5 M triangles, about the same as The
  Corner, because the camera sees no more of it at once.
- JavaScript per frame: 7-12 ms, on two shared cores that were also doing the
  graphics card's job. Expect much less on a real PC; do not quote it.
- Phase 1.7 made a title-screen frame 7-9% dearer than 1.6 in software, on the
  same machine. That is the only like-for-like number there is.
- Models: 24 MB on disk, about 4.5 MB sent, 0.6 MB of it only for The Strip. 3D code: about 180 KB sent, only when
  used. The flat view downloads none of it.
- The server is untouched by all this: 9% of a core for one full room (TESTING.md).

## Check on a real PC

0. Turn on **Show speed** in Settings, Picture. It shows frames a second now, and for the
   whole of the last round. Those two numbers and the name of the PC are most of the answer.
1. Play Mayhem with 7 bots: `npm run bots -- CODE 7`.
2. In the browser console: `afterHours.stage.stats`. `relief` should stay 0; 1 to
   3 means the game lowered its own quality to keep up.
3. Record a few seconds in the browser's Performance tab. Write the machine,
   resolution and numbers here.

## Where it would hurt first

1. **Pixels.** 4x antialiasing plus glow. Detail caps the pixel ratio at 1, 1.5
   or 2; relief lowers it further.
2. **Triangles.** Owls are 32,000-45,000 each (Windows 98: 11,000), but cast shadows
   from, and at a distance are, lean copies (RENDERING_3D.md). That and lean loot
   cut a busy round from 2.1-2.5 M to 1.2-1.5 M in the same test.
3. **Point lights.** Six, all unshadowed. Low detail turns them off.

## Budgets

Owl 45,000 triangles and one draw call (plus hat and weapon). Scene 400 draw
calls. Particles: 1,070 slots across seven pools, 30% of that on low.

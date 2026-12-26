# Performance

*The current figures are under "Now". Everything after that is history, for comparing builds.*

**Target**: 60 frames a second at 1080p on an ordinary gaming PC, playable on a
laptop with integrated graphics.

**Nobody has measured that yet.** Development and CI machines have no graphics
card, so 3D runs in software at a few frames a second. What can be measured
there is the work we hand over, not how fast a real card does it.

## Now (26 December 2026, thirteen maps)

| | Value | From |
| --- | --- | --- |
| Draw calls, triangles, a round on each of the thirteen maps | at most 233, at most 1.24 M (The Strip) | GitHub, software, real 3D |
| Models | 121 MB in the repository, 18.7 MB as sent | Brotli, as the build does it |
| Of that, before the first round | about 5 MB: the city, the props, nine owls | |
| Each map after that | 0.2 to 1.6 MB, when it is first played | |
| The one-file game | 18.7 MB | |
| Rules, a tick, eight computer players | 0.2 ms on The Corner to 1.2 ms in The Roost District; one in a hundred takes 4 to 6 ms, of 33 allowed | `npm run crowd` |
| Server, one full room | 10 to 13% of a core, 131 MB | `npm run load` |
| Server, five full rooms | 30% of a core, 169 MB | `npm run load` |

Nothing here says how many frames a second anybody gets.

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
- Models then: 24 MB on disk, about 4.5 MB sent. 3D code: about 180 KB sent, only when
  used. The flat view downloads none of it.
- The server was untouched by all this: 9% of a core for one full room.

## Phase 1.95, checkpoint 1, against 1.9

The same seconds of the same fights, drawn in software on one quiet machine, two runs each
(`npm run film -- round ... --time`). For comparing builds only.

| | The Corner, 8 owls | The Strip, 8 owls |
| --- | --- | --- |
| A frame, typical | 1175 ms to 1213 ms, 3% dearer | 1545 ms to 1422 ms, 8% cheaper |
| A frame, one in twenty | 1377 ms to 1324 ms | 1772 ms to 1553 ms |
| Draw calls | 193 to 185 | 237 to 215 |
| Triangles | 0.87 M to 0.86 M | 1.16 M to 1.11 M |

(Draw calls and triangles are averages at 640 by 360, where owls use their lighter models.) A
live match with seven bots at 1366 by 768 reached 209-255 draw calls and 1.4-1.6 M triangles.
The outline costs one more skinned draw, for your own owl only. No new downloads. **The rules,
the messages and the snapshots did not change at all.**

## Terrain (PR 6) against the weapons (PR 5)

Checkpoint 0's baseline. Both builds drawn in software on the same GitHub machine, one after the other, twice. **For comparing builds
only: this says nothing about frames a second on a real card.**

| | The Corner, 8 owls | The Strip, 8 owls | The Yard, 8 owls |
| --- | --- | --- | --- |
| A frame, typical | 1887 to 1947 ms, 3% dearer | 3161 to 3116 ms, 1% cheaper | |
| Draw calls | 196 to 209 | 218 to 202 | 200-224 |
| Triangles | 0.84 M to 0.85 M | 1.06 M to 1.02 M | 0.85-0.88 M |
| You clear, on average | 88% to 92% | 80% to 79%, three fights | 81% and 91%, two fights |

Harder hits make different fights out of the same seeds, so part of any difference is luck. In the
worst fight on The Strip you were less than half visible for three moments in ten, before and after alike, and in the worse of the two
in the yard for one in eight. The outline still shows where you are. Find out what is in the way, in 3D.

(The Yard was the first test map. It is inside The Scrapyard now.) Every floor in it together is 1,400 triangles, made once. Nothing new is downloaded.

## Check on a real PC

The quickest way: `npm run portable`, open the file, read the top of the screen, and write down the name of the machine.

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

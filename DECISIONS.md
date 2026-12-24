# Decisions

Newest last. Each one says what would make us change our mind.

**1. One process, in-memory rooms, no database.** Simplest thing that works on
free hosting. *Revisit* for saved friend-group stats (Phase 10).

**2. Server-authoritative with client prediction.** Required by the brief, and
the only way a phone on mobile data feels responsive without trusting it.

**3. Our own Canvas 2D renderer instead of Phaser.** The scene is one baked
background plus a few dozen moving sprites, with collision already in shared
code, so most of Phaser would sit unused. It was also not installable in the
session that built this. The whole client was 93 KB gzipped then, and is 148 KB
with all of Phase 1.5. *Revisit* at Phase
4: if racing needs tilemaps, sprite atlases or WebGL effects, add Phaser behind
`Stage` and retire our renderer. Never run both.

**4. `ws` instead of Socket.IO.** Snapshots already need custom handling, and
reconnecting means reclaiming an owl, which we had to write anyway. What we
give up is Socket.IO's fallback for networks that block WebSockets. *Revisit*
if real players cannot connect.

**5. esbuild instead of Vite, `node:test` instead of Vitest, a 20-line store
instead of Zustand, CSS instead of Motion, Web Audio instead of Howler.** Same
two reasons each time: not installable in that session, and small enough not to
miss. Vite is the most likely to be worth adding later, for hot reload.

**6. JSON snapshots, not binary.** About 7 KB per second per player. Readable
in browser tools, and far below what phones handle. *Revisit* past 12 players.

**7. Hand-written library types in `types/vendor.d.ts`.** The `@types`
packages could not be downloaded. They cover only what we use. *Replace* them
the first time a session has npm access; the file says how.

**8. The lockfile was assembled offline** from existing lockfiles for the same
exact versions, with their original integrity hashes. `npm ci` checks every
hash, and CI runs `npm ci` from the public registry.

**9. Owls.** The brief asks for original characters. Night owls fit the title,
read clearly at 35 pixels, and can wear a traffic cone.

**10. No alcohol references in Phase 1 rules or prompts.** The brief wants the
game complete without it, so prompts wait for Phase 10 and will be opt-in.

**11. Free Render web service.** One service, one URL, WebSockets included. It
sleeps when idle and may restart. *Revisit* if cold starts annoy people; the
smallest paid plan stays awake.

**12. PC first.** The owner's call, 24 December 2026. Mouse aim and right click
change what combat can be. Touch stays as a tested extra, not a requirement.

**13. Our own small physics instead of Matter.js or Rapier.** We need three
things: identical results from identical inputs, a cause attached to every
contact, and height on a flat map. The world is under a hundred round or square
objects and costs 0.05 ms a tick. Matter.js is 2D and would need the other two
added. Rapier is excellent and has a deterministic build, but it is WebAssembly
to ship, and contacts would still need our causal log. *Revisit* Rapier for
Phase 4 if karts need real suspension or stacking.

**14. Physical rules, no scripted sequences.** Slower to tune, impossible to
fully predict, and the reason the third evening is still funny. The cost is
that physics changes break the pinned chains; `npm run chains` repairs them.

**15. Temporary death with drawings that outlive it.** The owl respawns on the
clock and the film keeps playing on the ground. No joke ever costs playing time.

**16. "Self damage" instead of friendly fire.** Without teams, friendly fire is
just fire. The setting becomes friendly fire when a team mode exists.

**17. Presets reset the sliders.** Choosing "Party" should mean Party.

## Tools we looked at

Judged on whether the game would be materially better this week. The npm
registry was blocked in this session, so nothing new could have been installed
anyway; that is noted where it mattered.

| Tool | Verdict |
| --- | --- |
| Phaser | No. See 3 |
| PixiJS | **Best next step** if drawing becomes the limit. WebGL batching behind `Stage`, same art. Not needed at 3 ms a frame |
| Three.js | Not for this view. Worth a look for Phase 4 racing |
| Matter.js, Rapier | No. See 13 |
| GSAP, Motion | No. Owls use springs driven by game state, and menus use CSS |
| Howler | No. It plays sound files, and we have none. Reconsider with music |
| Blender | Useful later for pre-rendered cinematics (Phase 11). Needs a computer |
| Lemo-Opuscar | A Claude skill that renders videos in many styles from code. Nothing for live play; possibly good for a trailer. It has its own license, so read that first |
| Kenney, Quaternius, OpenGameArt | Good sources, wrong style. Mixing packs would cost the one look the game has. If ever used, check each file's license and log it |
| Playwright | In use, for tests, screenshots and `npm run film` |

**To install when a session has npm access**: the real `@types` packages (see
7), then `pixi.js` only if a real PC cannot hold 60 frames a second.

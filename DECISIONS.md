# Decisions

Newest last. Each one says what would make us change our mind.

**1. One process, in-memory rooms, no database.** Simplest thing that works on
free hosting. *Revisit* for saved friend-group stats (Phase 10).

**2. Server-authoritative with client prediction.** Required by the brief, and
the only way a phone on mobile data feels responsive without trusting it.

**3. Our own Canvas 2D renderer instead of Phaser.** The scene is one baked
background plus a few dozen moving sprites, with collision already in shared
code, so most of Phaser would sit unused. It was also not installable in the
session that built this. The whole client is 93 KB gzipped. *Revisit* at Phase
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

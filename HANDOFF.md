# Handoff, 25 December 2026

For a new Claude session, possibly on another account, that knows nothing about this
project. Read this, then AGENTS.md, then IDENTITY.md. Open the rest when you need them.

## Before anything else

**`main` contains only a README. The newest game is on `feat/phase-1.95-weapons-street`.**

    git fetch origin '+refs/heads/*:refs/remotes/origin/*' && git checkout feat/phase-1.95-weapons-street
    npm ci && npm run check && npm run dev     # http://localhost:3000

Node 24 is what CI uses; 22 works. If `npm ci` is refused, the owner has to allow package
managers in Claude's settings under Capabilities and start a new chat.

## What this is

**After Hours**: a multiplayer party game for desktop browsers, for up to eight friends. Eight
dysfunctional owls try to get into The Roost, a nightclub, on one increasingly disastrous night.
An isometric 3D street (Three.js), an authoritative Node server, physics that write the jokes,
React menus. No accounts, no database, no paid services, no secrets.

## Where it stands

Five pull requests, stacked. All open, **none merged, nothing deployed**.

| PR | Branch | Holds |
| --- | --- | --- |
| 1 | `feat/phase-1-multiplayer` into `main` | Server, rooms, reconnecting, Classic, Mayhem, combat, comedy |
| 2 | `feat/phase-1.6-3d` into 1 | The 3D city, eight characters, animation, the ring, the lobby |
| 3 | `feat/phase-1.9-map` into 2 | The Strip, cash van, golden duck, music, computer players, controllers |
| 4 | `feat/phase-1.95-identity` into 3 | Audit, finding yourself, danger rings, closer camera, less clutter |
| 5 | `feat/phase-1.95-weapons-street` into 4 | Eleven weapons in five tiers, deliveries, pick up and throw, a street that answers back |

Phase 1.95 has eight checkpoints (IDENTITY.md). A and B are done: he likes the camera. Most of D is in PR 5 with
the new weapons, waiting for his verdict. C and E to H are not started.

## Pick up here

1. **Look at PR 5 in 3D before anything else.** It was written in a session that could not install the 3D library, so
   nobody has seen it move. `npm run film -- round --you=0`, then `npm run baseline -- after`. PROGRESS.md says where to look hardest.
2. **Then The Guest List.** The owner approved it on 25 December 2026. The rules, the measurements behind them and the build order
   are in GUEST_LIST.md. Branch from `feat/phase-1.95-weapons-street`, open PR 6 onto it.

He also said, the same day: more random, funnier, and creative freedom with both. Common weapons less common, rare, epic and
legendary more so. Weapons should arrive with some drama.

### What the owner asked of the other checkpoints

- **C, the cast.** A collectible-toy look with deliberate materials and better faces. Review each owl
  by itself. Mochi squishy, Greg worn out, Two Guys whose disguise fails, Tony heavy and vain, Vex
  theatrical, Kevin late to everything, Windows 98 glitching, Pablo and his small companion reacting
  separately. Anticipation, follow-through, eyes and heads that track, skids, airborne panic, visible
  wear, recoveries. **Hitboxes, timing and abilities stay equal.**
- **D, a street that joins in.** *Mostly built in PR 5; roof decorations, balconies, building sites, traffic lights and karaoke
  machines are not.* Hydrants, electrical boxes, lamps, dumpsters, vending, vehicles,
  manholes, roof decorations, kitchen gear, balconies, building sites, traffic lights, karaoke
  machines. Believable properties, never scripted chains. Track who started it, what it went
  through, who it hit, how long it was. No deaths nobody could have avoided.
- **E, second half: Act Natural.** The bouncer turns suspicious and watches with an obvious cone of
  vision. Violence he sees gets you thrown across the street. Behave, hide the weapon, bait
  somebody. An innocent act for each character. Works alone, with The Guest List, or not at all.
- **F, paper from a night out.** Dressing room, clipboard, VIP ticket, stamp, nightclub leaderboard,
  incident reports, security-camera loading, portraits that react. No dashboard look. Keyboard,
  controller and speed stay as good as now.
- **G, comedy that knows what happened.** Bouncer lines and awards built from recorded events,
  rivalries, who you are and what you broke. Local templates, no repeats, all three humor levels.
- **H, The Incident Report.** A bounded rolling history, a scored best moment, a short skippable
  security-camera replay, reusable by later modes. COMBAT.md has the first plan.

## The owner's standing rules

- **Never merge, deploy, buy or publish without his say-so.** Pushing to a branch and opening a
  pull request is fine.
- **No racing (Phase 2) and no other new mode** until he approves all of 1.95.
- One checkpoint at a time. Each ends playable and reports six things: what was built, before and after
  pictures, footage, measurements, limits and untested guesses, what to do next.
- Preserve what works: modes, characters, reconnecting, controllers, the 2D fallback, touch.
- Say what was not tested. A browser with no graphics card proves nothing about frame rate.
- Original or properly licensed work only. Fun without alcohol. No AI services during play.
- Not without asking: React Three Fiber, Drei, react-three-rapier, Blender MCP, Lemo-Opuscar.
- He reads on an iPhone on a Pro plan. Short replies, no long waits. Save and push before anything slow.

## Fix soon

Small, and worth doing before or alongside the next checkpoint.

1. **After respawning on The Strip you can be off your own screen for up to 0.7 seconds** (0.4 on The
   Corner) while the camera travels. Glide faster over long distances, or cut with a wipe. `Follow` in
   `view.ts`.
2. **Comic words still land on each other.** "SPLAT", "+1" and "KABOOM" can share a spot. Names and
   damage numbers already avoid each other (`Shelf`); shouts only avoid you.
3. **Library types are written by hand** (`types/vendor.d.ts`) because npm was once blocked.
   Swap in the real ones. The file says how.
4. **Split `sim/chaos/world.ts` (about 1,900 lines)** and `render3d/stage3.ts` (about 1,170) when
   convenient. PR 5 put its rules in files of their own (`tricks.ts`, `block.ts`, `supply.ts`) and only hooks in there.
5. **Rooms start on Unfiltered humor**, which swears. Fine among friends. Decide before strangers get
   a link.

## Keep an eye on

1. **Nobody has played this.** Not one round, by a person, with friends. Every number for balance, pace and
   fun comes from bots. One evening will teach more than another month of building.
2. **Real speed is unknown.** It has only been drawn in software, at about a second a frame. If a PC
   struggles, look first at antialiasing plus glow, then triangles (PERFORMANCE.md).
3. **Five unmerged pull requests.** The longer the stack, the worse a fix in PR 1 gets. Merge in order,
   1 to 5, once he has looked.
4. **Clutter will come back.** Checkpoints D and G add things to a screen that was only just calmed
   down. Run `npm run baseline` before and after, and keep "You clear" from falling.
5. **Jokes wear out.** HUMOR.md has the rules against repeating. Things players cause age better than lines.
6. **Limits exist for a reason.** Everything is capped (`LIMITS` in `chaos/settings.ts`). D will want them
   raised. Measure the server first; the free host has a small processor.
7. **Rooms live in memory.** A restart, a deploy or a sleeping free server ends every game in progress.
8. **Too many features.** He asked for progress not to be measured by counting them. When in doubt, make one
   thing funnier.

Never checked at all: 3D in Firefox or Safari, a real controller, music and sound by ear, rumble, a
Blender model, deployment.

## Things that cost time to learn

- Films and tests of 3D take about a second a frame here. Film a few seconds, run long jobs in the
  background, and keep the turn open until they finish.
- `npm run film` cannot see everything. It never showed an error on the title screen that a real browser
  did. Also start the real server and look.
- GitHub draws less than one frame a second. 3D tests must not depend on the round clock.
- The simulation is seeded, so the same seed is the same fight. Use that to compare builds.
- To see the game before Phase 1.95 beside the new one: `git worktree add ../old 2e83812`, then
  `cp -r scripts/film* scripts/baseline.ts ../old/scripts/`, `ln -s $PWD/node_modules ../old/`, and
  run `npx tsx scripts/baseline.ts before` in there.
- If npm is blocked, look in `/opt/npm-tools/node_modules` and `/opt/node-tools/node_modules` before giving up. Everything but Three.js
  was there once, which is enough for the rules, the server, the flat view and `npm run models`.
- Lists that travel (`WEAPONS`, `THINGS`) are append-only. RENDERING_3D.md ends with the drawing traps.

## What did not come along

The earlier chat, its films and pictures, and the owner's original briefs. What the briefs asked for is in
these documents. The Phase 1.95 brief in full is worth attaching to the new chat.

# After Hours

*Good friends. Bad decisions. One winner.*

An online party game for 2 to 8 friends, played in a desktop browser with a
mouse and keyboard, or a controller. On your own, fill the street with regulars. No install, no accounts, no cost. It all happens over one
night in a miniature city full of owls.

**The main game: free-for-all.** Everybody against everybody, first to a number of eliminations, and it counts however you arranged it. Being made for it, one at a time: [Dead Letter](DEAD_LETTER.md), a mail depot at half past two in the morning, which you can play as a greybox.

**Also playable:** *Fowl Play*, the older one. Somebody has spilled a fortune in Hoot Loot outside
The Roost. Hold the most when time runs out. There are frying pans, bats,
explosive ducks and a button nobody should press. Pick from eight owls, from
Mochi (fragile) to Pablo (definitely an owl). Everything breaks, everything
rolls, and the physics keeps receipts. There are thirteen maps, from
a street corner to a casino, an airport and a haunted house, a cash van to rob, and a very large golden
duck that is not as attached to its roof as it looks. Mind the taxi.

| | |
| --- | --- |
| Move, aim | WASD, mouse |
| Attack, throw | Left click, right click |
| Jump, and hold to glide | Space |
| Dash. In the air: dodge (free-for-all) or dive (Mayhem) | Shift |
| Pick up, use item | E, Q |
| Zoom | Mouse wheel |
| Taunt, scoreboard, settings | T, Tab, Esc |

The city is in 3D and wants a browser with WebGL 2, which is every current one. If
it is not there, a flat view takes over. All of it can be changed in Settings. Phones work too, with simpler controls.

## Run it

**Not merged yet:** `main` has only a README. The newest branch is in [HANDOFF.md](HANDOFF.md).

Needs Node 22 or newer (24 is what CI and Render use).

```sh
npm ci
npm run build && npm start    # http://localhost:3000
npm run dev                   # same, rebuilding as you edit
```

## Play it with friends

[DEPLOYMENT.md](DEPLOYMENT.md) puts it on a free public address using only an
iPhone. Then: **Start a room**, **Share link**, everyone clicks **I'm ready**.
To show the whole street on a TV or laptop, open `/tv/ROOMCODE` on it.

## Find your way around

| Read | For |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Working on the code: commands, structure, conventions |
| [PROGRESS.md](PROGRESS.md) | What works, known problems, what to do next |
| [GAME_DESIGN.md](GAME_DESIGN.md) | Rules, tuning numbers, planned modes |
| [MAPS.md](MAPS.md) | Every map, what only it does, the parts they are made of, and how to make another |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the pieces fit together |
| [COMBAT.md](COMBAT.md) | Physics, blame, chain reactions, limits, replay plan |
| [WEAPONS.md](WEAPONS.md) | What exists, how to add one, what might come next |
| [ANIMATION.md](ANIMATION.md) | How owls move, react and die |
| [HUMOR.md](HUMOR.md) | Voice, levels, how jokes are chosen |
| [NETWORKING.md](NETWORKING.md) | Protocol, prediction, reconnection, limits |
| [RENDERING_3D.md](RENDERING_3D.md) | The 3D view: files, light, fallbacks |
| [CAMERA.md](CAMERA.md) | Framing, following, zoom, warnings |
| [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md) | Who the owls are, and who is next |
| [ASSET_PIPELINE.md](ASSET_PIPELINE.md) | Making and replacing models, Blender rules |
| [PERFORMANCE.md](PERFORMANCE.md) | What was measured, budgets, how to check a PC |
| [HANDOFF.md](HANDOFF.md) | Taking over: branches, pull requests, what the owner has said, what not to undo |
| [IDENTITY.md](IDENTITY.md) | What makes it After Hours. The owner's brief for this phase is [PHASE_BRIEF.md](PHASE_BRIEF.md) |
| [TERRAIN.md](TERRAIN.md) | Floors, jumping, the plan for the big map. The owner's brief is [TERRAIN_BRIEF.md](TERRAIN_BRIEF.md) |
| [GUEST_LIST.md](GUEST_LIST.md) | The next set of rules: approved, not built |
| [AUDIT.md](AUDIT.md) | What the game got wrong before Phase 1.95 |
| [ART_DIRECTION.md](ART_DIRECTION.md) | Look, sound, motion and wording |
| [ROADMAP.md](ROADMAP.md) | The twelve phases |
| [TESTING.md](TESTING.md) | What is tested, and what is not |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Going live on Render |
| [DECISIONS.md](DECISIONS.md) | Why things are the way they are |
| [ASSET_LICENSES.md](ASSET_LICENSES.md) | Where every asset came from |

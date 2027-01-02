# Handoff

Updated 1 January 2027. Read this page, [AGENTS.md](AGENTS.md), then “Next” in [PROGRESS.md](PROGRESS.md).

## Current instruction for Claude and Codex

**This branch, `feat/map-02-one-build`, is the newest build, and everything is in it.** On 1 January 2027 the owner asked for Codex's map branch to be combined with the finished weapons. It is these two and nothing else:

| Came from | Holds |
| --- | --- |
| `feat/phase-2.3-one-build` (pull request 37) | Free-for-all with weapons kept until a swap or death, and every famous weapon held, thrown and knocked out with to the new standard. [WEAPON_FEEL.md](WEAPON_FEEL.md), "One build" |
| `codex/map-02-design` (9e54f8d), which has `codex/dead-letter-audio` (17f88cb) inside it | Bellcap Hollow: three studies and the playable greybox of **Lantern Bend**, map id `lantern`, with its forest and cavern sound. Dead Letter's hall, warnings and free-for-all sounds |

**Lantern Bend is with the owner for review** ([how to play it and what was checked](docs/bellcap-hollow/phase-b.md), [Codex's note to Claude](docs/bellcap-hollow/claude.md), written before the two were combined, [design brief](BELLCAP_HOLLOW.md)). Codex owns the map and all audio. Nobody starts Phase C, the art or another map before his feedback. Keep the combat settings as they are while he reviews it. What Claude found in the combined build is in [WEAPON_FEEL.md](WEAPON_FEEL.md), "Lantern Bend with the finished weapons".

**Dead Letter is paused, C2B included.** He wants a larger, more deliberate free-for-all. Its map, audio, weapon handling, refill rules and bat knockback stay as they are. The unfinished C2B trial is saved on `feat/map-01-phase-c2b` and is not in here.

**The steps after this for Claude (shooting, control after being hit, balance) are a proposal. Each needs his word.** Free-for-all is the main mode. No major balance change without discussing it with him first.

    git fetch origin '+refs/heads/*:refs/remotes/origin/*'
    git switch feat/map-02-one-build
    npm ci && npm run check && npm run dev      # http://localhost:3000

## Preserved checkpoints

**Audio checkpoint.** `codex/dead-letter-audio` builds on `feat/map-01-ffa-ammo` at `e905971`. The owner asked to continue audio. This branch adds the sorting hall, machinery and combat feedback described in [AUDIO_EVENTS.md](AUDIO_EVENTS.md). It leaves the map, simulation, weapon rules and protocol unchanged. To audition it, run `npm run portable -- --playtest --out=after-hours-dead-letter-audio.html`.

**C2B is parked.** [The supply notes](COMBAT_C2.md) preserve the proposed comparison. Weapons last until swap or death. The Rare Aurum uses ordinary platforms and reloads. The other three power weapons stay exclusive to the Well in that trial. Keep the current cameras, controls, audio, maps and bat distance. PR 33 is separate. `main` contains only a README.

Three rules that outrank everything else here: **never merge, deploy, buy or publish without the owner's say-so; no racing and no new
mode but free-for-all; one checkpoint at a time, then stop and show him.**

**Items have a direction** (27 December 2026): [WEAPON_ROSTER.md](WEAPON_ROSTER.md) says what is kept, redesigned, retired and cancelled. **It is a plan.** Do not build any of it until he says so.

## What this is

**After Hours**: a multiplayer party game for desktop browsers, up to eight friends. Eight dysfunctional owls try to get into The Roost, a
nightclub, on one increasingly disastrous night. 3D (Three.js), seen from behind your owl or from overhead, an authoritative Node server, physics that write the jokes, React
menus. Thirteen maps, eight owls, thirty weapons, five big events. No accounts, database, paid services or secrets. The repository is public.

## Branches and pull requests

The chair, label and goose branch follows Audio 6. The final two cues follow that gameplay branch. Each sits on the one before it, except that 18 and 19 both sit on 17; 20 brings 18 back in.

| PR | Branch | Into | Holds |
| --- | --- | --- | --- |
| 1 | `feat/phase-1-multiplayer` | `main` | Server, rooms, reconnecting, Classic, Mayhem, combat, comedy |
| 2 | `feat/phase-1.6-3d` | 1 | The 3D city, eight owls, animation, the ring, the lobby, the bouncer |
| 3 | `feat/phase-1.9-map` | 2 | The Strip, cash van, golden duck, music, computer players, controllers |
| 4 | `feat/phase-1.95-identity` | 3 | The audit, finding yourself, danger rings, closer camera, less clutter |
| 5 | `feat/phase-1.95-weapons-street` | 4 | Eleven weapons in five tiers, deliveries, pick up and throw, a street that answers back |
| 6 | `feat/phase-1.95-terrain` | 5 | Jumping, gliding, floors at any height, much bigger launches |
| 7 | `feat/phase-1.95-highlights` | 6 | Three awards played back after a round, with points |
| 8 | `feat/phase-1.95-survival` | 7 | 300 health, food, the ten-second kill cam, a new display, the game in one file |
| 9 | `feat/phase-1.95-district` | 8 | The Roost District |
| 10 | `feat/phase-1.95-map-tricks` | 9 | At least two tricks on every map that no other has |
| 11 | `feat/phase-1.95-new-maps` | 10 | The Penthouse, The Canal, and Auto changing maps every round |
| 12 | `feat/phase-1.95-big-events` | 11 | Five big events, on any map |
| 13 | `feat/phase-1.95-finished-maps` | 12 | Finished art for the maps that were boxes |
| 14 | `feat/phase-1.95-far-places` | 13 | Fool's Gold, The Understory, Quiet Hours |
| 15 | `feat/phase-1.95-rooms-and-levels` | 14 | Every older map rebuilt or added to, and four more: Gate 13, High Noon, All In, The Building Site |

| 16 | `feat/phase-1.96-wings-and-plungers` | 15 | Higher jumps, Panic Flap, fewer weapons, the Double Plunger, the Pressure Washer, the camera behind you, models with backs |

| 17 | `feat/item-foley` | 16 | **ChatGPT's.** Twelve recorded item sounds, played from the events that show the picture |
| 18 | `feat/owl-reactions` | 17 | **ChatGPT's**: hit and knock-out voices for the eight owls |
| 19 | `feat/setup-and-quiet-hours` | 17 | 16 and 17 put together, and: the setup screen with a picture of every map, item switches, Quiet Hours |
| 20 | `feat/environment-audio` | 19 | **ChatGPT's**, Audio 3: 18 again, and destruction, machinery and landings |
| 21 | `feat/feedback-audio` | 20 | **ChatGPT's**, Audio 4: movement, setup, pickups and platform arrivals |
| 22 | `feat/phase-1.98-things-meet-things` | 21 | Everything above, and: the Suspicious Umbrella, the Shopping Cart, the grapple, every older weapon finished against the terrain, [ITEM_CATALOG.md](ITEM_CATALOG.md) |
| 23 | `feat/map-soundscapes` | 22 | **ChatGPT's**, Audio 5: map ambience, Gate 13 announcements, hazards and new weapon actions |
| 24 | `feat/after-dark-audio` | 23 | **ChatGPT's**, Audio 6: movement, distant sounds, street interactions, and the recordings for the three below |
| 26 | `feat/phase-1.99-chair-label-goose` | 24 | The Office Chair, the Return Label, the Emotional Support Goose |
| 25 | `feat/post-and-honk` | 26 | Goose inhale, weight-dependent launch and chair tuning |
| 27 | `feat/prop-hit-audio` | 26 | **ChatGPT's**: the changes from PR 25, and material-specific prop hits |
| 28 | `feat/owl-footsteps` | 27 + initial Hall of Fame | Eight owl footstep accents |
| 30 | `feat/phase-2.0-hall-of-fame` | 27 | Fourteen items after famous ones in other games, serious ones ([HALL_OF_FAME.md](HALL_OF_FAME.md)) |
| 29 | `feat/hall-power-audio` | Hall of Fame + footsteps | **ChatGPT's**: power cues, priority and stereo |
| 31 | `feat/phase-2.1-weapon-feel` | 29 | How weapons are held, kick, land and leave marks ([WEAPON_FEEL.md](WEAPON_FEEL.md)) |
| 32 | `feat/map-01-dead-letter` | 31 | Free-for-all, and Dead Letter: Phase A (a design) and Phase B (a greybox to play it in). **Approved** |
| 33 | `feat/phase-2.2-more-feel` | 31 | The other famous weapons to the same standard, a different knock-out for each, and the item roster ([WEAPON_ROSTER.md](WEAPON_ROSTER.md)) |
| 34 | `feat/map-01-phase-c1` | 32 | Combat checkpoint C1: trials that are off by default, the lab, the building in a fight ([COMBAT_C1.md](COMBAT_C1.md)) |
| 35 | `feat/map-01-phase-c2a` | 34 | C2A: E, fire and Shift in free-for-all, after his first playtest ([COMBAT_C2.md](COMBAT_C2.md)) |
| 36 | `feat/map-01-ffa-ammo` | 35 | Weapons kept until a swap or death, and a reload for the Aurum |
| none | `feat/map-01-phase-c2b` | 36 | C2B, paused and unfinished. Not reviewed |
| 37 | `feat/phase-2.3-one-build` | 36 (with 33 inside) | Free-for-all and all the weapon work in one |
| 38 | `feat/map-02-one-build` | 37 (with both of Codex's inside) | **Everything in one:** Lantern Bend with the finished weapons. What he plays from here |

**Two departments work on this** (the owner, 1 January 2027). **ChatGPT Codex leads maps, level design, environment art, lighting and all audio. Claude leads combat, weapons, movement, animation, physics, networking, bots, cameras, the HUD and performance**, and gives an independent critique of each map before a big step. Changes to shared systems are coordinated through him. Nobody pushes to the other's branch. Whoever starts something new first merges the other's newest branch into their own, and
loses nothing from either. What there is to hear: [AUDIO_EVENTS.md](AUDIO_EVENTS.md).

- **Start new work on a new branch from the newest number**, with a pull request into it.
- **If he asks for merging:** in dependency order, with *Create a merge commit*. **Not squash and not rebase**: either rewrites the commits the next
  branch is built on, and every later pull request conflicts. Or point the last one at `main` and merge only that; it is the same code.
- `scratch/pace-before` on GitHub is a leftover timing experiment of Claude's. Nothing needs it. It could not be deleted from the session; he can.

## Where it stands

Phase 1.95 has eight checkpoints, A to H (IDENTITY.md). **A and B are done. Most of D is built. H is half built** (highlights). He then put terrain,
maps and events first, and those are built as far as he has asked. **C, E, F, G and the rest of H have not been started.** What works, in detail, and what
is left: PROGRESS.md and ROADMAP.md.

**Phase 1.96 is two briefs he sent on 26 December**, saved whole: [MOVEMENT_BRIEF.md](MOVEMENT_BRIEF.md) first (built), then [MAP_QUALITY_BRIEF.md](MAP_QUALITY_BRIEF.md) (the audit is done, in
[MAP_QUALITY.md](MAP_QUALITY.md), and so is a first pass over The Scrapyard; he has not said yet whether that is the standard). In the middle of it he asked for the camera to be behind the player, which is built. Six ideas for maps are in [FUTURE_MAPS.md](FUTURE_MAPS.md): **ideas, not orders**.

**Phase 1.98 is his brief of the evening of 26 December**: more weapons, and "unexpected combinations and physical chain reactions". Its first checkpoint is PR 22 and its second is the chair, label and goose branch, so the five he approved are all built. Next in it:
whatever he picks from seventeen ideas (**not approved**). The list, with what each one is, is ITEM_CATALOG.md; the order is in ROADMAP.md. He wrote of "detailed descriptions provided with this prompt" for the five. They did not arrive, he was asked for them, and he said "looks good can you keep working" instead. So the five are designed from one line each. If the descriptions turn up, compare.

**Before that:** he saw PR 14's maps ("Those all look great so far") and asked for all of them to be refined overnight. That is PR 15. On the morning of
the 26th he was sent the game, a tour and a sheet of pictures, and asked which map is his favorite and which is the weakest. He answered on the 26th: very happy with the variety, no more maps for now, make these ones better.

## What the owner has said

His two briefs are here whole: [PHASE_BRIEF.md](PHASE_BRIEF.md) and [TERRAIN_BRIEF.md](TERRAIN_BRIEF.md). Since then, oldest first. These win over the briefs.

| He said | So |
| --- | --- |
| After playing it: "Accept the C1 work as a starting point for testing". "The current balance remains provisional". "A usable weapon must never enter the generic prop carry path." "My playtest problem was being repeatedly thrown around without a chance to decide anything." | [COMBAT_C2_BRIEF.md](COMBAT_C2_BRIEF.md), whole. Three checkpoints, **one at a time, on his word each time**. The last sentence is C2C's, and nothing about knockback has been changed yet |
| He "officially approve[s] the Phase B playable greybox and The Well layout". "Some weapons should genuinely be frightening to encounter." "Do not permanently apply experimental balance changes to production defaults until I review them." | [COMBAT_C1_BRIEF.md](COMBAT_C1_BRIEF.md), whole. Everything new about damage and where weapons come up is a **trial**, and off |
| "The main combat experience will now be a dedicated free-for-all deathmatch." "Do not implement capture ring locations on Dead Letter." "I want quality to determine when this phase is complete" | FREE_FOR_ALL.md, and his two messages whole in [FREE_FOR_ALL_BRIEF.md](FREE_FOR_ALL_BRIEF.md). **He approved The Well** |
| "We are restarting the multiplayer map lineup." "The environment should take itself seriously." "I would rather spend several sessions getting one exceptional map right" | [MAP_DESIGN_STANDARDS.md](MAP_DESIGN_STANDARDS.md), and Dead Letter one phase at a time |
| Weapons with "very similar mechanics / feelings" to the most famous ones in games, and then: "They should be cool more so than funny" | Fourteen of them, **with no jokes in them** (HALL_OF_FAME.md). Everything else stays silly |
| "I like the camera", then on 26 December: "I want to change the camera view to being 3rd person where the camera follows your character from behind like Fortnite" | **Behind is the default now.** The old one is kept in Settings (CAMERA.md) |
| "Too many weapons spawn". "I want players to appreciate and experiment with whatever they find" | Balanced supply, five settings (WEAPONS.md) |
| "it's just a kill feed like in call of duty, there shouldn't be a giant text box that pops up for when someone dies" | One line, top right. No box (DECISIONS.md 98) |
| "when you fall off the map you fall for a while and then completely die giving kill credit to whoever hit you last" | 2.6 seconds, then it counts (97) |
| "weapon spawn areas to always be in the same location", an "item platform", "a glowing aura that tells you the item rarity" | Fixed platforms on every map (WEAPONS.md, 99) |
| "I'd also make the healing items a 3d green cross medical symbol instead of food", with "their own locations and unique platforms" | Done (100). Do not bring the pizza back |
| "ChatGPT is now responsible for the creative audio engineering of After Hours". "Do not independently replace custom audio assets with synthesized sounds". "Expose appropriate gameplay events for future audio integration" | [AUDIO_EVENTS.md](AUDIO_EVENTS.md) |
| "those are big improvements the game is in a great state right now" (of the ceilings and The Scrapyard) | That is the standard for the other maps |
| "a UI update where the lobby creation looks much cleaner", "a little preview screenshot of the game" for each map, "an item selector where you can turn on or off items before starting a game" | Set up the night (DECISIONS.md 105, 106; WEAPONS.md) |
| "Camera feels good you are free to continue" | The camera behind you stays. The map audit is done from there |
| The jump is "slightly too low and restrictive" | 1.89 tiles, and Panic Flap (TERRAIN.md) |
| "I approve the guest list" | **Approved, then postponed** until he has reviewed the terrain and maps. Not dropped (GUEST_LIST.md) |
| Interactions "with random things that you might not expect", "the more random the better", "be super random and funny" | Creative freedom, and use it |
| Weapon arrivals "noticeable", "dramatic". "Common should be less common and rare epic and legendary should be more common" | Beams, crates, banners, and the odds in WEAPONS.md. **Keep them** |
| Bat: "fly far backwards and upwards like your character is a baseball". Pan: "straight up". Everything with knockback "over emphasized" | TERRAIN.md, "How hard things hit" |
| "**The bat is perfect for now**" | **Do not change how far it sends people**, by any route: its numbers, gravity, drag, health |
| Gravity "a little more floaty", fast up, "slightly slower" down | `FALL` in `movement.ts` |
| A highlight film like a final killcam: most damage, top killer, most killed, "a couple extra points" | Built (COMBAT.md, Highlights) |
| "Much more space", "a lot of hp and a way to find more", health and cooldown bars, a pickup display | Built (PR 8) |
| "A kill cam forcing you to watch your death and that's how long it takes to respawn ... maybe like 10 seconds" | **Ten seconds and unskippable is his choice**, not a bug |
| About the District: "I want that to be only one of the maps", and "map unique interactions" on every map, "a couple" at least | A test insists on two that no other map has |
| "Let's make maps look finished", and a random event "universal" to every map | PR 12 and 13 |
| Deserts, rain forests, airports, casinos, indoors and outdoors, "fun places" like ones he named from other games | Places are inspiration only. Nothing copied (DECISIONS.md 77) |
| "The more mechanics and niche creative implementations you can add the better". "Unique layouts / map shapes", "different amount of levels", "rooms and other various walls", "every part of the map doesn't need to be open" | The standard for every map (MAPS.md) |

### How he likes to work

- He reads on an **iPhone**, on a Pro plan. **He has no PC to test on**, so never ask him for frame rates or make a PC a condition. Send files that open on a phone.
- Short replies, outcome first, plain words, one question at most. Save and push before anything slow.
- **After a checkpoint, seven things:** what was built, what is not finished, before and after pictures, **real 3D footage** (never the flat view, or a still
  from `npm run still`, passed off as it), measurements and tests, known limits, what to do next.
- Say plainly what was not tested. Never claim that a test proves more than it does.
- He gives creative freedom with *what*, not with *whether*: new modes, merging, spending and publishing are his.

### Keep these whatever else changes

The Corner and The Strip as places to play. Classic and Mayhem. All eight owls, equal in hitbox, timing and ability. Reconnecting. Controllers. The flat 2D
view and touch controls. The three humor levels. The satisfying size of explosions. Everything marked approved above.

Also his: original work only, no real brands or emblems; fun without alcohol, nothing asks anybody to drink (the bar says JUICE); no AI services
during play; and not without asking: React Three Fiber, Drei, react-three-rapier, Blender MCP, Lemo-Opuscar.

## Things a new session might undo by accident

1. **The bat.** `terrain.test.ts` holds it to the inch now: 15.1 tiles. Anything that changes falling, drag or `SPENT` changes the bat.
2. **Lists that travel**: `WEAPONS`, `THINGS`, `ZONE_KINDS`, `SNACKS`. They are sent by position. Add at the end, never sort or remove.
3. **`PROTOCOL_VERSION`** (20) goes up whenever the shape of a message does.
4. **A layout and its art are two files.** Change `sim/chaos/<map>.ts` and you must run `npm run models -- <map>` and commit the `.glb`. A test fails if you forget.
5. **Shared coordinates.** The Strip and The Roost District contain The Corner at the same coordinates, and the lobby, bouncer and waiting places rely on it. The
   Scrapyard contains the old test yard the same way, and about fifteen tests and eleven film scenes are staged on it.
6. **Names that look wrong.** The Scrapyard's id is `yard`, Classic's file is `lastSlice.ts`, The Strip's added art is `avenue.glb`. Ids travel, so leave them.
7. **Never script a pair.** No "when a taxi hits a hydrant". Give the thing a property (COMBAT.md, "The one rule").
8. **Things that run on the clock are not sent.** Lifts, belts, trains, the press, the big wheel. They must stay a function of the tick alone.
9. **`Rng`, never `Math.random`,** in `src/shared/sim`, and never a clock.
10. **The four pinned chain reactions break when physics changes.** That is expected: `npm run chains` finds them again. Do not loosen the tests.
11. **Limits** in `chaos/settings.ts` are there for the server's sake. Measure before raising one.
12. **The flat view looks unfinished on purpose.** It is a fallback: fixes, not features.
13. **`types/vendor.d.ts`** is a stand-in, not a mistake. Replace it only with the real packages, in a session that has npm.
14. **The portable file loads Three.js from jsdelivr. The real game must not** load anything from other sites.
15. **`.github/films.json`** starts several long GitHub jobs whenever it changes on a pushed branch. Change it only to film something.
16. **The care package has a heart, not a red cross**, and Windows 98's screens are drawn for this game. Real emblems are not ours.
17. **The Hall of Fame is not funny.** He asked for that. No puns in those fourteen, and no making them look more like the originals either.

## Installing, testing, filming

Node 24 is what GitHub uses; 22 works. `npm ci`, then:

| To | Run |
| --- | --- |
| Check types, unit and network tests, and build | `npm run check` |
| The same tests, when `npm test` stops at once with `AbortError` (its two printers sharing one file) | `node --import tsx --test --test-reporter=dot "tests/unit/*.test.ts" "tests/integration/*.test.ts"` |
| Run the browser tests | `npm run test:e2e` (first time `npx playwright install chromium`) |
| Play | `npm run dev`, then `npm run bots -- CODE 7`, or add computer players in the lobby |
| Make the file he plays on his phone | `npm run portable` (`-- --start=ffa:deadletter` opens on a mode and a map), and `npm run portable -- --yard` for the tour of 65 scenes. Send both with their names unchanged |
| Film | `npm run film -- staged:claw --you=1` for one scene, `-- round --map=casino --you=0` for a round. Needs ffmpeg |
| Film the built game | `npm run build`, then `npm run record -- hands --dry` and without `--dry`. Everything on the screen, the real server and real keys, staged, silent, about four seconds a frame |
| Take pictures | the same with `--still=2,5` |
| Compare before and after | `npm run baseline -- before`, then `-- after` |

Scenes are in `scripts/film/tricks.ts` (54, one or more for every map), `yard.ts` (11) and `staged.ts` (weapons and the street). Every option is listed at the top of `scripts/film.ts`.

**Without a graphics card** 3D takes about a second a frame: film a few seconds, run it in the background, and keep the turn open until it ends.

**If npm says it cannot find `registry.npmjs.org`**, it may only be going round the proxy: `export NO_PROXY=localhost NPM_CONFIG_NOPROXY=localhost`, then `npm ci`. That worked on 26 December, after he turned the setting on, and films from GitHub could be downloaded too.

**If npm is refused**, he can allow package managers in Claude's settings under Capabilities, and start a new chat. Do not go round it. Until then:

- Look for `/opt/npm-tools/node_modules` and `/opt/node-tools/node_modules`, and link what is there into `node_modules`. Everything but Three.js was there on 25 and 26 December.
- Then these work: all rules, server and network tests (**578 of 582; the four files that fail are `extras`, `finale`, `render3d` and `terrain3d`, because they need
  Three.js**), `npm run models`, `npm run portable`, and three tools made for this: `npm run still -- casino` (a picture from the built models), `npm run plan -- manor`
  (a floor plan as text, and what cannot be reached) and `npm run flat` (part of a round on every map in a real browser, in the flat view).
- **GitHub does the rest.** It runs everything on every pull request, 25 to 35 minutes. To film there, edit `.github/films.json` and push. What a check complains about can be
  read with `gh api repos/OWNER/REPO/check-runs/ID/annotations`. Films and logs could not be downloaded from inside those sessions; a person can, from the Actions
  page, for 14 days. The newest set is the "Film" run on `f4d5886`, there until 9 January 2027: each has the phone file it was made from.

## How it is built

One Node process serves the page and runs every room. `src/shared/sim` is the rules, with no screen, socket or clock, and runs on both sides. `src/server` owns rooms and the
truth. `src/client` draws it, twice: `render3d` (the only code that imports Three.js) and `render` (flat). Clients send what is held down; the server decides everything else.
30 ticks and 15 snapshots a second, JSON over one WebSocket, with prediction and interpolation. ARCHITECTURE.md is one page; then NETWORKING.md, COMBAT.md, MAPS.md, RENDERING_3D.md.

| Runs with | Built and tested with |
| --- | --- |
| `express` 5.3.0, `ws` 8.21.3, `zod` 4.6.7, `react` and `react-dom` 19.2.8, `three` 0.188.0 | `typescript` 6.0.3, `esbuild` 0.28.2, `tsx` 4.23.15, `playwright` 1.63.0, `@types/node`, `@types/three`. ffmpeg for films |

Exact versions, pinned. Everything drawn, sculpted or heard is made by code in this repository, except two open fonts (ASSET_LICENSES.md).

## Decisions worth knowing

All 88, with reasons, are in DECISIONS.md. The ones people ask about:

- **Our own small physics** (13): identical results from identical input, and a cause on every contact, so blame can be traced.
- **The server is the only truth** (2), so nobody can cheat and everybody sees the same joke.
- **Two renderers behind one interface** (18, 19): 3D for the game, flat for machines without WebGL.
- **Models are sculpted in code** (20, 21, 70): no Blender was available, there are no textures, and floors come from the same list people walk on.
- **More health instead of less damage** (56), and **over the edge is a price, not a sentence** (57): because the bat may not change.
- **The kill cam and highlights are your own browser's recording** (58): they cost the server nothing.
- **A map is data** (35, 51, 63, 78, 79): floors, doors, levers and machines are properties any map can use.
- **Big events belong to no map** (67), so a new map gets all five for free.
- **Computer players pull levers** (81), because he plays alone.

## Known bugs and worries

**Bugs:** none known in the game. PROGRESS.md lists its limits. One test, "two players walk up to each other and fight", timed out once on a slow GitHub machine and then hung for 40
minutes. It now waits longer and cannot hang.

1. **The stack.** Two dozen unmerged pull requests. A fix in an early one means carrying it through all the later ones, so put fixes on the newest branch.
2. **Real speed in 3D is unknown.** Drawn in software: up to 233 draw calls and 1.24 million triangles on any map, against 400 allowed calls. If a PC struggles, look first at antialiasing plus glow, then triangles.
3. **The server works harder than it did.** One full room now takes 10 to 13% of a core here (it was 9%), and 131 MB. The free host allows about 10% of one. Measure there first (TESTING.md).
4. **The models are big**: 121 MB in the repository, 19 MB as sent, about 1.2 MB of that for each map when it is first played. Every rebuild adds megabytes to the history for good, so commit a `.glb` once, when it is finished.
5. **Fights may be too rare on the bigger maps.** Between computer players, knock-outs a minute each: 1.9 on The Corner, 0.3 to 1.2 on the rest, The Canal lowest. People will differ.
6. **Clutter comes back.** Every new thing competes with seeing yourself. Run `npm run baseline` and keep "You clear" from falling.
7. **`world.ts` is about 2,270 lines and `stage3.ts` 1,300.** New rules go in files of their own.
8. **Rooms start on Unfiltered humor**, which swears. Fine among friends; decide before strangers get a link. **Rooms live in memory**: a restart ends every game.

## Never tested

- **No two people have ever played it together.** He has played alone against computer players, on his phone. Fun, balance and pace come from bots.
- **He has not said anything about PR 15's maps yet.** On 26 December a session could draw the real game for the first time since PR 5, and looked at pictures of every map but The Strip.
- 3D on a real graphics card in a desktop browser, so frame rate; 3D in Firefox, Safari on a Mac, or Edge.
- Sound and music by ear, rumble, and a real controller. A pretend one passes.
- Deployment, the free host under load, real networks. Lag is simulated.
- A model from Blender. The way in exists.

## What did not come along

The earlier chats, and the films and pictures in them. Everything he asked for in them is on this page or in the two briefs. The last session's scratch tools that were worth
keeping are `still`, `plan` and `flat`.

# The map quality brief, in the owner's words

Sent on 26 December 2026. All of it, unedited. [MOVEMENT_BRIEF.md](MOVEMENT_BRIEF.md) is done first, then this: audit, then flagship maps, The Scrapyard first.
**The branch it names is old.** The newest one is in [HANDOFF.md](HANDOFF.md).

---

Continue development of After Hours in:

stephenhitchy/Claude-Game

The newest work I have reviewed is PR #15 on:

feat/phase-1.95-rooms-and-levels

Before making changes, inspect the current GitHub branches,
pull requests and commit history to confirm whether anything
newer exists.

IMPORTANT:

HANDOFF.md appears to contain outdated branch information.
Reconcile it with PROGRESS.md, the actual repository and the
latest pull request before proceeding.

Read:

AGENTS.md
PROGRESS.md
HANDOFF.md
MAPS.md
GAME_DESIGN.md
IDENTITY.md
ART_DIRECTION.md
TERRAIN.md
PERFORMANCE.md
COMBAT.md
GUEST_LIST.md

Inspect the actual game, renderer, simulation, map data,
model generation scripts, lighting and tests.

==================================================
NEW DEVELOPMENT DIRECTION
==================================================

I am very happy with the variety and creativity of the
thirteen current maps.

I do not want additional maps at this time.

I want a dedicated quality, art direction, environmental
storytelling and level design refinement phase.

The game has accumulated an impressive number of mechanics,
but I still feel the environments could become substantially
more memorable, immersive, visually polished and distinctive.

The objective is to make existing maps feel individually
authored and commercially polished.

Prioritize:

1. Fun with friends.
2. Recognizable environmental identity.
3. Creative physical interactions.
4. Visual clarity.
5. Meaningful terrain.
6. Memorable multiplayer situations.
7. Dynamic environmental transformations.
8. Performance.
9. Visual polish.

Preserve all existing maps and working mechanics.

Preserve the current baseball bat behavior. I like it.

Preserve the current camera improvements unless measurements
or visual inspection identify a specific problem.

Do not begin racing, The Guest List or additional game modes
during this checkpoint.

Do not merge or deploy without my approval.

==================================================
CHECKPOINT 1 — ACTUALLY LOOK AT THE GAME
==================================================

The latest PR reports that no person has inspected its
newest map changes moving in actual 3D.

Prioritize obtaining real visual evidence.

Run the actual Three.js renderer with existing dependencies.

Capture representative gameplay footage for all thirteen
maps using the actual player-following camera.

Include an overhead establishing shot and gameplay footage.

Show the following where applicable:

- A normal eight-player fight.
- Jumping and gliding.
- Each map's signature interactions.
- Traversal between elevations.
- Indoor visibility.
- Environmental destruction.
- Major environmental events.
- The final twenty seconds.
- The map after substantial destruction.

Use repeatable scenarios and real simulation.

Do not substitute manually posed models, simplified 2D
footage or isolated model viewers for actual gameplay.

The recent GitHub Film workflow primarily generated portable
HTML builds. Add downloadable MP4 demonstrations and still
screenshots to future review artifacts.

If local rendering is unavailable, use the existing GitHub
Actions infrastructure and clearly document what was
actually inspected.

Do not confuse automated rendering success with visual
quality approval.

==================================================
CHECKPOINT 2 — CRITICAL MAP AUDIT
==================================================

Critically evaluate every existing map.

For each map identify:

- What immediately identifies the location.
- Its most memorable mechanic.
- Its weakest visual area.
- Its weakest gameplay area.
- Repetitive geometry or decoration.
- Areas that look like a rectangular floating board.
- Underused space.
- Excessive clutter.
- Confusing elevation.
- Unclear interactive objects.
- Opportunities for emergent physical comedy.
- Opportunities for meaningful risk versus reward.
- Opportunities for transformation.
- Performance concerns.

Evaluate whether a new player could understand what is
interactive without reading the source code or map tips.

Bots currently have direct knowledge of interactive objects,
so their ability to activate machinery is insufficient
evidence of human discoverability.

Be critical of your own previous work.

Do not assume that more mechanics automatically make a map
better.

==================================================
CHECKPOINT 3 — ENVIRONMENTAL ART DIRECTION
==================================================

Retain the stylized isometric miniature world aesthetic.

Improve it through deliberate materials, lighting,
proportions, silhouettes and environmental storytelling.

Reduce the impression that every map occupies a
rectangular board surrounded by empty space.

Create the illusion that the environment continues beyond
the playable boundaries.

Use inexpensive distant geometry, skyline silhouettes,
background movement and appropriate atmospheric details.

Avoid excessive uniformity.

Introduce:

- Irregular terrain.
- Curved routes.
- Asymmetrical buildings.
- Different architectural silhouettes.
- Varied elevation.
- Sloped streets.
- Uneven rock formations.
- Crooked industrial structures.
- Organic vegetation.
- Environmental wear.
- Visible structural supports.
- Deliberate negative space.
- Distinct visual landmarks.

Separate visual information into three levels:

Background atmosphere:
Lower contrast and restrained detail.

Playable surfaces:
Clear geometry, strong edge readability and controlled
surface patterns.

Interactive objects:
Recognizable proportions, intentional motion, distinctive
materials and contextual lighting.

The local player, threats and objectives remain the most
visually important elements.

Improve materials using appropriate stylized roughness,
beveled edges, contact shadows, surface variation,
environmental wear and restrained texture detail.

Avoid excessive bloom, depth of field, camera shake and
postprocessing.

==================================================
INTERACTION LANGUAGE
==================================================

Develop consistent environmental communication across maps.

Examples:

Yellow handles for important switches.
Visible cracks for breakable structures.
Subtle movement for unstable supports.
Blue sparks for electrical hazards.
Gold highlights for valuable opportunities.
Recognizable elastic movement for bouncy surfaces.
Animated hazard stripes for dangerous machinery.
Visible warning indicators for incoming threats.

Include non-color cues.

Make players able to discover interactions naturally.

Do not cover the screen with text prompts.

==================================================
CHECKPOINT 4 — THREE FLAGSHIP MAPS
==================================================

Before refining all thirteen maps, establish a higher
quality standard using three flagship environments.

1. THE SCRAPYARD

Make this the definitive environmental physics map.

Preserve Biscuit, the magnet, the weapon-upgrading
compactor and the existing machinery.

Improve:

- Irregular mountains of crushed vehicles.
- Bent fencing and industrial debris.
- Large industrial silhouettes.
- Elevated conveyor routes.
- Suspended vehicles.
- Oil stains and wet metal.
- An excavation pit.
- A functioning junkyard crane.
- Collapsible vehicle stacks.
- Biscuit's personality, doghouse and reactions.
- Industrial lighting, steam and sparks.

Prototype a major environmental transformation that
changes traversal routes as machinery activates and
debris shifts.

2. QUIET HOURS

Make this the strongest indoor environmental storytelling map.

Preserve secret portraits, doors, bookcases, armor,
the chandelier, midnight, piano and poltergeist.

Improve:

- A dramatic entrance hall.
- A recognizable grand staircase.
- Distinct room identities.
- A library with physical shelves and ladders.
- A basement wine cellar.
- A greenhouse.
- An oversized dining room.
- A functioning dumbwaiter.
- An attic with weak floorboards.
- Unusual paintings and family history.
- Environmental reactions to the players.

Explore a midnight transformation where the house wakes
up, secret routes open, selected structures move and the
room connections change.

Preserve understandable navigation and escape routes.

3. THE PENTHOUSE

Make this the definitive aerial traversal and visual
spectacle map.

Preserve the two towers, helicopter, infinity pool,
diving boards and breakable glass bridge.

Improve:

- More distinct tower silhouettes and heights.
- External glass elevator.
- Playable window-cleaning platform.
- Luxury interiors and ridiculous decorations.
- Suspended rooftop furniture.
- Giant breakable aquarium.
- Neighboring rooftop parties.
- More dramatic visible city depth.
- Water spilling between elevations.
- Opportunities to use balloons and plungers.

Explore a helicopter departure sequence that creates
wind, swinging cargo, temporary traversal opportunities
and ridiculous physical interactions.

==================================================
ENVIRONMENTAL TRANSFORMATIONS
==================================================

I want the geographical layout of maps to change during
gameplay.

Existing random events and weapons should remain.

However, explore major map-specific events that change
routes, accessibility, environmental hazards and terrain.

Examples:

The Scrapyard — industrial machinery changes the layout.

Quiet Hours — the mansion rearranges at midnight.

The Penthouse — helicopter departure and rooftop damage.

Gate 13 — aircraft departure and retracting boarding bridge.

The Canal — rising water and floating platforms.

High Noon — a train changes the town's environment.

The Understory — a giant tree falls across the river.

Fool's Gold — an unstable treasure chamber opens.

The Building Site — a damaged building section tilts.

The Strip — a parade introduces moving platforms.

All In — jackpot changes casino machinery.

The Roost District — a nightclub blackout.

The Corner — its arcade and street attractions malfunction.

Treat these as creative directions for future development.

Do not implement thirteen large transformations immediately.

Prefer player-triggered changes and believable physical
interactions.

Communicate important changes in advance.

Avoid unavoidable deaths, inaccessible objectives and
trapped players.

Ensure every transition works with server authority,
prediction, reconnecting, bots and multiplayer synchronization.

==================================================
RISK AND REWARD
==================================================

The Scrapyard weapon compactor is a particularly good example
of the direction I want.

Players should voluntarily approach dangerous situations
because they offer a meaningful reward.

Create a proposal for one map-specific risk-versus-reward
interaction per map.

The other players should have opportunities to observe,
interfere, sabotage and steal the reward.

Examples:

Stand on an accelerating roulette wheel to earn loot.

Rob a moving train.

Break into the penthouse safe.

Ride a crane to retrieve a legendary item.

Explore the haunted basement for a cursed weapon.

Mine an unstable gold deposit.

Board a passing cargo ship.

Climb to the top of the giant forest tree.

Remain inside a departing aircraft to obtain rare luggage.

Preserve existing scoring until these mechanics can be
tested separately.

==================================================
A LIVING WORLD
==================================================

Introduce inexpensive visual background activity.

Examples:

Casino patrons reacting to jackpots.

Construction workers watching disasters.

Luggage being transported around Gate 13.

Guests filming rooftop fights.

Mine workers abandoning dangerous machinery.

Wildlife scattering in the forest.

Distant traffic and trains.

Employees attempting to clean up after players.

Give important locations recurring environmental characters
with recognizable personalities where appropriate.

Biscuit is an excellent example.

Limit simulation and animation costs.

Background characters do not require full combat AI.

==================================================
PERFORMANCE AUDIT
==================================================

The recent Film workflow reported up to 969,000 rendered
triangles and 176 draw calls during the All In desktop
test on the low graphics configuration.

Investigate where that cost comes from.

Separate the following:

- Static map geometry.
- Characters.
- Equipment.
- Effects.
- Debris.
- Shadows.
- Offscreen objects.
- Repeated rendering passes.

Check frustum culling, distance-based detail, repeated
materials, static batching, instancing, particle pooling
and unnecessary geometry.

Measure before and after each major change.

Preserve the goal of stable 60 FPS on reasonable gaming PCs.

Software rendering measurements must be labeled separately.

Do not sacrifice visual quality indiscriminately to reduce
triangle counts. Identify actual bottlenecks.

==================================================
GAMEPLAY AND PRESENTATION REVIEW
==================================================

Review the current fixed automatic map rotation.

Propose a randomized rotation that avoids recently played
maps and supports different player counts.

Design a future three-map voting screen with actual map
previews, signature mechanics and visible player votes.

Review the ten-second knockout period and the frequency
of final twenty-second machinery activations.

Investigate repeated loss of control, excessive stun chains,
visual obstruction, excessive randomness and time spent
waiting.

Do not change established balance permanently without
comparison measurements.

==================================================
WORKFLOW AND DELIVERABLES
==================================================

This is a phased quality improvement project.

Do not attempt to complete everything in one session.

Start by updating the repository's direction and conducting
the actual 3D visual review.

Create MAP_QUALITY.md documenting the audit, design standards
and prioritized improvements.

Then implement the first meaningful refinement of
The Scrapyard as a flagship example.

Preserve the original for visual and gameplay comparisons.

Provide:

1. Before-and-after overhead screenshots.
2. Before-and-after screenshots from the player's camera.
3. Actual 3D gameplay video.
4. Examples of environmental interactions.
5. Performance measurements.
6. The existing tests and any new regression tests.
7. Remaining problems.
8. Your honest assessment of whether the change improved
   the game.

Prioritize depth over quantity.

I would prefer three extraordinary maps used to establish
a visual and gameplay standard before applying those
improvements across the remaining collection.

Do not make another map, start racing, merge or deploy
without approval.
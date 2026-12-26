# The terrain brief, in the owner's words

Sent on 25 December 2026. This is the whole of it, unedited, so that nothing depends on somebody's summary.
What has been done about it, and how it works, is in [TERRAIN.md](TERRAIN.md). Where the two disagree, this wins.
**The branch it names is old.** The newest one is in [HANDOFF.md](HANDOFF.md).

He added this the same afternoon:

> I'd like to also add sense we are implementing an xyz system we should have a bunch of verticallity with the map, and make
> some of the weapons have much more knockback and verticality. For example, if you get hit by a bat you should fly far
> backwards and upwards like your character is a baseball. Think of a high percent character in super smash bros. If you get hit
> by a frying pan you should fly straight up with a little knockback, can we change the swing to match that too. Can we also make
> anything that you expect to have knockback like an explosion or a gunshot have more knockback I'd love for things to be over
> emphasized in all these areas

```text
Continue development of After Hours in:

stephenhitchy/Claude-Game

Current development branch:
feat/phase-1.95-weapons-street

Read HANDOFF.md, AGENTS.md, PROGRESS.md, IDENTITY.md,
GUEST_LIST.md, COMBAT.md, PERFORMANCE.md and the relevant
movement, map, simulation, rendering and networking files.

Inspect the existing implementation before making changes.

IMPORTANT CHANGE IN DEVELOPMENT PRIORITIES

I am temporarily postponing The Guest List.

The Guest List is still approved and should remain documented.
However, I want to establish a substantially improved movement
system, true three-dimensional gameplay, interactive terrain
and a completely redesigned flagship map first.

Do not start racing or other game modes.

Create an updated development plan for Phase 1.95 D1–D6.

Preserve the working version of the game and existing maps.

Continue using separate development branches and pull requests.
Do not merge, deploy, purchase services or publish anything
without my authorization.

==================================================
CREATIVE DIRECTION
==================================================

After Hours is a multiplayer physical-comedy party game about
eight dysfunctional owls trying to get into an exclusive
nightclub during an increasingly disastrous night out.

The weapons introduced in PR #5 are an excellent direction.

I particularly like Googly Eyes, Party Balloons, Plunger on
a Rope, environmental chain reactions, falling objects,
manholes and the ability to throw ordinary objects.

However, I feel the existing maps are too flat, rectangular,
predictable and spatially restrictive.

I want terrain and geography to become central gameplay systems.

Players should constantly discover creative uses for their
surroundings, weapons and movement abilities.

The environment should create memorable multiplayer stories,
unexpected deaths, betrayals, opportunities for skill,
ridiculous escapes and physical comedy.

Take broad mechanical inspiration from:

- Gang Beasts for physical comedy.
- Party Animals for weight and animation.
- Human: Fall Flat for environmental interaction.
- Power Stone 2 for multilevel arenas.
- Pummel Party for betrayal.
- Fall Guys for readable platforming.
- Worms for environmental consequences.
- Overcooked for evolving environments.

Create original characters, maps, assets and mechanics.
Do not reproduce existing games or their protected assets.

Maintain After Hours' original nightlife identity.

==================================================
CHECKPOINT 0 — VERIFY PR #5
==================================================

Before implementing new features, install the existing
dependencies, run the project's checks and capture footage
of PR #5 in the actual Three.js 3D renderer.

The previous session could not install the renderer.

Review every new weapon, delivery animation, environmental
interaction, character reaction and visual effect.

Specifically inspect:

- Googly Eyes and animated objects.
- Party Balloons on characters and vehicles.
- Expired Energy Drink and oversized characters.
- Carrying and throwing vehicles.
- Disco Grenade.
- Plunger on a Rope.
- Falling crates and delivery beams.
- Neighbors throwing objects.
- Manhole transportation.
- Electrical and fire propagation.
- Eight-player visual clarity.

Fix obvious visual defects.

Measure and document the existing performance baseline.

Check the known respawn camera problem and overlapping
comic text described in HANDOFF.md.

Do not represent software-rendered footage as proof of real
PC performance.

==================================================
CHECKPOINT D1 — TRUE 3D MOVEMENT
==================================================

Review the current movement implementation.

The existing simulation already has x, y, z, vx, vy, vz,
gravity, airborne movement and height clearance.

However, it assumes the ground is at zero elevation.

Replace that assumption with support for arbitrary walkable
surface elevations.

The simulation must understand:

- Absolute world height.
- Current supporting surface.
- Height above supporting ground.
- Grounded and airborne state.
- Vertical velocity.
- Falling distance.
- Floor elevation.
- Ceiling clearance.
- Surface normals where applicable.
- Moving platform velocity.
- Previous support and landing transitions.

Audit every existing use of z, vz and assumptions that
z equals zero means grounded.

This includes belly flops, attacks, movement, stun,
explosions, balloons, knockback, object pickup, projectiles,
respawning, manholes, fire, electricity, rendering,
camera tracking and AI.

Standing on an elevated platform must behave correctly.

Players on different floors must not attack or collide
through solid structures.

Avoid replacing the existing networking and simulation
architecture unnecessarily.

Keep game rules server-authoritative and shared movement
prediction consistent.

Evaluate the existing custom physics implementation before
proposing any new physics engine or major dependency.

==================================================
PLAYER-CONTROLLED JUMPING
==================================================

Implement a responsive and forgiving jump.

Default controls:

WASD — movement
Mouse — aim
Space — jump
Shift — dash
Left click — attack
Right click — secondary weapon action
E — pick up, interact or throw
T — taunt

Preserve remapping and controller support.

Provide a migration path for existing key bindings.

Maintain existing touch support without prioritizing
additional mobile development.

Initial movement tuning targets:

- Maximum jump height approximately 1.3–1.5 tiles.
- Total normal jump duration approximately 0.7 seconds.
- Running jump approximately 3.5–4 tiles.
- Initial upward velocity approximately 8 tiles/second
  with existing gravity, subject to simulation testing.
- Coyote time approximately 100 milliseconds.
- Jump buffering approximately 120 milliseconds.
- Responsive directional air control.
- Reliable landing on platforms.
- Forgiving platform edges.
- Minimal unwanted bouncing during voluntary jumps.

Differentiate voluntary jumping from being violently
launched by an explosion or attack.

Keep exaggerated rebounds for involuntary impacts.

Implement a limited wing-assisted glide.

Holding jump while descending briefly reduces falling speed.
The glide refreshes upon landing.
It cannot provide unlimited flight.
Major impacts interrupt it.

Every character has identical gameplay capabilities but
different movement animations.

Greg barely attempts to flap.
Mochi stretches and squishes.
Big Tony flaps desperately.
Two Guys opens the trench coat like a parachute.
Windows 98 deploys malfunctioning mechanical wings.
Kevin reacts cosmetically late.
Vex makes everything unnecessarily dramatic.
Pablo's companion reacts independently.

Expand the existing belly flop.

Use actual falling distance and height above the receiving
surface to determine its impact.

Cap damage and knockback.
Telegraph dangerous landings.
Keep ordinary jumps useful without creating endless
belly-flop spam.

Design for future ledge grabbing, wall impacts and
grappling without requiring them all immediately.

==================================================
CHECKPOINT D2 — TERRAIN SYSTEM
==================================================

Build a reusable terrain and surface system that supports:

- Walkable rooftops.
- Vehicle roofs.
- Multiple overlapping floors.
- Elevated platforms.
- Ramps and slopes.
- Staircases.
- Bridges.
- Balconies.
- Underground passages.
- Low obstacles.
- Moving platforms.
- Elevators.
- Breakable surfaces.
- Destructible supports.
- Temporary traversal routes.
- Conveyor belts or escalators.
- Launch pads.
- Bouncy surfaces.

Use a shared data representation for simulation,
collision, rendering, navigation and prediction.

Do not maintain unrelated visual and physical maps.

Ensure players can:

- Walk underneath a bridge while someone stands on it.
- Jump onto a vehicle.
- Ride a moving platform.
- Walk up and down ramps.
- Fall from a destroyed platform.
- Throw an object from one elevation to another.
- Be knocked through a weak railing.
- Land reliably on the intended surface.
- Enter an underground area without hitting players above.

Prevent tunneling, clipping, getting stuck between floors,
falling through platforms, duplicate collision impulses
and inconsistent client/server states.

Ensure elevated objects, weapon deliveries, pickups,
capture objectives and spawn locations are physically valid.

Build a dedicated movement and physics test environment
before authoring the full map.

==================================================
MATERIAL AND ENVIRONMENT SYSTEM
==================================================

Develop consistent physical properties for surfaces
and environmental objects.

Concrete — durable and stable.
Glass — breakable.
Metal — electrically conductive.
Wood — flammable and destructible.
Rubber — bouncy.
Ice — very low friction.
Oil — slippery and flammable.
Water — conductive and capable of carrying objects.
Fabric — cushions falls.
Wet cement — restricts movement.
Inflatables — bouncy and capable of deflating.

Build on existing fire, electricity, destruction and
chain-reaction systems.

Make elevation and connectivity relevant.

Water should be able to move downhill through authored
flow paths.

Electrical propagation should require valid connected
surfaces or objects.

Fire should respect material properties.

Falling objects should land on valid surfaces.

Destroyed supports should be capable of changing access
to elevated areas.

Use bounded, performant gameplay approximations where a
full physical fluid or structural simulation is excessive.

Keep all gameplay effects authoritative.

Never script an entire comedic chain reaction.
Build properties that allow one to happen naturally.

==================================================
CHECKPOINT D3 — THE ROOST DISTRICT
==================================================

Create a new experimental flagship map called
The Roost District.

Preserve The Corner and The Strip.

The current maps are too flat and geographically simple.

Create a substantially larger, interconnected, multilevel
nightlife district with meaningful terrain and distinct
landmarks.

Initial prototype dimensions approximately 40 by 32 tiles,
subject to traversal measurements and playtesting.

Current reference sizes:

The Corner — 18 by 13.
The Strip — 30 by 20.4.

Do not enlarge the map by adding empty pavement.

Increase usable routes, verticality, meaningful open spaces,
combat opportunities and environmental interactions.

The first version must be a playable greybox using simple
geometry.

Establish the gameplay layout before spending time on
detailed art.

Proposed areas:

1. THE ROOST AND CENTRAL PLAZA

A spacious central gathering area.

Include the nightclub, bouncer, velvet ropes, fountain,
VIP balcony, limousine, breakable glass canopy, outdoor
tables and an illuminated dance floor.

Multiple entry routes.

Preserve a suitable location for The Guest List mechanic.

2. MULTILEVEL PARKING GARAGE

Two or three floors, sloped ramps, movable vehicles,
parking barriers, breakable railings, a vehicle lift,
rooftop parking and shortcuts.

Vehicles can roll downhill.
Players can throw objects from elevated floors.
Players can jump between cars.

3. HOTEL AND ROOFTOP POOL

Swimming pool, diving boards, inflatable furniture,
glass railings, rooftop bar, fans, balconies,
service elevator and lounge chairs.

Water can spill onto lower areas.
Diving boards launch players.
Inflatables create temporary platforms.

4. CONSTRUCTION SITE

Scaffolding, rotating crane, suspended beams, cement,
unfinished floors, construction elevator, temporary
bridges and breakable structures.

Players can ride moving beams.
Heavy impacts can damage supports.
A crane can change available traversal opportunities.

5. NEON FOOD MARKET

Restaurants, food trucks, awnings, tables, hanging signs,
cooking oil, delivery vehicles and rooftop dining.

Awnings cushion or bounce falling players.
Food carts can roll.
Cooking oil interacts with slopes and fire.

6. CANAL AND DRAWBRIDGE

Moving boats, water currents, bridges, floating obstacles,
maintenance pathways and drainage exits.

Water should enable entertaining displacement and escapes.

7. OUTDOOR CONCERT

Elevated stage, giant speakers, lighting rig, disco ball,
DJ booth, inflatable decorations and pyrotechnics.

Music-based weapons interact with the environment.

8. UNDERGROUND STATION

Service tunnels, escalators, vending machines, trains,
steam vents, sewer connections and shortcuts.

Treat this as a later extension once overlapping floors
and camera occlusion work reliably.

Build the central plaza, parking garage and one elevated
landmark first.

Do not implement all eight fully detailed districts in
one checkpoint.

Require at least two sensible routes to important elevated
areas.

Avoid dominant camping locations.

Preserve meaningful encounters for 2, 4 and 8 players.
Consider closing outer routes or changing objective placement
for smaller groups.

Keep traversal fast.

Measure actual time between spawn locations, objectives,
combat encounters and The Roost.

==================================================
CHECKPOINT D4 — WEAPONS AND TERRAIN
==================================================

Expand the existing weapons so they can interact with
the new three-dimensional environment.

Plunger on a Rope:
Grapple onto valid environmental anchors.
Pull opponents from elevated positions.
Explore controlled swinging mechanics.

Party Balloons:
Lift objects and players.
Allow temporary floating platforms.
Create aerial positioning opportunities.

Shaken Soda:
Experiment with rocket propulsion across gaps.

Karaoke Mic:
Shatter vulnerable glass.
Activate sound-sensitive environmental objects.
Knock players off elevated surfaces.

Disco Grenade:
Interact with slopes and elevated dance floors.
Review the current duration and consecutive stun behavior.
Avoid excessive loss of player control.

Googly Eyes:
Allow several classes of objects to become animated.
Examples include vending machines, shopping carts,
dumpsters, traffic cones and portable toilets.

Expired Energy Drink:
Allow vehicles to be thrown between elevations and
heavy attacks to damage vulnerable structures.

Baseball Bat:
Redirect airborne objects.

Frying Pan:
Deflect falling objects.

Explosive Duck:
Damage weak structural supports.

Preserve existing weapon identities.

Do not add a large collection of unrelated weapons during
this checkpoint.

Prioritize interactions between the systems we already have.

Continue tracking who initiated every meaningful chain
reaction, the intermediate objects and the final outcome.

==================================================
CAMERA AND VISUAL CLARITY
==================================================

Preserve the current closer isometric camera direction.

The camera must support true vertical gameplay.

Implement:

- Smooth changes in the camera's supporting elevation.
- Stable framing during ordinary jumps.
- Slightly expanded framing during exceptional launches.
- Projected landing indicators.
- Occlusion management for buildings and platforms.
- Cutaway upper floors when entering structures.
- Local player silhouette protection.
- Clearly readable projectile shadows.
- Indicators for threats above and below.
- Elevated aiming assistance.
- Trajectory previews where appropriate.
- Distinct visual differences between walkable surfaces,
  scenery and dangerous terrain.

Flat-view fallback should remain playable and communicate
important floor and elevation information.

Keep the existing visual hierarchy.

Local player first.
Immediate threats second.
Other players third.
Objectives fourth.
Environment fifth.
Cosmetic effects last.

Do not allow scenery, particles, labels or explosions to
regularly obscure the local player.

==================================================
CHECKPOINT D5 — VISUAL IDENTITY
==================================================

The city should feel like a handcrafted miniature nightlife
district with a distinctive identity.

Avoid uniform rectangular layouts, repetitive buildings,
perfectly straight streets and excessive evenly spaced props.

Add deliberate asymmetry, varied building silhouettes,
sloped streets, signage, rooftop furniture, fire escapes,
balconies, ventilation systems, steam, neon, broken fences,
animated advertisements and environmental storytelling.

Give different districts their own lighting palettes,
materials and visual landmarks while maintaining one
cohesive art direction.

Include original comedic business names where appropriate.

Examples:

The Roost
The One Night Stand
Witness Protection Pizza
Public Apology Karaoke
Tow & Behold
Bad Decisions Pharmacy
Probably Fine Construction
High Standards Rooftop Bar
We Know Greg Bail Bonds
Act of Greg Insurance

Some background characters should react to nearby chaos.

Environmental damage should remain visible throughout
the round.

The map should look meaningfully different at the end
of a chaotic round.

Keep readability and performance ahead of decorative detail.

==================================================
CHECKPOINT D6 — TESTING AND BALANCE
==================================================

Extend existing multiplayer tests.

Test:

- Jumping under latency.
- Client prediction and server reconciliation.
- Players standing above and below each other.
- Collisions through floors and ceilings.
- Landing on moving platforms.
- Destroying a platform underneath a player.
- Dropping objects between floors.
- Attacking across elevations.
- Falling into and exiting underground areas.
- Respawning on valid surfaces.
- Reconnecting while airborne.
- Reconnecting on moving platforms.
- Controller input.
- Eight-player destruction scenarios.
- Existing Classic and Mayhem regression tests.
- AI navigation across different elevations.

Bots must understand the terrain.

Include valid routes across ramps, jumps, stairs,
shortcuts, elevators and bridges.

Avoid bots repeatedly walking into walls or off rooftops.

Measure:

- Client frame times.
- Server simulation cost.
- Network traffic.
- Memory use.
- Rendering draw calls.
- Time until first meaningful player interaction.
- Time between player encounters.
- Average travel time to The Roost.
- Knockouts caused by terrain.
- Variety of elimination causes.
- Time spent unable to control a character.
- Frequency of players becoming visually obscured.
- Unreachable objectives.
- Frequency of players becoming stuck.

Target stable 60 FPS on reasonable desktop hardware.

Maintain bounded physics and destruction costs.

Do not claim real hardware performance without testing it.

Re-evaluate The Guest List timing and balance after this
terrain prototype is playable.

==================================================
DEVELOPMENT WORKFLOW
==================================================

This is a multi-checkpoint project designed to fit within
Claude Pro usage limits.

Do not attempt to implement everything in this prompt in
one session.

Record this complete creative and technical direction in
the repository so future sessions can continue accurately.

Update HANDOFF.md, PROGRESS.md and the roadmap.

Start by verifying PR #5 in 3D.

Then implement D1 and the smallest useful D2 terrain test
environment needed to demonstrate jumping and elevated
surfaces.

The first playable demonstration should include:

- Walking up a ramp.
- Jumping onto a parked vehicle.
- Jumping from the vehicle onto an elevated platform.
- Walking underneath another player.
- Jumping from a rooftop.
- Gliding toward a landing point.
- Belly flopping from above.
- Throwing an object between elevations.
- Destroying a platform and falling with it.
- Multiplayer synchronization of these actions.

After each checkpoint provide:

1. What was implemented.
2. What remains incomplete.
3. Before-and-after screenshots.
4. Actual 3D gameplay footage.
5. Performance and test results.
6. Known limitations.
7. Recommended next checkpoint.

Preserve a playable game throughout development.

Do not silently substitute flat-view demonstrations for
requested 3D footage.

Do not move on to The Guest List, racing or another major
game mode until the terrain direction has been reviewed.

The ultimate goal is a multiplayer game where players can
look at an environment, think of something ridiculous to
try, and discover that the game actually allows it.
```

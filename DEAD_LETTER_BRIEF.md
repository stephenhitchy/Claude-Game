# The brief for Dead Letter

The owner's words, 27 December 2026, whole. ChatGPT's kit came with it; its geometry is in `scripts/study/kit.ts` and the review is in [DEAD_LETTER.md](DEAD_LETTER.md).

```text
AFTER HOURS — MULTIPLAYER MAP DEVELOPMENT REBOOT
MAP 01 — DEAD LETTER

You are continuing development of After Hours in
stephenhitchy/Claude-Game.

I am making a significant change to the creative direction
and development methodology of this project.

Read AGENTS.md, HANDOFF.md, PROGRESS.md, DECISIONS.md,
HALL_OF_FAME.md, AUDIO_EVENTS.md and all relevant existing
map, movement, physics, camera and rendering documentation.

Inspect the latest GitHub branches and pull requests before
beginning. Preserve the latest gameplay and ChatGPT audio
engineering work, including the Hall of Fame weapons,
weapon feel improvements and audio PR #29.

Use a new dedicated development branch.

Do not merge, deploy, publish, purchase anything or delete
existing maps.

========================================================
PRIMARY OBJECTIVE
========================================================

We are restarting the multiplayer map lineup.

We will develop ONE map at a time, with a substantially
higher standard of level design, art direction, atmosphere,
combat balance, interaction and polish.

Our first replacement map is DEAD LETTER.

I have attached a development package from ChatGPT
containing preliminary geometry, an interactive floor
plan, navigation checks and implementation notes.

Treat this as an initial design proposal. Critically
evaluate it and improve anything that would benefit
the final game.

You have permission to challenge its dimensions,
architecture, balance, spawn locations, terrain and
layout when you have a good reason.

Preserve the core concept.

QUALITY TAKES PRIORITY OVER SPEED AND CONTENT QUANTITY.

Do not attempt to finish this entire map in one session.

Do not optimize for how many features you can report
as implemented.

Spend your effort making individual features feel
exceptional.

A working feature is not automatically a finished feature.

========================================================
NEW CREATIVE NORTH STAR
========================================================

After Hours is a mature, stylized, late-night multiplayer
action-comedy game intended for adults playing together
with their friends.

The game should be funny, chaotic, competitive, visually
impressive and occasionally ridiculous.

The current artistic direction feels too childish,
toy-like and generically colorful.

We are correcting that.

The environment should take itself seriously.

Most comedy should emerge from physics, player decisions,
unexpected consequences, character reactions, destruction,
environmental storytelling and comedic timing.

Do not make ordinary objects intentionally goofy simply
because this is a party game.

An industrial forklift should look and sound like a
powerful industrial forklift.

The comedy happens when it accidentally launches an owl
through an office window.

Maintain the identity of our existing owl characters.
They are a central part of our game.

The contrast between eccentric owl characters and
believable action environments is intentional.

The Hall of Fame weapons must continue to feel powerful,
dangerous, satisfying and visually impressive.

========================================================
ARTISTIC REFERENCES
========================================================

Research and study the following games where helpful.

THE FINALS
- Environmental destruction
- Materials and lighting
- Physical consequences
- Dynamic combat environments

TEAM FORTRESS 2
- Mature stylized art direction
- Strong silhouettes
- Character personality
- Dark humor

DEEP ROCK GALACTIC
- Industrial atmosphere
- Stylized geometry
- Environmental lighting
- Material differentiation

SIFU
- Architectural composition
- Cinematic color direction
- Dramatic lighting

HALO 3 AND HALO REACH
- Vertical multiplayer spaces
- Memorable architectural landmarks
- Movement routes and weapon control
- Combat readability

CALL OF DUTY MULTIPLAYER
- Believable interiors
- Environmental storytelling
- Cover placement
- Connected rooms
- Combat pacing

QUAKE
- Arena flow
- Pickup placement
- Movement mastery
- Risk and reward

GTA V
- Environmental satire
- Unpredictable physics comedy

These are references for design principles.

Do not copy protected assets, characters, sounds,
specific map layouts, logos or distinctive artwork.

Create an original visual identity for After Hours.

========================================================
VISUAL DIRECTION
========================================================

Target a high-quality stylized 3D action game.

Avoid:
- Excessive rainbow saturation
- Toy-like plastic materials
- Excessively rounded geometry
- Generic low-poly asset pack aesthetics
- Uniform lighting
- Perfectly clean surfaces
- Random decorative clutter
- Oversized cartoon objects without purpose
- Constant visual jokes
- Excessive comic-book text
- Excessive bloom
- Excessive floating UI
- Unnecessary particles
- Environments that look like miniature board games
- Floating platform islands with arbitrary edges

Prioritize:
- Believable architectural scale
- Strong composition
- Controlled color palettes
- Distinct materials
- Industrial construction details
- Intentional imperfections
- Surface wear
- Ambient occlusion
- Contact shadows
- Atmospheric depth
- Selective reflections
- Environmental storytelling
- Strong silhouettes
- Readable traversal paths
- Clear separation between players and scenery
- Detailed foregrounds and backgrounds
- Architecture extending beyond playable boundaries

Everything should have a believable reason to exist.

Large empty spaces should have architectural purpose.

Small spaces should create interesting movement or
combat decisions.

Use visual detail where players will notice it.

Keep combat areas readable.

Do not equate visual quality with polygon count,
particle count or rendering expense.

========================================================
MAP 01 — DEAD LETTER
========================================================

LOCATION:
An enormous overnight industrial mail distribution
facility.

TIME:
2:37 AM.

WEATHER:
A thunderstorm outside.

ATMOSPHERE:
Cold exterior lighting, warm industrial work lights,
heavy machinery, fluorescent offices, dark maintenance
areas, wet loading docks and an enormous ceiling.

The night shift has disappeared.

The machinery is still running.

The building feels occupied, functional and connected
to a much larger industrial complex.

Players should feel like they have entered a real place
where an unbelievably chaotic fight is happening.

Suggested palette:

#121B29 Midnight navy
#465563 Industrial steel
#777871 Worn concrete
#E5A52D Safety yellow
#B93432 Emergency red
#DCE7E5 Fluorescent white
#58B6CB Cold cyan
#E4833D Sodium orange

Use these as a starting direction.

Allow different rooms to have distinctive lighting,
materials and color identities.

Maintain visibility during combat.

========================================================
MAP DESIGN REQUIREMENTS
========================================================

Design primarily for 4–8 players.

Support 2-player matches and accommodate future larger
lobbies where feasible.

The map must work with the current third-person
behind-character camera and overhead camera.

Treat third-person gameplay as a primary design concern.

Study the current movement speed, jump height, wing flap,
dash distance, player collision size, attack ranges,
knockback and weapon damage before determining final
dimensions.

The supplied 42 × 32 layout is a starting point.

Do not blindly scale up existing maps.

Create meaningful playable volume.

Players should be able to fight:
- Inside rooms
- Outside buildings
- Above other players
- Directly below other players
- Across gaps
- Through windows
- Between elevated walkways
- Around moving machinery
- In narrow corridors
- Across larger combat spaces

Include:

1. A memorable central combat area.
2. At least two alternative routes around it.
3. Multiple connected rooms.
4. Three meaningful playable elevations.
5. Long-range opportunities with counterplay.
6. Close-range combat areas.
7. Ambush opportunities.
8. Retreat and healing routes.
9. Skill-based movement shortcuts.
10. Hidden or less obvious routes.
11. Drop-down routes.
12. Areas that support environmental kills.
13. Routes that change during the round.
14. Recognizable landmarks.
15. Opportunities to escape stronger opponents.

Avoid making the whole map visible from any one location.

Avoid long corridors without exits or cover.

Avoid creating dead ends unless the reward justifies
the risk.

Powerful positions should generally have multiple
approaches and weaknesses.

Every major room needs its own gameplay purpose.

========================================================
WEAPON AND HEALTH PLATFORMS
========================================================

Preserve dedicated weapon and healing platforms.

Weapons should feel valuable and scarce.

Use the existing supply settings and rarity systems.

Initial target:
- Five regular weapon platforms
- One premium weapon platform
- Four standard healing stations
- One full healing station

Evaluate these numbers through testing.

The premium platform should be valuable, contested,
visible and difficult to hold indefinitely.

Place the full healing station away from the premium
weapon platform.

Players should need to rotate around the map.

Do not allow a single elevated position to control
every important pickup.

No random weapon supply scattered across the floor.

Keep healing locations recognizable and consistent.

Make empty platforms clearly communicate when an item
will return.

Integrate platforms into the visual environment.

For example, industrial weapon delivery stations,
security lockers and emergency medical equipment.

========================================================
SPAWNING AND FREE-FOR-ALL BALANCE
========================================================

Evaluate the existing spawn system critically.

The current game appears to use initial spawn locations
according to player slot order.

Ensure players do not consistently begin in the same
small section of a larger map.

Provide at least 16 validated spawn candidates.

Consider:
- Enemy distance
- Enemy line of sight
- Recent deaths
- Active projectiles
- Nearby explosives
- Moving machinery
- Environmental hazards
- Available escape routes
- Access to weapons
- Current player distribution
- Elevation
- Spawn camping

Do not consistently reward the same player slot.

Use the existing spawn protection appropriately.

Test 2, 4, 6 and 8-player scenarios.

========================================================
INTERACTIVE TERRAIN
========================================================

Terrain must materially affect gameplay.

The following concepts should be evaluated for Dead Letter.

- Moving conveyor belts
- Reversible conveyor controls
- Destructible glass walkways
- Moving packages
- Industrial fans
- Hanging cargo
- Destructible windows
- Maintenance shortcuts
- Automatic loading bay doors
- Forklifts
- Package launchers
- Large movable containers
- Security scanners
- Breakable railings
- Emergency shutters
- Pneumatic delivery systems

Do not implement every idea automatically.

Choose the interactions that create the most interesting
combat and movement decisions.

Every dangerous interaction should provide readable
warning, appropriate counterplay and satisfying feedback.

Maintain server-authoritative gameplay.

Players should be able to deliberately use terrain
against each other.

Environmental kills should correctly credit the players
responsible for initiating them.

Prefer interactions that combine naturally with the
existing weapon and physics systems.

========================================================
SIGNATURE MECHANIC — EXPRESS DELIVERY
========================================================

Evaluate the following concept after the base map is
proven fun.

An owl can be knocked onto a sorting conveyor, pulled
into an industrial packaging machine, sealed inside a
cardboard shipping box and launched through the facility.

The resulting package can collide with other players,
be redirected, damaged or broken open.

Consider allowing another player to redirect the
destination through a control panel.

The machinery should look like actual industrial
equipment.

The situation itself provides the comedy.

Do not introduce excessive downtime or unavoidable
instant deaths.

Do not implement this during the first blockout.

========================================================
ENVIRONMENTAL STORYTELLING
========================================================

The facility should feel like it had a history before
the players arrived.

Consider:

- Rain against skylights
- Moving industrial machinery
- Ceiling fans
- Shipping containers
- Worn concrete
- Employee lockers
- Offices overlooking production areas
- Coffee cups
- Inspection stickers
- Security cameras
- Safety markings
- Damaged paint
- Maintenance equipment
- Forklift tire tracks
- Exposed infrastructure
- Distant illuminated buildings
- Rain reflecting loading bay lights
- Plastic strip curtains
- Stacked shipping pallets
- Employee break rooms

Environmental humor should be understated and occasional.

Examples:
- A workplace accident counter that resets after deaths.
- A safety report that references actual player behavior.
- A suspiciously neglected employee break room.
- An automated system thanking employees for their
  cooperation after a catastrophic incident.

Avoid making every sign or prop a joke.

========================================================
AUDIO COORDINATION
========================================================

ChatGPT is responsible for audio engineering.

Preserve the latest audio engine and all original assets.

Create detailed event hooks for:
- Machinery activation
- Conveyor movement
- Glass cracking
- Glass destruction
- Moving vehicles
- Environmental destruction
- Player interaction
- Indoor and outdoor transitions
- Different walking materials
- Machinery starting and stopping
- Environmental kills
- Weather and room ambience

Expose position, elevation, velocity, impact strength,
material type and event duration where relevant.

Document these in AUDIO_EVENTS.md.

Do not replace existing custom audio.

========================================================
MANDATORY DEVELOPMENT WORKFLOW
========================================================

These phases must be completed individually.

STOP AFTER EACH PHASE.

Wait for my review before proceeding to the next phase.

Do not interpret general approval of the project as
approval to complete every phase automatically.

Do not rush to reach the final visual version.

PHASE A — RESEARCH AND DESIGN

This is the ONLY phase you should complete now.

1. Audit the existing maps and gameplay systems.
2. Review the attached Dead Letter development kit.
3. Study professional multiplayer map design.
4. Evaluate movement and weapon balance.
5. Identify weaknesses in the supplied proposal.
6. Develop three alternative original layout concepts.
7. Compare their strengths and weaknesses.
8. Recommend a preferred layout with supporting reasons.
9. Produce clear top-down floor plans for each elevation
   of the recommended layout.
10. Identify room purposes, entrances, exits, cover,
    healing, weapon platforms, traversal options,
    sightlines and terrain interactions.
11. Produce an art direction document with visual
    references and a material palette.
12. Estimate performance and technical risks.
13. Define measurable playtesting objectives.

Provide actual visual diagrams wherever possible.

Do not begin final production geometry.

Do not begin the next map.

STOP AND WAIT FOR MY FEEDBACK.

PHASE B — PLAYABLE GREYBOX

Only after explicit approval.

Build the selected layout using inexpensive placeholder
geometry.

Focus exclusively on dimensions, movement, combat,
camera behavior, cover and navigation.

Simple colors and geometry are appropriate.

Produce playable footage from behind the character
and from overhead.

STOP FOR REVIEW.

PHASE C — COMBAT AND MOVEMENT VALIDATION

Run automated and human playtesting.

Evaluate:
- Time until first combat
- Time spent searching for opponents
- Travel times
- Weapon dominance
- Camping
- Spawn fairness
- Unreachable areas
- Escape opportunities
- High-ground control
- Healing availability
- Camera obstruction
- Jump reliability
- Player distribution
- Combat heatmaps
- Death heatmaps
- Pickup heatmaps
- Areas players rarely visit

Compare against the previous maps using equivalent
game settings.

Do not treat passing automated tests as proof of fun.

STOP FOR REVIEW.

PHASE D — ART DIRECTION VERTICAL SLICE

Choose one representative section of the map.

Develop that section to near-final visual quality.

I recommend a section containing part of the sorting
floor, one elevated office, a conveyor, stairs, a window
and a weapon station.

Spend significant effort on:

- Architecture
- Materials
- Lighting
- Scale
- Surface variation
- Shadows
- Environmental effects
- Destruction
- Visual storytelling
- Player readability

Provide at least three screenshots and a short video
from actual gameplay cameras.

Do not decorate the entire map until I approve this
section's artistic direction.

STOP FOR REVIEW.

PHASE E — SIGNATURE INTERACTIONS

Develop and validate the chosen environmental mechanics.

Prove that each interaction is understandable, enjoyable,
synchronized and useful during combat.

STOP FOR REVIEW.

PHASE F — FULL ENVIRONMENT ART

Expand the approved visual direction throughout the
map.

Give individual areas distinctive identities while
maintaining cohesion.

Do not copy and paste identical rooms.

STOP FOR REVIEW.

PHASE G — ENVIRONMENTAL DESTRUCTION AND POLISH

Improve physical feedback, destruction, secondary
animation, material variation, lighting transitions,
weather and environmental effects.

STOP FOR REVIEW.

PHASE H — FINAL VALIDATION

Perform multiplayer, readability, performance,
networking, accessibility and visual testing.

Test on real PC hardware where available.

Target smooth 60 FPS gameplay on reasonable desktop
hardware.

Report all limitations honestly.

Provide a playable build, gameplay footage, final
screenshots, testing results and outstanding issues.

STOP FOR FINAL APPROVAL.

========================================================
PERSISTENT PROJECT DOCUMENTATION
========================================================

Create a permanent map development standard for future
sessions.

Maintain:

MAP_DESIGN_STANDARDS.md
ART_DIRECTION.md
DEAD_LETTER.md
DEAD_LETTER_TESTING.md
DEAD_LETTER_PROGRESS.md

Record:
- Current approved phase
- Decisions and reasoning
- Rejected alternatives
- Known issues
- Owner feedback
- Reference materials
- Required improvements
- Next checkpoint
- Exact branch information

Make it possible to continue in a fresh Claude session
without losing important creative direction.

========================================================
FINAL INSTRUCTION
========================================================

You are responsible for producing an exceptional
multiplayer map.

Be critical of your own work.

Do not assume the first solution is the best.

If something technically works but looks generic,
feels awkward or creates an uninteresting gameplay
experience, identify it and improve it.

Do not describe an untested feature as fun, balanced
or visually successful.

Do not simply agree with my suggestions when you have
evidence that a different approach would improve the game.

Begin PHASE A ONLY.

Take the time necessary to produce a considered,
professional design proposal.

I would rather spend several sessions getting one
exceptional map right than finish another dozen maps
that feel average.
```

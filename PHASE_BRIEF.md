# The Phase 1.95 brief, in the owner's words

Sent at the start of Phase 1.95, 25 December 2026. This is the whole of it, unedited, so that nothing depends on somebody's summary.
What has been done about it is in [IDENTITY.md](IDENTITY.md) (the checkpoints) and [ROADMAP.md](ROADMAP.md). What he has said since, which
wins where the two disagree, is in [HANDOFF.md](HANDOFF.md), "What the owner has said". The other brief is [TERRAIN_BRIEF.md](TERRAIN_BRIEF.md).

---

Continue development of After Hours in stephenhitchy/Claude-Game.

Read AGENTS.md, PROGRESS.md, ROADMAP.md, DECISIONS.md and all
relevant existing design and technical documentation. Inspect
the current branches and pull requests before making changes.

We are introducing Phase 1.95 — Identity, Personality and Game Feel.

Do not begin Phase 2 or racing development yet.

The existing game has made excellent technical progress, but
I am concerned it still feels like a generic multiplayer party
game. I want After Hours to have a recognizable creative
identity, memorable characters, exceptional physical comedy,
readable combat and emergent situations that my friends will
talk about long after playing.

Preserve the working multiplayer architecture, current game
modes, existing characters, controller support, browser support,
server authority, reconnection and existing gameplay systems.

The primary audience is PC players. Preserve existing mobile
support without dedicating additional development or testing
resources to mobile.

Do not merge or deploy without my approval.

CREATIVE DIRECTION

The central premise is eight dysfunctional owls trying to get
into an exclusive nightclub called The Roost.

The entire game should feel like one increasingly disastrous
night out.

The bouncer should become a recurring central character.
The city, characters, menus, objectives, humor and presentation
should reinforce this identity.

Our creative priorities in order are:

1. Fun with friends.
2. Memorable and unpredictable situations.
3. Responsive controls and visual clarity.
4. Expressive characters.
5. Emergent physical comedy.
6. Distinctive art direction.
7. Technical quality and performance.

Avoid treating feature quantity as the primary measurement
of progress.

STAGE A — AUDIT AND BASELINE

Before implementing major changes, inspect the actual rendered
gameplay, character models, animation systems, camera, combat,
UI, physics, environmental interactions and performance.

Identify generic-looking elements, repetitive animation,
placeholder geometry, visual clutter, inconsistent materials,
unclear objectives and missed opportunities for comedy.

Record baseline screenshots and gameplay footage using
repeatable scenarios with 2, 4 and 8 players.

Preserve existing behavior behind appropriate feature flags
or configuration options when experimenting.

STAGE B — VISUAL CLARITY AND CAMERA

Improve the ability to identify and track the local player
during intense eight-player combat.

Implement or refine:

- Persistent distinctive local-player outline and marker.
- Configurable camera zoom.
- Test a 15–25% closer default camera.
- Smooth player tracking and directional look-ahead.
- Building and foreground occlusion handling.
- Offscreen objective and immediate threat indicators.
- Reduced overlapping player labels.
- Contextual enemy health bars.
- Damage number prioritization.
- Reduced opacity and duration of obstructive explosion effects.
- Coin stack aggregation during large drops while preserving
  exact gameplay value and pickup behavior.
- Reduced cosmetic particle density during large chain reactions.
- A reduced-effects accessibility setting.

Maintain the following priority during combat:

Local player, immediate threats, opponents, objectives,
collectibles, environment, cosmetic effects.

Preserve the satisfying impact of explosions and destruction.

STAGE C — CHARACTER ART AND ANIMATION

Establish a consistent stylized collectible-toy art direction
with deliberate materials, expressive faces, strong silhouettes,
soft lighting and exaggerated proportions.

Review every existing character individually.

Improve models where necessary. Avoid generic shared body
geometry with different accessories.

Every character should have recognizable movement, idle
behavior, emotional reactions and knockout behavior.

Mochi — soft, squishy, elastic and adorable.

Greg — exhausted, defeated, reluctant and permanently tired.

Two Guys — two independent characters poorly pretending
to be one adult. Their disguise can fall apart.

Big Tony — overconfident, physically heavy and dramatic.

Vex — excessively serious and unnecessarily theatrical.

Kevin — confused with comically delayed cosmetic reactions.

Windows 98 — exaggerated glitching, freezing, error effects
and mechanical breakdowns.

Pablo — independent reactions between the main character
and his smaller companion.

Implement expressive animation principles including:

- Anticipation.
- Squash and stretch.
- Follow-through.
- Secondary motion.
- Eye tracking.
- Procedural head turning.
- Momentum and skidding.
- Foot scrambling.
- Independent wing movement.
- Expressions responding to nearby events.
- Airborne panic.
- Character-specific impact reactions.
- Cosmetic battle damage.
- Exaggerated recoveries.

Keep competitive hitboxes, input timing and gameplay
capabilities equal unless explicitly approved otherwise.

STAGE D — ENVIRONMENTAL PHYSICS AND COMEDY

Expand the existing chain-reaction system.

I want ordinary environmental objects to become unexpected
weapons through physical interactions.

Evaluate and implement a reusable interaction system for:

Fire hydrants, electrical boxes, streetlights, dumpsters,
vending machines, vehicles, manholes, rooftop decorations,
restaurant equipment, balconies, construction equipment,
traffic lights and karaoke machines.

Examples:

A damaged hydrant launches a trash can into a sign.
The sign falls onto a taxi.
The taxi collides with a vending machine.
The vending machine launches a soda can.
The soda can eliminates the person responsible.

Allow interactions to emerge naturally from the simulation.

Preserve attribution across multiple indirect interactions.

Track the instigator, intermediate objects, victims,
chain length and final cause of elimination.

Use appropriate simulation limits, object sleeping, pooling
and performance budgets.

Keep gameplay-affecting outcomes server-authoritative.
Cosmetic ragdolls and secondary debris may be client-side.

Do not introduce excessive randomness that removes player
agency or causes unavoidable repeated deaths.

STAGE E — SIGNATURE GAMEPLAY PROTOTYPES

Create optional experimental Fowl Play rulesets.

Do not permanently replace existing Fowl Play scoring until
we can compare the alternatives.

PROTOTYPE 1 — THE GUEST LIST

Players collect unsecured currency through existing gameplay.

They can visit The Roost to secure their earnings.

Banking requires a brief vulnerable interaction.

Other players can interrupt them.

Unsecured money can be stolen or dropped.

Players carrying larger amounts become visually recognizable
targets through appropriately sized loot bags.

Encourage interesting decisions between banking frequently
and risking a larger fortune.

Prevent permanent camping, excessive leader advantage and
unrecoverable losses.

PROTOTYPE 2 — ACT NATURAL

The bouncer periodically becomes suspicious and watches
the street using a clearly telegraphed field of vision.

Players caught committing obvious acts of violence can be
grabbed and comically thrown across the street.

Players can pretend to behave, hide weapons, bait opponents
and exploit environmental interactions.

Include memorable character-specific innocent animations.

Make the rules understandable, predictable enough to learn,
and funny when players manipulate them.

Allow these prototypes to be independently enabled,
combined and disabled.

STAGE F — UI AND VISUAL IDENTITY

Redesign the interface to feel like a cohesive commercial
party game set in a dysfunctional nightlife environment.

Use the following thematic directions where appropriate:

- Character selection as a backstage dressing room.
- Guest list as a bouncer's clipboard.
- Room code as a VIP admission ticket.
- Ready status as an admission stamp.
- Scoreboard as a nightclub leaderboard.
- Results as incident reports and ridiculous receipts.
- Loading screens as security camera footage.
- Character portraits that react to gameplay.

Avoid generic web dashboard styling, excessive white panels,
repetitive rounded cards and unnecessary text.

Maintain readability, keyboard navigation, controller support
and fast menu interaction.

STAGE G — CONTEXTUAL COMEDY

Prioritize physical comedy and player-created situations.

Expand the bouncer's dialogue using actual recorded game
events, previous outcomes, rivalries, character identities,
self-inflicted deaths and property damage.

Use local contextual dialogue templates and event tracking.
Do not require a paid generative AI API during gameplay.

Preserve Clean, Unfiltered and After Dark humor settings.

Avoid repeating jokes frequently.

Improve awards so they refer to actual memorable incidents.

STAGE H — THE INCIDENT REPORT

Design and prototype a lightweight highlight replay system.

Maintain a bounded rolling history of the game state and
events required to reconstruct interesting moments.

Identify highlights using:

- Chain-reaction length.
- Unexpected elimination causes.
- Self-inflicted eliminations.
- Number of participants.
- Environmental destruction.
- Launch distance.
- Last-second reversals.
- Repeated player rivalries.

Present a short optional replay after the round using
security camera styling, slow motion where appropriate,
and a contextual incident report.

Allow players to skip it.

Do not delay the next round unnecessarily.

Design the system for future reuse in racing, heist,
bar crawl and other modes.

PERFORMANCE AND TESTING

Continue using the existing browser-based 3D architecture
unless actual measurements demonstrate a need to change it.

Target stable 60 FPS on reasonable desktop hardware.

Measure client rendering, draw calls, memory use, frame times,
server simulation cost and network traffic before and after
each major system change.

Do not claim real GPU performance based on software-rendered
browser tests.

Test existing multiplayer functionality with 2, 4 and 8
players, including reconnection and host migration.

Maintain existing automated tests and add meaningful tests
for new gameplay behavior.

WORKFLOW

Break Phase 1.95 into manageable checkpoints that fit within
my Claude Pro usage limits.

Start with the audit and implement Stage B first.

At each checkpoint provide:

1. What was actually implemented.
2. Before-and-after screenshots.
3. Gameplay footage demonstrating changes.
4. Performance measurements where available.
5. Remaining limitations and untested assumptions.
6. The next recommended checkpoint.

Do not attempt to implement this entire document in one
enormous change.

Preserve a playable version throughout development.

Update the repository documentation and progress tracker
so future Claude sessions understand the creative direction.

Do not advance to racing until I approve the results of
this phase.

The ultimate success criterion is that my friends can
instantly recognize After Hours, develop favorite characters,
understand what is happening during chaotic gameplay, and
experience ridiculous situations that feel unique to
our game.
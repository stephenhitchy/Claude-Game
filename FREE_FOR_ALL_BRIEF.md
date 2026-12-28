# The free-for-all direction, and the approval of The Well

The owner's two messages of 27 December 2026, whole. [FREE_FOR_ALL.md](FREE_FOR_ALL.md) says what was made of the first, [DEAD_LETTER.md](DEAD_LETTER.md) of the second. One said to stop after an audit and the other to build the greybox, so he was asked, and answered: **"Plan, then build Phase B"**.

## 1. The change of direction

```text
AFTER HOURS — CORE GAMEPLAY DIRECTION CHANGE

We are making a significant change to the primary gameplay
direction of After Hours.

The main combat experience will now be a dedicated
free-for-all deathmatch.

We are moving away from coin collection, capture rings
and objective-based scoring for the primary game mode.

This decision should influence all future map design,
weapon balancing, HUD design, spawning, movement,
environmental mechanics and gameplay development.

Read the latest project documentation and preserve all
existing gameplay, audio and rendering improvements.

Do not delete existing systems or permanently remove
legacy modes without approval.

========================================================
NEW CORE GAMEPLAY LOOP
========================================================

Spawn.
Acquire weapons.
Engage opponents.
Use the environment.
Manage health and ammunition.
Eliminate opponents.
Reposition and resupply.
Respawn after death.
Win through eliminations.

Every player is competing against every other player.

The primary experience should be immediately
understandable.

Initial proposed settings:

- 2–8 players.
- Continuous respawning.
- First to 20 eliminations.
- Six-minute maximum match duration.
- 300 starting health.
- Three-second respawn.
- Two-second spawn protection cancelled by attacking.
- Standard melee attack upon spawning.
- Dedicated weapon platforms.
- Dedicated healing stations.
- No passive health regeneration by default.
- One point per elimination.
- Environmental eliminations award full credit.
- Suicides deduct one point.
- Assists are tracked separately.
- Sudden death for tied leaders.

These are initial tuning values subject to testing.

========================================================
REMOVE FROM PRIMARY GAMEPLAY
========================================================

- Coin collection for scoring.
- Capture rings.
- Golden duck scoring.
- Cash van scoring.
- Passive point accumulation.
- Objective-based ranking.
- Coin-based health restoration.
- HUD elements related to those systems.

Preserve legacy implementation where practical.

Do not leave disabled objective systems unnecessarily
consuming server or rendering resources.

========================================================
ENVIRONMENTAL ELIMINATION ATTRIBUTION
========================================================

Environmental kills are a core identity of this game.

Players should receive credit for eliminations caused by:

- Knockback.
- Falls.
- Explosions.
- Thrown objects.
- Redirected projectiles.
- Tethered players and objects.
- Destroyed terrain.
- Machinery.
- Moving vehicles.
- Activated traps.
- Collapsing structures.
- Conveyor belts.
- Multi-stage chain reactions.

Audit the existing cause and attribution system.

Preserve useful existing functionality.

Design a robust solution for ambiguous kills,
environmental interactions and competing contributions.

Avoid allowing minor unrelated damage to steal credit
from a meaningful environmental interaction.

All scoring must remain server-authoritative.

========================================================
MAP DESIGN CONSEQUENCES
========================================================

Reevaluate the current Dead Letter design under the new
free-for-all rules.

Dedicated scoring objectives are no longer responsible
for bringing players together.

Weapon platforms, health stations, traversal routes,
high ground and environmental opportunities must
naturally create player encounters.

Evaluate:

- Player encounter frequency.
- Spawn safety.
- Spawn camping.
- Weapon availability after spawning.
- Movement between combat areas.
- High-ground dominance.
- Health station placement.
- Weapon platform camping.
- Long-range sightlines.
- Opportunities for environmental kills.
- Opportunities for weaker players to recover.
- Combat pacing with different player counts.
- Areas that will become irrelevant without objectives.

Avoid automatically placing the strongest weapon in
the strongest defensive position.

Ensure players controlling powerful locations must
eventually leave to recover health and ammunition.

Every major room should have a gameplay purpose even
when no scoring objective exists there.

Maintain the new mature art direction.

========================================================
HUD AND SCOREBOARD
========================================================

Plan a clean combat-focused HUD showing:

- Health.
- Shields.
- Weapon and ammunition.
- Current eliminations.
- Current position.
- Match timer.
- Leader score.
- Kill feed.

A full scoreboard should be accessible with Tab.

Track kills, deaths, assists, damage, environmental
eliminations, accuracy where applicable, longest
kill streak and other useful statistics.

Preserve existing replays, awards and comedic
post-match features where compatible.

========================================================
DEVELOPMENT WORKFLOW
========================================================

The standard free-for-all experience is now the
highest gameplay priority.

Pause development of unrelated game modes.

Do not permanently delete existing maps, modes,
audio assets or gameplay systems.

Do not merge or deploy.

Before implementing this change:

1. Audit the existing code and identify every system
   dependent on objective-based gameplay.

2. Produce a migration plan for free-for-all.

3. Identify all implications for the current Dead Letter
   design proposal.

4. Recommend improvements or disagreements with the
   proposed rules using evidence from the code and
   simulations where possible.

5. Evaluate whether the proposed starting weapon,
   match duration, health, respawn time and kill limit
   provide enjoyable combat.

6. Update persistent project documentation to reflect
   the approved creative direction.

7. Produce revised map design recommendations.

Complete this planning checkpoint only.

Do not advance into full implementation or the next
Dead Letter development phase until I review the plan.
```

## 2. The approval of The Well

```text
I approve The Well as the selected layout for Dead Letter, subject to the following changes in our overall game direction.

Please read this entire message before beginning implementation.

IMPORTANT GAME DIRECTION CHANGE

After Hours is transitioning toward a dedicated free-for-all arena combat game.

The primary gameplay experience will revolve around eliminating opponents, mastering movement, controlling weapons, using terrain creatively, and producing unexpected physics-driven interactions.

We are moving away from objective-based scoring, collecting coins for ranking, capture rings, and other activities that independently award victory points.

Do not implement capture ring locations on Dead Letter.

Do not destructively remove existing systems or legacy maps yet. Preserve them until the replacement direction is validated.

If the FFA migration has not already been planned, complete a short Phase A.1 assessment before Phase B. Identify the necessary changes to scoring, bot behavior, HUD, respawning, weapon distribution and map testing.

Keep the initial FFA implementation isolated so existing gameplay remains recoverable.

PHASE B — PLAYABLE GREYBOX

Once the necessary FFA requirements are understood, build The Well as a playable greybox designed specifically around free-for-all combat.

Take your time. I want quality to determine when this phase is complete.

1. MAP FLOW

Evaluate every room, corridor, elevated position, entrance and exit.

Every significant area should have a gameplay purpose.

Prioritize:
- Meaningful combat spaces.
- Multiple circulation routes.
- Opportunities to flank.
- Escape routes.
- Close, medium and long-range engagements.
- Elevation changes.
- Dynamic environmental interactions.
- Natural player encounters without objective markers.

Avoid excessive dead ends, unnecessary corridors, repetitive rectangular rooms and large empty spaces.

Do not simply shrink the entire map to improve encounter frequency.

2. VERTICALITY AND MOVEMENT

Make this a genuinely three-dimensional arena.

Evaluate:
- Jump height and horizontal jump distance.
- Mantling.
- Ledge recovery.
- Elevated shortcuts.
- Drop attacks.
- Jumping between moving surfaces.
- Knockback between elevations.
- Opportunities to fight above and below opponents.

Resolve the discrepancy between visual character height, collision height and overhead clearance.

Ensure attacks, projectiles and explosions correctly respect floors, walls and elevations.

Ensure the isometric camera provides adequate visibility when players travel beneath structures.

3. WEAPON AND HEALTH PLACEMENT

Use dedicated physical weapon and healing spawn locations.

Premium weapons should require meaningful exposure or risk.

Maintain The Well's central concept of placing the premium weapon below the surrounding elevated positions.

Evaluate whether the upstairs Control Office and nearby Break Room provide too much combined access to weapons, healing and sightlines.

Players should have meaningful reasons to leave powerful positions.

Reduce unnecessary item availability. Players should value the weapon they acquire.

4. SPAWNING

I approve randomized starting positions selected from deliberately authored and validated spawn locations.

Use server-authoritative spawn selection.

Consider:
- Distance from opponents.
- Enemy visibility.
- Recent deaths.
- Active hazards.
- Nearby projectiles.
- Access to weapons.
- Available escape routes.
- Elevation.
- Player count.

Test initial spawns and subsequent respawns separately.

5. ENVIRONMENTAL INTERACTION

Preserve the industrial sorting facility identity.

I particularly like:
- Reversible sorting conveyors.
- Moving parcels providing dynamic cover.
- Suspended cargo that can be dropped.
- Freight elevators.
- Industrial machinery that can affect combat.

Prototype the conveyor, moving cover and one additional vertical or destructive interaction first.

Consider how existing weapons, especially the double plunger, knockback weapons and explosives, can interact with these systems.

Environmental eliminations should credit the player responsible when appropriate.

Avoid excessive randomness. Players should be able to understand hazards, anticipate them, exploit them and counter them.

6. FREE-FOR-ALL TESTING

The existing figure of 0.55 knockouts per player per minute concerns me.

Rerun the evaluation using bots that actively pursue eliminations, seek weapons, recover health, flank opponents and use terrain instead of pursuing capture objectives.

Test 2, 4, 6 and 8 players separately.

Measure:
- Time to first encounter.
- Time between encounters.
- Eliminations per player per minute.
- Time spent searching for opponents.
- Time to acquire a weapon.
- Deaths shortly after spawning.
- Weapon pickup distribution.
- Dominant positions.
- Environmental eliminations.
- Room occupancy.
- Route usage.
- Vertical movement frequency.
- Time spent without meaningful interaction.

Investigate the approximately 11-second encounter problem in two-player matches.

Consider alternative spawn and weapon placement configurations for smaller lobbies.

Do not assume closing off a section of the map will solve it.

7. ART DIRECTION

Continue the mature industrial direction established in the lighting studies.

The facility should feel like a believable, dangerous, poorly maintained overnight postal sorting facility.

Use grounded materials and restrained environmental colors while preserving character readability.

The comedy should emerge from the characters, combat, physics, destruction and workplace absurdity.

Avoid childish decoration, excessive saturation, toy-like architecture and unnecessary visual clutter.

Do not begin final art production yet.

8. REVIEW REQUIREMENTS

Before declaring Phase B complete, provide:

- Updated floor plans.
- Actual playable 3D screenshots.
- Gameplay footage from the normal player-following camera.
- Footage showing vertical traversal.
- Footage showing environmental interactions.
- Spawn distribution analysis.
- Movement and combat heatmaps.
- FFA bot testing results.
- An honest list of remaining weaknesses.
- Recommendations for the next iteration.

Clearly distinguish actual gameplay footage from staged renders and design studies.

Run the relevant browser, simulation and multiplayer tests.

Do not merge, deploy, begin Phase C, produce final artwork or start another map without my approval.

I would rather spend multiple development sessions making one exceptional map than produce several average maps.

Treat Dead Letter as the foundation that establishes the future design standards for every After Hours arena.
```

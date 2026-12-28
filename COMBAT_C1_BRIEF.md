# Phase C, checkpoint C1: what was asked for

The owner's message of 27 December 2026, whole. [COMBAT_C1.md](COMBAT_C1.md) says what was made of it. It approves the greybox of The Well, and says to stop when C1 is done.

```text
Continue development of After Hours in stephenhitchy/Claude-Game.

I have reviewed the latest Dead Letter artifact and officially approve the Phase B playable greybox and The Well layout. I am extremely happy with the direction this is taking.

You have permission to begin Phase C — Combat, Movement and Gameplay Validation.

I want you to approach this as a professional multiplayer combat designer, level designer, gameplay engineer and quality assurance engineer.

Quality determines when this checkpoint is complete. Work through the implementation, testing, investigation and refinement required for this assignment. Do not stop after writing a design proposal when implementation and testing are possible.

Do not begin Phase D, final environmental artwork, another map or another game mode.

==================================================
1. ESTABLISH THE CURRENT PROJECT STATE
==================================================

Read the current versions of:

- AGENTS.md
- HANDOFF.md
- PROGRESS.md
- DEAD_LETTER_PROGRESS.md
- DEAD_LETTER.md
- DEAD_LETTER_TESTING.md
- FREE_FOR_ALL.md
- MAP_DESIGN_STANDARDS.md
- WEAPON_ROSTER.md
- WEAPON_FEEL.md
- AUDIO_EVENTS.md
- IDENTITY.md

Check pull requests #32 and #33 and their current successors.

The map and newer weapon presentation work were developed on separate branches. Establish exactly which improvements are present in the build being tested.

Do not merge, rebase or cherry-pick separate branches without my approval. If necessary, work from the verified Dead Letter branch and use the weapon roster document as a design reference.

Preserve all existing work and avoid duplicating completed tasks.

Before tuning gameplay, finish any outstanding Phase B verification.

- Confirm desktop browser checks.
- Verify two independent clients can complete a match, see consistent results and successfully rematch.
- Verify the correct map, mode and item settings survive the rematch.
- Confirm both camera perspectives work.
- Verify the client and server are using compatible builds.

Reuse existing evidence where it establishes these requirements.

==================================================
2. UPDATED COMBAT DESIGN PHILOSOPHY
==================================================

I want weapons to have significantly different levels of power.

I do not want every weapon balanced toward approximately the same damage output or effectiveness.

Some weapons should genuinely be frightening to encounter. Finding one should feel exciting, valuable and potentially match-changing.

The enjoyment should come from obtaining something powerful, learning how to use it, surviving someone who has it, and creating unexpected situations through the environment.

Take inspiration from the design principles of arena shooters such as Halo, Quake and Unreal Tournament, while maintaining our own original mechanics and identity.

Our game should reward:

- Mechanical skill
- Positioning
- Map knowledge
- Weapon knowledge
- Timing
- Creativity
- Environmental awareness
- Risk-taking
- Improvisation

Maintain the distinction between powerful weapons and funny consequences.

The weapons themselves should feel serious, physical, satisfying and dangerous. The comedy should emerge from what happens to the players.

==================================================
3. ESTABLISH WEAPON IDENTITIES
==================================================

Review every weapon in the approved Dead Letter roster individually.

For each one, establish:

- Its intended combat role
- Its damage potential
- Its effective range
- Its skill requirement
- Its optimal situation
- Its weaknesses
- Its available counterplay
- Its environmental interactions
- Its ammunition or use limitations
- Its spawn frequency
- Its ability to create memorable moments
- Why someone would choose it over another weapon

Use the following categories as design guidance. They are not rigid statistical requirements.

UTILITY AND DISPLACEMENT

Examples include the Double Plunger, Return Label, Baseball Bat, Frying Pan and Piston Fist.

These can have moderate or low direct damage because their value comes from movement, trapping, mobility, combos and manipulating terrain.

Preserve the approved Baseball Bat launch distance and Double Plunger rope mechanics.

STANDARD COMBAT WEAPONS

These should be dependable and rewarding without dominating every encounter.

HEAVY WEAPONS

These should meaningfully punish someone caught in a bad position. A successful attack should feel substantially different from an ordinary weapon.

POWER WEAPONS

These should be capable of changing the entire dynamic of a fight.

Explore attacks capable of removing approximately 70–90% of a full-health player's health when properly executed.

A difficult, well-telegraphed or highly situational attack may justify an instant knockout. Treat that as an experiment requiring evidence and approval before becoming a default.

Avoid unavoidable instant deaths from ordinary attacks.

Balance exceptionally powerful weapons through combinations of:

- Limited ammunition
- Charge time
- Recovery time
- Exposure while attacking
- Visible and audible warnings
- Precision requirements
- Restricted availability
- Dangerous acquisition locations
- Opportunities for opponents to respond

Do not automatically weaken a weapon simply because it is powerful. Investigate whether its availability, ammunition, risk or counterplay would be a better balancing tool.

==================================================
4. SPECIFIC WEAPON INVESTIGATIONS
==================================================

THUNDER MAUL

Investigate making a direct central impact significantly more devastating than catching someone on the edge of its shockwave.

Preserve its mobility potential and investigate its ability to access elevated areas.

A perfectly timed slam should be an event.

SUNLANCE

Investigate making this one of the most feared weapons in the game.

Its charging requirement and visible warning should justify extraordinary damage.

Experiment with approximately 225 base damage against 300 HP as one candidate configuration. Compare it against the current value.

Evaluate the combined effects of direct damage, knockback, wall impacts and other damage multipliers before recommending a final value.

LONGWATCH RIFLE

Preserve its role as a high-skill precision weapon.

Evaluate the effectiveness of scoped shots, critical hits, airborne targets, obvious scope glint and long sightlines.

Investigate whether particularly difficult shots deserve exceptional damage.

Be careful that the large sightline through the yard does not allow one player to dominate the entire map.

MIDNIGHT MAGNUM

This should feel like a powerful hand cannon. Every shot should carry weight and every missed shot should matter.

AURUM RIFLE

Its identity should come from sustained fire, recoil control, accuracy and consistent pressure.

It does not need an enormous individual bullet damage value to be a desirable power weapon.

GRAVITON CASTER

Investigate whether the mass, speed and type of object being launched create appropriately different outcomes.

Throwing a substantial piece of machinery should feel different from throwing a small piece of debris.

DOUBLE PLUNGER

Preserve the existing rope behavior, moving-object prioritization and charged attack.

Its real power should come from exposing opponents, connecting them to dangerous objects and enabling environmental eliminations.

BASEBALL BAT

Preserve its existing knockback distance.

The demonstration where a player is launched onto the upper gallery is exactly the kind of interaction I want more of.

Do not remove these unexpected traversal opportunities simply because they are unconventional.

Review the remaining approved weapons with the same level of attention.

==================================================
5. WEAPON AVAILABILITY AND MAP CONTROL
==================================================

I want weapons to feel valuable.

Players should regularly have to improvise with what they find. They should also have reasons to fight over particularly desirable weapons.

Use the approved fourteen-item greybox roster:

- Midnight Magnum
- Longwatch Rifle
- Aurum Rifle
- Thunder Maul
- Sunlance
- Graviton Caster
- Moonstring Bow
- Comet Charge
- Piston Fist
- Baseball Bat
- Frying Pan
- Double Plunger
- Return Label
- Aegis Flask

Keep bare wings as the fallback.

Preserve the existing six weapon platforms and dedicated healing locations for the baseline.

Investigate the following:

- Whether premium weapons appear too frequently on ordinary platforms.
- Whether entering The Well is sufficiently rewarding.
- Whether the strongest weapons should have dedicated spawn locations.
- Whether premium platforms should have a more restricted weapon pool.
- Whether particular weapons should have limits on simultaneous availability.
- Whether players discard items too frequently.
- Whether players spend too much time completely unarmed.
- Whether weapon respawn timing creates interesting movement and competition.
- Whether players can reasonably predict where to find something useful.

The current approved roster documentation suggests that the Longwatch and Thunder Maul may appear too frequently.

Investigate this carefully.

Preserve the entire existing item collection. Use existing item switches and isolated experimental configurations.

Do not permanently change spawn rules during this checkpoint.

==================================================
6. CONTROLLED COMBAT TESTING
==================================================

ChatGPT independently ran 64 simulated matches using the fourteen-item roster.

The initial results were:

4 players, Standard damage:
2 of 16 matches reached 10 eliminations.
Average duration 6 minutes 3 seconds.

4 players, Harder damage:
11 of 16 matches reached 10 eliminations.
Average duration 5 minutes 27 seconds.

8 players, Standard damage:
15 of 16 matches reached 10 eliminations.
Average duration 4 minutes 48 seconds.

8 players, Harder damage:
16 of 16 matches reached 10 eliminations.
Average duration 4 minutes 3 seconds.

Treat these as preliminary hypotheses and independently verify the important conclusions.

Use the following baseline:

- Dead Letter
- Free-for-all
- 300 maximum HP
- First to 10 eliminations
- Six-minute round
- Three-second respawn
- Two-second spawn protection, canceled on attack
- Party rarity settings
- Balanced weapon supply
- All six weapon platforms
- Fourteen approved pickups
- Flap enabled

Compare these configurations separately.

A. Current weapon damage with Standard hits.
B. Current weapon damage with Harder hits.
C. Standard hits with selectively increased power weapon damage.
D. The most promising configuration from the previous tests, with one carefully chosen weapon availability adjustment if the evidence warrants it.

Do not change several unrelated variables simultaneously.

Verify that the simulation actually applies the requested damage multiplier. The existing benchmark may require an additional argument to forward rules.damage correctly.

Keep experimental changes isolated from production defaults.

Test with 2, 4, 6 and 8 players.

Use matched seeds, repeated matches and representative conditions. Start with at least 16 matches per main four-player and eight-player configuration where practical. Increase the sample when results are close or inconsistent.

Measure:

- Average match duration
- Percentage reaching the score limit
- Eliminations per player per minute
- Time to first encounter
- Time from first damage to elimination
- Frequency of successful escapes
- Frequency of successful counterattacks
- Weapon pickup frequency
- Weapon discard frequency
- Time spent without a primary weapon
- Damage per equipped life
- Eliminations per equipped life
- Direct versus environmental eliminations
- Weapon-assisted environmental eliminations
- Damage contributed by individual weapons
- Spawn deaths
- Leader changes
- Final score distribution
- Opportunities for trailing players to recover
- Whether strong weapons create excessive snowballing

Account for weapon availability when interpreting elimination counts.

A weapon that spawns twice as frequently should not automatically be considered twice as effective.

Where a metric cannot be reliably measured, clearly explain the limitation.

==================================================
7. TERRAIN AND ENVIRONMENTAL COMBAT
==================================================

The environment should be one of the primary reasons people enjoy After Hours.

ChatGPT's additional testing found that bots spent approximately 2.5–3.4% of their active time in Control. Only nine deaths across 64 matches were directly attributed to the crane load.

Investigate the reasons without assuming that bots accurately represent human behavior.

Evaluate:

- Whether operating the crane is worth the effort.
- Whether the operator can see enough to time an attack.
- Whether a victim has a fair opportunity to react.
- Whether the fallen cargo creates interesting temporary cover.
- Whether reversing the conveyor can meaningfully change a fight.
- Whether accessing Control provides a genuine tactical advantage.
- Whether the freight elevator creates opportunities to ambush someone operating Control.
- Whether weapons can be creatively combined with these systems.

Measure successful uses beyond eliminations, including forced movement, denied pickups, escapes, broken sightlines and temporary cover.

Create controlled gameplay demonstrations of the most interesting interactions.

In particular, attempt to demonstrate:

1. A Baseball Bat launching someone onto an advantageous upper route.

2. A Double Plunger attaching someone to a moving environmental object where supported.

3. A player escaping a crane attack and using the fallen cargo as cover against the attacker.

4. A player reversing the conveyor from upstairs and changing the outcome of a fight below.

5. A player using a weapon to reach an otherwise difficult elevated position.

Use actual gameplay physics and existing mechanics. Clearly label staged demonstrations. Do not script fake outcomes.

==================================================
8. VISUAL AND AUDIO FEEDBACK
==================================================

Document opportunities to make powerful weapons feel more impactful through:

- Distinct attack anticipation
- Recoil
- Character reactions
- Directional hit reactions
- Environmental reactions
- Weapon-specific knockout behavior
- Brief impact emphasis
- Localized camera feedback
- Meaningful visual differences between ordinary and exceptional hits

Preserve readability throughout combat.

The previous demonstration displayed four simultaneous WHOOSH captions when the conveyor reversed. Investigate consolidating these into one coordinated visual event while retaining accurate directional indications on the belts.

Review camera visibility during knockback, jumping, landing and movement around elevated surfaces.

Do not weaken the physics to solve a camera problem.

ChatGPT remains responsible for the original audio engineering.

Preserve existing audio recordings, playback systems and build steps.

Update AUDIO_EVENTS.md with any newly required sound events, their exact timing, required variations, priorities and relevant gameplay conditions.

Do not replace the current recordings with generic synthesized substitutes.

==================================================
9. SCOPE AND DELIVERABLES
==================================================

This is Phase C, checkpoint C1 — Combat identity, power and pacing.

Implement the necessary diagnostic tools, isolated experimental configurations and controlled test scenarios.

Fix confirmed gameplay bugs within this scope.

Do not permanently apply experimental balance changes to production defaults until I review them.

At completion, provide:

1. A complete weapon-by-weapon damage and effectiveness table.

2. Current versus recommended damage values, including relevant multipliers, critical damage and direct-hit conditions.

3. A comparison of the tested configurations.

4. A recommended weapon hierarchy explaining which weapons should genuinely be exceptional.

5. Recommended weapon availability and premium platform rules.

6. Gameplay footage showing the most meaningful combat differences.

7. An updated interactive review artifact with actual gameplay, comparisons, results and recommendations.

8. A recommended configuration I can immediately play with friends.

9. A short human playtest checklist covering things bots cannot establish.

10. Updated project documentation and a precise handoff for the next checkpoint.

Run the appropriate unit, network, build and desktop browser checks.

Distinguish measured results, visual observations, experiments and untested recommendations.

If a test fails, investigate and correct it within scope before declaring completion.

Do not merge, deploy, purchase anything, delete legacy content, change existing audio assets, begin final environmental artwork or move into another phase.

Commit your work to the appropriate development branch following existing repository instructions.

Stop after completing C1 and present the results for my approval.
```

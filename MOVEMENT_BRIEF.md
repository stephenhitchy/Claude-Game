# The movement, weapons and plunger brief, in the owner's words

Sent on 26 December 2026. All of it, unedited. It comes **before** [MAP_QUALITY_BRIEF.md](MAP_QUALITY_BRIEF.md) wherever the two disagree about order.
What has been done about it is in [PROGRESS.md](PROGRESS.md), and why it was done that way is in [DECISIONS.md](DECISIONS.md) from 89 on.
**The branch it names is old.** The newest one is in [HANDOFF.md](HANDOFF.md).

---

Continue development of After Hours in
stephenhitchy/Claude-Game.

The latest branch previously reviewed was:

feat/phase-1.95-rooms-and-levels

Confirm the newest branch and commits before starting.
Read AGENTS.md, PROGRESS.md, HANDOFF.md, MAPS.md,
TERRAIN.md, GAME_DESIGN.md and the applicable combat,
movement, weapon, supply and rendering implementations.

I want to introduce a dedicated checkpoint before continuing
the larger environmental art refinement:

MOVEMENT, WEAPON ECONOMY AND DOUBLE PLUNGER REWORK

These changes are based on my actual experience playing
the game.

Preserve the existing maps, characters, game modes, network
architecture, controller support, touch support, camera
improvements, environmental interactions and other weapons.

Do not change the baseball bat's existing impact strength
or general behavior. I like it as it is.

Do not start racing, The Guest List or new maps.

Do not merge or deploy without approval.

==================================================
1. IMPROVE JUMPING
==================================================

The current jump feels slightly too low and restrictive
when navigating the environments.

The previously reviewed movement implementation has:

JUMP_SPEED = 8
GRAVITY = 22
RUN_SPEED = 5.4

Increase ordinary jump height by approximately 40–45%.

Start by testing JUMP_SPEED around 9.5 while retaining
existing gravity.

Initial tuning targets:

- Approximately 1.9 tiles of normal jump height.
- Approximately 0.85–0.95 seconds of ordinary airtime.
- Approximately 4.6–5 tiles of running jump distance.
- Slightly stronger directional air control.
- Responsive, predictable landings.
- Preserve existing running speed and dash strength.

Measure actual results using the current simulation.

These are starting targets, not assumptions about the
exact results of discrete physics.

Avoid floaty movement.

Preserve coyote time, jump buffering and intentional
differences between voluntary jumps and violent launches.

Verify every existing map after the jumping change.

Check for:

- Unintended escapes from playable boundaries.
- Reaching inaccessible or decorative surfaces.
- Skipping necessary terrain.
- Landing inside buildings.
- Roof and ceiling collisions.
- Moving platform interactions.
- Bypassing intended route restrictions.
- New advantageous shortcuts.
- AI navigation problems.

Retain interesting legitimate shortcuts.

==================================================
2. PANIC FLAP
==================================================

Prototype a limited wing-assisted second jump.

Press jump again while airborne to perform Panic Flap.

The feature should:

- Provide approximately 40–50% of a normal jump's
  additional height when used near the apex.
- Allow midair directional adjustment.
- Help recover from missed jumps.
- Refresh upon landing on valid supporting terrain.
- Work with the existing glide mechanic.
- Avoid unlimited flight or repeated jump exploits.
- Become usable following involuntary launches once
  the initial launch stun permits recovery.
- Preserve the power and comedy of strong weapon impacts.

Prevent holding the original jump button from automatically
triggering the second jump.

Holding jump while descending should still support gliding.

Give each character a distinct cosmetic panic-flapping
animation while preserving equal physical capabilities.

Greg reluctantly flaps.
Big Tony desperately struggles.
Two Guys uses the trench coat like a parachute.
Windows 98 deploys questionable mechanical wings.
Mochi stretches and squishes.
Kevin reacts cosmetically late.
Vex makes it unnecessarily dramatic.
Pablo's companion reacts independently.

Implement Panic Flap as an independently configurable
experimental option for comparison.

==================================================
3. REDUCE WEAPON ABUNDANCE
==================================================

My actual gameplay experience is that too many weapons
spawn on the map.

Players can ignore most weapons and simply search for
their preferred weapon.

I want players to appreciate and experiment with whatever
they find.

The previously reviewed supply implementation attempts
a delivery every 2.3 seconds.

Its default maximum uses:

4 + Math.ceil(numberOfPlayers * 0.8)

This makes weapons too abundant.

Create a new Balanced default weapon supply.

Initial ordinary delivery caps:

2 players — 2
3 players — 2
4 players — 3
5 players — 3
6 players — 4
7 players — 4
8 players — 5

Initial randomized delivery intervals:

2 players — 8–11 seconds
3–4 players — 6–9 seconds
5–6 players — 5–7 seconds
7–8 players — 4–6 seconds

Initial unclaimed weapon lifetimes:

Common — 16 seconds
Uncommon — 18 seconds
Rare — 20 seconds
Epic — 24 seconds
Legendary — 28 seconds

Preserve existing weapon drop presentation including
beams, warning rings and physical crates.

Respect existing explicit supply overrides where appropriate.

Audit all sources of extra weapons including:

- Supply deliveries.
- Existing loose map weapons.
- Dropped inventory.
- Environmental rewards.
- Weapon-producing machines.
- Care packages.
- Special events.
- Weapon mutations.
- The Scrapyard compactor.

Ensure other sources do not unintentionally negate the
new scarcity.

Do not remove earned environmental rewards.

Avoid deleting weapons immediately in front of players
to enforce a cap.

Count pending deliveries and crates correctly.

Prevent sudden large batches of replacement weapons when
multiple players pick items up simultaneously.

Preserve environmental object availability.

Chairs, barrels, street furniture and ordinary throwable
objects should become more important.

==================================================
4. WEAPON VARIETY
==================================================

Preserve the current approximate rarity distribution
initially.

I still want exciting, ridiculous weapons to appear.

Reduce the total quantity of weapons rather than simply
making the interesting weapons disappear.

Introduce weighted variety protection.

- Temporarily reduce the weight of recently delivered items.
- Favor weapons that have not appeared recently.
- Discourage excessive simultaneous duplicates.
- Avoid repeatedly delivering identical weapons to the
  same part of a map.
- Preserve meaningful randomness.
- Preserve deterministic server-side seeded behavior.
- Respect map compatibility and host settings.

Give hosts independent weapon supply options:

Bare Knuckle — unarmed and environmental objects.
Scarce — very limited weapon availability.
Balanced — the new default.
Generous — faster deliveries.
Weapons Everywhere — similar to the current abundance.

Keep weapon availability separate from rarity and general
chaos settings.

Measure before-and-after results for 2, 4, 6 and 8 players.

Track:

- Weapons delivered per round.
- Weapons picked up.
- Weapons abandoned.
- Average number of weapons on the ground.
- Time spent unarmed.
- Use frequency per weapon.
- Weapon diversity.
- Environmental object usage.
- Knockouts per round.
- Frequency of duplicate weapons.

Do not assume scarcity is successful if it simply turns
every round into unarmed fighting.

==================================================
5. COMPLETE PLUNGER REWORK
==================================================

Replace the existing Plunger on a Rope primary behavior.

The new weapon is called:

THE DOUBLE PLUNGER

Rarity: Rare

Description:
"Two plungers. One rope. A legally complicated situation."

This weapon consists of two rubber plungers physically
connected by an elastic rope.

The shooter should normally remain unattached and free
to move after firing.

PRIMARY ATTACK — DOUBLE TROUBLE

Left click fires the first plunger toward the aimed target.

It attaches to an eligible player or physical object.

The second plunger automatically launches toward another
eligible attachment near the first target.

Show both projectiles traveling and sticking.

Prioritize interesting moving anchors.

Preferred candidates:

1. Moving aircraft, trains and high-speed vehicles.
2. Moving cars, boats and machinery.
3. Other players.
4. Moving platforms, cranes, rotating structures and wheels.
5. Heavy movable physics objects.
6. Destructible environmental objects.
7. Stationary terrain.
8. Valid ground fallback.

Use a weighted selection algorithm accounting for:

- Target type.
- Actual movement speed.
- Anchor mass.
- Distance.
- Vertical separation.
- Line of sight.
- Potential for a meaningful interaction.
- Validity and remaining lifetime.

The selection must be deterministic on the authoritative
server.

Do not attach through solid walls or unrelated floors.

Exclude the shooter from automatic selection normally.

Do not attach both plungers to the same object.

Allow first targets that are already moving to acquire a
nearby player or appropriate second object.

Initial targeting values:

First plunger range approximately 11–13 tiles.
Second plunger search radius approximately 6–8 tiles.

Adjust after testing actual map scale.

==================================================
6. TETHER PHYSICS
==================================================

The two attached endpoints must form a physical gameplay
connection that influences both entities.

This should not be a decorative rope with a generic
movement debuff.

Support:

- Player to player.
- Player to stationary terrain.
- Player to vehicle.
- Player to aircraft.
- Player to moving machinery.
- Player to moving platform.
- Player to movable physics object.
- Movable object to movable object.
- Movable object to stationary terrain.

Implement a stable bounded physical constraint.

The rope should support:

- Slack.
- Tension.
- Limited elasticity.
- Momentum transfer.
- Mass-dependent movement.
- Limited slingshot effects.
- Stretch limits.
- Break forces.
- Moving and rotating attachment points.
- Vertical movement.
- Destructible attachment surfaces.

A player attached to a wall should remain within a limited
radius while retaining the ability to fight.

A player attached to a car should be dragged by it.

A player attached to a helicopter should be carried or
swing underneath it where mechanically supported.

Two players should influence each other's movement.

If one player falls off a building, the other may be
pulled toward the edge.

A player connected to a heavy object should be affected
when another player throws that object.

Carried and thrown objects should use their actual
simulated attachment positions.

Do not allow a player to unrealistically redirect a train
or scripted heavy machinery.

Respect the existing physical capabilities of each object.

Use simplified authoritative constraints and cosmetic rope
simulation where appropriate.

Avoid expensive full rope simulation if it is unnecessary.

Prevent tunneling, extreme acceleration, infinite forces,
simulation explosions and network desynchronization.

Handle rope obstruction by solid geometry deliberately.

Initial duration targets:

Player to stationary terrain — 4 seconds.
Player to player — 6 seconds.
Player to movable object — 5 seconds.
Player to vehicle — 5 seconds.
Player to aircraft — 5 seconds.
Player to rotating machinery — 6 seconds.
Object to object — 8 seconds.

These effects must last long enough to produce meaningful
gameplay and comedy.

Do not completely stun a player for the entire tether.

Allow attacking, jumping, struggling and appropriate
environmental interactions.

Implement clear release and counterplay conditions:

- Duration expires.
- Anchor is destroyed.
- Connection reaches excessive tension.
- A sufficiently strong explosion breaks it.
- An entity leaves valid simulation space.
- A connected player dies or disconnects.
- A valid cutting or escape interaction succeeds.

Provide brief tether protection after release to prevent
repeated unavoidable trapping.

Initially allow one active tether per shooter.
Creating a new one releases their previous tether.

Consider a limit on simultaneous tethers affecting one owl.

==================================================
7. SECONDARY ATTACK — PRESSURE WASHER
==================================================

Hold right click to charge and release to fire a
long-range straight-line attack.

The character pumps the plunger handle, building pressure.

The attack fires a concentrated, high-speed jet of
pressurized water.

This allows a successful plunger user to capitalize on
a trapped opponent and deal damage without requiring
another weapon.

Initial tuning:

Minimum charge — 0.2 seconds.
Maximum charge — 1.2 seconds.
Minimum damage — 8.
Maximum damage — 32.
Maximum range — 20 tiles.
Cooldown — 0.7 seconds.
Knockback — low.
Stun — none or extremely brief.
Shot width — narrow.

Scale damage with charge time.

The attack should reward precision.

It should feel satisfying and powerful while remaining
a relatively low-damage attack compared with 300 health.

Allow the pressure shot to be used while an existing
tether is active.

Firing it must not release that tether.

Support accurate targeting between elevations without
shooting through unrelated solid structures.

Include a narrow aiming guide visible to the shooter.

Investigate environmental interactions where practical:

- Push lightweight objects.
- Extinguish small fires.
- Redirect appropriate thrown objects.
- Push enemies across slippery terrain.
- Increase tension on connected ropes.
- Activate suitable physical switches.
- Knock players off exposed ledges.
- Interact with existing water and electricity systems.

Do not give it excessive stun or allow unavoidable
repeated knockback.

==================================================
8. AMMUNITION AND BALANCE
==================================================

Initial Double Plunger ammunition:

8 charges.

Double Trouble costs 2 charges.
Pressure Washer costs 1 charge.

This allows several possible playstyles.

Four tether attacks.
Three tether attacks and two pressure shots.
Two tether attacks and four pressure shots.
Eight pressure shots.

Do not immediately destroy an active tether when the
weapon's final ammunition is consumed.

Keep rope liability and elimination attribution attached
to the original shooter after dropping or losing the weapon.

Review the existing input and secondary weapon architecture.

The previously reviewed implementation treats existing
secondary actions primarily as throws.

Implement proper charge press, hold, release and cancellation
handling rather than forcing the pressure shot into an
incompatible existing action.

Preserve all other weapon behavior and remappable controls.

==================================================
9. MAP-SPECIFIC INTERACTIONS
==================================================

Audit the following existing environmental objects for
valid plunger attachment support.

The Corner — taxi and arcade machinery.
The Strip — Ferris wheel and vehicles.
The Scrapyard — conveyor, magnet, vehicles and Biscuit.
The Roost District — spinning dance floor and valet.
The Penthouse — helicopter and window-cleaning platform.
The Canal — barge, boats and crane.
Fool's Gold — mine carts.
The Understory — boulder and moving hazards.
Quiet Hours — chandelier and appropriate furniture.
The Building Site — cranes and digger.
Gate 13 — luggage carts and suitable aircraft components.
High Noon — train and moving machinery.
All In — roulette wheel, dice and pinball mechanisms.

Determine which are currently simulated physical objects,
moving surfaces or decorative models.

Implement a reusable attachment interface where necessary.

Do not silently claim decorative objects are supported.

Prioritize representative moving vehicles, another player,
stationary terrain and one moving platform first.

Then expand support across all thirteen maps.

==================================================
10. PHYSICAL COMEDY AND PRESENTATION
==================================================

The Double Plunger should be visually unmistakable.

Use:

- Oversized rubber plungers.
- Exaggerated suction effects.
- Visible compression when attaching.
- A readable rope with physical sag and tension.
- Subtle vibration at high tension.
- Stretching rubber sounds.
- Rapid squeaking while charging.
- Comedic suction release sounds.
- Character-specific dragging animations.
- Frantic leg movement.
- Wings flailing during aerial dragging.
- Ground sparks or dust when appropriate.

Characters should visibly react to being attached.

The rope must remain readable without obscuring players
or becoming excessive during crowded fights.

Add contextual kill feed and awards based on actual events.

Examples:

"Greg has been promoted to luggage."

"Stephen discovered public transportation."

"Kevin was taken for a walk."

"Two Guys have become Four Guys."

"Biscuit has acquired a human."

"Stephen outsourced the murder to a taxi."

Track the original shooter through environmental chain
reactions and indirect eliminations.

Consider awards for:

Longest drag distance.
Most ridiculous attachment.
Highest altitude while tethered.
Most players indirectly eliminated by a tether.
Longest involuntary journey.

==================================================
11. TESTING AND FOOTAGE
==================================================

Add regression and multiplayer tests covering:

- Increased jumping on all maps.
- Panic Flap and glide.
- Preserved baseball bat launches.
- Item supply scaling.
- Pending deliveries and crates.
- Weapon duplication and variety.
- Tethering two players.
- Tethering a stationary surface.
- Tethering a moving vehicle.
- Tethering rotating machinery.
- Anchor destruction.
- Tether expiration.
- Disconnects and reconnects.
- Death during attachment.
- Elevation changes.
- Conflicting tethers.
- Pressure shot charging and release.
- Pressure attack damage and ammunition.
- Collision with intervening geometry.
- Eight-player network synchronization.
- Elimination attribution.
- Performance under multiple simultaneous connections.

Capture actual 3D MP4 footage demonstrating:

1. Previous versus improved jumping.
2. Panic Flap recovery.
3. Reduced weapon availability.
4. Two players tethered together.
5. A player dragged by a moving car.
6. A player attached to elevated machinery.
7. A trapped player being attacked with Pressure Washer.
8. A tether contributing to an unscripted environmental
   chain reaction.
9. A normal eight-player fight with the changes enabled.

If local rendering is unavailable, use GitHub Actions to
generate actual MP4 files in addition to portable HTML.

==================================================
DEVELOPMENT ORDER
==================================================

Complete this as manageable checkpoints.

A. Jumping and Panic Flap.
B. Weapon supply and variety.
C. Double Plunger physical tether.
D. Pressure Washer secondary attack.
E. Environmental support and comedy.
F. Multiplayer verification, performance and footage.

Update documentation after each checkpoint.

Preserve a playable version throughout development.

Do not attempt a new engine migration or introduce major
dependencies without establishing why they are necessary.

Report what was actually implemented, what remains,
measured results and anything that has not been tested.

The ultimate goal is for players to appreciate the weapon
they receive, explore creative uses of terrain and cause
ridiculous situations that neither the player nor the
developer could have predicted.
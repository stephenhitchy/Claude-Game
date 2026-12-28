# Checkpoint C2: what the owner asked for

Kept whole, as it arrived on 27 December 2026, so that nobody has to rely on a summary of it. It holds three prompts, to be given one at a time. **Update on 28 December. The owner authorized C2B only.** First read [the revised weapon and supply rules](COMBAT_C2.md). They supersede the original four-weapon gold list and finite ammo assumptions below. The original requests follow unchanged. What was built is in [COMBAT_C2.md](COMBAT_C2.md).

---

## After Hours | Dead Letter playtest fixes

Send one prompt at a time. Begin with C2A in the project chat. Save the build ID and resume line Claude returns. Use them to continue from the same work if you switch chats. This sequence covers the next combat and movement checkpoint. Revisit the camera after the controls feel dependable.

## C2A • Make Shift, E and fire predictable

```text
Continue After Hours in stephenhitchy/Claude-Game. I played the game. Accept the C1 work as a starting point for testing and begin C2A only. The current balance remains provisional. Implement the control and pickup fixes in this prompt, test them and give me a playable review build. Keep the current third-person and overhead views.

Check PR #34, feat/map-01-phase-c1 at 2ebcfcb, or its verified successor. Read AGENTS.md, HANDOFF.md, DEAD_LETTER_PROGRESS.md, COMBAT_C1.md and relevant tests. Preserve concurrent changes. Record these as the first owner playtest notes. The exact build, player count and preset I played are unconfirmed. Separate those notes from any reproductions.

1. Reproduce both Sunlance problems before fixing them.

Start a four-player Dead Letter FFA in the C1 Well trial with one owl holding a partially used Bat. Place a Sunlance with full ammo on the gold pad. Put the owl on the walkable surface at the same Y, facing +Y. Test X offsets of +0.94, +0.96, +1.05 and +1.29 tiles from the pad center. Press E once. On 2ebcfcb the nearest case equipped it. In the others the Bat stayed equipped and the Sunlance became a carried prop. Trace pickup and actions in chaos/world.ts and lift in chaos/tricks.ts. Add regression tests that fail on the old behavior.

At +0.65, equip with E and start holding attack at ticks 1, 2, 3, 4 and 5 after equip in separate trials. On the old build the first four held presses never started the charge. Check the equip cooldown and fresh-press requirement in chaos/guns.ts. Buffer a new attack pressed during equip while still held. Start charging as soon as legally ready. Keep the intended windup and release-to-cancel. One deliberate hold fires exactly one beam and uses one charge. Never fire from a stale hold that started before the swap. Clear pending input on release, death, interruption or weapon change. Do not grant a cooldown bypass. Verify an E press and new attack in the same input tick.

2. Make E consistent for every weapon.

One primary weapon at a time. Keep the separate consumable slot for Aegis and keep empty-hand auto-equip. E is the explicit equip or swap action. Use one consistent target selection rule for the prompt and the server action. In clear reach, a weapon takes priority over loose scenery. Cover the existing weapon grab range, including the examples above. Outside reach or through a wall or floor, do not equip or carry it. A usable weapon must never enter the generic prop carry path. Retain deliberate throwing of equipped weapons and picking up loose props. Protect active projectiles and armed explosives. Show the correct weapon name, binding, remaining uses and charge state. Test the entire 14-pickup roster.

On E swap, place the previous weapon exactly where the exchange happened on valid supporting terrain, retaining remaining ammo and modifiers. No random launch or bonus ammo. Make it a loose pickup separate from pad inventory. Anyone can take it, including the original player with another deliberate E press. Prevent accidental immediate re-grabs or swap loops. Under simultaneous E requests only one player can claim an item. Avoid loss or duplication if the entity limit is reached.

Try four seconds for loose equipment left by a swap or death. A short fade near the end should signal expiry. Use server time and remove the existing nearby-player extension for these drops. Pickups on pads, equipped items, scenery and active attacks must keep their normal lifetimes. A swap must never restart a platform timer twice. Keep the old weapon's charges when another player takes it.

3. Shift means directional dash on the ground and in the air.

In FFA, replace the airborne Shift dive with one directional air dash per airtime. Use normalized movement input with the same camera-relative mapping as walking. With no movement input use facing or aim. Support sideways, backward and diagonal dodges while aiming. Preserve vertical velocity apart from normal gravity and collisions. No forced descent, free extra height, automatic slam, invincibility or dash damage in midair. Preserve ground dash and Panic Flap. Disable the automatic bare-wing aerial attack dive for the playtest too. Allow a deliberate belly flop only as a separate opt-in binding if already supported.

Start by testing one air dash available after a ground dash jump. Reset only on a real landing. Keep the ground cooldown independent. Holding Shift, a wall scrape, a second flap or a bounce must not refill it. Respect stun. Once control returns, let a well-timed dash help recover without erasing the initial Bat launch or automatically breaking a rope. Preserve the approved unsteered Bat flight. Verify diagonal speed, short ledges, falling, wall collisions, lifts, conveyors, tethers and the Maul shortcut.

Inspect shared movement.ts, chaos/world.ts, chaos/tricks.ts, shoulder collision, tether strain and client prediction. The movement code currently clears dash in the air. Removing just the dive leaves a dead button. Keep the server authoritative and synchronize any new state through snapshots, prediction and reconciliation. Respect current key remapping and controller support. Preserve legacy modes and touch fallback.

4. Verify on the actual game.

Run relevant regression tests, npm run check and desktop browser tests. Include two independent clients contesting a pickup, swapping a partly used weapon, firing immediately, observing expiry and rematching. Check authoritative inventory and HUD agreement. Show one short uncut PC gameplay clip covering a swap into a charged shot, an airborne side dodge and an enemy taking the dropped weapon. Label staged footage and state exactly what was verified or blocked.

Keep current platform count, refill rates, damage and knockback for this checkpoint. Preserve original audio and approved content. Do not merge, deploy, publish, buy, add maps, begin first-person work or start another checkpoint. Update the handoff. Return build ID, branch, test results, review instructions, unresolved issues and a resume line. Stop after C2A.
```

**Try it yourself.** Approach the gold pad from the side with a partly used Bat. Tap E and immediately hold fire. Have a friend pick up the Bat. Jump off the gallery, aim at your friend and tap Shift while strafing. The test passes when the shot charges reliably, the Bat retains its uses and you can choose your landing.

## C2B • Give four players reliable access to weapons

```text
Continue After Hours in stephenhitchy/Claude-Game from the verified C2A work on Dead Letter. I approve this supply experiment only. Check the handoff, AGENTS.md, COMBAT_C1.md and current settings. Preserve the control fixes and current cameras.

Dead Letter is our compact four-player map. Mark four players as recommended. Keep existing larger private rooms available. Keep the footprint and heal locations. Add a host-selectable FFA playtest with two extra ordinary platforms, one in the workshop and one in customs. Start with [3.6, 18.3, 1.9] and [26.8, 3.85, 1.9] in map x, y, z. These were valid standing surfaces on the C1 map. Check actual geometry, walkability, vertical visibility, spawn advantages and pathing. Move them if the evidence warrants it. Update rendered plinths, authoritative pickup positions, route data, HUD and pad timers together. Ensure both clients, bots and rematches agree.

Use Heavy, from the Well, the same fourteen eligible pickups, standard global hits, 300 HP, first to 10, six minutes, Party and Panic Flap. Keep one gold pad in the Well, first at 12 seconds, then 24 seconds after pickup at four players. Only Sunlance, Longwatch, Thunder Maul and Aurum spawn there. Keep them off ordinary platforms. Shortening the ordinary timer must not shorten the premium timer. Leave other maps and global defaults intact.

Compare six versus eight total pads and 16 versus 9 seconds for ordinary refills using matched four-player runs. Retain C2A's four-second loose drops in every arm. Start with 12 matched rounds per condition. Prefer the smallest change that improves access and still makes people use what they get. Show median and 90th-percentile time to first usable weapon after both initial spawn and each respawn separately, lives ending unarmed, fraction of active time without a primary, % of weapons swapped without use, weapon variety, power weapon occupancy and unfair spawn advantages. Include the long waits and failed pickups. Keep the gold pad risky and predictable. Show a subtle readable countdown or readiness cue on the pads that teaches timing without clutter.

Report whether players sought weapons and failed, intentionally fought bare-winged, or could see an item but could not use it. Keep bot evidence distinct from human judgments. Verify with two browsers through rematch, run project checks and show a short traversal between pickup routes. Return the recommended settings, evidence, exact build and host instructions. Update the handoff and stop at C2B. No permanent global tuning, map expansion, new content, audio replacement, merge or deployment.
```

**Try it yourself.** Ask a friend who has never seen the map to find a weapon after a respawn. After a few rounds, see if they know two reliable pickup routes. A player who can predict the next refill should have an advantage.

## C2C • Reward accurate hits and let the victim respond

```text
Continue After Hours in stephenhitchy/Claude-Game on the verified Dead Letter C2B build. Read AGENTS.md and the current C1 and C2 handoffs. Begin the C2C FFA combat trial only. Hold movement, pickup rules, room size, damage, ammo and spawn layout constant. Keep Heavy, from the Well at standard global hits as our comparison if still available.

My playtest problem was being repeatedly thrown around without a chance to decide anything. Preserve high damage on well-executed attacks. Separate damage, horizontal push, upward launch, forced loss of control and cosmetic recoil. Keep the strongest physical effects for deliberate displacement, precision, direct slams, environmental setups and knockout animations.

Start with ordinary repeated hits. Inspect the existing low-health knockback scaling, repeated-stun protection and wall impacts. Existing protection against stun may still allow every hit to overwrite velocity. Measure the current behavior before tuning. As an isolated trial, try roughly half the horizontal push and less vertical lift on routine firearm body hits and minor impacts. Keep rapid rifle fire controllable. Preserve readable impact through recoil, flinch and hit confirmation. Do not add extra screen shake. Avoid stacking global Harder hits onto Heavy.

Then try diminishing displacement from successive ordinary hits in a brief window if juggling persists. Test multiple attackers and near-death states. Preserve damage and natural knockouts. Keep the original unsteered Bat launch, intentional Pan uppercut, Piston movement, rope traps, Maul mobility, direct center slams and earned environmental combos. Avoid an automatic escape from every good hit. Highlight where players can predict, dodge, take cover, punish a missed charge or use a familiar route to reposition.

Compare from the victim's view. Show one routine gunfight, a hallway crossfire, a well-timed dodge, a missed and a landed Maul slam, a deliberate Bat launch to the gallery and a recovery after stun. Measure displacement by attack and health band, time without movement control per life, repeated launches before control returns, opportunities to fire or escape after taking damage and environmental finishes. Check that effects do not misrepresent actual displacement. Keep server scoring and attribution correct. Report matched measurements and ask me which version feels better before adopting balance changes.

Save the following direction for future maps in the design notes only. Dead Letter stays a tight four-player arena. For six to eight players explore approximately three times its traversable floor area, counting usable floors and excluding scenery. Use distinct fighting areas, quiet side rooms, covered routes with two exits, useful terrain and opportunities to disengage, heal and flank. Test travel time, sightlines and how often fights involve a third player. Do not build another map here.

Keep both existing cameras, legacy content, touch fallback and original audio. Run project and desktop checks. Give me the test build, settings, results, short clips and one resume line. Stop after C2C. No merge, deployment, first-person changes, final artwork or new weapons.
```

**Try it yourself.** Have two friends fire from different directions. After the first hit, try to aim back or break sight around cover. Then compare the same situation against a fully committed Bat swing. The second experience should feel distinctly different.

## Reference for Claude or a reviewer

The [C1 branch](https://github.com/stephenhitchy/Claude-Game/pull/34) was at `2ebcfcb658477fbe03f8f387b2655bbd364775e3` during review. The controlled reproductions used the shared simulation in a scratch copy. These are independent tests of C1 behavior. The exact version used for the owner's playtest is unknown.

- [Equipment and movement rules](https://github.com/stephenhitchy/Claude-Game/blob/2ebcfcb658477fbe03f8f387b2655bbd364775e3/src/shared/sim/chaos/world.ts#L924-L967) give a normal weapon a pickup range below 0.95 tiles. A swap adds random velocity to the outgoing weapon.
- [Prop lifting](https://github.com/stephenhitchy/Claude-Game/blob/2ebcfcb658477fbe03f8f387b2655bbd364775e3/src/shared/sim/chaos/tricks.ts#L73-L102) can take a Sunlance from farther away. At 1.05 tiles the simulation kept the Bat equipped, put the lance in carry and emitted a toss on attack.
- [Charging logic](https://github.com/stephenhitchy/Claude-Game/blob/2ebcfcb658477fbe03f8f387b2655bbd364775e3/src/shared/sim/chaos/guns.ts#L148-L185) can miss the first held press during the equip delay. Attack at tick 5 charged normally. The game runs at 30 ticks per second.
- At the same point in a jump, upward speed was +2.17 tiles per second. Either Shift or unarmed airborne attack changed that to −15. Both triggered a dive.
- [Current combat tests](https://github.com/stephenhitchy/Claude-Game/blob/2ebcfcb658477fbe03f8f387b2655bbd364775e3/COMBAT_C1.md) recorded 6.7 tiles of movement on a Magnum body hit, 13.6 on a scoped Longwatch hit and 14.5 on a front Bat hit. Measure what the victim experiences in motion too.

### Supply comparison

| Total pads | Ordinary refill | Loose gear expiry | Median first weapon | Unarmed | Power weapon held |
|---|---|---|---|---|---|
| 6 | 16 s | Current | 13.2 s | 44.4% | 14.9% |
| 6 | 9 s | Current | 13.2 s | 44.4% | 14.3% |
| 8 | 16 s | Current | 8.0 s | 39.6% | 12.6% |
| 8 | 9 s | Current | 8.0 s | 36.6% | 13.2% |
| 8 | 9 s | 4 s with grace | 8.0 s | 37.0% | 9.9% |
| 8 | 9 s | 4 s hard expiry | 8.0 s | 38.3% | 10.0% |

I used a scratch copy of the [C1 match runner](https://github.com/stephenhitchy/Claude-Game/blob/2ebcfcb658477fbe03f8f387b2655bbd364775e3/scripts/ffa/match.ts) with 12 matched four-bot games per row, indices 0 through 11, 72 matches in total. Starting conditions included the 14-item Well trial, 300 HP, standard damage, first to 10 in six minutes plus possible tiebreak, flap enabled, and a 12-second first gold spawn with 24-second gold refills. Two extra plinths used the locations in C2B. The same seed numbers were used for each configuration. The simulation changed pad supply and the lifetime assigned to swapped or death drops only. C2A equip, air dash and C2C knockback changes were not included.

First weapon is the median time, rounded from game ticks, to equip a primary from the start of a round across all 48 bot starts in a row. Unarmed is the fraction of combined alive time without an equipped primary. An owl may still have a consumable. The power column uses combined equip time for the four premium weapons divided by alive time. The grace row kept the existing extension of up to six seconds near players. Hard expiry disabled that extension for the specified loose drops. This small sample guides the next human playtest. It does not establish that these coordinates or timings are optimal.

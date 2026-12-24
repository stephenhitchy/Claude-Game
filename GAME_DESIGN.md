# Game design

## Pillars

1. **Everybody, all the time.** No turns. Dying costs about two seconds.
2. **Learn it in one round.** Move, aim, click. The rest is discovery.
3. **Grudges are the content.** Rules should make people blame each other.
4. **Skill wins most rounds, luck makes stories.**
5. **Funny on purpose, by accident.** The rules are serious physics. The
   results are not. See HUMOR.md.

The world: a miniature city block at night. Players are night owls trying to
get into a club called The Roost.

## Last Slice: Mayhem (the default)

Pizza is all over the street. Hold the most slices when time runs out. Other
owls would like them, and there are weapons.

| Rule | Value | Where |
| --- | --- | --- |
| Health | 100. Each slice you pick up heals 6 | `settings.ts`, `mayhem.ts` |
| Dying | Drop half your slices, back in 2.5 s | `MAYHEM_RULES` |
| Arriving | 1.6 s of protection, ended early by attacking | `MAYHEM_RULES` |
| Arrival point | Of 12, the one farthest from owls, live ducks and hazards | `world.ts` |
| Stuns | For a second after one ends, new ones last a quarter as long | `world.ts` |
| Picking on someone | After two knockouts in 25 s, 40% less damage to that owl | `world.ts` |
| Taxi | Horn 1.5 s before. Then it is 100 damage | `world.ts` |
| Weapons | Dropped from above, onto a marked spot. See WEAPONS.md | `weapons.ts` |

The full combat rules are in COMBAT.md.

**Chaos presets** change physics for the whole room. The host can move any
single value; the server refuses anything outside its range.

| | Gravity | Knockback | Ricochets | Toughness | Blast | Weird | Events/min |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Competitive | 1 | 1 | 2 | 1.3 | 0.9 | 0 | 0 |
| Party | 1 | 1.15 | 3 | 1 | 1 | 14% | 1 |
| Absolute Chaos | 0.85 | 1.5 | 5 | 0.7 | 1.3 | 28% | 3 |
| What The Hell | 0.55 | 2.1 | 8 | 0.45 | 1.6 | 50% | 6 |

**Awards** come from 23 candidates measured during the round, five at most and
one per owl. **Death certificates** record up to six of the most remarkable
deaths and wait on the results screen.

## Last Slice: Classic

The Phase 1 rules, untouched: no health, no weapons, no deaths.

| Rule | Value | Where |
| --- | --- | --- |
| Players | 1 to 8. Solo is practice and earns no wins | `room.ts` |
| Round | 45, 60, 90 or 120 s | `constants.ts` |
| Run speed | 5.4 tiles/s on an 18 x 13 street | `movement.ts` |
| Dash | 13.5 tiles/s for 0.17 s, every 1.8 s | `movement.ts` |
| Bump | Dash into an owl: it drops 1 slice, stunned 0.35 s | `lastSlice.ts` |
| Taxi | Horn 1.5 s before, then drops 3 slices, stunned 0.65 s | `lastSlice.ts` |
| After a hit | 1.3 s when you cannot be hit again | `lastSlice.ts` |
| Whole pie | Worth 3. At 14 s, every 18 s, and at last call | `lastSlice.ts` |
| Last call | Final 10 s: slices appear twice as fast | `lastSlice.ts` |
| Tie | Everyone tied for first wins | `room.ts` |

Dropped slices stay on the street, so bumping moves pizza around and never
destroys it. The leader wears a crown, which is the comeback mechanic: the
person ahead is the person worth chasing. That is true in both versions.

Latecomers drop straight into a running round. A disconnected owl falls asleep
where it stands, keeps its slices, and cannot be robbed.

**Classic awards** (up to three per round, one each): Generational Choke, Certified
Menace, Hood Ornament, Professional Victim, Participation Trophy.

These numbers have been tuned by bots and arithmetic, not by people. Expect to
change them after the first real game night.

## Planned modes

All of them use the shared combat and chaos systems.

- **Sabotage Speedway** (Phase 2): auto-running lanes, jump, slide, sabotage.
- **Last Call Racing** (Phase 4): three-lap kart racing. Each player owes a set
  amount of stationary pit time after lap one, split however they like. Pit
  time runs on the game clock only.
- **Bar Crawl** (Phase 6): route-planning across the city with shops, events
  and alliances. Casino uses play money only.
- **Getaway** (Phase 7): a heist. More loot makes you slower.
- **Last Elevator** (Phase 8): a minigame per floor.
- **Championship** (Phase 9): 6 PM to 6 AM across all of the above, with
  points normalised between modes and kept separate from spendable cash.

## House rules on drinking

The whole game works without alcohol. Prompts, when they arrive in Phase 10,
are off by default, skippable, and can be hidden privately by any player. They
never affect results, never reward speed, never stack up, and never ask for
proof.

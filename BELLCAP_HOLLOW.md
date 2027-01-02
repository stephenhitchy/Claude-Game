# Bellcap Hollow

**Map 02 · Free-for-all · Phase A · 1 January 2027**

[Interactive floor plans](docs/bellcap-hollow/index.html) · [Lighting and materials](docs/bellcap-hollow/art.md) · [Short handoff for Claude](docs/bellcap-hollow/claude.md)

**My recommendation is A, Lantern Bend.** You hear a Sunlance charging above the creek. You can challenge the shot from a blue shelf, give up the line and go under the bridge, or bounce behind the shooter. The power weapon sits under rock. Whoever owns the view has to give it up to collect the prize.

The owner has paused Dead Letter because the arena feels too small and fights too crowded. Preserve it as the compact option. This design is a proposal for the next arena. **Wait for the owner to choose a layout before building Phase B.** The game menu, simulation, cameras and audio are unchanged. Work stays local.

![Bellcap Hollow lighting concept](docs/bellcap-hollow/creek.png)

## Brief

The owner wants a whimsical forest with the sense of wonder of Mushroom Gorge, luminous fungi, crystal caves and several layers of treehouses. The landforms, architecture, routes and species here are original. The observatory is open through the night. Giant roots turn a spring toward an underground geode. The people who live here built their bridges above the flood line.

Preserve the identity of [After Hours](IDENTITY.md). Give the world believable weight and wear. Give owls time to make decisions. The joke might be a carefully timed Maul launch that puts the target on the exact shelf they needed to escape. No automatic disaster every few seconds.

- **Six to eight players.** The [earlier brief](COMBAT_C2_BRIEF.md) called for about three times the connected area of Dead Letter, with useful height, quiet side routes and space to disengage. Test four as a stress case for long searches.
- **Win time with geometry.** A flank should require a choice of distance, sound or exposure. Keep the current damage, magazine, reload, dash, gravity and launch rules through the comparison.
- **Read the level at a glance.** Brass windows up high, coral and moss on the banks, cold prisms below. The two kinds of usable mushroom must remain distinguishable with color removed.
- **Layout first.** Call of Duty’s published design discussion connects time to contact, meaningful routes and different styles of play. The useful question here is when to let someone rejoin a fight. [Black Ops 6 multiplayer map discussion](https://www.callofduty.com/ca/en/blog/2024/06/call-of-duty-black-ops-6-worldwide-reveal-campaign-multiplayer-and-zombies)
- **Test before decorating.** Start with plans, use simple playable geometry to tune angles and distances, then use landmarks to help orientation. [Riot’s account of developing Ascent](https://playvalorant.com/en-us/news/dev/the-birth-of-ascent/)

## What the other maps taught us

Dead Letter brings the best prize and many of the fastest paths close together. Its [earlier eight-player bot runs](DEAD_LETTER_TESTING.md) recorded a 2.4-second median first blow, just 13% of time with nobody in view and 31% of respawns in someone’s sight. Those are historical figures from older rules. Rerun before any live comparison. The open question is how often a player has already lost the chance to reset before they can turn a corner.

[The Understory](src/shared/sim/chaos/forest.ts) already has a river, springs, a high walk and a temple. Reuse the existing spring physics. Give this forest a different rhythm through quiet cave rotations, a wide gap between the bridges and visible, reliable mushroom types. The older game also has maps where finding someone takes too long. Track time spent searching separately from the time an injured owl spends deliberately hiding.

## Three layouts at the same supply count

Use the [interactive review](docs/bellcap-hollow/index.html) to change floors, display every potential starting place and check sightlines. Turn on **Sightlines**, select a dot and switch floors to see which points are exposed to that position. Gold dots show clear lines within the selected horizontal range. Ranges are geometric comparisons. They omit aim, elevation limits, recoil, travel time, reflections and actual attacks.

| Measured in the study | Dead Letter | A · Lantern Bend | B · The Ravine | C · The Crown |
| --- | ---: | ---: | ---: | ---: |
| Footprint | 34 × 29 | 52 × 44 | 69 × 45 | 50 × 42 |
| Two-way connected floor in tile² | 904.25 | **2,808** | 2,697.25 | 2,690 |
| Typical run / 95th percentile | 4.1 / 7.4 s | 6.0 / 10.5 s | 6.3 / 11.7 s | 5.5 / 9.0 s |
| Median view / widest view | 22.7 / 46.7% | 10.7 / 25.0% | 11.1 / 25.4% | 10.1 / 26.1% |
| Median area with an angle on a rifle duel | 33.9% | **12.8%** | 12.5% | 11.7% |
| Pairs of potential starts in sight | 21 / 190 | 13 / 276 | 16 / 276 | 22 / 276 |
| Typical run to nearest ordinary pad | 1.84 s | 1.65 s | 1.45 s | 1.73 s |
| Fastest start to power weapon | 2.09 s | 2.16 s | 2.62 s | 2.80 s |
| Power weapon to full heal | 4.89 s | 7.38 s | 11.53 s | 6.65 s |
| Camera inside 2.1 tiles | 22.1% | 16.4% | 19.1% | 20.1% |

**A · Lantern Bend.** Three distinct levels with a shared outdoor landmark. The best camera clearance and fewest exposed start pairs, with a median run close to six seconds. Costs include a long walk between corners and two approaches that arrive over another player's head. This is the only candidate with the mushroom interaction study. Rerun the numbers if either other layout gets those shortcuts.

**B · The Ravine.** A long riverbed with a sheltered tunnel running under the rim. Two elevations are easier to call out. Its long approaches suit Longwatch. The full heal is so far from the prize that a hurt owl may have little reason to cross. Choose this if the group values stalking over frequent contact.

**C · The Crown.** A compact vertical ring around a shaft. It wins on run time and has the smallest potential third-party exposure. The two layers over the cavern have more camera restrictions. A drop from above can join a duel very quickly even when the starting sightline was blocked. Choose this if the group wants a faster, more vertical game.

**Tradeoff to test.** The earlier [seven-second travel guideline](MAP_DESIGN_STANDARDS.md) fits a compact arena. All three layouts exceed it on longer routes. For this experiment, aim for nearby choices within two seconds, a typical crossing around six and a usable escape at every fight. Shorten the longest detours first if rounds feel empty.

## A · Reading the ground

The origin is the northwest corner. Heights are 0, 3.6 and 7.2. The cave runs under the eastern terrace. The two bridges meet at the western Lookout. All seven ramps rise 3.6 in six tiles and are four tiles wide. The main climbs need no special moves.

| Place | Fight and cover | Other way out |
| --- | --- | --- |
| Bell Grove and Falls | Pick up a weapon behind a cedar. Watch someone crossing the upper bank. | Retreat around the west roots, cross by the north rise or take the first cave mouth. |
| Roots and Spring | Switchback to the Lookout. Full heal at (9, 38.5). A detour under the landing breaks pursuit. | Leave north through the trunks or circle east around the southern cedar. |
| Moon Creek | Open crossing and a long bat flight. Tall roots hide each end. The Aurum can hold one stretch. | Take the central rise to the Ridge or turn under the blue shelf into the Geode. |
| Fern Bank | A quieter return for an owl leaving Echo Pool. The coral bell is next to a normal ramp. | Climb to the Orchard, turn west for supplies or cut north past the bridge supports. |
| Drift | Cold northern cave. Rock fins split its two doors into the Geode. | Slip out to Falls under the first shelf. A second opening leads around the other side of the prize. |
| Geode | Power at (41.5, 22.5). A prism hides the west approach. Close rooms for Maul and pan, with space to dodge. | One west arch, two north gaps and two south gaps. No view from the canopy to the prize. |
| Echo Pool | A stone rib breaks the line from the southern entrance. The lit exit can be watched from one end only. | Cross behind the rib to the second gap or exit onto Fern Bank. |
| High Moss, Ridge and Orchard | Three landings over the cave. Staggered trunks interrupt long shots. A rival taking the stairs can hear a launch. | Drop to the creek, backtrack along the shelf or take a different ramp. |
| West stair and Lookout | A sheltered turn, two bridges and a firing window. No healing in the canopy. | Two spans plus the west stair. A drop puts you in cover among the roots. |
| Observatory and North span | A partial view east and south, an ordinary platform, a blind approach by the coral bell. | Take the exterior stair, the bridge or drop to High Moss. |
| Lantern Mill and South span | A trunk screens the platform. The wider turn at the bridge end gives room to swing a melee weapon. | Return by the other span through the Lookout, take the outer stair or drop into the Orchard. |

The three candidates each have 24 starts, 11 ordinary weapon pads, a premium pad, eight small heals and one full heal. More floor does not automatically call for three times the weapons. Primaries persist until swap or death. This provisional density keeps typical access near the older map while spacing out the fights. There are no points to capture. The Well trial remains unchanged. The forest has no runtime weapon pool yet.

## Mushroom movement

![Distinct silhouettes for coral bells and blue shelves](docs/bellcap-hollow/caps.png)

The owner specified different colors and effects. Coral and blue are proposed. Coral is domed and pleated. Blue is broad and flat.

- **Coral bells** at (23, 32.8) and (39.3, 17.6) use the existing spring strength 16. Walking over either cap is safe. On the cap, hold jump through the first landing and steer off the bounce. Reach the Orchard from Fern Bank or the Observatory from the Ridge. The spring makes a landing predictable enough for an opponent to punish.
- **Blue shelves** at (25.2, 10.5) and (27.8, 24.5) sit at height 2.5 and are four tiles across. Step down from the eastern bank, stand still to reload, then jump back. A drop into the creek is another exit. The shelf underside leaves 2.25 tiles. Check the camera underneath it in person.
- **Verification.** The [movement probe](scripts/study/grove-climbs.ts) passed 40 variations of each of 18 cases. It checks both springs, both walk-across cases, both shelves, seven climbs, the whole switchback and both directions across both bridges. That is 720 scripted attempts using one owl at normal gravity. No live enemies, network delay, aim, human timing, dash or panic flap. Check airborne shots and deliberate Maul launches separately.

## Measurement and implementation risk

Run these at the repository root with installed dependencies.

    node --import tsx scripts/study/grove-review.ts --portable
    node --import tsx scripts/study/grove-climbs.ts

The first command rebuilds the data used by the local review and writes a single offline HTML file. The [measurement code](scripts/study/grove-measure.ts) uses the game's collision solids, navigation graph, chase camera and live weapon ranges. See [A](scripts/study/grove-bend.ts), [B](scripts/study/grove-ravine.ts) and [C](scripts/study/grove-crown.ts) for the geometry. No game module imports a study.

- Area is a half-tile navigation sample count divided by four, including ramps and usable floors. Keep only points reachable both ways from the first start. On A, 11,232 qualify. All 955 excluded points are inaccessible tree tops at height 14. Sample routes use seed 77 with 32 origins for each of 160 destinations, route cost divided by 5.4. The estimate includes path penalties. It cannot predict sprint technique or human search time.
- Test lines between connected positions on a two-tile grid, using the existing study's height and 0.2-tile ray step. For each visible pair within Aurum range, count remaining samples in sight and range of either fighter. Take the median share. This is geometric exposure. A fight can attract a third player around a corner. Player traffic is unlikely to be uniform.
- A has 665 sight samples. At most five supplies are visible from a sample. The full half-tile survey finds no position watching both the full heal and premium pad. Settled camera distances use eight angles at each sight sample. Neither test checks motion through doorways or the overhead cutaway.
- 123 fixed layout pieces in A versus 171 in Dead Letter. The new study has about 3.3 times the navigation points before filtering. Profile navigation rebuilds, peak tick cost and browser frame times at eight players before adding scenery. Retain the 300-piece boundary for fixed items. Split overhead cutaways by the local ceiling. Group foliage by trunk, keep the canopy quiet in combat and bake the glow onto nearby surfaces. [Material and light brief](docs/bellcap-hollow/art.md) · [Planned audio](AUDIO_EVENTS.md)

## What would change the recommendation

These are proposed acceptance criteria. No forest match, human playtest or gameplay footage exists yet.

1. **After layout approval, Phase B.** Build plain playable geometry. Capture both cameras at the creek arch, the stair turn, a bell launch and a drop beside a duel. Check the actual 17, 34 and 44-tile weapon lines, floor separation, spawn safety, headroom and climb success. Keep the bat unchanged. Stop with footage and a review build.
2. **On approval of that build, Phase C.** Compare with Dead Letter on the same settings and seeds for at least 16 free-for-all rounds each at four, six and eight players. Preserve ordinary weapon ownership and use a matching power pool. Record per-player and per-round distributions. Compare the two maps without changing weapons between tests.
3. **Primary metric.** Start a duel on player damage after three seconds without damage for either participant. End it on a knockout or three seconds without a hit. Count a third player when that player damages either participant before the end. Seek a relative reduction of at least 25% at six and eight. Track time to the third hit source separately.
4. **Guard against empty space.** At eight, try for a median first hit of 4–8 seconds and a 90th percentile gap between fights below 16 seconds. Track time spent searching while unhurt separately. If searches dominate, open a covered connection at the slowest corner. If fights always merge, offset the entrance that feeds them.
5. **Control and safety.** Seek fewer than 20% of respawns visible to an opponent, under 5% of knockouts within five seconds of returning and no single room above a quarter of all eliminations. Check knockouts by weapon, attacks from above, failed escapes, reloads completed in cover and camping at the big heal. Flag eight seconds stuck and any sight through floors.
6. **Humans decide.** Ask players to identify both mushrooms on sight, locate an unseen shot by level, demonstrate two ways out of a losing fight and point out any death that felt impossible to answer. Check both cameras, grayscale and ordinary speakers. If people cannot tell up from down, change the openings and sound cues before adding art. After separate approval, light one corner where creek, shelf and cave meet.

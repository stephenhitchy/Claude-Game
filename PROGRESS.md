# Progress

Last updated 1 January 2027.

**Everything is in one build:** `feat/map-02-one-build`. It is Codex's `codex/map-02-design` and Claude's `feat/phase-2.3-one-build` (pull request 37), which in turn puts pull request 33 (every famous weapon to the new standard, a knock-out for each, and the item roster) together with free-for-all as it was on `feat/map-01-ffa-ammo`: weapons kept until a swap or death, and a reload for the Aurum. What was checked: [WEAPON_FEEL.md](WEAPON_FEEL.md), "One build". What becomes of every item: [WEAPON_ROSTER.md](WEAPON_ROSTER.md).

## Next

**Lantern Bend is ready for the owner's Phase B review.** [How to play, footage and checks](docs/bellcap-hollow/phase-b.md). The owner chose this layout for [Bellcap Hollow](BELLCAP_HOLLOW.md) from the [three studies](docs/bellcap-hollow/index.html). [Claude handoff](docs/bellcap-hollow/claude.md). Dead Letter and C2B stay paused. Hold the Phase C comparison and later art passes for separate approval.

## Lantern Bend

The map has three elevations, three ways into the cavern and two routes across the treetops. Coral launches are optional. Blue shelves stay put. The full heal and the premium weapon sit across the valley from each other. Both views use the same collision layout as the server. The map has separate forest and cavern ambience and a directional launch cue. The portable file can now include Three.js for offline play. Existing controls, combat, bat distance and the Dead Letter preset are preserved.

## Dead Letter audio

`codex/dead-letter-audio` adds 13 effects and one loop on top of the FFA ammo changes at `e905971`. Follow the rollers into the hall, try the sorter and crane levers, then listen for the bronze bell when a power weapon appears in the Well. In free-for-all, try a sideways dash after jumping, exchange a primary and reload the Aurum both with R and by holding fire through an empty magazine. A swap or knockout interrupts the reload. [Audio events](AUDIO_EVENTS.md) lists the cues and remaining requests.

The two-client browser test checks playback on the correct machines. The portable playtest starts in Dead Letter with the Well trial selected. Try three regulars for a four-player match. The Impacts slider controls all new recordings. The next listening check is whether the two warnings remain clear during a busy firefight on speakers and headphones.

## Gameplay

**Free-for-all on Dead Letter is paused.** The follow-up on `feat/map-01-ffa-ammo` keeps primaries through every attack, adds a 32-round Aurum magazine with a two-second reload and moves the Rare rifle to ordinary platforms in the Well trial. [COMBAT_C2.md](COMBAT_C2.md) preserves the deferred comparison.

New here, or on a new account? [HANDOFF.md](HANDOFF.md) first: branches, pull requests, what the owner has said, what not to undo. This page is what works, what does
not, and what is next. [ROADMAP.md](ROADMAP.md) is the long view.

## Weapon feel

What was built, what is next and how to try it: [WEAPON_FEEL.md](WEAPON_FEEL.md). A fight in the range on The Corner, everybody a computer player, every weapon in turn, 22 seconds each. **Counted, not timed**: there was no graphics card, so these say how much is asked of one and not how fast one does it.

| Owls | Draw calls, usual (most) | Triangles | Loose bits, most | Smoke, most of 170 | Before this milestone |
| --- | --- | --- | --- | --- | --- |
| 2 | 200 (231) | 592k | 225 | 105 | 200 draws, 609k |
| 4 | 212 (247) | 694k | 180 | 49 | 203, 661k |
| 8 | 230 (254) | 810k | 356 | 166 | 257, 829k |
| 12 | 256 (294) | 868k | 386 | 67 | 284, 960k |

About the same as before, give or take which weapons were up. Eight owls can now fill the smoke, after which the oldest goes.

Checked: 832 unit tests, 42 with a real server, 27 in a real browser. **Nobody has played this on a real PC, with other people, or over a real connection.** A room still holds eight.

## Hall of Fame audio
Branch `feat/hall-power-audio` includes PR 28 walking sounds and 33 power cues. Try a sustained Aurum burst next to a charging Sunlance. Check close and distant shots in both camera modes, interrupted charges, replay transitions and mix on speakers and headphones.

## The Hall of Fame

Fourteen items after famous ones in other games, serious on purpose: [HALL_OF_FAME.md](HALL_OF_FAME.md). Rules, models, effects, icons, computer players, a crosshair, a scope, the gunship's own view, a shield bar and a countdown are in. The audio branch includes the original Hall of Fame sounds (AUDIO_EVENTS.md). Never tried by people, on a real graphics card, or over a real connection.

## Prop hits

190 embedded recordings. Direct contacts include the prop code on the accepted hit. Eight new impact sounds share the effects slider. Try a tire, a plank and a can in the same room and check that the victim can hear each one over other collisions.

## Phase 1.99 sound

182 recordings in the build. The goose inhale and Return Label launch fill the last two placeholders for the new items. Listen for speed changes on the chair and pitch differences between posting a can and a car. See AUDIO_EVENTS.md.

## Audio 6

65 new sounds bring the browser bank to 164. The 16 chair, goose and label files that were in audio/standby are in the game now, unchanged. See AUDIO_EVENTS.md for the event handoff. Check wind while gliding, fire at different heights, close combat during a flyover and loudness in a full room on PC.

## Audio 5

13 map loops and 25 WAVs bring the total to 99. All three new weapon interactions now have recorded cues. Gate 13 has two PA lines. The mix was checked against an offline render of the band and effects. Still check real PC playback, especially the airport during a full match. Audio routing and triggers are in AUDIO_EVENTS.md.

## Audio 4

18 new WAVs on FX, 61 total. Both renderers track jump, dash, Panic Flap and landing on the focused owl. Each equipment platform tier, both crosses, gear, coins and setup actions have distinct cues. Test on a real PC with music and several players. Listen particularly for repeated platform refills masking movement. See AUDIO_EVENTS.md.

## Audio 3 and Audio 2

Fifteen environment sounds cover impacts, falls ending on land or water, the Scrapyard tower and Quiet Hours. Sixteen owl sounds cover strong hits, knockouts, taunts and falls on the Crowd slider. See AUDIO_EVENTS.md for triggers. Check the mix on PC during an eight-player match and replay. Clips have been auditioned separately. Speaker latency remains unmeasured.

## Item audio

ChatGPT's. New moments that want a sound are listed in [AUDIO_EVENTS.md](AUDIO_EVENTS.md).

Twelve edited WAVs cover eleven pickups, including separate Double Plunger contacts. See `src/client/itemAudio.ts` for the cue map and gains. Restart the build after replacing WAVs. Check the mix during a crowded PC match and a highlight replay. The samples have been auditioned individually. Actual display-to-speaker latency is unmeasured.

## Deferred work

0. **Wait for the owner.** He is reviewing Lantern Bend. He also has a proposed order for Claude's side: shooting, then control after being hit, then balance. Each step needs his word.
0. **C2B supply playtest on hold.** The [original brief](COMBAT_C2_BRIEF.md) and [follow-up](COMBAT_C2.md) remain for reference, and what was built is on `feat/map-01-phase-c2b`.

1. **What he thinks of the fourteen**, once he has seen them. Then their sounds (ChatGPT).
2. **Whatever he picks next from the seventeen ideas** ([ITEM_CATALOG.md](ITEM_CATALOG.md)). The Fire Extinguisher is first on the list there, because the chair is waiting for it. **Ask him.**
3. **The Penthouse**, the third flagship ([MAP_QUALITY.md](MAP_QUALITY.md)). The Scrapyard and Quiet Hours have had their first pass, and he is happy with the first.
4. **Tune from what he noticed**: bare wings for three quarters of a round between bots (WEAPONS.md), and whether a flap that climbs a storey makes stairs pointless (TERRAIN.md, `PANIC`).
5. **Ropes that still need work**: things on a conveyor are not carried along by the rope end stuck to it; nothing flies yet, so nobody can hang under the helicopter until it has a departure; Biscuit can be tied to somebody but does not react to it.
6. The Guest List, and the rest of 1.95, once he says so. No racing, no new maps, no merging.

## Works now

**Playing**
- **Mayhem** (the default) and **Classic**. Rooms by code for 2 to 8, reconnecting, host duty, a TV page, seven computer players the host can add
- Two-minute rounds unless the host picks otherwise. Hoot Loot, diamond rings, a cash van, last call
- **300 health**, green crosses that give it back, and a ten-second kill cam when you are knocked out
- **Over the edge is a long fall and a knock-out**, for whoever hit you last
- **Space jumps, again in the air to panic, hold it to glide, Shift dashes, E picks up, Q uses.** Everything can be moved in Settings. Controllers and touch as well
- **Thirty weapons in five tiers**, on platforms that are always in the same places, with an aura that says how good they are. The host picks how fast they fill up again (WEAPONS.md)
- **Two maps change shape** in the middle of a round: a tower of cars falls across the gate in The Scrapyard, and in Quiet Hours the walls of the front hall leave at the second midnight
- **The Double Plunger** ties any two things together, washes people, and climbs buildings
- **Things meet things**: carts that are ridden, flown, towed and driven by googly eyes; an umbrella that sends things back; bottles you can hold on to; cars that go up a floor; office chairs with people in them; things that go back to whoever sent them; a goose. By rules and not by pairs (DECISIONS.md 109)
- **Everything hits hard**, harder when you are hurt. The bat is a home run and the pan goes straight up
- Pick up and throw almost anything. Belly flops from above. Swings that clash

**Places** (all in MAPS.md)
- **Thirteen maps**, each its own shape, with two to eight floor heights, rooms on most, and tricks no other has. Finished art in 3D, plain shapes in the flat view
- **Five big events** on any of them, at random times: goose air strike, laser show, zombie pigeons, a care package, his mother's slipper
- **The last twenty seconds**: the machines go off by themselves
- **Auto** plays a different map every round. With six or more people it starts in the casino
- A street that answers back: neighbours who throw things, manholes that are one sewer, fire that spreads, metal that carries current
- A lobby outside The Roost you can walk around in, a bouncer who throws people, a dressing room

**Setting up**
- **Set up the night**: one screen with three pages. Map: a picture of every map, how big it is, who it suits, what to try. Items: a switch for each of the thirty, and how often platforms fill up. Rules: the rest. Guests can look at all of it
- The lobby shows a picture of the next map

**People**
- **Eight owls**, each with its own body, walk, idle habits, faces, stunts and ending. Same hitbox, speed and reach
- Computer players who climb stairs, pull levers, take shortcuts and come looking for a fight

**Watching**
- **A camera behind you**, with a sky and a horizon for each place, or the one overhead. A pin and an outline so you can find yourself, blast rings, a landing ring
- A display with health, waits that run round like clocks, a card for what you pick up, a one-line kill feed, arrows to health and danger, a small map on the bigger ones
- **Highlights** after a round: Most Killed, Most Damage Done, Top Killer, two points each. Then the winner is let into The Roost
- One thing to try about the map you are on, before a round and while you wait to come back
- Original music and sound. Three humor levels. Three levels of effects, and reduced motion
- The flat 2D view takes over without WebGL. The whole game in one 27 MB file, for a phone (`npm run portable`)

## Checked, and how

- Unit and network tests: 696, all run with Three.js installed
- Browser tests on GitHub: Chrome, Firefox and Edge at desktop sizes, and phone layouts. 3D in Chrome only, drawn in software
- Real 3D on GitHub, in software, on commit `f4d5886`, which has everything the game has now: all 65 tour scenes at desktop and phone size, and a whole round on all
  thirteen maps. No errors
- Computer players on every map: none get stuck for good, and they stand about less than 3% of the time

## Not verified

- **Whether it is fun with friends.** No two people have played it together. The owner has played alone, on his phone
- **Speed.** No desktop graphics card has run it. PERFORMANCE.md says how to check in five minutes, whenever there is a PC
- **How anything looks in motion since PR 5**, by anybody but him
- 3D in Firefox, Edge, or Safari on a Mac. A real controller, rumble, sound and music by ear
- Replacing a model with one from Blender. Deployment, the free host under load, a real network
- Every number for balance and pace. They come from computer players

## Known limitations

- The Corner and The Roost District got more tricks in PR 15 but keep their old layouts
- Highlights show one moment each. They do not follow a chain from link to link
- The flat view draws the same owl for all eight, and has no routines in the lobby and no ending
- Falls are performed, not simulated: there is no true ragdoll (DECISIONS.md 25)
- Floors hide you a little more often than streets do (PERFORMANCE.md)
- Up to 3% of the places on a map cannot be walked to, such as awnings, chip stacks and two treetops in The Understory. `npm run plan -- <map>` lists them. Nobody can be trapped on one: a test checks
- The lobby, kill cam and highlights are still from overhead. Small rooms have walls you can jump over and one high ceiling over all of them, not a lid each
- Two thirds of knock-outs between computer players are now falls. That may be too many. `FAR`, `TIPS` in `movement.ts`
- `npm run bots` does not know the way upstairs. The computer players a host adds do
- A server restart or a sleeping free server closes every room
- One tune. No typing a name or a code with a controller

## Open bugs

Found by watching the 1.96 films, and fixed:

- **iPhones could not steer.** Safari on a phone has no pointer lock, and the new camera asked it to let go of one. CI knew
  (`phone-layout`, which does not turn the run red: look at it by name).
- **Pure black round floors and ramp sides** on every map until the real models arrived, and for good through the gaps in The
  Penthouse's dance floor. `quad` in `slabs.ts` could not tell which way a triangle faced.
- With its back to a wall the camera filled the picture with the back of your head. It looks over you, and you go see-through.
- An orange rectangle on the water at The Canal and Gate 13: the studio light, in water as smooth as glass (`far` in `toy.ts`).
- Painted floors flickered at a distance, because the camera's near plane was much nearer than it needed to be.

- None known in the game.
- Fixed 26 December: the network test "two players walk up to each other and fight" timed out now and then. It only counted bare-wing slaps, and people pick things up on the way.

Risks worth keeping in mind, with numbers: HANDOFF.md, "Known bugs and worries".

## What came when

| PR | Added |
| --- | --- |
| 1 | Phases 1 and 1.5: rooms, Classic, Mayhem, weapons, chain reactions, awards, certificates |
| 2 | 1.6 to 1.8: the 3D city, eight owls, a camera each, the ring, the lobby, the bouncer, the ending |
| 3 | 1.9: The Strip, cash van, golden duck, music, regulars, controllers, small map |
| 4 | 1.95 A and B: the audit; finding yourself, seeing danger, a camera 17% closer, quieter fights |
| 5 | 1.95 D: eleven weapons, deliveries, throwing, a street that joins in |
| 6 | Jumping, gliding, floors at any height, big launches, the yard |
| 7 | Highlights |
| 8 | 300 health, food, kill cam, new display, the one-file game |
| 9 | The Roost District |
| 10 | Tricks of their own for every map: claw, night train, slot machine, wrecking ball, speakers, valet |
| 11 | The Penthouse and The Canal. Auto rotates |
| 12 | Five big events |
| 13 | Finished art for four maps |
| 14 | Fool's Gold, The Understory, Quiet Hours |
| 16 | 1.96: jumping 43% higher, Panic Flap, a Balanced weapon supply, the Double Plunger and Pressure Washer, the camera behind you, falls that finish you, a kill feed, fixed platforms and green crosses, ceilings, The Scrapyard's first pass |
| 15 | Gate 13, High Noon, All In, a new Building Site. The old yard became The Scrapyard. Rooms, levels, about sixty tricks, tips, the last twenty seconds, computer players that use it all |

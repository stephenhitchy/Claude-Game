# Lantern Bend · playable greybox

**Bellcap Hollow · Phase B · 1 January 2027**

[Claude handoff](claude.md) · [Original proposals](../../BELLCAP_HOLLOW.md) · [Future lighting](art.md)

The question for this build is whether you can break contact, make a choice and rejoin a fight on your terms. The cavern, climbs, ledges and cover are playable. The coloured blocks show the floor changes. The finished trees, glowing caps and crystal lighting are still at the concept stage.

## Play

Open `after-hours-lantern-bend.html` in desktop Chrome or Edge. Enter a name, choose **Start a room**, then **Start round**. The file includes seven computer players and works offline. Click the game to look around. Move with WASD, hold Space through a landing on coral, dash with Shift and take a weapon with E. Try the overhead camera in Settings.

For networked play, run `npm run dev`, start a room, select Free-for-all and choose Lantern Bend explicitly. Under House rules, use **Set up the Lantern Bend playtest**. This uses the existing fourteen-item Well trial, first to ten in six minutes. The premium platform is in the Geode. The map stays out of Auto.

## Try these four routes

The 31-second reel in `films/lantern.mp4` shows each route from behind, then overhead. These are staged situations with ordinary inputs, game physics and sound. The opening positions and weapons are arranged for the demonstration.

| Time | Route | What to try |
| --- | --- | --- |
| 0:00 | Moon Creek to the Geode | Pass under the blue shelf into the cave. Listen for water. Try the other two entrances when someone holds the arch. |
| 0:07 | West stair to Lookout | Take the two flights, turn at the landing and pick either upper bridge. There are no canopy heals. |
| 0:16 | Ridge to Observatory | Walk over coral, then hold jump through the landing and steer toward the platform. A nearby opponent can hear the launch. Blue shelves have a single bar and stay still. |
| 0:25 | South span to Moon Creek | Drop into the duel or turn away and reach the next house. Look for two ways to disengage. |

![The clearance under the blue shelf at Moon Creek](lantern-creek.jpg)

![The same crossing from overhead, with two mushroom markings](lantern-creek-overhead.jpg)

## What was checked

- **Geometry.** A 52 by 44 footprint with three main heights, seven ramps, three treehouse decks and two bridges. All 11,256 half-tile samples have a way in and out. That is 2,814 square tiles of connected floor, about 3.1 times Dead Letter's 904.25. The archived proposal measured 2,808 before the edge trees and rocks were fitted inside the rim.
- **Opening views.** The original chase view could face a pillar. Twelve starts moved within their rooms. All 24 now have 2.1 tiles or more of settled camera clearance at the opening angle and a clear forward ray through the first 4.25 tiles. Some cave openings still look narrow. Twelve of 276 possible spawn pairs share a body-height sightline. The eight selected in the seed 15 check have no direct eye-level view of one another. Other rounds can differ.
- **Movement.** 40 variations of each of 18 movements passed. They cover ramps, switchback, both bridge directions, both bell launches, safe crossings and both shelf returns. These checks use one owl without enemy pressure or latency.
- **Combat.** The Aurum, Sunlance and Longwatch hit at 17, 34 and 44 tiles respectively through the creek opening. The same attacks stop beside the opening and between cave and ridge. No sampled canopy position watches the premium weapon. No sampled position watches both that weapon and the full heal.
- **Timing.** The median route estimate is 6.01 seconds across 5,120 pairs. The 95th percentile is 10.50 seconds. From an arrival the median run to a normal weapon is 1.79 seconds. The shortest run to the Geode prize is 1.97 seconds. It takes an estimated 7.38 seconds from there to the full heal. These estimates use navigation cost and ordinary running speed.
- **Sound and visibility.** The ridge is outdoors. Water fades in at the entrances below. A spring launch plays a short directional cue. The overhead view hides pickups left on the floor above and keeps airborne threats visible.

## Reproduce from the repository

Use `codex/map-02-design` with the locked dependencies installed. The HTML build and film are local outputs. To film, install Playwright Chromium and provide FFmpeg on PATH or set the FFMPEG environment variable.

```sh
npm run portable -- --start=ffa:lantern --playtest --offline --out=after-hours-lantern-bend.html
node --import tsx scripts/study/grove-review.ts --check
node --import tsx scripts/study/grove-climbs.ts
node scripts/lantern-film.mjs --dry
node scripts/lantern-film.mjs --out=films/lantern.mp4
```

**Owner review comes next.** Can you get out of a losing fight? Does the longer trip between fights feel useful or empty? Is it clear which floor an opponent is on? The controlled comparison at four, six and eight players belongs to Phase C after approval. The current figures cannot establish how often real players get interrupted or how quickly they find a fight.

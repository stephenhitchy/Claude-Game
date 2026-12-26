# Map quality

What each map is worth, what is wrong with it, and in what order to fix it. For [MAP_QUALITY_BRIEF.md](MAP_QUALITY_BRIEF.md). **Started 26 December 2026, not finished.**

**What this is based on.** One to three still pictures each of twelve maps, drawn by the real renderer in software, from behind a computer player. Not The Strip. Nobody has walked round any of them looking for trouble yet, so these
are first impressions, and "fine" means "nothing jumped out". Film every map with `npm run film -- round --map=<id> --you=0 --camera=behind`.

## What the camera behind you changed

He asked for it halfway through, and it moves the goalposts. The brief worries about maps that look like **a rectangular board in empty space**. From behind, most of that has gone: there is a horizon, and you are in the street instead of over it.
What it brought instead:

1. **Rooms without ceilings.** Quiet Hours, High Noon's saloon, All In and Gate 13 are doll's houses: from inside you see sky over the wallpaper. This is now the biggest single thing wrong with the indoor maps. Ceilings need to exist, and to vanish
   for the camera overhead.
2. **Plain backs.** The faces are back, but nobody ever dressed them. The back of a vending machine is a red box.
3. **Distances.** The maps were spaced for somebody who could see all of a street at once. From behind, a long view wants something at the end of it.
4. **Finding things.** From overhead everything worth having was in shot. Now a lever behind you is a rumour. The interaction language in the brief (yellow handles, stripes, movement) matters more than it did.

## First impressions

| Map | Straight away you know it is | Weakest thing seen |
| --- | --- | --- |
| The Corner | A street at night: The Roost, pizza, karaoke. **The best looking from behind** | Small. You reach the railing in a few steps |
| The Scrapyard | Containers, cranes, the neon dog sign | Heaps read as neat boxes, not as crushed cars. The ground is one flat color |
| The Roost District | The Bijou, the arcade, the square | Busy: signs, coins and feathers at once |
| The Penthouse | The pool | Very little says it is high up, apart from the skyline |
| The Canal | LOCK 8, boats, bunting. Holds together from every side | A clutter of small platforms at the near end |
| Fool's Gold | FOOL'S GOLD, lamps, wet stone. Moodiest of them | One big flat wall of the same block |
| The Understory | Trees, mushrooms, the flytrap | Ground cover is sparse close up |
| Quiet Hours | Candles, the chandelier, the hall | No ceilings. Rooms look alike from inside |
| The Building Site | Digger, dumper, show home | Brown on brown. Nothing tall to steer by |
| Gate 13 | The apron and the sea beyond it | A patch of light on the water has square corners. The apron is empty |
| High Noon | SALOON, bottles on the shelf | Doors and walls fill the picture in the small rooms |
| All In | The carpet, stacks of chips, roulette | No ceiling, so it is a casino in a cave |
| The Strip | Not looked at | |

## Standards, for when the refining starts

- Look at it from behind, from four directions, at eye height, before calling it finished. Then from overhead.
- Three layers, and you should be able to tell them apart with your eyes half shut: far away (dull), where you walk (clean edges), what you can use (moves, stripes, light).
- One thing on every map that can be seen from everywhere and tells you where you are.
- Nothing on a wall that is only a box from behind.

## Order

1. Finish this page: walk every map, and say for each one what the brief asks (its best trick, weakest corner, repetition, wasted room, what nobody would guess is a button).
2. Ceilings for the four indoor maps, because every other picture of them is spoiled by it.
3. The Scrapyard, then Quiet Hours, then The Penthouse. Keep the old models beside the new ones for comparing.

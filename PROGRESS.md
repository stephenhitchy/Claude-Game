# Progress

Last updated 26 December 2026. **Phase 1.95: identity, personality and game feel.** Newest branch: `feat/phase-1.95-rooms-and-levels` (PR 15).

New here, or on a new account? [HANDOFF.md](HANDOFF.md) first: branches, pull requests, what the owner has said, what not to undo. This page is what works, what does
not, and what is next. [ROADMAP.md](ROADMAP.md) is the long view.

## Next

**He has not yet said what he thinks of the thirteen maps** (PR 15). Ask which one is his favorite and which is the weakest, and do what he says first. If he has nothing to add:

1. **Watch the maps and the five events in 3D**, if this session can install Three.js. Nobody but him has. `npm run portable`, or `npm run film -- round --map=casino --you=0 --seconds=5`.
   Look hardest at: the cut-away under roofs and upstairs (you are half hidden more often than you should be), whether anybody is hard to see against all that detail, the
   landing ring, launches that leave the picture, the lift, the beams and googly eyes from PR 5, eight owls on a dance floor.
2. **Tune from what he noticed.** Fights may be too rare on the bigger maps. If so: fewer pizzas, or the ring and the van closer together.
3. **The Guest List**, once he says the maps are done (GUEST_LIST.md). Approved. Take its numbers again first: they are from before jumping, 300 health and the new maps.
4. Then the rest of 1.95, in the order he picks: C the cast, E's second half (Act Natural), F paper menus, G comedy that remembers, H the Incident Report.

No racing and no other new mode before he has approved the whole phase. Merging is his decision; how to do it is in HANDOFF.md.

## Works now

**Playing**
- **Mayhem** (the default) and **Classic**. Rooms by code for 2 to 8, reconnecting, host duty, a TV page, seven computer players the host can add
- Two-minute rounds unless the host picks otherwise. Hoot Loot, diamond rings, a cash van, last call
- **300 health**, food that gives it back, and a ten-second kill cam when you are knocked out
- **Space jumps, hold it to glide, Shift dashes, E picks up, Q uses.** Everything can be moved in Settings. Controllers and touch as well
- **Eleven weapons in five tiers**, delivered with a beam and a ring, rare and better 64% of the time at Party (WEAPONS.md)
- **Everything hits hard**, harder when you are hurt. The bat is a home run and the pan goes straight up
- Pick up and throw almost anything. Belly flops from above. Swings that clash

**Places** (all in MAPS.md)
- **Thirteen maps**, each its own shape, with two to eight floor heights, rooms on most, and tricks no other has. Finished art in 3D, plain shapes in the flat view
- **Five big events** on any of them, at random times: goose air strike, laser show, zombie pigeons, a care package, his mother's slipper
- **The last twenty seconds**: the machines go off by themselves
- **Auto** plays a different map every round. With six or more people it starts in the casino
- A street that answers back: neighbours who throw things, manholes that are one sewer, fire that spreads, metal that carries current
- A lobby outside The Roost you can walk around in, a bouncer who throws people, a dressing room

**People**
- **Eight owls**, each with its own body, walk, idle habits, faces, stunts and ending. Same hitbox, speed and reach
- Computer players who climb stairs, pull levers, take shortcuts and come looking for a fight

**Watching**
- A camera of your own that looks ahead, a pin and an outline so you can find yourself, blast rings, a landing ring
- A display with health, waits that run round like clocks, a card for what you pick up, arrows to food and danger, a small map on the bigger ones
- **Highlights** after a round: Most Killed, Most Damage Done, Top Killer, two points each. Then the winner is let into The Roost
- One thing to try about the map you are on, before a round and while you wait to come back
- Original music and sound. Three humor levels. Three levels of effects, and reduced motion
- The flat 2D view takes over without WebGL. The whole game in one 19 MB file, for a phone (`npm run portable`)

## Checked, and how

- Unit and network tests: 582. In a session without Three.js 578 pass and four files cannot start. On GitHub all of them run
- Browser tests on GitHub: Chrome, Firefox and Edge at desktop sizes, and phone layouts. 3D in Chrome only, drawn in software
- Real 3D on GitHub, in software, on commit `80e520b`: all 65 tour scenes at desktop and phone size, and a whole round on every map but The Corner. No errors.
  Two small code changes came after it: more machines going off at the end of a round, and a new order for Auto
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
- `npm run bots` does not know the way upstairs. The computer players a host adds do
- A server restart or a sleeping free server closes every room
- One tune. No typing a name or a code with a controller

## Open bugs

- None known in the game.
- **Watch:** the network test "two players walk up to each other and fight" timed out once on GitHub (26 December, on a commit that changed only documents) and then hung until
  the 40-minute limit. It now waits longer, and a test that fails like that ends by itself. If it comes back, the two owls are not finding each other: look at what has been added near where they arrive.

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
| 15 | Gate 13, High Noon, All In, a new Building Site. The old yard became The Scrapyard. Rooms, levels, about sixty tricks, tips, the last twenty seconds, computer players that use it all |

# Progress

Last updated 26 December 2026. **Now: Phase 1.95, identity, personality and game feel.**
[IDENTITY.md](IDENTITY.md) is the direction and lists eight checkpoints, A to H; AUDIT.md says what was
wrong and why. A and B are done (PR 4; he likes the camera). Weapons and most of D are built (PR 5).
**On 25 December he put terrain first** (TERRAIN.md). Its first checkpoint, jumping and a test yard, is built on
`feat/phase-1.95-terrain` (PR 6, on top of PR 5). He has seen the yard file: "amazing", and **the bat is perfect, leave it alone**.
He then asked for highlights: `feat/phase-1.95-highlights` (PR 7, on top of PR 6), and after playing again for **much more space**, far more
health, food, a proper display and a ten-second kill cam. The second half is `feat/phase-1.95-survival` (PR 8, on top of PR 7); the space is The
Roost District (PR 9). He likes it, as **one of several maps**, and asked for the others and for **a couple of tricks on every map**: PR 10
and PR 11. He then asked for maps that look **finished** and for something big that can happen on any of them: PR 12 and PR 13. Then for **places of other kinds**, indoors and
out: a mine, a rain forest and a haunted house are PR 14. On the night of the 25th he asked for all of them to be **refined all night**: unique shapes, different numbers
of levels, rooms, and as many tricks as possible. That is PR 15, with an airport, a desert, a casino and a building site besides. The Guest List is approved and
postponed until the maps have been looked at.
No racing until he has approved the whole phase.

New here, or on a new account? [HANDOFF.md](HANDOFF.md) first.

## Works now

Everything from Phase 1.5 (Mayhem, Classic, weapons, chain reactions, awards,
certificates) and 1.6 (3D city, your own camera, 2D fallback), plus:

- **Eight characters**: Mochi, Greg, Two Guys, Big Tony, Vex, Kevin, Windows 98 and
  Pablo. Each has its own body, walk, idle habits, faces and ending
- **Nobody shares a move.** Every character slips, flies, lands, gets walloped,
  swings and sprints in their own way (table in ANIMATION.md)
- **Hits feel heavier**: freeze-frame, rubber stretch, stars, cracked road, camera
  punch, eyes that leave the head, limbs with weight, a deep thud
- **Explosions** with a flash, fireball, mushroom, ground wave, comets and debris.
  The smoke clears in about a second so you can see who is left
- **The street**: wet neon, lamp cones, moths, string lights, televisions in
  windows, steam, and a final colour grade
- **The ring**: diamonds (5) and a golden feather (10) must be captured by holding a
  VIP ring alone. Bots fight over it too. Rules in GAME_DESIGN.md
- **New display**: your face and health bottom left, weapon and cooldowns bottom right,
  loot and place top left with everybody's face sliding past each other, one line
  under the clock saying what matters now, faces in the knock-out feed
- **Neighbours** in the windows duck when something explodes, peek back up, and hold
  up scores for spectacular knock-outs. One of the three is never impressed
- The display grows with the monitor. Broken lamps no longer leave the street black
- Loot piles show what they are worth. Wreckage loses its colour
- About 40% fewer triangles in a busy round
- **A lobby you can walk around in**, outside The Roost, on the real street with the real
  controls. Nothing counts and broken things are put back
- **A place for everyone**: left alone, each owl walks back to its own spot and does its
  own thing there. Vex leans on the lamp post, Kevin stares at a wall
- **The bouncer.** Loiter, hit him or get thrown at him and he throws everybody in reach
  into the road, in rounds as well. Whoever sent you gets the credit
- **Dressing room**: the camera comes to your owl, everyone sees each change at once
- **An ending**: the winner is let into The Roost for about five seconds
- **People in three shop windows**, who duck when something explodes

New in PR 3:

- **The Strip**, a second street 2.6 times the size: casino, diner, cinema, park, car
  park. The host picks, or Auto uses it for five or more. A small map comes with it
- **The cash van** breaks down in live traffic and pays out for being hit. It takes turns
  with the ring
- **The golden duck** on the casino comes loose as things explode, falls, and rolls
  through everybody. Bats, blasts and taxis start it again
- **Music**: one original tune, heard through The Roost's wall, out in the street, and
  faster at last call
- **The regulars**: seven computer players the host can add, so it can be played alone.
  A real person always takes a regular's place
- **Swag bags**: your loot is on your back, bigger the richer you are, and it swings
- **Awards** no longer repeat night after night, and three are new
- **Controllers**: sticks, triggers, menus and rumble (Settings, Controls)
- **Show speed** in Settings, Picture: frames a second, now and over the last round
- Owls look up and panic when something very large is coming

New in PR 4 (checkpoints A and B):

- **You can find yourself.** A pin over your head, a white outline drawn through everything, and
  owls, trees and smoke that thin out where they cover you
- **You can see danger coming**: blast rings with a closing clock, and a pin that turns into a red **!**
- **A closer camera** (17%) that looks further ahead, opens up when you are launched and never loses you
- **Quieter fights**: names for the people you are fighting, health only over them, fewer numbers,
  coins that gather into heaps, chains that do not bury the street
- **Effects on screen** in Settings, Picture: Fewest, Clear or Everything (as it was)
- A city below the kerb instead of nothing. Smoke no longer has faces
- `npm run baseline`: the same four fights, filmed and measured, before and after

New in PR 5 (weapons and a street that joins in):

- **Seven new weapons**: Plunger on a Rope, Shaken Soda, Karaoke Mic, Disco Grenade, Party Balloons, Googly Eyes,
  Expired Energy Drink (WEAPONS.md)
- **Five tiers, and better odds.** At Party, common went from 63% to 20%, and rare or better is 64%
- **Deliveries you cannot miss**: a beam, a closing ring, crates for the good ones, a banner for legendary
- **Pick up and throw** almost anything loose, with E. Belly flops from the air. Swings that clash
- **The street answers back**: neighbours who throw things at whoever is loud, manholes that are all one sewer, fire that
  spreads, metal that carries current, machines and dumpsters with things in them, car alarms (COMBAT.md)
- Five new awards, about fifty new lines, fourteen new models

New in PR 15 (thirteen maps, each its own shape; the whole list is in MAPS.md):

- **Four more places**: Gate 13 (an airport), High Noon (a desert town), All In (inside the Lucky Duck) and a new Building Site
- **Everything older rebuilt or added to**: rooms with doors, two to five floors, holes, secret passages. The old yard is now **The Scrapyard**, four times the size and with a dog in it
- **About sixty new tricks**, from pieces any map can use: levers, trapdoors, walls you can be knocked through, falling bookcases, turntables, ice, side winds, wires, vines
- **Computer players pull levers, hit bells and go looking for a fight.** Before, half the machines only went off if you did it
- **The last twenty seconds**: every machine on the map goes off by itself, one after another
- **One thing to try**, about the map you are on, before a round and in the ten seconds you wait to come back
- **The one-file build is half the size** and holds every map: 19 MB (`scripts/portable/pack.ts`)
- **Fixed**: diamond rings could land over a hole, nearly half the time in the forest. Some arrival points were in front of a mine cart or under a crane. Barrels were grey boxes on five maps

New in PR 14 (three places further out):

- **Fool's Gold**: a mine with runaway carts, a hole, gold seams, barrels that go off and a ceiling that comes down
- **The Understory**: a rain forest. Cross the gorge on bouncy mushrooms, mind the plants, and there is a tree house
- **Quiet Hours**: a haunted guest house, all indoors. A chandelier on a bell pull, beds to bounce on, and furniture that is thrown by nobody
- Each has finished art in 3D, a version in the flat view, sounds, and scenes in the tour. Computer players look before they walk into holes

New in PR 13 (maps that look finished):

- **The Penthouse, The Canal, The Roost District and The Building Site have proper art**: planks, tiles, brick, windows with people in them, signs, rooftops,
  a skyline, a weir, a stage, a helicopter and a crane. The Corner and The Strip already did. The flat view keeps the plain shapes

New in PR 12 (big events, on every map; the table is in GAME_DESIGN.md):

- **Goose air strike, orbital laser show, zombie pigeons, a care package, and his mother's slipper**, at random times, with a siren, a banner and marks on the ground
- A house rule for how many, none in Competitive, and a rooftop button that can set one off

New in PR 11 (two new maps, first playable versions):

- **The Penthouse**: the roof of the Hootel, forty floors up. A pool you can stand in and should not put a toaster in, diving boards, inflatables,
  parasols and an awning that throw you, hot air that holds you up, a bar, and a helicopter nobody has moved
- **The Canal**: a current, a weir, a pipe, a barge, and a bridge that goes up for it
- **Auto is a different map every round**
- Deliveries reach upstairs again: since PR 9 a slip had them landing only on the ground
- Coming out of a manhole or a pipe no longer looks like a sprint across town to everybody else
- Going back to the lobby from another map could freeze the flat view. Fixed

New in PR 10 (every street has tricks of its own; the table is in GAME_DESIGN.md):

- **The Corner**: the arcade's claw picks people up, and the night train blows through three gratings
- **The Strip**: a slot machine that pays in coins, ducks or a fridge, besides the golden duck
- **The Building Site** (was The Yard): a wrecking ball that never stops, and a conveyor belt
- **The Roost District**: speakers that clear the dance floor, and a valet who throws the car

New in PR 9 (The Roost District, as a greybox):

- **A street five and a half times The Corner**: plaza with a dance floor, a three-storey garage with a car lift, the Perch and its sign, a container
  market, a building site, and a bridge over the traffic. Auto uses it for six or more
- **Two ways up to everywhere**, checked by a test that takes the ramps away one at a time
- Being knocked off a roof hurts. Jumping off does not
- **On a phone**: a button that grabs, throws, drops or sets down, depending on what you are holding, and one for the thing in your pocket. Neither
  could be done there before
- Computer players no longer think the two ends of a street are next to each other

New in PR 8 (staying alive):

- **300 health, and food**: slices all over, one whole pizza, more out of broken vending machines and pizza trucks
- **Knocked out is an event**: grey street, a stamp, who did it, then ten seconds that end with you watching how it happened
- **Going over the edge** costs 110 health instead of your life
- **A card for everything you pick up**, with its tier and what it does. Your weapon slot takes the tier's colour
- **A long health bar** with a notch per hundred, what you just lost, what you just ate, and bars for anything that wears off
- **Waits you can see**: your next swing, your item and your dash all run round like a clock
- **Which way you were hit from**, a red edge when you are nearly finished, an arrow to the nearest food, food on the small map, and a
  note when you knock somebody out
- Two-minute rounds unless the host picks otherwise
- **`npm run portable` is now the whole game in one file**, server and seven regulars included

New in PR 7 (highlights):

- **Three awards played back after a round**, in slow motion where it matters: Most Killed, Most Damage Done, Top Killer. Two points each,
  before the winner is announced. Skippable, and off in Settings, Picture if somebody wants it off
- The yard file (`npm run portable`) has a **Highlights** button: a whole round between computer players in a second, then the best of it

New in PR 6 (the ground has levels):

- **Space jumps, hold it to glide, Shift dashes.** Old key settings are carried over
- **Floors at any height**: ramps, stairs, roofs, a bridge you can walk under, a car and containers to climb, a lift, a girder on
  a crane, and scaffolding that comes down if you take its legs away
- **The Yard (test)**, under House rules, Street, to try all that. The lobby moves there too. Computer players know the stairs
- **Floatier**: up as fast as ever, down more slowly, and landing in the same place
- **Everything hits far harder**, and harder still when you are hurt. The bat is a home run, the pan goes straight up
- Eight ways to jump and eight to glide. Belly flops are worth what they fell
- A ring where you will land, and a red one where somebody will land on you
- **Fixed: being off your own screen after coming back**, and shouts landing on each other
- `npm run portable`: the yard in one file, to try on a real machine

## Not verified

- **Nobody but the owner, on his phone, has watched PR 5 to PR 8 in 3D.** These sessions could not install the 3D library. GitHub type-checks it, tests it, plays it and
  films it without complaint, which is not the same as somebody looking. Newest films: the last "Film" run on the Actions page.
- **Nobody has jumped.** The feel is the brief's numbers, checked by a machine.

- **No real graphics card has run the 3D view.** Speed is unknown. PERFORMANCE.md
  says how to check in five minutes.
- 3D in Firefox and Safari. Tests there use the flat view.
- **No person has played it.** Fun, balance and sound need eyes, ears and hands.
  The thuds, the music and the rumble have never been heard or felt by anyone.
- A real controller. Tested with a pretend one that follows the browser's standard.
- Replacing a model with one from Blender. The path exists, untested.
- Not deployed.

## Known limitations

- The flat view draws the same owl for all eight characters.
- The Strip is thin with two or three people. That is what Auto is for.
- The flat view has the lobby and the bouncer, but not the routines or the ending.
- Falls are performed, not simulated: there is no true ragdoll (DECISIONS.md 25).
- Touch still works, untested in 3D.
- A server restart or a sleeping free server closes every room.
- One tune. No typing a name or a code with a controller.

## Open bugs

- None known. Two from here were fixed in PR 6, tested but not yet seen in 3D.

More worth fixing or watching: HANDOFF.md.

## Next

1. **Look at the maps and the five events in 3D.** `npm run portable` and open the file. Is anybody hard to see against all that detail? Look hardest at: the cut-away under
   roofs (you are half hidden more often than you should be, on The Strip too), the landing ring, whether launches leave the picture, the lift, beams and eyes from PR 5, eight players on a dance floor.
2. **Owner: watch some highlights.** Too long? Is two points right? He has no PC yet, so do not ask him for frame rates.
3. Then the rest of D2, the material table first (TERRAIN.md), or whatever he asks for after playing these.
4. Owner, whenever there is a PC: the speed the yard file shows at the top, and the name of the PC.
5. Owner: merge PR 1 to 15 in that order, once each looks right.
6. The Guest List, after he has reviewed the terrain.

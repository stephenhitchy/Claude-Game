# Progress

Last updated 25 December 2026. **Now: Phase 1.95, identity, personality and game feel.**
[IDENTITY.md](IDENTITY.md) is the direction and lists eight checkpoints, A to H; AUDIT.md says what was
wrong and why. A and B are done (PR 4; he likes the camera). **Weapons and most of D are built** on
`feat/phase-1.95-weapons-street` (PR 5, on top of PR 4) and wait for the owner. **Next: The Guest List**, which he has
approved (GUEST_LIST.md). No racing until he has approved the whole phase.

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

## Not verified

- **Nobody has looked at PR 5 in 3D.** The 3D library could not be installed in that session. The new drawing (`extras.ts`) is
  type-checked, unit-tested and run by GitHub, and the models were checked by eye outside the game. Film it first thing.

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

- After respawning far away you are off your own screen for up to 0.7 s on The Strip while the camera
  travels (0.4 s on The Corner).
- Comic words can land on top of each other.

More worth fixing or watching: HANDOFF.md.

## Next

1. **Film PR 5 in 3D and fix what looks wrong**, in a session that can install packages. Look hardest at beam brightness,
   eyes on every kind of object, a car held overhead by a small owl, and eight players on a dance floor.
2. **The Guest List** (GUEST_LIST.md), approved. Branch from `feat/phase-1.95-weapons-street`, PR 6.
3. Owner: which new weapon is the funniest, and which is only annoying? Every number is one line in `weapons.ts`.
4. Owner, whenever there is a PC: one round with Settings, Picture, **Show speed** on, and the two numbers it shows afterwards.
5. Owner: merge PR 1 to 5 in that order, once each looks right.
6. A game night on The Strip with five or more.

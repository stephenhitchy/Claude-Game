# Decisions

Newest last. Each one says what would make us change our mind.

**1. One process, in-memory rooms, no database.** Simplest thing that works on
free hosting. *Revisit* for saved friend-group stats (Phase 10).

**2. Server-authoritative with client prediction.** Required by the brief, and
the only way a phone on mobile data feels responsive without trusting it.

**3. Our own Canvas 2D renderer instead of Phaser.** (Replaced by 18.) The scene is one baked
background plus a few dozen moving sprites, with collision already in shared
code, so most of Phaser would sit unused. It was also not installable in the
session that built this. The whole client was 93 KB gzipped then, and is 148 KB
with all of Phase 1.5. *Revisit* at Phase
4: if racing needs tilemaps, sprite atlases or WebGL effects, add Phaser behind
`Stage` and retire our renderer. Never run both.

**4. `ws` instead of Socket.IO.** Snapshots already need custom handling, and
reconnecting means reclaiming an owl, which we had to write anyway. What we
give up is Socket.IO's fallback for networks that block WebSockets. *Revisit*
if real players cannot connect.

**5. esbuild instead of Vite, `node:test` instead of Vitest, a 20-line store
instead of Zustand, CSS instead of Motion, Web Audio instead of Howler.** Same
two reasons each time: not installable in that session, and small enough not to
miss. Vite is the most likely to be worth adding later, for hot reload.

**6. JSON snapshots, not binary.** About 7 KB per second per player. Readable
in browser tools, and far below what phones handle. *Revisit* past 12 players.

**7. Hand-written library types in `types/vendor.d.ts`.** The `@types`
packages could not be downloaded. They cover only what we use. *Replace* them
the first time a session has npm access; the file says how.

**8. The lockfile was assembled offline** from existing lockfiles for the same
exact versions, with their original integrity hashes. `npm ci` checks every
hash, and CI runs `npm ci` from the public registry.

**9. Owls.** The brief asks for original characters. Night owls fit the title,
read clearly at 35 pixels, and can wear a traffic cone.

**10. No alcohol references in Phase 1 rules or prompts.** The brief wants the
game complete without it, so prompts wait for Phase 10 and will be opt-in.

**11. Free Render web service.** One service, one URL, WebSockets included. It
sleeps when idle and may restart. *Revisit* if cold starts annoy people; the
smallest paid plan stays awake.

**12. PC first.** The owner's call, 24 December 2026. Mouse aim and right click
change what combat can be. Touch stays as a tested extra, not a requirement.

**13. Our own small physics instead of Matter.js or Rapier.** We need three
things: identical results from identical inputs, a cause attached to every
contact, and height on a flat map. The world is under a hundred round or square
objects and costs 0.05 ms a tick. Matter.js is 2D and would need the other two
added. Rapier is excellent and has a deterministic build, but it is WebAssembly
to ship, and contacts would still need our causal log. *Revisit* Rapier for
Phase 4 if karts need real suspension or stacking.

**14. Physical rules, no scripted sequences.** Slower to tune, impossible to
fully predict, and the reason the third evening is still funny. The cost is
that physics changes break the pinned chains; `npm run chains` repairs them.

**15. Temporary death with drawings that outlive it.** The owl respawns on the
clock and the film keeps playing on the ground. No joke ever costs playing time.
*(Changed by the owner, 25 December 2026: ten seconds, watching how it happened. See 56 to 58.)*

**16. "Self damage" instead of friendly fire.** Without teams, friendly fire is
just fire. The setting becomes friendly fire when a team mode exists.

**17. Presets reset the sliders.** Choosing "Party" should mean Party.

**18. Three.js r188, plain, for a 3D game** (replaces 3; owner's decision, 24
December 2026). `WebGLRenderer` on WebGL 2, our own loop, React for panels only.
Not adopted: React Three Fiber, Drei, react-three-rapier, pmndrs postprocessing,
Blender MCP, Lemo-Opuscar. *Revisit* the WebGPU renderer when Three.js calls it
the default.

**19. Two renderers behind one interface.** Reverses "never run both" from 3. The
flat view costs nothing to keep, works without a graphics card, and lets us change
the picture without touching rules or networking. It is frozen: fixes only.
*Revisit* when 3D has survived a few real game nights.

**20. Models sculpted in code until Blender is available.** Blender could not run
here, and waiting would have meant judging the direction from spheres with eyes.
Output is ordinary glTF with a naming contract, so artists can replace files one
at a time.

**21. Vertex paint, no textures.** One material, one draw call per owl, tiny
downloads, and it suits the toy look. *Revisit* for Windows 98, who needs pixels.

**22. Owl size beats arena share.** CAMERA.md explains the clash in the brief.

**23. Limp limbs now, ragdolls later.** Springs and loose joints cover tumbling.
The skeletons carry masses and limits, and the rig can hand them over. *Revisit*
Rapier for this in 1.7, client side only.

**24. Three.js and its types were taken from their official Git repositories.** The
npm registry was unreachable when this was built. The lockfile has the registry's
own checksums, so `npm ci` elsewhere fetches and verifies the published packages.

**25. Performances, not physics, for the big moments.** Slips, flights, landings
and reels are short scripted stunts per character, with weighted limbs on top.
A ragdoll falls the same way whoever it is; the owner asked for unique and
exaggerated. The ragdoll handover (23) stays, unused. *Revisit* if stunts repeat
visibly in a long session.

**26. Hit pauses hold the victim, not the game.** For at most 0.13 seconds your
screen draws the struck owl where it was struck, then catches up. The server,
the other seven screens and your own controls carry on.

**27. Our own fire.** One small shader, one draw call, no textures. Postprocessing
packages were ruled out for r188, and pictures of fire would not match the toys.

**28. A capture ring keeps most of its progress when it changes hands.** The first
version undid the last owl's work. Simulated with eight bots, almost nothing was
ever won. Now each takeover costs a tenth, so a ring always gets nearer to ending,
and stealing one at the last moment is possible, which is the point. *Revisit*
the hold times after a real game night.

**29. Lean models are made in the browser.** No tool for simplifying models could be
installed, and a second set of files would cost every player a download.

**30. The lobby is a round.** `Hangout` is `Mayhem` without loot, clock or
consequences, run by the same `Room` loop. Prediction, both renderers, sound and
the tests came with it, and waiting teaches the controls. It costs a running
simulation per waiting room, so one that nobody touches for two minutes stops until
somebody does. Snapshots now carry a scene number that goes up for every round and
every wait, not the round number.

**31. Idle owls are walked home by their own browser.** It sends the same inputs a
player would, so the server has no idea and needs no rules for it.

**32. The bouncer is furniture with opinions.** He is a `THING` in `LAYOUT`, so walls,
blasts and thrown owls meet him without special cases. Only his temper is new code.

**33. The ending is theatre.** Scores are final before it starts, each screen plays it
alone, and reduced motion gets a still picture of the line-up.

**34. Shop interiors are one flat pane each.** The camera never turns, so a room seen
through glass is a fixed slant that a small shader can draw exactly. Real rooms
would have cost triangles, lights and holes in the walls.

**35. A street is data.** `maps.ts` says what stands where. The server, prediction, both
renderers and the tests read the same entry. The Strip keeps everything on The Corner at
the same coordinates, so the lobby, the bouncer and everybody's waiting place work on both.

**36. The Strip's scenery is a second file, fetched when needed.** The Corner downloads
nothing extra. If it has not arrived when a round starts, the buildings turn up a moment
later; what you bump into is right from the first frame.

**37. The limit on objects counts extras, not everything.** It used to be 72 in total. The
Strip starts with 75, so for a day it had no taxis and no weapons, and a test that only
listened for the horn did not notice. Tests now look for the thing itself.

**38. The van is driven, not pushed.** It ignores physics while it moves and becomes part of
the street when it stops, so browsers predict walking into it like any wall. Its strength
ignores the toughness setting, or the wildest preset would open it in two seconds.

**39. The tune is worked out on the player's computer.** Five loops of the same length,
about 0.8 seconds of sums done in 5 ms bites after the first click, then five looping
buffers and a filter. Nothing to download or license, and a layer can fade without the
beat moving. The alternative, scheduling notes live, costs work every second of play.
It takes about 11 MB of memory.

**40. The duck is one more thing with mass.** Falling, rolling, flattening and setting off
cars are the ordinary rules. New code covers only when it falls, whom it picks, and that
it goes through anything much lighter than itself.

**41. Computer players are players with a brain where the connection goes.** They run in
the room, on the last snapshot that everybody was sent, and use the same `Bot` as the
tests. No second set of rules, no messages, and nothing they can see that a person could
not. They exist because the owner opens this alone on a PC, and an empty street shows
nothing.

**42. The camera came closer and looks further ahead.** The brief asked for 15 to 25%. Medium went
from 9.4 to 7.8 tiles, 17%, because at 25% a duck could be thrown from off the screen. Lead and
lean became shares of the picture instead of distances, so zooming in does not blind anybody.

**43. Make room for the player instead of removing the effect.** Smoke parts, owls thin out and the
outline goes through everything. The alternative, less smoke for everybody, would have cost
the explosions the owner likes. The old amount is still there as *Everything*.

**44. Heaps are drawn, not real.** Merging coins on the server would have been simpler and would
have changed who gets what when two people reach the same pile. The rules still have every coin.

**45. Blast size has one definition.** `blastOf` in `things.ts` is used by the explosion and by the
ring on the road that warns about it. Two copies would sooner or later have lied to somebody.

**46. Tiers first, then weapons.** The old way gave every weapon its own odds, so each new one quietly changed all the others.
Now the tier is drawn first. Adding a tenth rare weapon makes no legendary one any rarer.

**47. New tricks are properties and verbs, not pairs.** Balloons lift "whatever is in front of you". They have never heard of cars. A
car that comes down explodes because cars explode when they hit something hard. A hydrant that comes down is a fountain somewhere
else. Nobody wrote either.

**48. Uprooted things settle and become solid again.** Leaving them loose would have meant walking through a street light that had
been moved. The cost is that browsers can no longer trust the map for where the walls are, so `ThingStore` checks.

**49. Clashing has a rest.** Two people holding the attack button face to face swing in step, so every pair of blows met and nobody was
ever hurt. A network test found it. After a clash the next swings land.

**50. Crates are objects.** A delivery that floats down untouchable would have been simpler and would have been scenery.

**51. Floors are things in the layout, not a separate collision map.** A height grid would have been smaller and could not have had
a bridge with somebody under it. A second list for terrain would have drifted from the first. So a deck is an entry like a lamp, and
one function turns either into what everybody collides with.

**52. Lifts are arithmetic.** Where a moving floor is follows from the clock, so it costs nothing to send, nobody can disagree about it, and
prediction can stand on where it will be. The price is that nothing can stop one. If a lift ever has to jam, that is an event with a tick on it.

**53. A slope is one plane.** Stairs are drawn as steps and walked on as a ramp. Steps underfoot would have been a hundred
little landings.

**54. You launch farther the more hurt you are.** The owner asked for the feeling of a high-percent hit in a platform fighter.
Our health counts down, so distance reads it the other way. It also ends rounds of trading small hits.

**55. A jump cannot leave the street, a hit can.** Otherwise the quickest way out of trouble is the railing, and the edge is only funny
when it was somebody else's idea.

**56. More health, not less damage.** Dividing every weapon by three would have been the same fight with smaller numbers over people's heads.
Big numbers are half the fun, so 300 health it is, with a notch in the bar for every hundred.

**57. Over the edge is a price, not a sentence.** The bat may not change, and it clears The Corner. So the fall had to: 110 health and a
long walk from a manhole.

**58. The kill cam is your own recording.** Highlights already kept one. The server only says how long you are out, so a film can never
delay anybody, and a browser without one shows the live street instead.

**59. The whole game fits in one file because the server does not know it is in a browser.** `npm run portable` bundles the real server with a
pretend socket. There is no second set of rules to keep in step, and the owner sees the real display on whatever he has in his hand.

**60. The District grows out of The Strip.** Same coordinates, same shops, and the new part goes round them. It was playable in a day because
the finished half already existed, and nobody has to learn where The Roost is twice.

**61. One mesh for all the floors.** Sixty pieces of terrain that never move are drawn as one thing. The Yard used to draw each by itself.

**62. Everybody only looks at nearby walls.** A hundred and eight of them, asked about by every owl and every can thirty times a second, had made a tick
five times dearer. The same answers now cost half as much, and a floor that falls down mends the route map round it instead of starting again.

**63. A street's tricks are properties and places, not scripts.** A belt is a floor that carries things, a grating is air with a timetable, and the claw, the ball and the speakers are machines that anybody can set off. Nothing says "when the claw picks up a duck", and it does. A test insists that every street keeps two that no other has.

**64. Wind and belts run on the round's clock.** They are never sent, like lifts (TERRAIN.md), so a slow connection cannot disagree about when the train goes by.

**65. New maps are places of their own.** The Strip and the District grew out of the corner. The Penthouse and The Canal did not, so they can look like nothing else, and cost nothing when nobody is there. The Roost stays the place where every night begins and ends.

**66. Auto rotates.** Picking by crowd size alone meant that three friends never saw anything but The Corner.

**67. Big events belong to no map.** Each is worked out from where people and floors are, so a new map gets all five without a line of its own. One row in the snapshot says what, where and how long, and both views draw the rest from it.

**68. Every big event can be seen coming.** The marks are on the ground before anything falls, for longer than it takes to leave them. Being hit by one should be somebody's fault, ideally the one who was hit.

**69. The care package has a heart on it.** A red cross is a protected emblem, and not ours to put on a box of bats.

**70. Floors are sculpted from the list they are walked on with.** One script turns every plank, tile, quay stone and tread out of the map's layout, so art cannot drift from the rules, and a test looks straight down on each of them to check. Making a new map look finished is mostly writing its layout.

**71. Nothing is made that the camera cannot see.** It has never turned, so the backs of things are cut away when a place is sculpted. That halves four large files. The plain shapes underneath still throw the shadows.

**72. A place is boxes until its art arrives.** Each map is one file, fetched in the lobby when it could be next. A slow connection starts the round anyway and the walls get prettier in the middle of it.

**73. Towns are cut into nine-tile squares when they load.** They are a few very large models, and the camera sees a corner. The squares share one set of points, so it costs nothing to keep, and whatever is out of sight is not drawn.

**74. A hole is a floor that is not there.** It is one property of a piece of the layout (`pit`). Falling into it is the same fall as going over an edge, so credit, kill cams, awards and
bots needed nothing new, and a bridge, a cart or a mushroom over it is simply a floor.

**75. What lives in one place is delivered with that place.** Barrels, carnivorous plants and a chandelier would have made everybody's first download bigger for maps they might never
see. They are in the map's own file (`<id>_prop_<kind>`), which can also have its own idea of a lamp or a tree.

**76. The furniture is haunted, not scripted.** The ghost picks from whatever is loose near whoever it has picked. It was seen, on its first night, to throw a flowerpot at somebody, miss, ring
the bell and bring down the chandelier. Nobody wrote that.

**77. Other games are where we got the idea, and nothing else.** The owner named places from three of them. These are a mine, a forest and a haunted house with our own layouts, names, tricks and art.

**78. A building is made of the same things as a street.** A door is a solid that is not always there. A bookcase is a door that falls over. Glass, plaster, rotten boards, trapdoors, a safe
and a bridge made of panes are all one idea (`gives`) with a different reason to go, so every one of them works on every map, over the wire, for bots and in both views.

**79. A lever has a name, not a target.** Whatever answers to the name goes off: a wall, a wave, a boulder, a taxi. It can be set off by a fist, a thrown bin or an explosion three
rooms away, and whoever started that owns what follows. Nothing scripts a chain, and the chains are longer than ever.

**80. Big things that move by themselves run on the clock.** Spinning arms, the press, the big wheel, midnight, dust storms. Everybody works out the same answer from the tick, so
none of it is sent and none of it can disagree.

**81. Regulars pull levers.** The owner plays alone, against computer players. A machine that waits for a person is a machine he sees once. They see what he sees (`toys.ts`), and get the urge about every eleven seconds.

**82. The compactor is the best reason to do something stupid.** It hurts, and whatever you were holding comes out a tier better. The dog is the same bargain the other way round: throw your weapon away, and get a dog.

**83. The Lot became The Scrapyard by buying the land next door.** Fifteen tests and eleven film scenes are staged on the old lot, at the same coordinates. The new land is to the right of it and in front of it, as The Strip is to The Corner.

**84. Every map has an ending, and nobody wrote thirteen of them.** For the last twenty seconds something on the map is set off at random every second or two. What that means is whatever that map has.

**85. A machine checks the floor plans.** With thirteen maps nobody can walk them all after every change. The tests found rings over holes, arrival points on railway lines, a corridor nobody could leave and a gangway with no floor in it. None of them had been seen in a picture.

**86. The branches stay a straight line.** Fifteen pull requests, each on the one before, because he wants to look before anything is merged and work could not wait. New
work goes on the end. They are merged in order with merge commits, or all at once from the last: squashing one would put every later one in conflict.

**87. A still from the tools is not footage.** `npm run still` draws the built models without the game's lights, shadows or renderer. It answers "is it there and is it the right shape" in a session without
Three.js. He asked never to be shown one thing as another, so it is always labelled.

**88. Tests must be able to fail quickly.** One network test timed out on a slow machine and left a timer running, and GitHub waited forty minutes for it. Nothing a test starts may keep it alive once it has failed.

**89. A flap is energy, not speed.** The second jump adds `PANIC`² to what is left of the first one's speed squared, so the top is in the same place whether you press early or late. Setting the speed
outright would punish pressing early, and adding to it would reward mashing.

**90. The bat's flight is pinned to the inch.** Jumping changed and he likes the bat, so a test holds the bat at 15.1 tiles and the pan at 5.9 up, the numbers from before. Launches never used `JUMP_SPEED`. A flap by somebody
who was sent turns them less, and only gives them their feet back once they are slower than a run.

**91. Fewer weapons, and the same odds.** Cutting the number by making good ones rarer would have kept the clutter and lost the fun. The cap, the wait, how long one lies there and how likely a repeat is are four separate
numbers in one table, and none of them is `weirdness`. Rarity is still drawn first; a tier whose things have all just been loses the square root of what they lost, so a shelf with one thing on it (the duck)
does not come up over and over, and the odds stay within five points of the table in WEAPONS.md.

**92. A rope is a pull, not a chain.** One elastic limit between two points, solved once a tick, instead of a string of little weights. It is cheap (eight at once cost less than can be measured here, and 650 bytes an update), it cannot tangle, and the
same function runs on the server and in the prediction of whoever is on it. What it cannot do is bend round a corner: a rope through a wall pulls you against the wall until it breaks. The sag and the hum are drawn.

**93. Two dashes, not one.** Every escape he listed is there, but one dash is always ready, and a rope that ends as soon as you press Shift is not worth firing.

**94. Between two owls each end gets 80% and not half.** Half each is right by weight and could not shift somebody standing still, whose feet are stronger than that. It was tried.

**95. The camera behind you is a second lens, not a second game.** The rules still aim along the ground and know nothing about where anybody is looking. `Lens` has an eye or it does not, and everything that turned a place into a pixel carried on working. The
overhead camera stays because he liked it, because the TV and the kill cam need it, and because it costs nothing to keep.

**96. The models got their backs back.** A third of every model had been thrown away as invisible. Keeping it costs 1.6 to 2.4 MB a map as sent instead of 1.2, once, and 56 MB in the repository.

**97. Going over the edge is the end of you.** You fall for 2.6 seconds, in full view, and then it counts, for whoever hit you last in this life, however long ago. A flap or a glide still saves you until you are below the
kerb. It used to put you back on the street 60 damage poorer, which nobody was ever proud of. The fall comes out of the ten seconds, so it costs no extra waiting. A hard hit now tips you over a waist-high railing
(`TIPS`), or the edge would only matter where there is no railing. Between computer players two thirds of knock-outs are now falls.

**98. A kill feed and no box.** One line, top right: who, with what, whom. The jokes that used to fill the middle of the screen are on the death certificate, where people read them.

**99. Everything worth having is on a platform that never moves.** Deliveries from the sky were an event, and also meant that nobody could learn a map. Now you can say "I'll take the roof, you take the gold one". The things that made
deliveries interesting (which one, how good) are still drawn from the round's seed.

**100. A cross and not a pizza.** Eight kinds of food were eight things to recognize while somebody is hitting you. One shape and one color, used for nothing else in the game.

**101. One high ceiling, not a lid on every room.** People jump over the walls inside these buildings, so a lid on each room would be something they pass through. The hall faces inwards and has no back, so a camera that has been pushed
outside still sees you and the overhead camera sees no roof at all.

**102. When a map changes shape it stays changed.** The tower in The Scrapyard could have stood itself up again, like the bookcases do. Then nobody would have to notice. It warns, it falls, and for the rest of the round the way through is
somewhere else. `gives: { on: 'fallen' }` is ground that is not there until something has come down on it.

**103. Ship the short item sounds with the game.** The browser build and the portable HTML embed the same twelve WAVs. Decode once at audio unlock. If a buffer is missing, keep the existing synth path. Reconsider separate streaming when the pack grows. Events drive both the flash and the sound, including in replays. A thrown grenade only plays its disco sting when the floor appears.

**104. Give the cast its own space on the Crowd channel.** Two sounds per owl, reused with pitch variations. Prioritize knockouts over hits in a packet. Reserve a third voice for the focus player. Revisit after listening in an eight-player room.

**105. Pictures of the maps are taken, not drawn live.** Thirteen maps are 2 MB each to look round. A picture is 60 KB, and it is a real round by the real renderer (`npm run previews`), so it cannot promise anything the map does not have. They are in the
repository. **Take a new one when a map changes.**

**106. The setup screen is dark, and guests can use it.** The old drawer had thirteen maps in one row, half of them off the edge. Pictures of a night look washed out on white. Everybody sees every choice as it is made, and guests can look round
the maps while they wait, which changes nothing for anybody else.

**107. Give machinery a separate four-voice limit on FX.** Use a fixed speed so shifting walls and the falling tower track the motion. Let repeated wall events share one cue. Play the landing on its own event so a late or skipped warning cannot invent a crash. Revisit the embedded bank size if join times suffer.

**108. Drive local movement audio from the displayed pose.** Sample the focused owl once per frame in either renderer. Ignore initial poses, respawns and replay cuts. Use existing round events for pickups and five platform tiers. Keep four separate voice budgets for menus, movement, refills and pickups. Revisit the quiet tier levels if room-wide alerts get distracting.

**109. Properties, not pairs.** He asked for combinations nobody wrote down. So a cart is a thing with `wheels` and a `seat`, slopes and recoil are rules for everything with wheels, and a raft is anything heavy with balloons on it. "Cart + balloons" is not in the
code anywhere, and neither is "cart + mic". Before writing `if (kind === 'x' && other === 'y')`, look for the property. ITEM_CATALOG.md says which there are.

**110. One event for what weapons do.** `act`, with a name for the part, instead of a new kind of event for each. Old replays and the wire stay as they are, both views draw from one table, and whoever does the sound has one list. `ACTS` is append-only.

**111. The grapple is a tap of the button that already pumps water.** He wanted it "without removing either existing action", and a third button is one too many on a controller and a phone. Under 0.2 seconds never fired anything before, so nothing was taken. Whoever climbs
is a rope with a winch, worked out in the same code on both ends, so it does not stutter.

**112. A cart takes you, and that is all it does to you.** No stun, no knockback: you are in it, and can jump out at once. It gives the moment to whoever is watching and keeps it from being another way to lose control of your owl.

**113. An umbrella is worn out by what it stops.** Holding it forever would be the best thing to do in every round. Nine ribs, slow walking and no hitting back mean it is for a moment and not for a minute.

**114. The catalog is made, not kept.** Numbers in documents go out of date. `npm run catalog` takes them from the registry, and a test fails when nobody ran it.

**115. Streamline map audio.** Embed compressed loops for portable and web builds, decode just the active one and discard late map loads. A scene switch fades the old loop. Keep stage and weapon sounds short, decoded at unlock, and route PA speech through Crowd. Revisit the pack size if startup gets slower.

**116. A label reads the address that was already there.** Every event has kept whose doing it was since the first week (`causes.ts`). So the Return Label has no list of what it works on: if it can hurt you, it can go back. What nobody sent goes to a neighbour, because a label that does nothing against a taxi is a label people stop picking up.

**117. The goose wears its opinion.** Something that attacks people at random is a nuisance. Something that says on a sign who it is about to attack is a joke, a warning, and a reason to drop your bat. Everybody sees the sign, and it only ever picks something there is some of.

**118. The chair is sent on the left button and the cart is not.** The cart is a thing you ride that can also be shoved. The chair is a thing you do to other people. The first click does what each is for.

**119. How it plays, and nothing else.** He asked for weapons that feel like the most famous ones in games. What a thing does belongs to nobody; its name, shape, logo and sound belong to somebody, and this repository is public. So each of the fourteen has the mechanics that made the original worth remembering, and a name and a design of ours. HALL_OF_FAME.md has the table.

**120. The serious ones are serious.** The first version turned every one of them into a joke (a judge's gavel, a sticky bun). He asked for cool and not funny, and he was right about why: thirty jokes are thirty of the same thing. `serious()` in `weapons.ts` is the list. It turns off the comic words and the gag knock-outs for them and nothing else.

**121. A shot is a line, worked out where the server is.** Bullets are not things that fly: at nine a second for eight people that would be the busiest thing in the game. `Guns.cast` walks a line and says what is on it, looking back as far as the shooter's delay says it should. Arrows, charges and nests are things, so umbrellas and bats work on them with no rule about it.

**122. Fast things lean, slow things throw.** Under 4 of knockback a hit adds to how you are moving and does not stop you. Otherwise a rifle would hold people still until they were dead, and nobody enjoys that from either end.

**123. Three of them take your controls, and you can always take them back.** The gunship ends if you jump, are hit for 14, or are knocked over. The bow and the Sunlance slow you down and cost nothing to let go of.

## Dead Letter, Phase A (27 December 2026)

**124. A layout is measured before it is built.** `scripts/study` asks the game's own walking, walls, camera and computer players about a floor plan that is only data. It found that the supplied kit's upstairs walls were not there and that its best weapon was one nobody would fetch, before anybody drew anything. It cannot say what is fun.

**125. The best weapon goes at the bottom.** Height is already an advantage. Paying people to stand on it as well is how a map gets one good place. DEAD_LETTER.md.

**126. Asked for, not decided: textures and stored light.** Everything here is painted on to shapes (20, 21), and that cannot do worn concrete seen from four tiles away. Dead Letter's first finished corner (Phase D) would need both. The owner decides before then.

**127. The computer players' numbers did not choose the layout.** They were the same for the kit and for the recommendation. It was chosen for how long walks are, what one place can cover, where people fall, and that each side is different. Written down so that nobody later says that the bots preferred it.

## Free-for-all, and The Well as a greybox (27 December 2026)

**128. Free-for-all is the main mode, and a class of its own.** The owner's decision: no money, no rings, no vans. `FreeForAll` shares `ChaosWorld` with `Mayhem` and nothing else, so nothing about money exists to be switched off, nothing ticks for it, and the old mode cannot be broken by the new one. Whatever the shared street needed is opt-in and off by default.

**129. A new room still starts on Mayhem.** One line, in `server/room.ts`. He said main mode; he also said keep it isolated and recoverable, and nobody has played it. It is first in the list, and the switch is his.

**130. Who gets the point is decided from two books.** The log of causes says what led to what. The ledger says how much and how far. Neither alone is right: a chain cannot see that somebody else did most of the sending, and a ledger cannot see that a barrel hit a man who hit a man (FREE_FOR_ALL.md).

**131. Protection from a bad arrival is in the places, not the choosing.** 60 random draws scored seven ways made little difference while half the pairs of places could see each other. Moving the places took it from 52% to 3% at the start for eight.

**132. The trenches are 1.9 deep after all.** At 1 deep the camera was free and a head stuck out that could not be shot. That is a lie about the rules, and a tight camera is only a nuisance. So: nothing to hide behind between 0.6 and 1.9, anywhere.

**133. The bare wing does 12 and guns carry 1.6 times as much, here only.** You spend more than half of a match with nothing in your hands. At 9 a hit, that half does nothing.

**134. Zero Hour is out of free-for-all.** It ended one life in six to ten by itself. It is still in the old mode, unchanged.

**135. From overhead, the floors above you come off.** A building with floors over floors cannot otherwise be seen into. `storeys` in `maps.ts`, so no older map changes.

**136. Computer players may not cheat.** `Hunter` knows what it has seen, heard or been hit by. The one before knew where everybody was, and a map tested by something like that says nothing about how long people take to find each other.

## Combat, checkpoint C1 (27 December 2026)

**137. A number that is being tried is a setting in the room, and off.** He wants to compare, and nothing may change for good before he says so. So `rules.tuning` and `rules.stock` say what is different, `ffa/trials.ts` gives a few of those a name, and a host picks one. With none picked nothing is different, and a test says so. When he has decided, the winners go into `weapons.ts` and `supply.ts` and the trial is deleted. Two sets of numbers for ever would be worse than either.

**138. Configurations are compared on the same draws.** Same places, same dice, same players, different rules, and the difference is taken match by match. It keeps luck in where people start out of it, and helps less than hoped: after the first blow two matches have little in common (a margin of 0.07 where separate draws would give 0.08). So it is the 32 matches that count. The old bench is still there for the map; it now passes harder hits on, which it never did.

**139. Heavy is about doing it properly.** Only the hard version of a hit is worth more: right under the Maul, from above, stuck to somebody, in the air, something that weighs a lot. The rim, the hip shot, the empty Caster and everything in Utility stayed where they were.

**140. The Maul from the floor went to 120, and not to 165.** At 165 it finished 29% to 31% of everybody, held a tenth of the time. That is one weapon and thirteen others.

**141. A machine that moves takes what is stuck in it along.** Ropes, charges, arrows; the load and parcels. It is what they already said they did.

**142. One lever, one caption.** By the side nearest to whoever is looking. The rules still say it four times, because all four sides have to turn.

**143. The camera is only gentler while you are being thrown.** Everywhere would be better indoors and is a change to something he approved. He can have it if he asks.

**144. The load is left alone.** It hits nobody who is paying attention (you can notice it a whole second late), so as a weapon it is weak, and as a wall it is good. Making it quicker is a separate question with a separate test.

**145. One switch for how free-for-all is played, not five.** `arcade` in its rules: E, what is left behind, the trigger, Shift. They were asked for together, they were tested together, and half of them without the other half is a game nobody has asked for. Mayhem does not have it.

**146. The screen and the server ask the same function what E takes.** Not two that agree. The page has the same street, and says what it will be before it is pressed. When they can differ, by somebody else having been quicker, the server is right.

**147. Nobody can have a thing for the first 0.3 seconds that it is on the floor.** Two people press E for a Sunlance, one gets it, and the other's press would have been good for a used bat instead, and their own weapon gone. And two taps are not two swaps.

**148. What somebody is holding down belongs to what they were holding.** After a swap, nothing goes off until they let go. A press since then counts even if it came too early. It is about the press, and not about the button being down. **And a message that comes late is not a finger that has let go** (`takeInputs` in `room.ts`, free-for-all only: the other two modes keep what they had).

**149. The dash in the air goes past people.** The one on the ground is an attack that moves you. This one is a way of not being there, so it does nothing to anybody and protects nobody.

**150. After a hit the dash takes some of the flight back, and not control of it.** At most 5 tiles a second of change. With 6, a bat's victim got their feet back in mid-air and the hit was worth half: 9.7 tiles of 17.8. With 5 it is 13.3. What the bat does until they can press anything is untouched.

## Tools we looked at

Judged on whether the game would be materially better this week. The npm
registry was blocked in this session, so nothing new could have been installed
anyway; that is noted where it mattered.

| Tool | Verdict |
| --- | --- |
| Phaser | No. See 3 |
| PixiJS | No longer needed. See 18 |
| Three.js | **In use.** See 18 |
| Matter.js, Rapier | No. See 13, and 23 for ragdolls |
| GSAP, Motion | No. Owls use springs driven by game state, and menus use CSS |
| Howler | No. Web Audio plays the item samples directly. See 103 |
| Blender, glTF Transform | The long-term asset pipeline. See 20 and ASSET_PIPELINE.md |
| Lemo-Opuscar | A Claude skill that renders videos in many styles from code. Nothing for live play; possibly good for a trailer. It has its own license, so read that first |
| Kenney, Quaternius, OpenGameArt | Good sources, wrong style. Mixing packs would cost the one look the game has. If ever used, check each file's license and log it |
| Playwright | In use, for tests, screenshots and `npm run film` |


## Weapon feel (27 December 2026)

- **Hands are worked out, not animated.** Eight owls, thirty items and no Blender. Two-joint arms that go wherever the weapon is work for all of them, and for the next weapon as well. A clip made in Blender would still win over it for a bone it touches.
- **A pause belongs to the picture.** Up to 70 ms, only for whoever landed the blow, only effects, camera and the two owls. Positions, input and the network never stop.
- **The kick never moves the aim.** The camera goes up and comes back; the shot goes where it was pointed. Anything else would have been a balance change, and he asked for none.
- **Three lights, always.** The number of lights is compiled into every material, so changing it stutters. Whatever is brightest gets one.
- **Marks stay for the round** and are one mesh. The oldest goes when there are 190.
- **Sunlance fires when it is full**, as before. The last tenth of a second is quiet on purpose.
- **Twelve players was in the brief and is not done.** Eight is in the lobby, the maps' starting places and the server. He decides.

**What becomes of the items (27 December 2026)**

- **The owner's roster is the plan, and is only a plan**: WEAPON_ROSTER.md. Comedy out of consequences, and no items that are one written joke.
- **It is data as well as words** (`scripts/catalog/roster.ts`), so that the catalog says it beside every item and a test notices one that has been forgotten. Nothing in `src` reads it.
- **Items are left out with the switches there already are.** Tried with his fourteen before writing it down: nothing has to be built for a Dead Letter greybox.
- **Cancelled ideas stay in the catalog, under Cancelled.** Deleted, they would be proposed again by the next session.

**How people go (27 December 2026)**

- **Twelve serious weapons throw a simulated body; everything else keeps its performance.** This is what 23 and 25 left the door open for. Simulated alone, everybody falls the same way whoever they are; so the weapon decides how it starts, each owl's own height and width decide how it rolls, and their limbs are the loose ones they always had.
- **Our own body, sixty lines of it, and not a physics library.** Three spheres on a stick cannot do much, and falling over is not much. No download, no worlds to keep in step, and it can be tested without a browser.
- **The first half second is not funny.** He asked for power first and comedy as a consequence. So: no captions over a Comet Charge, and no signs held up by anybody a serious weapon has finished.
- **A bin thrown by a Graviton Caster counts as the Graviton Caster**, for the look of it. The score and the kill feed still say bin.
- **The bat was left alone**: a second hand on it, and nothing else. Its camera kick is as it was.
- **From a gunship everybody is white.** It is the grade on the finished picture and a flash that was already in every owl's material, so nothing new is drawn. The page's own filter is used where that pass is off.

**To install when a session has npm access**: the real `@types` packages (see 7).

## Weapon ownership after C2A (28 December 2026)

The owner asked to keep primary weapons through attacks and give the Rare Aurum a reload. Its existing 32 rounds make one magazine. Two seconds is a provisional pause for opponents to move. The reload deadline belongs to the equipped weapon so a swap cannot block or refill its replacement. Keep numeric state finite on the wire. A thrown bat or pan is a projectile only in free-for-all because the owner keeps the weapon. Use the shared rarity and the Well's ordinary pool together so the rifle can actually appear on ordinary platforms. Re-measure supply in C2B before tuning.

## Room for a second decision (1 January 2027)

The owner paused Dead Letter as too small and asked for a whimsical layered forest with crystal caves and different colors of spring and platform mushrooms. [Bellcap Hollow](BELLCAP_HOLLOW.md) studies three plans at about triple the connected area. Keep the underlying combat rules constant so we can tell what spacing alone changes. Permit a longer trip between corners for this experiment. Measure time to the next fight, successful escapes and extra attackers before accepting that tradeoff.

Lantern Bend is the recommendation for review. Its cave roof screens the premium weapon and its two timber spans give players a choice of approach. The Crown has shorter runs and slightly lower geometric exposure. Lantern Bend has fewer potential starts in sight and gives the chase camera more room. The owner chooses before Phase B.

## Lantern Bend in play (1 January 2027)

The owner chose Lantern Bend. Keep one terrain definition for the game, the route checks and the sound of entering the Geode. The highest solid cedar and rim tops are scenery. Exclude them from this map's navigation above 10.8 tiles, leaving the physics intact. Revisit this ceiling if the playable canopy gains another level.

The first build could start a player looking directly into a pillar. Move the affected starts within their rooms and check the opening camera at every one, keeping the same controls and camera rules across the game. In the overhead view, use the local floor cut for pickups too. Leave projectiles visible. Watch for tight views in the cave during the next human playtest.

# Moments that make a noise

**ChatGPT does the audio** (the owner, 26 December 2026). For Lantern Bend, Codex owns the map and audio. Record any gameplay events needing sound here.

- **Custom audio stays.** The recordings in `src/client/foley`, the cue map and mix in `src/client/itemAudio.ts`, the build step in `scripts/foley.mjs`, and the tests that hold them to it. Nobody swaps a recording for a synthesized sound, or moves a cue
  off the event it is on, except whoever does the audio.
- **Synthesized sounds in `audio.ts` are placeholders** as far as gameplay work is concerned. A new moment may get a rough one, so that it is not silent. Replace it whenever you like.
- **Sounds start from `RoundEvent`s**, live and in replays. A hit is heard when it lands, not when it is wound up.
- If gameplay changes an event, its line here changes in the same commit, and `tests/unit/itemAudio.test.ts` still passes.

## Lantern Bend · Phase B

All three new recordings use existing simulation events or listener position. No new network fields. Test against the Sunlance charge, Aurum reload and a nearby dash.

| Moment | What to listen for |
| --- | --- |
| Forest and Geode | `bed-lantern.mp3` and `bed-geode.mp3` loop on the ambience bus. The actual three roof slabs control the blend over the last three tiles outside the entrances. Stand on the ridge for forest alone. Go beneath it for water and 20% of the forest level. |
| Coral launch | `map-bellcap.wav` replaces the generic strong `fx/boing` on a coral cap. The listener's view sets stereo direction. Keep the quiet rebound on small bounces. A walk across the cap triggers no launch. |
| Blue shelf | Ordinary landing and footstep rules. No launch cue or stationary ping. |

For a later listening pass, test whether timber taps above and stone reflections below help players call out elevation. Keep sharp weapon warnings clear. No new material cues in this pass.

## Live and replay cues

Owl reactions use the Crowd slider. Hit, taunt, over and kill events select the victim or actor by roster slot. Item and environment sounds use FX. See environmentAudio.ts for material groups and gains. Clanks on lids and pianos need at least 4.5 tiles per second. Piano destruction and fatal piano hits also trigger the chord, with a shared cooldown. Vehicle impacts use the crumple and horn. Wood and glass trigger on break. Wall and crush hits use the soft thud.

All of these go through `playEvent` in `audio.ts`. `gig` events have an `id`, a stage `s`, a place `x, y, z` in hundredths of a tile, and sometimes `n`, a place in the map's layout.

| What happens | Event | When, and how long | Now |
| --- | --- | --- | --- |
| **Quiet Hours: the walls warn you** | `gig`, `house`, 0 | Once, 52 s into a round. The walls go 2.4 s later | warning |
| A wall starts down into the floor | `gig`, `moving`, 1 | Five at once, 1.25 s each, one event for each wall | wall |
| Two big books come up in the library | `gig`, `moving`, 2 | Half a second after the walls start. 1.25 s | book |
| The clock over the stairs strikes | `gig`, `midnight`, 0 | At 12, 52 and 92 s. It is dark for 6.5 s | clock |
| **The Scrapyard: somebody hits the tower** | `gig`, `stack`, 3 | On contact. Four from a bat bring it down | knock |
| The tower creaks | `gig`, `stack`, 0 | A minute in, or when hit enough. 2.4 s of warning | creak |
| It starts to go | `gig`, `stack`, 1 | 0.95 s of falling, slowly and then not | fall |
| It lands | `gig`, `landslide`, 0 | On contact. The biggest thud in the game | tower |
| **Somebody goes over the edge** | `fx`, `over`, `p` | As their feet leave. 2.6 s of falling | owl reaction with whistle |
| They reach the bottom | `kill`, `what` is `edge` or `pit` | The end of it. The Canal and Gate 13 have water there | splash or thud |
| **A platform fills up** | `drop`, `w`, `ms` 0 | As it appears. `w` says what, and so how rare | 5 tier cues, from a quiet click to brass. Nonzero ms retains the delivery warning |
| Health | `ate`, `s` | 0 is a green cross, 1 is the big one | Single bubble or double bubble with chime |
| Gear equipped | `take` | Local or featured slot | Belt clip |
| Coins | `grab` | Single or valuable | Pitch rises with score on single coins. Bonus gets a cascade |

## Movement

Both renderers call movementAudio with the displayed world. Footwork tracks jump, dash, flap and touchdown on the local or replay owl. Ground height is relative to the supporting floor. Existing heavy slam effects remain. See src/client/feedbackAudio.ts for gains and retrigger intervals.

A stride triggers the surface and one quiet character layer together for the local or replay owl. Walking in the lobby uses the same code. Mochi squeaks, Greg shuffles, Two Guys double-taps, Big Tony stomps with a chain jingle, Vex swishes, Kevin flops unevenly, Windows 98 clicks and Pablo rustles. Switch looks to change the next stride. Wet surfaces and giant stomps reduce the character layer. A missing character sample leaves the ground at full level.

## Audio 5 — map ambience and interactive hazards

All 14 maps have a repeating MP3 on FX. Only the current map decodes. The two Gate 13 announcements use Crowd during live play. They alternate after five seconds and every 43 seconds thereafter. Replays never start announcements.

The Scrapyard dog bite and magnet, the casino reels, the manor ghost, the flytrap, the barge horn and the airport turbine follow gig events. Airport passage zero is the engine. High Noon's whistle follows the lead rail car changing direction on the rendered clock. Other hazard stages retain their existing sounds.

## Weapon actions (`act`)

The Umbrella, the Cart, the grapple and the bottle.

One kind of event for everything a weapon does besides hitting people: `s` says which (`ACTS` in `round.ts`), `w` which weapon, `p` whose, `x, y, z` where (hundredths of a tile), `n` how much, `o` who or what else. They go through `sfx.act(s, n, level)`.
They travel in the snapshots, so **replays have them too**. What a blow sounds like is still `hit`, picking up is `take`, throwing is `toss`.

| What happens | `s` | When, and how long | `n`, `o` | Now |
| --- | --- | --- | --- | --- |
| **Suspicious Umbrella** (`w` = `umbrella`) | | | | |
| It opens | `open` | As it is up. 0.08 s after the button | | map-umbrella |
| It is folded | `shut` | On letting go, on being hit from behind, on swapping | | map-shut |
| It stops something | `block` | On contact. Can be several a second | `n` damage it would have done | map-block |
| It sends something back | `send` | On contact | `n` how fast it leaves, tiles a second × 100. `o` what it was, a place in `THINGS` | map-send |
| The air catches it | `catch` | Once a fall, as it slows. Falling under it can last 3 s | | map-catch |
| It turns inside out | `broke` | Once, and that is the end of it | | map-broke |
| **Shopping Cart** (`w` = `trolley`) | | | | |
| Somebody gets in | `board` | As they land in it. With `n` they went off in it at once | `n` speed × 100, if any | map-board |
| It is sent off empty | `shove` | On the click | `n` speed × 100 | map-board |
| It rolls | `roll` | Every 0.4 s while its wheels are on the ground and it does more than 2 tiles a second. A clip of about half a second, repeated, is a rattle | `n` speed × 100: 200 to 1600 | map-roll |
| Somebody is now in it | `scoop` | On contact. **The one people laugh at** | `n` speed × 100. `o` who, `p` whose cart | map-scoop |
| A kick off the ground | `kick` | Each dash, at most one every half second or so | `n` the speed it gets to × 100 | map-kick |
| It hits something solid | `crash` | On contact. Whoever was in it leaves over the front | `n` how hard, tiles a second × 100: 580 to 1600 | map-crash |
| Somebody jumps out | `bail` | On the jump | | map-bail |
| **Double Plunger**, a tap of the other button (`w` = `plunger`) | | | | |
| The grapple is fired | `hook` | On letting go of a short press | | map-hook |
| It bites | not `act`: `stuck`, `n` 1 | 0.05 to 0.35 s later | | **Your `plunger-first`** |
| It pulls | `reel` | As it goes tight. 0.3 to 1.2 s of pulling | `n` how far, tiles × 100 | map-reel |
| Up and over | `arrive` | As their feet are on the roof | | map-arrive |
| **Shaken Soda**, the other button (`w` = `soda`) | | | | |
| Somebody holds on to it | `cling` | On the click. Up to 1.1 s of being dragged | | **Your `soda`** |
| **Office Chair** (`w` = `chair`) | | | | |
| In, off, scooped, kicked, crashed, out, rolling | `board` `shove` `scoop` `kick` `crash` `bail` `roll` | When the cart does, and `w` says it is a chair | as the cart | detail-chair-* |
| Somebody hits it and it goes round | `spin` | On contact. Dies down over 2 to 3 s | `n` radians a second × 100 | detail-chair-spin |
| **Return Label** (`w` = `label`) | | | | |
| On yourself | `sign` | On the click | `n` how long it lasts, s × 100 | detail-label-stick |
| On somebody or something else | `tag` | On the click. On a thing, it leaves 0.8 s later | `n` s × 100. `o` who, if it is a who | detail-label-stick |
| **It goes back** | `return` | On contact. The sender gets it 0.2 to 0.6 s later, as a `hit` | `n` damage in it. `o` who it is going to, nobody if there is nobody | detail-label-return |
| A thing leaves | `post` | As it takes off. at least 0.42 s in the air below mass 3, otherwise at least 0.85 s, and then whatever it hits | `n` what, a place in `THINGS`. `o` who to | detail-label-post |
| It wears off, or you were the sender | `lapse` | Once | `o` you, if you were the sender | detail-label-expire |
| **Emotional Support Goose** (`w` = `goose`) | | | | |
| It is let out | `arrive` | On the click. Once, even when there are three | | detail-goose-arrive |
| It has a new sign on | `mind` | Every 2.6 to 4.2 s for 15 s | `n` a place in `GRUDGES` (`goose.ts`). 12 is YOU. `o` who, if it is one person | detail-goose-rethink |
| It breathes in | `breath` | 0.32 s before the honk, which is the warning | `o` at whom | detail-goose-breath |
| It honks | `honk` | As the push lands. Every 3.4 s at most for each goose | | detail-goose-honk |
| It bites | `nip` | On contact, every 0.85 s at most. A `hit` of kind `bite` follows for an owl | `o` whom, if it is a whom | detail-goose-bite |
| It goes home | `leave` | 1.1 s of flying off | | detail-goose-leave |

### The Hall of Fame — power cues

Fourteen items the owner asked for after famous ones in other games, and **they are not jokes**. He wants them to sound powerful and look good, and to feel like nothing else in the game. No boings, no kazoos. Everything else in After Hours can go on being silly.

The `power-*.wav` files play through powerAudio.ts before the old fallbacks. Firearms use swing once, gunship fire uses shot. Confirmed hits use strike, pierce, burn or critical according to w and c. Major events lower map ambience briefly. Audio positions use the listener and event or actor position at trigger time. Rotor and swarm loop until lapse or their duration limit. Same-owner overlaps share cancellation because lapse has no unique projectile ID.

| What happens | `s` | When, and how long | `n`, `o` | Now |
| --- | --- | --- | --- | --- |
| **Midnight Magnum, Longwatch Rifle, Aurum Rifle, Nightjar Gunship** (`w` = `magnum`, `sniper`, `aurum`, `gunship`) | | | | |
| It fires | `shot` | Each shot. The Aurum is nine a second, the gunship six. `x, y, z` is **where it hit**. For the three with a trigger the sound is played from `swing`, so that your own is on the click | `n` direction × 100. `o` who it hit | magnum/sniper/aurum/gunship |
| The scope comes up | `scope` | Once each time | | scope |
| **Sunlance** (`w` = `lance`) | | | | |
| It starts to charge | `charge` | Once, 1.5 s before it goes off. **Everybody has to be able to hear this one.** `lapse` if they let go | `n` how long, s × 100 | charge |
| It goes off | `beam` | Once. `x, y, z` is the far end | `n` direction × 100. `o` who it met first | beam |
| **Moonstring Bow** (`w` = `bow`) | | | | |
| It is drawn | `draw` | Once. 0.85 s to a full draw. `lapse` if they think better of it | `n` s × 100 | draw |
| It is let go | `loose` | Once | `n` how far back it was, 0 to 100 | loose |
| The arrow goes into a wall | not `act`: `clank`, of an `arrow` | | | arrow |
| **Comet Charge** (`w` = `comet`) | | | | |
| It has stuck | `stuck` | On contact. It goes off 1.7 s later, as a `boom`. `lapse` if water takes it off. The fuse ticks faster and faster | `n` s × 100 left. `o` who it is on | fuse+blast |
| **Piston Fist, and an empty Graviton Caster** (`w` = `piston`, `graviton`) | | | | |
| It goes out, or the pulse does | `punch` | Once. Out in 0.07 s, back in half a second | `o` who it hit | piston/pulse |
| **Thunder Maul** (`w` = `maul`) | | | | |
| It comes down | `slam` | 0.4 s after the click. **The biggest thing anybody can swing**, with a storm in it | `n` how wide, tiles × 100 | slam |
| **Graviton Caster** (`w` = `graviton`) | | | | |
| It is pulling at something | `suck` | Every 0.3 s for as long as it is | | pull |
| It has it | `grip` | Once. It holds for as long as the button is down. `lapse` when it is dropped | | grip |
| It launches it | `fling` | Once | `n` what, a place in `THINGS` | fling |
| **Aegis Flask** (`w` = `aegis`) | | | | |
| The shield goes up | `gulp` | 1.2 s after the button | `n` how much is round them now | shield |
| It breaks | `pop` | On the hit that finishes it | | shatter |
| **Veil Potion** (`w` = `veil`) | | | | |
| They disappear | `vanish` | Once | | vanish |
| They are back | `seen` | 9 s later. Only they are told | | seen |
| **Hornet Nest** (`w` = `hive`) | | | | |
| It breaks | `swarm` | Once. 7.5 s of hornets follow, and `lapse` when they go | `n` s × 100 | swarm |
| One of them gets somebody | `sting` | Two or three a second at most. A `hit` of kind `bite` comes with it | `o` whom | sting |
| **Nightjar Gunship** (`w` = `gunship`) | | | | |
| It comes in | `air` | Once. 9 s of it overhead, and `lapse` when it goes | `n` s × 100 | rotor |
| **Zero Hour** (`w` = `zerohour`) | | | | |
| The countdown | `toll` | Once a second for ten seconds, everywhere, at full volume. `lapse` if somebody stops it | `n` seconds left, 10 to 1 | toll |
| Zero | `last` | Once | | zero |

## Audio 6

`detailAudio.ts` maps FX, gig, show, break, clank and gear events for live play and replay. The FX bus carries the recordings. A separate seven-voice bank limits repeated effects. A tipped loo, a broken basket, electric arcs, spray, spent weapons, egg splats, steam, fizzling, skid, spring, plunger pump and jet, rope release, duck squeaks and many material impacts now have recordings. Keep the existing fallback for uncached effects.

Both renderers present the same focused pose. Ground steps use distance, left/right pitch, a map default and overrides for puddles and giant feet. Wind responds to speed, airtime above the supporting floor, gliding, floating, riding and soda propulsion. A tight rope creaks once on crossing the tension threshold. Carry pickup, ride entry and a ticking owl follow visible state. The nearest fire and geyser control two loops, with height attenuation. Only live play gets occasional stereo distance cues. A plane can pass several maps, independently of Gate 13's engine and PA. These are ambience and do not signal a collision.

### The chair, the goose and the label are connected

The original sixteen recordings plus two new ones are routed by weapon and act in `src/client/standbyAudio.ts`. Breath lasts 280 ms. The honk still waits for its own event. A label launches light objects at 1.39× and heavy ones at 0.72×. Impacts follow actual contacts. Spin pitch follows angular speed. A broken swivel and a departing honker reuse the crash and exit clips. The mix was auditioned against the game music offline. Check crowded live gameplay next.

## Asked for by weapon feel (27 December 2026)

The pictures now have moments in them that nothing makes a sound at. Times are in seconds from the event named, and are in `handling.ts` and `doom.ts`, so they will not drift without somebody changing them. **Nothing here plays a stand-in**, except the two thin notes after Zero Hour. In order of how much each would help:

| Wanted | When | Notes |
| --- | --- | --- |
| Zero Hour: a siren winding up under the count | From the first `toll` to 0.55 before zero | The street and the band are turned down under it, and cut dead for the last 0.55 |
| Zero Hour: the power going, and a transformer letting go | At `last`, 0 to 0.4 | After the blast's own first 0.3, or it blurs it |
| Zero Hour: glass and masonry going away from you | `last` + 0.2 to 1.5 | The front crosses the map in 1.5. Three or four separate pieces would do |
| Zero Hour: ears ringing | `last` + 0.45 for about 4 | Stand-in: 3150 and 4720 Hz, very quiet, in `muffle()` |
| Zero Hour: lamps buzzing back on, one at a time | `last` + 2.6 to 6.2 | Short, several, different |
| Sunlance: three layers for the charge | 0 to 0.45, 0.45 to 1.05, 1.05 to 1.4 | Then **nothing** for the last tenth of a second. The silence is the best part |
| Sunlance: venting | `beam` + 0.1 for 1.5 | Hiss, ticking metal |
| Sunlance: the furrow crackling | `beam` + 0.3 for 2.5 | Quiet, along the ground |
| Maul: getting it off the ground | `swing` + 0 to 0.1 | Cloth and a grunt of leather, not a voice |
| Maul: coming down | `swing` + 0.28 to 0.4 | It speeds up all the way |
| Maul: slabs landing | `slam` + 0.4 to 1.2 | Three weights |
| Magnum: hammer back, cylinder round | `shot` + 0.2 to 0.36 | One click, then a heavier one |
| Longwatch: bolt open, back, forward, shut | `shot` + 0.26, 0.34, 0.52, 0.66 | Four separate pieces |
| Aurum: brass on pavement | Each `shot` + 0.45 | Six variations, very quiet. Skip two in three |
| Drawing and putting away, light, middling and heavy | When what somebody holds changes | There is no event. `Handling.take` is where |

### What not to record (27 December 2026)

The owner has settled what becomes of every item ([WEAPON_ROSTER.md](WEAPON_ROSTER.md)). **All the recordings there are stay as they are.** No new ones for the seven that are retired (Googly Eyes, Party Balloons, Disco Grenade, Emotional Support Goose, Mystery Button, Karaoke Mic, Shaken Soda), and none yet for the six that will become something else (Rubber Duck, Energy Drink, Umbrella, Veil Potion, Aegis Flask, Hornet Nest): their sounds would have to be made again. So `hornets-notice` below can wait.

### Moments the server does not know about (`src/client/cues.ts`)

`cues.on((cue, x, y, z, k) => ...)` gives a place in tiles and how much of it there was, 0 to 1. **Nothing listens to it yet and nothing plays a stand-in.** They happen on one screen only and can come nine at once, so give them few voices and a low priority: under the weapon that caused them, and never in its first 0.3 seconds.

| Cue | What it is | Wanted |
| --- | --- | --- |
| `body-floor` | Somebody who has been knocked out meets the floor. `k` is how fast | Heavy, soft, some coat in it. Four or more variations; hard ones lower. Two seconds later it may be the same body again, quieter |
| `body-wall` | The same, and it was a wall | Flatter and shorter. The funniest one there is, if it is a little late |
| `body-planted` | Thunder Maul: head first into the road | One. Deep, with a stop on the end of it |
| `body-ash` | Sunlance: a crack, then somebody made of ash falls into a heap | A dry tick, then sand for 0.7 |
| `comet-gasp` | 0.24 seconds before a Comet Charge goes off, all its light goes in | A breath inward that is cut off by the bang |
| `nightjar-land`, `nightjar-heavy` | A round reaching the ground, 0.07 after it was fired. Every fifth is heavy | Up to six a second, so short |
| `hornets-notice` | A swarm has picked somebody | The buzz goes up a third |
| `well-open`, `well-shut` | A Graviton Caster starts pulling, and lets go (`k` 1 with something in it) | A hum that can be held between the two |

Also, on events there already are: a throw now has an arm behind it (`swing`, then `toss`), so a short cloth sound at `swing` would fit; the Aegis shield rings where it is hit (a `hit` with `g`), and comes apart at `pop`.

## In the menus

These are not round events. `sfx` in `audio.ts` has a name for each, so that a sound can be given to one without touching the screens. Page flick, map stamp and separate on/off clicks use the menu bank on FX.

| | Called when |
| --- | --- |
| `sfx.page()` | Another page of the setup screen |
| `sfx.pick()` | A map is picked |
| `sfx.toggle(on)` | An item, or anything else with a switch, goes on or off |

## Props striking owls

A direct loose prop collision passes its kind to the accepted hit event as optional `t` (the same index as clank). Old object hits without it play a short bonk. The impact starts on damage, never on throw. An umbrella deflection makes its own sound. Replay and live play use the same handler.

Eight short recordings cover tin, heavier metal, wood, rubber, soft objects, splats, heavy solids and a fallback bonk. Vehicle and piano impacts reuse their existing recordings. Weapon hits such as pan clang and bat crack keep their own cues. Stronger hits lower pitch and raise volume. Two reserved voices keep the focused player's impacts audible if debris fills the other four. The Crowd slider still handles owl reactions.

## Free-for-all and Dead Letter (27 December 2026)

Updated 1 January 2027. The sorting hall, cargo, gold platform and heavy hits use the FX slider. The loop runs through the existing ambience channel, so a big shot briefly lowers the rollers while the bell and warnings stay clear. Each depot cue has its own voice. A replay cut or map change fades any remaining one-shots. A `gig` has a place `x, y, z` in hundredths of a tile.

### The match

| What happens | Event | When, and how long | Now |
| --- | --- | --- | --- |
| **You got somebody** | `kill`, `by` is you | On contact. `via` is there when it was not what they died of: `what` `edge`, `via` `bat` | The knock-out sound everybody hears. Wants one that is only yours, short, under everything |
| You helped | `kill`, you are in `with` | The same moment | Nothing |
| **You are one away** | none: `score` is the limit less 1 | Once each | Nothing |
| Somebody else is one away | none, the same way | Once each | Nothing |
| You take the lead, or lose it | none: the client compares places | Not in the first 30 s, and not more than once in 5 | Nothing |
| **Sudden death** | none: `m[1]` in the snapshot goes to 1 | Up to 60 s. The clock on the bar turns into the words | Nothing. Wants a sting, and a bed under the minute |
| A minute, then ten seconds | none: the clock | | What the old mode has |

### The map

| What happens | Event | When, and how long | Now |
| --- | --- | --- | --- |
| **The sorter is about to turn round** | `gig`, `works`, 0 | 0.9 s of warning. The four sides sound together once per stage. | `map-sorter` |
| It turns | `gig`, `works`, 1 | For 7 s, everything on it goes the other way | `map-reverse` |
| It turns back | `gig`, `works`, 2 | The short return clunk takes priority over the generic stone sound. | `map-reset` |
| A lever is pulled | `gig`, `lever`, 0 | On contact | recorded, as everywhere |
| **The load is let go** | `gig`, `load`, 0, at the floor under it | 0.95 s of creaking before it moves | `map-creak` |
| **It lands** | `gig`, `load`, 1, at the floor. `n` is half its width | On contact. 130 to whoever is under it. The biggest sound in this map | `map-load` |
| It is wound back up | `gig`, `load`, 2 | 7 s after landing, 1.5 tiles a second, about 3.5 s | `map-winch` |
| The sorter runs | Listener position and camera yaw relative to the center of the belt loop | Plays through the round, attenuated and panned toward the hall. | `bed-deadletter` |
| Parcels go round on it | none: worked out from the clock | Five | Nothing |
| The freight lift, up and down | none: worked out from the clock | 2.4 s of travel, 2.6 s of waiting | Nothing |
| The overflow belt takes somebody out | `fx`, `over`, as everywhere | | As everywhere |
| Glass in Control breaks | `gig`, as on other maps | | As elsewhere |
| Rain, thunder, indoors and out | none. South of y 24 is outside | | Nothing. No weather is drawn yet either |

**What it should feel like**: big, old, still running. Heavy things sound heavy. Nothing here is a joke; the owls are.

**Planned, not made**: a scanner that notices an owl; the truck that leaves (4 s of beeping, then doors, then gone); footsteps by surface (concrete, steel, belt, wet asphalt, grating); an empty platform about to fill, in its last 3 s.

## Combat on Dead Letter, checkpoint C1 (27 December 2026)

The 1 January audio branch covers exceptional hits and power weapon arrivals. The remaining rows are requests. The list of premium weapons comes from `POWER` in `trials.ts`. The Rare Aurum now uses ordinary pads in the Well trial.

| What happens | Event, and how to tell | When, exactly | How many, and how loud | Priority |
| --- | --- | --- | --- | --- |
| **An exceptional hit** | `hit`, `d` 150 or more after modifiers | The tick it lands | `map-hurt` for the victim, `map-heavy` for everyone else, quieter for bystanders. Both last under 0.4 s and play under the weapon's own contact. | Dedicated voices |
| Sunlance on somebody | `act`, `beam`, then `hit` with `m` `blast` in the same tick | 1.5 s after `charge` | It should be heard on the other side of the building | High |
| Sunlance stopped before it fired | `act`, `charge`, and then a `hit` on the same person with no `beam` within 1.6 s | At that `hit` | One, falling. Good news for everybody else | Medium |
| **Thunder Maul from above** | `act`, `slam`, and whoever slammed was off the floor; then `hit`, `m` `crush` | The wind-up is 0.4 s. The hit is the same tick as `slam` | Bigger than the same thing from the floor | High |
| Thunder Maul, only the rim | `slam` and `hit` with `d` under 60 | Same tick | Smaller. People should learn from the sound that they were nearly under it | Medium |
| Longwatch, somebody in the air | `hit`, `c` 1, `m` `crack`, from a Longwatch | Same tick as `shot` | One for the shooter only, dry | High, for the shooter |
| Something heavy arrives | `hit`, `m` `object`, `t` is what it was | On contact | By weight: bin, mailbox, barrel, machine. The prop hits you have already are most of it | Medium |
| Something sent back by a Return Label | `act`, `return` (`o` is who it goes back to, `n` how much), then `hit` on them | Same tick | One, on top. Smug | High |
| **A power weapon comes up on the gold platform** | `drop` at the first pad, Sunlance, Longwatch or Thunder Maul | At arrival with `ms` zero | `map-well` rings throughout Dead Letter. Other pads keep their rarity cues. | Dedicated voice |
| Somebody has it | `take`, the same three | On contact | Heard in the hall and the galleries | High |
| Somebody is being towed | `stuck`, `n` 2, then the rope's own row in the snapshot until `snap` | While it lasts, up to 6 s | A loop: rope under load, and boots on a belt | Low |
| Going up with the load | The same, while `gig`, `load`, 2 is under way | About 3.5 s | The same loop, slower. No new event | Low |
| Batted upstairs | Nothing yet. `back on the floor` is worked out by the client: off the floor below 4 and on it above 5 | On landing | If wanted, say so and there will be an event | Low |

**When several come together**: `kill`, then the gold platform, then an exceptional hit, then warnings (creaking, charging), then everything else. Warnings are never dropped for loudness: they are what makes the big hits fair.

## Hands and feet in free-for-all, checkpoint C2A (27 December 2026)

Updated 1 January 2027. `Footwork` and `Hands` follow the focused owl in live play and replays.

| What happens | Event, and how to tell | When | Today | Wanted |
| --- | --- | --- | --- | --- |
| **A dash in the air** | `sidestep` rises during `dash`, including straight from a ground dash | Once on the focused owl | `feel-airdash`, 0.215 s of feathers and air | Done |
| No dash left | You pressed it, off the floor, and `sidestep` did not follow (`cool` is 1) | The press | Nothing | Dry and small, yours only, or nothing. Low |
| **A swap** | Confirmed primary `take` with a primary already equipped, including a swap for the same weapon | On the matching hand update | `feel-setdown` under `feel-take`. A first pickup or a separate consumable keeps the pickup alone. | Done |
| About to go | `left` on the thing under 1 | The last second of four. It fades and blinks | Nothing | Quiet, near it only, or nothing. Low |
| Gone | `fx`, `poof`, where it was | At four seconds | The usual poof | That will do |
| Two of them after one weapon, and it was not you | You pressed E, and within 0.3 s `take` came for somebody else beside you | At that `take` | Nothing | Short, yours only. Low |

## Aurum reload (28 December 2026)

In free-for-all, combat row index 14 counts down from 60 ticks during a reload. Entering that state with the Aurum equipped plays `feel-release`. Returning to a loaded magazine with the same rifle plays `feel-ready`. With the trigger held, the first shot can leave 31 rounds before the next snapshot. A death, swap, change of focus or replay cut cancels the pending confirmation. Both R and an empty magazine use this path.

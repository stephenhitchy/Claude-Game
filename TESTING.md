# Testing

```sh
npm run check        # types, unit and network tests, production build
npm run test:e2e     # desktop browser tests (first time: npx playwright install chromium)
npm run load -- 5    # five full rooms of bots against the production build
npm run film -- round --still=2 --you=0    # a picture of the real 3D view
npm run chains       # after changing physics: repair the pinned chain reactions
npm run crowd -- casino 8    # rounds between computer players, counted
```

| More browsers | |
| --- | --- |
| `E2E_BROWSERS=firefox,edge npm run test:e2e` | What CI runs |
| `E2E_MOBILE=1 npm run test:e2e` | Phone layouts, a regression check. Add `E2E_WEBKIT=1` for Safari's engine |

Browser tests run with thirteen-second rounds and 100 health (`FORCE_ROUND_SECONDS`, `FORCE_HEALTH`), or nobody would ever be knocked out in one.

A desktop browser is the platform. Phone results are worth knowing about and
block nothing.

## What is covered

| Area | How |
| --- | --- |
| Free-for-all: points, the limit, sudden death, protection, who gets the point for a fall, a scratch, a load or a chain, where people start and come back | Unit (`ffa`, `blame`), network (`ffa`), browser (`ffa.spec`) |
| Dead Letter: the sorter and its parcels the same on the server and on every screen, both ways round; the load; the lift; floors, walls and glass against fists, shots and blasts | Unit (`depot`) |
| Five things the building does to a fight, each played again without the building's help; charges and arrows that go with what they are stuck in; every trial, and that nothing is on trial by default | Unit (`fights`) |
| Free-for-all's E, what is left behind, a finger already on the trigger; all fourteen items; two asking at once; a full street | Unit (`hands`) |
| The dash in the air: every direction, level, once, over ledges, walls, lifts, belts, ropes and after a bat; and that Mayhem still dives | Unit (`dodge`) |
| The same two from the far end of a connection: the real client against a real match, and that what the screen offers is what E takes | Unit (`arcade`) |
| A button held down while one message in five goes missing: a charge goes on, and a glide is not a flap | Real sockets (`hands`) |
| Two people in two browsers reach for one Sunlance, swap, fire, take what was left, watch the rest go, and play again, one of them with other keys | Browser (`hands.spec`). It runs the server itself, so that it can say where everybody stands |
| One caption for the four sides of the sorter, and all four with their arrows the right way round | Unit (`depot`) |
| Two people on two computers, in 3D, one behind and one above: a whole match, the same result on both, and the same rules after Play again | Browser (`deep-pair.spec`). About a minute on a quiet machine |
| Dead Letter's nine shortcuts, forty tries each | `npx tsx scripts/ffa/climbs.ts`, by hand |
| Classic rules: movement, bumps, taxi, pickups, timing, replay | Unit |
| Combat: reach, wind-up, interrupts, death, respawn, fairness | Unit |
| Health: nothing takes a third of it at once, food and its clock, the edge, ten seconds out | Unit (`health`) |
| The kill cam: in order, fits the ten seconds, lets go when you are up, copes without a film | Unit (`health`) |
| Objects: ricochets, momentum, ducks, water, wiring, fire, signs | Unit |
| Four chain reactions, including the owner's flowchart, unscripted | Unit |
| Random nights: every preset, absurd speeds, limits checked each tick | Unit |
| Same seed and inputs, same round | Unit |
| Every death film, in every hat, start to finish | Unit |
| Camera: aiming both ways, framing in every corner at four screen sizes, smoothing at 30, 60 and 144 fps, on your own screen the moment you are back, stairs and jumps and launches | Unit |
| Jumping, gliding, ceilings, edges, slopes, lifts, floors that stop hits, scaffolding, nobody stuck anywhere on any map | Unit (`terrain`) |
| The Roost District: every ramp taken away in turn, nobody far from anybody, a floor that goes mends its routes | Unit (`maps`) |
| The owner's ten demo actions, each doing what it is called | Unit (`demo`) |
| The same on two screens, up to 170 ms away, with dropouts in mid-air and on a lift | Simulated clock (`sync`) |
| What is drawn is what is walked on: every floor, looked at from above | Unit (`landing`, `terrain3d`) |
| Old key settings carried over, and no action ever left without a key | Unit (`keymap`) |
| 3D models: bones, budgets, silhouettes that differ, a model for every object | Unit |
| 3D animation: no broken skeletons, ragdoll handover, every death for every character | Unit |
| Damage totals merge; warnings never mention other players | Unit |
| All thirteen maps: nothing overlaps, everywhere can be walked to, nowhere is a trap, nobody arrives in front of something that is coming, rings land where people can go, a round finds fights and weapons | Unit (`maps`, `places`, `places2`, `prize`) |
| Every trick on every map, played out as a scene, and what should have happened | Unit (`demo`, `gigs`, `works`) |
| The five big events, and machines that go off at the end of a round | Unit (`shows`, `works`) |
| The one-file build unpacks to the same models | Unit (`pack`) |
| The cash van and the duck: arriving, paying, blocking, leaving, and meeting taxis | Unit |
| The music: five loops of one length, no clicks at the join, notes that fit the chords, what plays where | Unit |
| Awards change from night to night | Unit |
| Controllers: dead zones, which button is next, and a whole lobby played with a pretend pad | Unit, browser |
| Humor levels, no repeats, no missing names | Unit |
| Mayhem with 2, 4 and 8 players: identical street, events and results | Real sockets |
| Joining late and returning to a wrecked street | Real sockets |
| Claimed hits, health, weapons and out-of-range settings | Real sockets |
| Rooms, joining, ready, host duty, kick, isolation | Real sockets |
| Full Classic matches with 2, 4 and 8 players | Real sockets |
| Countdown sync, scoring, winner, back to lobby | Real sockets |
| Reconnecting, second tab, dead phones, server restart | Real sockets |
| Tampering, floods, junk, code guessing, foreign websites | Real sockets |
| Prediction at up to 150 ms each way plus 80 ms jitter, and a 1 s stall | Simulated clock |
| Mouse aim, attack, dash, taunt, scoreboard, Escape, rebinding | Browser |
| Eight players at 1280x720, 1366x768, 1920x1080 and 2560x1440 | Browser |
| Hit from where, health, food, pickup card, and a whole knock-out, with the wire told it happened | Browser |
| Host settings reaching guests, reload mid-round, TV page | Browser |
| 3D: a full match, a round in The Scrapyard, mouse accuracy at three sizes, wheel zoom, live settings | Browser, software graphics |
| 3D missing or lost mid-round: the flat view takes over and play continues | Browser |
| Compressed models reach browsers that can read them | Real server |
| Touch, and eight sizes from 320x568 up | Browser, optional |
| QR codes | Every length from 5 to 106 characters was decoded by OpenCV; three are locked in as tests |

## Without Three.js or a log

If the 3D library cannot be installed, four files cannot run there (`extras`, `finale`, `render3d`, `terrain3d`), so 578 of 582 pass, and types of 3D code
are not checked. `npm run still`, `npm run plan` and `npm run flat` were made for this: a picture of a map from its models, its floor plan as text, and part of a round on
every map in a browser with the flat view. GitHub does both on every pull request, and failures are written where the API can read them (`tests/helpers/annotate.mjs`):
`gh api repos/OWNER/REPO/check-runs/JOB/annotations`. Films: change `.github/films.json`, push, and they are drawn there.
Their numbers come back the same way. The films themselves have to be downloaded.

## The 3D tests

`tests/e2e/deep.spec.ts` runs the real 3D view on a **software** graphics card. It
proves that it draws, plays, aims and recovers. It proves nothing about speed, or
how it looks on a real card, and it is slow: a few frames a second, 5 to 8 minutes
in total. All other browser tests ask for the flat view, because they are about
rules and menus. Firefox and Edge therefore run the flat view only. **3D has not
been seen in Firefox.**

## Measured

On a 2-core cloud machine, production build of the server, bots fighting constantly in Mayhem on the map Auto picks for eight (All In).
26 December 2026, two runs of one room and one of five. In brackets, 24 December, when there were two small maps.

| | 1 room, 8 players | 5 rooms, 40 players |
| --- | --- | --- |
| Server CPU | 10 to 13% of one core (8.9%) | 30% of one core (16-20%) |
| Memory | 131 MB (84 MB) | 169 MB (105 MB) |
| Download per player | 14 to 17 KB/s (12.9 KB/s) | 14.6 KB/s (14.4 KB/s) |
| Gap between snapshots | 65 ms median, 83 ms p99 | 65 ms median, 83 ms p99 |

Render's free plan is listed at 0.1 CPU and 512 MB. One busy room of eight is
at or over that CPU figure, on a different processor. **Expect to need to check
this first after deploying.** If the round timer stutters for everyone at once,
the smallest paid plan is the fix. More than one full room on the free plan is
unlikely to be comfortable.

Drawing eight owls in What The Hell, on the same machine with no graphics card:
3.2 ms per frame on average at 1920x1080, 13.5 ms at the 95th percentile. A
frame at 60 per second has 16.7 ms.

## Not covered

- **Whether it is fun, and whether it is funny.** Only people know.
- How it sounds. Levels were measured, not heard.
- A real PC with a graphics card, and a real home network. Lag is simulated.
- **All of it since PR 5, in motion, by a Claude session.** The owner has played it alone, on his phone.
- Balance between people. The numbers come from bots, who are bad at taxis.
- Real phones. CI's phone runs are desktop engines at phone size.

## First game night checklist

- [ ] Everyone joins from the link, on Chrome, Edge or Firefox
- [ ] Mouse aim feels right, and clicks land when they look like they should
- [ ] It stays smooth in What The Hell with everybody in
- [ ] Sound: nothing too loud, a pan is obviously a pan
- [ ] Escape, Tab and full screen behave
- [ ] Someone closes their laptop mid-round and comes back
- [ ] Which deaths got a laugh, and which jokes got old?
- [ ] Did anyone feel picked on, stuck, or killed by nothing?
- [ ] Try Clean and After Dark. Is either one wrong for this group?

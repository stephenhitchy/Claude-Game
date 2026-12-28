# Networking

JSON over one WebSocket at `/ws`. Every message is defined and validated in
`src/shared/protocol.ts`.

## Timing

| What | Rate |
| --- | --- |
| Server simulation | 30 per second, fixed step |
| Snapshots to players | 15 per second |
| Inputs from each player | 30 per second while playing or in the lobby |
| An untouched lobby | after 2 minutes, nothing until somebody moves |
| App ping (clock sync) | every 2 s |
| Server heartbeat | every 10 s; a silent socket is dropped by the next one |

## What keeps it honest

Clients send a direction, a dash flag, an aim angle, which buttons are down,
how far behind they are drawing, and a sequence number. The server uses
at most **one input per player per tick**, so sending faster gains nothing.
Unknown fields are rejected, not ignored. Scores, positions, collisions, loot,
the taxi, health, hits, weapons, props, deaths, jokes and results exist only
on the server.

## What keeps it smooth

- **Your owl** is predicted with the same movement code the server runs. Each
  snapshot says which input it includes; later ones are replayed on top, and
  any difference is eased away over about a tenth of a second.
- **Other owls** are drawn slightly in the past, between two known snapshots.
  The delay adapts to the connection, from 90 to 450 ms.
- **The countdown** is a server timestamp. Each phone measures its offset from
  the server clock, so everyone starts together.
- **Slow phones** with a backed-up socket skip snapshots, then get a full one.

- **Melee hits** are judged against where the target was on your screen, up to
  250 ms back. Everything else is judged on the server's present.
- **Your own swing** starts the moment you click. The hit waits for the server.
- **Explosions, hits and deaths** arrive as events with a time, and play when
  the rest of the picture reaches that moment.

## Sending a whole street

The starting layout is shared code, so an untouched prop costs nothing. After
that only things that changed are sent, and resting ones go quiet. Anyone who
joins, returns or falls behind gets one full snapshot. Tests replay every
player's messages and require the same street, down to the last can.

Something carried is sent like any other object, but drawn over the head of whoever has it, or your own would trail
behind you (`carryAlong` in `net/game.ts`). Things that have been moved and bolted down again are solid where they are now.

**Big events** (protocol 13) are one row, `h`, while one is on: kind, stage (coming, on, between two goes), milliseconds left, place, direction, a count and milliseconds since this
stage began. Geese, beam, shadow and marks are all worked out from it (`client/shows.ts`). The event `show` says announced, begun, done again, over. Eggs, pigeons and the package are ordinary things.

**Street tricks** (protocol 12) are events, `gig`: which one, how far it has got, and where. The claw and the wrecking ball are rows like any loose thing (ids 290 and 291). Wind, belts, water, lifts, the barge and the bridge are worked out from the tick and never sent.

**Places further out** (protocol 14) add no messages: new map ids, new kinds of thing, new causes and new `gig` ids (`cart`, `ore`, `cavein`, `bell`, `chandelier`, `ghost`, `flytrap`). The chandelier is a row like the claw (id 292; its angle is 1 while the chain creaks). For the ghost and the plants `n` is which thing. Carts are worked out from the tick, like lifts.

**Rooms and machines** (protocol 15). A gate that is open is a thing that is `broken`, so walls and floors that come and go need nothing new. Being on a vine or a wire is packed into an
owl's last number. Bad air is a zone, `gas`. The boulder, the dog and the magnet are rows (ids 293, 294 and 295); what mood the last two are in, and whose dog it is, sits above bit 10 of `state`
(`mode` in `net/things.ts`). Spinners, the press, the big wheel, midnight and anything on a `clock` are worked out from the tick. New `gig` ids: MAPS.md and `client/gigs.ts`.

**Rifle reloads (protocol 24).** Input bit 64 requests a reload. The server owns the magazine and completion time. Combat row index 5 is rounds for the rifle and index 14 carries remaining reload ticks only during a reload. A swap or death stores only the rounds in the drop. The existing charge fields remain finite for other weapon models and still represent uses for consumables. In free-for-all the HUD shows ∞ on other primaries.

**Free-for-all's hands and feet** (protocol 23). `ar: 1` in every snapshot of a match that has them. A weapon's row says two more things at the end: how many goes are left in it and, if somebody put it down or died with it,
how many milliseconds it has. Flag 4 on an owl's row is a dash in the air already used; its 32-bit number was full. What E would take is **worked out twice from the same function** (`sim/chaos/reach.ts`): by the server when somebody
presses it, and by the page every frame, for the words on the screen (`GameClient.offer`). `arcade.test.ts` presses E from all round the platform with every one of the fourteen and compares.

**Food** (protocol 11) is `f`: id, kind, place and milliseconds until it is back, sent when any of it changes. Ids from 100 are spilt and do not come back.

**Highlights** (protocol 10) travel with the results as ticks: whose, from when to when, and one line. The film is what the browser kept of the
round (`Tape`), a few megabytes at most, thrown away when the next one starts.

**Height** (protocol 9). An owl's row carries its height and one packed number with what its next jump depends on: how long since it
left the ground, a jump pressed early, how much glide is left. Without it a replay would allow a jump the server did not. Lifts and
other moving floors are **not sent**: `along(path, tick)` gives the same answer everywhere. Your own owl is predicted against
where the floor will be when your input arrives; others are drawn standing on it where it is now. `tests/unit/sync.test.ts` plays
the old yard's scenes (now part of The Scrapyard) on two screens up to 170 ms away, with a two second dropout in mid-air and another on a lift.

## Dropping out and coming back

Joining returns a secret token, stored on the phone. Reconnecting with it
restores the same owl, score and wins.

| Event | Result |
| --- | --- |
| Socket drops | Owl sleeps. The phone retries at once, then backs off to 4 s |
| Host gone 12 s | Host duty passes to the longest-present player |
| Host taps Leave | Passes immediately |
| Player gone 2 min | Seat released, loot dropped |
| Everyone gone 5 min | Room deleted |
| Room opened in a second tab | The new tab takes over, so nobody plays twice |

A returning host does not get the job back automatically. The current host can
hand it over by tapping their name.

## Limits

| Limit | Value |
| --- | --- |
| Message size | 2 KB |
| Messages per connection | 80/s, burst 160, then disconnected |
| Connections per IP | 40 |
| New rooms per IP | 12, then one every 20 s |
| Wrong codes per IP | 25, then one every 3 s |
| Rooms per server | 200 |

IP limits are deliberately loose, because a whole party shares one address.
Codes use 29 unambiguous characters, about 595 million combinations. Browsers
on other websites cannot open a socket. Removing a player does not ban them:
someone with the link can come back.

All of these live in `src/server/config.ts`.

# Architecture

One Node process serves the page and runs every game. There is no database.

```
 phone / laptop / TV                          one Node process
+----------------------+                    +---------------------------+
| React screens        |                    | Express: page, /healthz   |
| Stage3 or Stage      |   WebSocket /ws    | Lobby: rooms by code      |
| GameClient: predict, | <----------------> |  Room: people, host, phase|
|   interpolate        |  inputs up         |   Round: the actual game  |
| shared/sim           |  snapshots down    |   shared/sim              |
+----------------------+                    +---------------------------+
```

## The three layers

**Rules** (`src/shared/sim`). Plain functions and classes with no idea that a
network or a screen exists. `stepBody` moves an owl and runs on both sides.
`LastSlice` (Classic) and `Mayhem` implement `Round` and run on the server.
`Mayhem` owns the loot, scoring and jokes; the `ChaosWorld` inside it owns
everything physical. COMBAT.md explains that part.

**Rooms** (`src/server`). `Room` owns people, host duty, phases and timing, and
talks to whatever `Round` it was given. Phases go lobby, countdown, playing,
results, then back. The lobby runs a `Round` too: `Hangout`, which never ends.

**Presentation** (`src/client`). A renderer draws one continuous city behind every
screen: `Stage3` in 3D (RENDERING_3D.md) or the flat `Stage`. Both implement
`StageLike` and read the same `WorldView`, so nothing else knows which is running, so title to lobby to round is a camera move. React draws only the
panels on top. The title screen runs a real round locally with bots, through
`LocalRound`, which needs no server.

## Adding a mode

1. Implement `Round` in `src/shared/sim`. Create a `ChaosWorld` if it has
   objects, weapons or danger, which it should.
2. Add its id to `MODE_IDS` in `protocol.ts` and register it in
   `src/server/modes.ts`. The lobby picker lists them.
3. Teach `Stage3` to draw its world, and add HUD parts if needed.
4. If its snapshot needs new fields, add them to `RoundSnapshot` and bump
   `PROTOCOL_VERSION`.

Snapshot fields a mode does not use are left out, which is how Classic stays
small. If a mode needs a very different shape, split `RoundSnapshot` by mode.

## If the server restarts

Rooms live in memory, so they are gone. Players see "The server is
restarting", their phones reconnect on their own, and they land on the title
screen with a note that the room has closed. Session wins are lost. That is
acceptable for a party; saved friend-group records arrive with Phase 10 and
will need storage.

## Scaling

One process handles far more rooms than a group of friends will open (see
TESTING.md for measurements). Going past one process needs a way to send
everyone with the same code to the same machine. Do not build that until
measurements ask for it.

To go from 8 to 12 players: raise `MAX_PLAYERS`, add spawn points to
`arena.ts`, and add owl colours. The snapshot grows by about 45 bytes per
player. Rerun the load test. Add standing room to `DOORSTEP` in `sim/homes.ts`
and `PLACES` in `render3d/finale.ts`.

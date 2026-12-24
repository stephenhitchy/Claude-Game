# Architecture

One Node process serves the page and runs every game. There is no database.

```
 phone / laptop / TV                          one Node process
+----------------------+                    +---------------------------+
| React screens        |                    | Express: page, /healthz   |
| Stage (canvas city)  |   WebSocket /ws    | Lobby: rooms by code      |
| GameClient: predict, | <----------------> |  Room: people, host, phase|
|   interpolate        |  inputs up         |   Round: the actual game  |
| shared/sim           |  snapshots down    |   shared/sim              |
+----------------------+                    +---------------------------+
```

## The three layers

**Rules** (`src/shared/sim`). Plain functions and classes with no idea that a
network or a screen exists. `stepBody` moves an owl and runs on both sides.
`LastSlice` implements `Round` and runs on the server.

**Rooms** (`src/server`). `Room` owns people, host duty, phases and timing, and
talks to whatever `Round` it was given. Phases go lobby, countdown, playing,
results, then back.

**Presentation** (`src/client`). `Stage` draws one continuous city behind every
screen, so title to lobby to round is a camera move. React draws only the
panels on top. The title screen runs a real round locally with bots.

## Adding a mode

1. Implement `Round` in `src/shared/sim`.
2. Register it in `src/server/modes.ts`.
3. Teach `Stage` to draw its world, and add HUD parts if needed.
4. If its snapshot needs new fields, add them to `RoundSnapshot` and bump
   `PROTOCOL_VERSION`.

`Room.start` currently always starts Last Slice. Phase 2 needs a mode picker,
and `RoundSnapshot` should become a union by mode at that point.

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
player. Rerun the load test.

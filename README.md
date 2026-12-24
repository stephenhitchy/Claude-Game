# After Hours

*Good friends. Bad decisions. One winner.*

An online party game for 2 to 8 friends, played in the browser on your own
phones. No app, no accounts, no cost. It all happens over one night in a
miniature city full of owls.

**Playable now:** *Last Slice*. A pizza truck has lost its load outside The
Roost. Hold the most slices when time runs out. Dash into other owls to knock
a slice loose. Mind the taxi.

## Run it

Needs Node 22 or newer (24 is what CI and Render use).

```sh
npm ci
npm run build && npm start    # http://localhost:3000
npm run dev                   # same, rebuilding as you edit
```

## Play it with friends

[DEPLOYMENT.md](DEPLOYMENT.md) puts it on a free public address using only an
iPhone. Then: **Start a room**, **Share link**, everyone taps **I'm ready**.
To show the whole street on a TV or laptop, open `/tv/ROOMCODE` on it.

## Find your way around

| Read | For |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Working on the code: commands, structure, conventions |
| [PROGRESS.md](PROGRESS.md) | What works, known problems, what to do next |
| [GAME_DESIGN.md](GAME_DESIGN.md) | Rules, tuning numbers, planned modes |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the pieces fit together |
| [NETWORKING.md](NETWORKING.md) | Protocol, prediction, reconnection, limits |
| [ART_DIRECTION.md](ART_DIRECTION.md) | Look, sound, motion and wording |
| [ROADMAP.md](ROADMAP.md) | The twelve phases |
| [TESTING.md](TESTING.md) | What is tested, and what is not |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Going live on Render |
| [DECISIONS.md](DECISIONS.md) | Why things are the way they are |
| [ASSET_LICENSES.md](ASSET_LICENSES.md) | Where every asset came from |

# Claude Code

Never seen this project? Start with [HANDOFF.md](HANDOFF.md): `main` is empty, and it says which
branch is newest, what the owner has approved and what not to undo. Then [AGENTS.md](AGENTS.md) for commands,
structure and rules, and [PROGRESS.md](PROGRESS.md) for the next task.

Extra notes for Claude Code:

- The owner works from an iPhone on a Claude Pro plan. Be economical: read the
  one document you need, not all of them, and keep replies short.
- If `npm ci` is refused, the session has no network access to the npm
  registry. Ask the owner to allow package managers in Claude's settings under
  Capabilities, then start a new session. Until then HANDOFF.md, "Installing, testing, filming",
  says what still works.
- Screenshots catch most visual bugs. Check 1366x768, 1920x1080 and 2560x1440
  with eight players. `npm run film` shows motion, `npm run sheet` shows the cast.
  Without a graphics card 3D takes about a second a frame, so film short clips
  and use `--still=`.
- For 3D work read RENDERING_3D.md first; it says which other document you need.
- Do not add React Three Fiber, Drei, react-three-rapier, Blender MCP or
  Lemo-Opuscar. The owner has ruled them out for now (DECISIONS.md #18).
- The owner reads you on a phone and has no PC, but the game is for PC browsers. Do not make
  phone testing a condition for anything, and do not ask him for PC frame rates.
- Never claim a test proves what it does not: headless browsers have no
  graphics card, no speakers and no friends.

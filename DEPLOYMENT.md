# Going live, from an iPhone

**Not done yet, and not to be done without the owner's say-so.**

You can set this up from a phone. Your friends then play on their computers.

You need the GitHub account that owns this repository and about ten minutes.
Render's free plan is enough. Everything happens in Safari.

## 1. Put it on Render

1. Go to **render.com** and sign up with **GitHub**.
2. In the Render dashboard, tap **New**, then **Blueprint**.
3. Find this repository and tap **Connect**. If it is not listed, give Render
   access to it on the GitHub page that opens.
4. Name the Blueprint anything. For the branch, choose the newest one, which is
   `feat/map-01-phase-c1` as of 27 December 2026 (the Dead Letter playtest is in
   it). **`main` will not
   work until the pull requests are merged**: it holds only a README.
5. Check it lists one web service on the **Free** plan, then tap **Deploy
   Blueprint**.
6. Open the **after-hours** service and wait for **Live**. The address at the
   top, ending in `.onrender.com`, is your game.

If the menus are cramped, tap the page menu in the address bar and choose
**Request Desktop Website**.

Later pushes to that branch deploy by themselves. A deploy restarts the server
and closes open rooms, so do not merge during a party.

## 2. Check it

- `https://YOUR-ADDRESS/healthz` should show `"ok":true`.
- Start a room, tap **Practice solo**, and play a round.

## 3. Play with friends

1. On a computer, in Chrome, Edge or Firefox, open the address, pick an owl and
   click **Start a room**.
2. **Share link** copies the link. Send it to the group chat.
3. Everyone opens it on a computer, clicks **Join room**, then **I'm ready**.
4. Pick the chaos and humor levels, then **Start round**.

For a TV or laptop, open `YOUR-ADDRESS/tv/ROOMCODE`.

Phones can join with simpler controls. For full screen on an iPhone, use Safari's Share button, then **Add to Home
Screen**, and open the game from that icon.

## What free hosting means

- After 15 minutes with nobody connected, the server sleeps. The next visit
  takes about a minute to wake it. Open the game a little before people arrive.
- Render may restart a free service at any time. Open rooms are lost.
- 750 hours a month are included, enough for one service running nonstop.
- If the included bandwidth runs out with no card on file, the service pauses
  until next month. Play costs about 1 MB per player per minute, and
  a first visit about 5 MB, plus about 1 MB for each new map.
- The free plan's processor is small: about a tenth of one. A full room of eight
  took 10 to 13% of a core in our tests, so it may not keep up. If every screen
  stutters at the same moment, that is the server, and the smallest paid plan
  fixes it. **Nobody has tried any of this on Render yet.**

Source: <https://render.com/docs/free>, checked 24 December 2026.

## Settings

None are required, and there are no secrets. `.env.example` lists the optional
ones. Before the first deploy, `region` in `render.yaml` is worth a look: pick
the one nearest your group.

## If something goes wrong

| Symptom | Try |
| --- | --- |
| Build fails | Open **Logs** in Render, copy the last 20 lines into your next Claude session |
| Page loads, but rooms never open | Check `/healthz`. If that works, try another network; some block WebSockets |
| "That room has closed" | The server slept or restarted. Start a new room |

## Anywhere else

Any host that runs Node 22 or newer and allows WebSockets will do:

```sh
npm ci --include=dev && npm run build
PORT=8080 npm start
```

Run exactly one instance. Rooms live in that process's memory.

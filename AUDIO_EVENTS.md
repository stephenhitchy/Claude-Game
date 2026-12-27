# Moments that make a noise

**ChatGPT does the audio** (the owner, 26 December 2026). Claude does gameplay and pictures, and says here when there is something new to hear.

- **Custom audio stays.** The recordings in `src/client/foley`, the cue map and mix in `src/client/itemAudio.ts`, the build step in `scripts/foley.mjs`, and the tests that hold them to it. Nobody swaps a recording for a synthesized sound, or moves a cue
  off the event it is on, except whoever does the audio.
- **Synthesized sounds in `audio.ts` are placeholders** as far as gameplay work is concerned. A new moment may get a rough one, so that it is not silent. Replace it whenever you like.
- **Sounds start from `RoundEvent`s**, live and in replays. A hit is heard when it lands, not when it is wound up.
- If gameplay changes an event, its line here changes in the same commit, and `tests/unit/itemAudio.test.ts` still passes.

## New, and waiting for a real sound

All of these go through `playEvent` in `audio.ts`. `gig` events have an `id`, a stage `s`, a place `x, y, z` in hundredths of a tile, and sometimes `n`, a place in the map's layout.

| What happens | Event | When, and how long | Now |
| --- | --- | --- | --- |
| **Quiet Hours: the walls warn you** | `gig`, `house`, 0 | Once, 52 s into a round. The walls go 2.4 s later | Placeholder |
| A wall starts down into the floor | `gig`, `moving`, 1 | Five at once, 1.25 s each, one event for each wall | Silent |
| Two big books come up in the library | `gig`, `moving`, 2 | Half a second after the walls start. 1.25 s | Silent |
| The clock over the stairs strikes | `gig`, `midnight`, 0 | At 12, 52 and 92 s. It is dark for 6.5 s | Placeholder |
| **The Scrapyard: somebody hits the tower** | `gig`, `stack`, 3 | On contact. Four from a bat bring it down | Silent |
| The tower creaks | `gig`, `stack`, 0 | A minute in, or when hit enough. 2.4 s of warning | Placeholder |
| It starts to go | `gig`, `stack`, 1 | 0.95 s of falling, slowly and then not | Placeholder |
| It lands | `gig`, `landslide`, 0 | On contact. The biggest thud in the game | Placeholder |
| **Somebody goes over the edge** | `fx`, `over`, `p` | As their feet leave. 2.6 s of falling | Placeholder |
| They reach the bottom | `kill`, `what` is `edge` or `pit` | The end of it. The Canal and Gate 13 have water there | Placeholder |
| **A platform fills up** | `drop`, `w`, `ms` 0 | As it appears. `w` says what, and so how rare | Placeholder |
| Health | `ate`, `s` | 0 is a green cross, 1 is the big one | Placeholder: it still sounds like eating |

### The Umbrella, the Cart, the grapple and the bottle: `act`

One kind of event for everything a weapon does besides hitting people: `s` says which (`ACTS` in `round.ts`), `w` which weapon, `p` whose, `x, y, z` where (hundredths of a tile), `n` how much, `o` who or what else. They go through `sfx.act(s, n, level)`.
They travel in the snapshots, so **replays have them too**. What a blow sounds like is still `hit`, picking up is `take`, throwing is `toss`.

| What happens | `s` | When, and how long | `n`, `o` | Now |
| --- | --- | --- | --- | --- |
| **Suspicious Umbrella** (`w` = `umbrella`) | | | | |
| It opens | `open` | As it is up. 0.08 s after the button | | Placeholder |
| It is folded | `shut` | On letting go, on being hit from behind, on swapping | | Placeholder |
| It stops something | `block` | On contact. Can be several a second | `n` damage it would have done | Placeholder |
| It sends something back | `send` | On contact | `n` how fast it leaves, tiles a second × 100. `o` what it was, a place in `THINGS` | Placeholder |
| The air catches it | `catch` | Once a fall, as it slows. Falling under it can last 3 s | | Placeholder |
| It turns inside out | `broke` | Once, and that is the end of it | | Placeholder |
| **Shopping Cart** (`w` = `trolley`) | | | | |
| Somebody gets in | `board` | As they land in it. With `n` they went off in it at once | `n` speed × 100, if any | Placeholder |
| It is sent off empty | `shove` | On the click | `n` speed × 100 | Placeholder |
| It rolls | `roll` | Every 0.4 s while its wheels are on the ground and it does more than 2 tiles a second. A clip of about half a second, repeated, is a rattle | `n` speed × 100: 200 to 1600 | Placeholder, very quiet |
| Somebody is now in it | `scoop` | On contact. **The one people laugh at** | `n` speed × 100. `o` who, `p` whose cart | Placeholder |
| A kick off the ground | `kick` | Each dash, at most one every half second or so | `n` the speed it gets to × 100 | Placeholder |
| It hits something solid | `crash` | On contact. Whoever was in it leaves over the front | `n` how hard, tiles a second × 100: 580 to 1600 | Placeholder |
| Somebody jumps out | `bail` | On the jump | | Placeholder |
| **Double Plunger**, a tap of the other button (`w` = `plunger`) | | | | |
| The grapple is fired | `hook` | On letting go of a short press | | Placeholder |
| It bites | not `act`: `stuck`, `n` 1 | 0.05 to 0.35 s later | | **Your `plunger-first`** |
| It pulls | `reel` | As it goes tight. 0.3 to 1.2 s of pulling | `n` how far, tiles × 100 | Placeholder |
| Up and over | `arrive` | As their feet are on the roof | | Placeholder |
| **Shaken Soda**, the other button (`w` = `soda`) | | | | |
| Somebody holds on to it | `cling` | On the click. Up to 1.1 s of being dragged | | **Your `soda`** |

Not events, and silent: eyes on a lamp, a hydrant or a toilet use `zap` and `spray`; a car that is sung at uses the alarm it already has; glass walls use the glass that is there. If a portable toilet should have a sound of its own when it goes over, say so and it gets an event.

## In the menus

These are not round events. `sfx` in `audio.ts` has a name for each, so that a sound can be given to one without touching the screens. All three are the ordinary tap for now.

| | Called when |
| --- | --- |
| `sfx.page()` | Another page of the setup screen |
| `sfx.pick()` | A map is picked |
| `sfx.toggle(on)` | An item, or anything else with a switch, goes on or off |

# Moments that make a noise

**ChatGPT does the audio** (the owner, 26 December 2026). Claude does gameplay and pictures, and says here when there is something new to hear.

- **Custom audio stays.** The recordings in `src/client/foley`, the cue map and mix in `src/client/itemAudio.ts`, the build step in `scripts/foley.mjs`, and the tests that hold them to it. Nobody swaps a recording for a synthesized sound, or moves a cue
  off the event it is on, except whoever does the audio.
- **Synthesized sounds in `audio.ts` are placeholders** as far as gameplay work is concerned. A new moment may get a rough one, so that it is not silent. Replace it whenever you like.
- **Sounds start from `RoundEvent`s**, live and in replays. A hit is heard when it lands, not when it is wound up.
- If gameplay changes an event, its line here changes in the same commit, and `tests/unit/itemAudio.test.ts` still passes.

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

## In the menus

These are not round events. `sfx` in `audio.ts` has a name for each, so that a sound can be given to one without touching the screens. Page flick, map stamp and separate on/off clicks use the menu bank on FX.

| | Called when |
| --- | --- |
| `sfx.page()` | Another page of the setup screen |
| `sfx.pick()` | A map is picked |
| `sfx.toggle(on)` | An item, or anything else with a switch, goes on or off |

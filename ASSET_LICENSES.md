# Asset licenses

| Asset | Source | License |
| --- | --- | --- |
| `public/previews/lantern.webp`, `docs/bellcap-hollow/lantern-*.jpg` and the local Lantern Bend reel | Rendered in game from the original terrain, cast and sound library on 1 January 2027 | Original |
| `bed-lantern.mp3`, `bed-geode.mp3`, `map-bellcap.wav` in `src/client/foley` | Three original OpenAI Sound effects edited for the forest, cavern and coral launch on 1 January 2027 | Generated assets, no third-party samples |
| Three.js in portable HTML built with `--offline` | Installed npm package `three` | MIT, full notice embedded from `node_modules/three/LICENSE` |
| `docs/bellcap-hollow/{creek,geode,caps}.png` | Original lighting and traversal concepts generated with OpenAI ImageGen on 1 January 2027. [Prompts](docs/bellcap-hollow/art.md) | Generated for this study, no third-party artwork supplied |
| Bellcap Hollow interactive plans | Drawn in code from the original Phase A studies | Original |
| `public/fonts/anton.woff` | Anton, The Anton Project Authors, subset to Latin | SIL OFL 1.1, `public/fonts/Anton-OFL.txt` |
| `public/fonts/fira-*.woff` | Fira Sans, Mozilla Foundation and Telefonica, subset to Latin | SIL OFL 1.1, `public/fonts/FiraSans-OFL.txt` |
| City, owls, props, neon lettering, icons | Drawn in code for this project | Original |
| App icons `public/icon-*.png` | Rendered from this project's owl | Original |
| 3D models `public/models/*.glb` | Sculpted in code (`scripts/models`) | Original |
| Item one-shots in `src/client/foley/*.wav` | OpenAI Sound generated for After Hours, edited to mono 24 kHz PCM, 26 Dec 2026 | Original generated assets, no third-party samples |
| Owl reactions in `src/client/foley/*-hurt.wav` and `*-out.wav` | OpenAI Sound effects layered, retimed and edited for After Hours, mono 24 kHz PCM, 26 Dec 2026 | Original generated sounds, including the computer chirp. No OS samples |
| Environment in `src/client/foley/env-*.wav` | Original OpenAI Sound effects layered, timed and edited for After Hours, 24 kHz mono PCM, 26 Dec 2026 | Generated assets, no third-party samples |
| Feedback in `src/client/foley/feel-*.wav` | 12 original OpenAI Sound effects edited, pitched and layered into 18 cues for After Hours, 24 kHz mono PCM, 26 Dec 2026 | Generated assets, no third-party samples |
| Map ambience `bed-*.mp3` | 13 original OpenAI Sound ambience tracks, crossfaded, layered and compressed, 27 Dec 2026 | Generated assets |
| Map effects `map-*.wav` | 23 cues edited from 11 original OpenAI Sound effects and the existing After Hours foley. Two PA lines performed with OpenAI Sound using an original script and a generated voice | Generated assets, no third-party samples |
| Hall of Fame `power-*.wav` | Original sound design using filtered noise, resonators, transients and existing After Hours foley, mono 24 kHz PCM | No samples from other games |
| Detail effects `detail-*` including eight owl footsteps, the chair, label and goose | Original OpenAI Sound effects and existing After Hours foley edited and layered for movement, map details and items, 27 Dec 2026 | Generated assets, no external samples |
| Prop impacts `hit-*.wav` | Edited and layered from the existing original After Hours recordings, 24 kHz mono PCM | No new external samples |
| Dead Letter sorting hall, `bed-deadletter.mp3` | Original OpenAI Sound sorting depot ambience, filtered and crossfaded to a 14.1 s loop at 64 kbps, 1 Jan 2027 | Generated for After Hours, no third-party samples |
| `map-{sorter,reverse,reset,creak,load,winch,well,heavy,hurt}.wav` and `feel-{airdash,setdown,release,ready}.wav` | Seven original OpenAI Sound effects for After Hours, trimmed, layered, pitched and mixed to mono 24 kHz PCM, 1 Jan 2027 | Generated for After Hours, no third-party samples |
| Other effects | Synthesised in code (`src/client/audio.ts`) | Original |
| Music, "Two Drink Minimum" | Composed and synthesised in code (`src/client/music/compose.ts`) | Original |
| QR encoder | Written for this project from the public standard | Original |

QR Code is a registered trademark of Denso Wave.

## Libraries

| Library | License |
| --- | --- |
| react, react-dom, scheduler, express, ws, zod | MIT |
| three 0.188.0, including its GLTFLoader and post-processing add-ons | MIT |
| esbuild, tsx, @types/three (build only) | MIT |
| typescript, playwright (build and test only) | Apache 2.0 |

Add a row here in the same change that adds an asset. No asset without a known
source and license goes in.

The project itself has no license file yet. Until the owner picks one, others
can read this public code but have no permission to reuse it.

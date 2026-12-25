# Character bible

Everyone has the same size, speed and reach as far as the rules care. Who you
are is a costume with opinions.

## The test every bird must pass

1. **Silhouette.** Filled in black, from the game's camera, with no label, you
   know who it is. `npm run sheet -- silhouettes` draws it. A unit test fails
   if two characters overlap by more than 72% from any side.
2. **Walk.** Recognisable from the walk alone.
3. **One line.** Its personality fits in a sentence, and that sentence is a joke.
4. **An ending of its own.** One death only it would have.
5. **Its own proportions.** No recolours, no shared body with a new hat.

## In the game

| | Mochi | Greg | Two Guys |
| --- | --- | --- | --- |
| Kind | Cute | Ridiculous | Gimmick |
| Idea | Tiny, spherical, snowy. Has never hurt anyone who did not deserve it | Divorced accountant who would rather be anywhere else | Two small owls in a trench coat. One adult owl. Stop asking |
| Shape | Ball with a soft-serve topknot | Question mark in a baggy suit | Wobbling column with a hat |
| Player colour | Scarf | Tie | Hat band and pocket square |
| Walk | Waddle, sometimes a trip | Shuffle, head first | Bottom one runs, top one is a passenger |
| Idle | Looks up at you, trembles, bounces | Checks watch, sighs, straightens tie, rubs head | They argue, point, swap grip, check the moustache |
| Hurt | Sobs over anything minor | Disappointed, not surprised | Come slightly apart |
| Attack | Turns briefly terrifying | Swings like paperwork | Both commit, in different directions |
| Own ending | Compresses into a very small ball and rolls off | Checks his watch. Yes. About now. Falls over | Separate, and argue about whose fault it was |

The top guy is Ray. The bottom one is Lou. Nobody else needs to know.

| | Big Tony | Vex | Kevin |
| --- | --- | --- | --- |
| Kind | Comedic | Cool | Silly |
| Idea | Knows a guy. Is the guy | Meant to do that | Reacts to things, not always today |
| Shape | A belly with a haircut | Knives, arranged as an owl | A long neck that was not consulted about the head |
| Player colour | Bowling shirt | Collar and ribbons | Swimming ring |
| Walk | Tiny feet do all the work; the belly arrives later | Does not run. Arrives | Each leg has its own stride |
| Idle | Pats belly, shows chain, combs hair, laughs | Crosses wings, glances, adjusts ribbons | Stares, twitches, turns head right round, honks |
| Attack | Belly back, belly through; the bat is a formality | Long wind-up, full turn, holds the finish | Winds up the wrong way, spins once too often |
| Own ending | Hand on heart, tips over, rolls away, does not come back | Bits fall off. Topples like a statue, wings still crossed | Waves. Looks round. Then it happens all at once |

| | Windows 98 | Pablo |
| --- | --- | --- |
| Kind | Niche | Gimmick |
| Idea | State of the art, for a while | A pigeon in an owl suit bought online. Definitely an owl |
| Shape | Boxes, big feet, a pointer hovering overhead | Baggy sack, stiff sleeves, one ear down |
| Player colour | Floppy disk and the window on his chest | Bow tie |
| Walk | Eight frames, elbows locked | Real pigeon head-bob inside a suit that lags behind |
| Idle | Loads, clicks, runs a screensaver, defragments, T-poses | Checks both ways, straightens the head, pecks, hides, says hoo |
| Attack | Back, forward, done | Eyes shut; the weapon swings him |
| Own ending | Not responding. Then safe to turn off | The suit drops. A pigeon looks both ways and strolls off |

Windows 98's window, pointer and signs are drawn for this game. Keep it that way:
no real logos, icons, sounds or error screens.

## Outside The Roost

Each owl has a place (`HOMES` in `sim/homes.ts`) and a routine (`render3d/hangs.ts`).

| Owl | Where | What |
| --- | --- | --- |
| Mochi | On the kerb | Swings her feet, waves at traffic |
| Greg | First in the queue, since nine | Watch. Door. Watch. Sigh |
| Two Guys | Middle of the pavement | The coat wants to go two ways. Nearly topples, straightens up, nothing happened |
| Big Tony | Between the pizza and the table | Eats a slice. Tells his stomach it did well |
| Vex | One lamp post, leant on properly | Wings crossed, glances over the glasses |
| Kevin | A wall | Winning. Turns his head all the way round to see if you are still there |
| Windows 98 | By the bushes | A dance, eight frames at a time. Freezes, then catches up all at once |
| Pablo | Behind the bushes, where he cannot be seen | Up, left, right, moustache, down |

**The bouncer** is not playable. A barn owl shaped like the door he stands in front
of: dinner jacket, tiny bow tie, sunglasses at night, something in one ear. Slow,
polite, unmoved. Speaks in very short sentences and knows everybody ("Go home,
Greg."). He is never angry; he simply has had enough. His lines are in
`render3d/doorman.ts` and `finale.ts`, and all of them are clean.

## Later

Protein Powder (all chest, no legs), Sir Hootington III (monocle, opinions),
Possessed Patricia (sweet, wrong), Tax Fraud (owl in a bad human disguise),
Bongwater (green, confused), Owlbert (an actual wild owl), JPEG (loses quality
with health), Biscuit (always eating), Pebble (tiny, absurdly fast legs), Ronin
(scarred, dramatic).

## Making one

Shape in `scripts/models/owls/` or Blender (ASSET_PIPELINE.md), then an entry in
`BIRDS` (`shared/looks.ts`), a file in `render3d/cast/` with a `Persona` and its
moves (add them to `PERSONAS` and `STUNTS`), and an ending in `farewells.ts` with a
line in `SIGNATURE` (`demise.ts`). `npm run sheet` to look at it. The tests
cover bones, budget, silhouette and every death.

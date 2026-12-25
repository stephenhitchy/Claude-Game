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

## Next: the rest of the first eight (Phase 1.7)

- **Vex** (cool). Sleek, black, angular; violet eyes, serious eyebrows. Moves
  smoothly and lands under control. Long, dramatic attack wind-up. *Ending*:
  attempts to stay cool about it.
- **Big Tony** (comedic). Enormous belly, tiny feet, gold chain that swings
  with momentum. Belly jiggles, cannot stop running, sometimes rolls. *Ending*:
  rolls away and does not come back.
- **Kevin** (silly). Uneven eyes, crooked beak, no plan. Eyes track different
  things, reactions arrive late, surprised by his own attacks. *Ending*: notices
  afterwards.
- **Windows 98** (niche). Chunky polygons, few animation frames, small harmless
  glitches, loading indicators. Movement stays smooth; only the acting is
  low-frame-rate. *Ending*: a system error. Original error art, no real logos.
- **Pablo** (gimmick). A pigeon in an obviously fake owl costume with visible
  seams and eyes in the wrong place. The costume slips; the pigeon peeks out.
  *Ending*: the costume falls apart and he tries to keep up the act.

## Later

Protein Powder (all chest, no legs), Sir Hootington III (monocle, opinions),
Possessed Patricia (sweet, wrong), Tax Fraud (owl in a bad human disguise),
Bongwater (green, confused), Owlbert (an actual wild owl), JPEG (loses quality
with health), Biscuit (always eating), Pebble (tiny, absurdly fast legs), Ronin
(scarred, dramatic).

Not before the look of the first three has been approved.

## Making one

Shape in `scripts/models/owls/` or Blender (ASSET_PIPELINE.md), then an entry in
`BIRDS` (`shared/looks.ts`), a `Persona` (`render3d/personas.ts`), and a line in
`SIGNATURE` (`render3d/demise.ts`). `npm run sheet` to look at it. The tests
cover bones, budget, silhouette and every death.

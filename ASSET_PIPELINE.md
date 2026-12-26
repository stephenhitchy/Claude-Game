# Asset pipeline

The game loads plain binary glTF from `public/models`. It does not care what
made them.

| File | Holds |
| --- | --- |
| `mochi` `greg` `twoguys` `tony` `vex` `kevin` `win98` `pablo` `.glb` | One skinned mesh and its skeleton each |
| `city.glb` | One mesh per building, plus `ground`, `edge`, `landmark`, `skyline` |
| `strip.glb` | The same for what The Strip adds. Only fetched to play there |
| `penthouse.glb`, `canal.glb`, `district.glb`, `yard.glb`, `mine.glb`, `forest.glb`, `manor.glb`, `site.glb`, `airport.glb`, `desert.glb`, `casino.glb`; and `corner.glb` and `avenue.glb`, which are only what has been added to The Corner and The Strip | One place each, fetched when somebody might be going there. `<id>_ground` (darker), `<id>_floors` (opens up round the player), `<id>_town` and `_edge`, `<id>_far` (no shadows), and `<id>_slab_<n>` for every piece of the map's layout that moves, about its own middle. `<id>_prop_<kind>` is a thing that only lives there, or that place's own version of a lamp or a tree (`scripts/models/beasts.ts`, `beasts2.ts`). Made by `scripts/models/<id>.ts`; every floor comes from the map's own layout through `scripts/models/floors.ts` to `floors4.ts`, the shape of the edge from its holes (`shape.ts`), so **after changing a layout run `npm run models -- <id>`**. `places.test.ts` fails if you forget. Until the file arrives the place is drawn as boxes and plays the same. Faces that point away from the camera are thrown out, because it never turns |
| `props.glb` | One mesh per object, named after it. Broken ones end in `_x` |

## Today: sculpted in code

Blender was not available, so the models come from `scripts/models`: a small
clay kit that blends shapes and turns them into smooth meshes, a cloth tool for
coats, a hard-surface kit for buildings, and ray-traced contact shadows baked
into the paint. `npm run models -- greg` rebuilds just him, and
`npm run models -- casino` one map, in 20 to 40 seconds. `npm run models` does everything and takes minutes. Commit the result once,
when it is finished: each version of a map adds megabytes to the repository for good.

## Tomorrow: Blender

**Overwrite the file and it is in the game.** No code changes, if:

- 1 unit is 1 tile. Feet at the origin, facing **+Z** in glTF (that is **-Y** in
  Blender; the exporter's "+Y up" handles it).
- One mesh, one armature, at most four weights per vertex, under 45,000
  triangles and 64 bones.
- The names below exist. Extra bones are fine.
- Materials are plain Principled ones. Without the painted attributes, the
  loader copies each material's colour, roughness, metalness and emission onto
  the vertices. **Image textures are ignored for now.**

**Bones**: `root` `hips` `spine` `head` `jaw` `eyeL/R` `lidL/R` `browL/R`
`wingL/R` `legL/R` `footL/R`. Also used when present: `chest` `neck` `bagL/R`
(lower lids) `wingL2/R2` `shinL/R` `tuftL/R` `crest` `tail`, and whatever a
persona dangles (`scarf`, `tie`, `coatL`, `hat`...).
Characters with parts of their own animate those by name too: `belly` `chain`
`medal` (Tony), `ribbonL/L2/R/R2` `tail2` (Vex), `neck2` `ring` `tongue` (Kevin),
`disk` (Windows 98), `hood` (Pablo). A replacement model needs them, or the joke
quietly stops working.

**Custom properties** on a bone: `mass` (any unit; below 3 counts as a limb) and
`swing` (degrees). They drive loose limbs now and the ragdoll later.

**Painted attributes**, optional: `COLOR_0`, and `_SURFACE` with roughness,
metalness, glow, and 0-1 for "takes the player's colour". Without that last one
the character ignores the player's colour, so paint it.

**Clips**, optional: one named after a state (`idle`, `running`, `attacking`...;
the list is in ANIMATION.md) plays when that state starts. *This path is written
and has not been tried with a real Blender file.*

`npm test` checks bones, budgets and silhouettes. `npm run sheet` shows it.

## Shipping

The build names the models folder by content, so browsers may keep it for ever,
and leaves a Brotli copy beside each file for the server to send: 121 MB of
models becomes 19 MB, of which a player gets about 5 MB to begin with and about 1.2 MB for each map they go to. Positions snap to 1/2048 of a tile, which nobody can
see and which halves the download. glTF Transform (Meshopt, simplification) is
the next step once models come from Blender; it was not installable here.

## Rules

Original work only. Log everything in ASSET_LICENSES.md. No downloaded models,
no characters or shapes from other games.

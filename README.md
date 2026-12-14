# Tests: The Fells × Outdoor Boys (v1.1)

A visual-style test bed. It combines **The Fells**, a 10 × 10 km low-poly island, with the
**wildlife of Outdoor Boys**. You can walk or fly anywhere and watch the animals move along game
trails. It has no survival systems, quests, combat, drops or saves.

Open `index.html` in a desktop browser with WebGL (GitHub Pages works). `The-Fells.html` is the
same thing as a single file; rebuild it with `python3 tools/bundle.py` after editing.

## Controls

| | |
| --- | --- |
| Look | the mouse (always on while exploring; click once if your browser asks) or arrow keys |
| Move | `W A S D`, `Shift` sprint |
| Jump / fly up · crouch / fly down | `Space` · `C` |
| Free flight | `F` |
| Find wildlife | `N`: jump to the next nearby herd |
| Viewpoints | `1`–`9`, `0`, or the Viewpoints menu (one per biome) |
| **Developer panel** | `Ctrl/⌘ S`: labels, info readout, trail overlay, spawn animals, teleport |
| Visual style · sound · controls · release cursor | `V` · `M` · `H` · `Esc` |

## What's new in v1.1

- **Outdoor Boys' own animal models.** `js/obmodels.js` is OB's model code (models.js, game.js,
  rangehand.js, items.js, forage.js), lifted unchanged by `tools/build_ob.py` and run in its own
  scope. Its triangles are written in The Fells' vertex format. Each animal is rebuilt in local
  space (every frame close up, less often far away) with OB's gaits, knees, grazing and coat
  variants, and drawn with its position and heading. Re-run the script after changing models in
  Outdoor Boys.
- **Mouse look.** The mouse always turns the camera while you explore, and WASD only moves you.
- **New map** (`js/world.js`): seven climate bands from north to south, as in Outdoor Boys:
  1. Tundra coast and the northern range
  2. Forests and lakes (the starting valley sits here, unchanged)
  3. Highlands and moors
  4. Central plains
  5. Autumn, broadleaf and savanna country with a southern hill range
  6. Wetlands and swamps
  7. Rainforest and cloud forest along the far south

  There are 21 biomes in all, each with its own trees, ground cover and colours (`js/flora.js`).
- **Natural water.** A priority flood fills each basin to its spill height, so lake shores follow
  the terrain's contours. Flow accumulation decides where rivers form and how wide they are.
  River courses are smoothed, meander on flat ground and run straighter on steep ground, join as
  tributaries, and never flow uphill. The starting valley's stream continues south out of the
  valley.
- **Trails are subtle.** They're drawn as a faint, 22%-opacity wear with short grass still on them.
  Developer mode can show them at full strength.
- **Developer mode** (`js/dev.js`): labels over animals (species and behaviour; the herd leader
  is marked ★), trail hubs, lakes (area and level), rivers (width), viewpoints and the biome
  under the ground around you, plus a readout of fps, position, biome and band, and what's
  streamed in.

## Modules

`world.js` (biomes, terrain, hydrology) → `scene.js` (valley inset) → `shaders.js` → `trees.js` →
`falls.js` → `dressing.js` → `continent.js` (outer map) → `trails.js` → `obmodels.js` →
`fauna.js` → `jungle.js` → `flora.js` → `dev.js` → `engine.js` → `input.js`.

The original Fells build was generated with GPT Astra 6.3.

## Known limits

- The deep rainforest is the heaviest view.
- Animals don't cast shadows (the shadow map is baked once at load).
- The outer map is a 16 m grid, so the narrowest rivers are about 16 m wide and shores are
  slightly angular close up.

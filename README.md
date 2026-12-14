# Tests: The Fells × Outdoor Boys (v1.0)

A visual-style test bed. It combines **The Fells**, a deterministic 10 × 10 km low-poly island
prototype, with the **wildlife of Outdoor Boys**. You can walk or fly anywhere and watch the
animals move along worn game trails. It has no survival systems, quests, combat, drops or saves.

Open `index.html` in a desktop browser with WebGL (GitHub Pages works). `The-Fells.html` is the
same thing as a single file; rebuild it with `python3 tools/bundle.py` after editing.

## Controls

| | |
| --- | --- |
| Move | `W A S D`, look with mouse or arrows, `Shift` sprint |
| Jump / fly up · crouch / fly down | `Space` · `C` |
| Free flight | `F` |
| **Find wildlife** | `N`: jump to the next nearby herd, facing it from outside its flight distance |
| Viewpoints | `1`–`9`, `0`, or the Viewpoints menu (Emerald Canopy is the deep rainforest) |
| Visual style | `V` / `Shift V` |
| Sound · controls · release cursor | `M` · `H` · `Esc` |

Look at an animal to see its name and distance. Timid species bolt if you walk up to them.

## What's new in v1.0

- **Wildlife (`js/fauna.js`)**: 49 species from Outdoor Boys' zone roster (`rangehand.js`), with
  the same colours, group sizes, rarity and habitats, rebuilt in The Fells' faceted style. Each
  animal is made of lofted parts (body, head and neck, four legs, tail) drawn with per-part
  transforms, so legs swing, heads drop to graze, tails sway and snakes slither without rebuilding
  geometry. Outdoor Boys' biomes are mapped onto The Fells' zones. Tropical animals keep to
  rainforest, wetland and grassland, and northern animals stay out of the rainforest. Behaviour
  is deliberately simple: herds follow trails hub to hub or wander near home, graze, and run from
  you if timid.
- **Animal trails (`js/trails.js`)**: one hub per 160 m cell on flat, dry ground, linked to its
  neighbours, with some diagonals so the network has loops. Each link is walked out in 3 m steps
  that trade progress against slope, so trails follow contours, meander, and avoid water and
  trees. They are drawn as broken patches of bare earth (trampled snow up high, dark mud in the
  rainforest), with grass cleared along them. Everything is seeded per cell, so the network is
  the same every visit and streams in as you travel.
- **Rainforest (`js/jungle.js`)**: replaces the open parkland on zone 4 with layered jungle:
  buttress-rooted emergent trees with umbrella crowns and lianas, a closed canopy of broad
  layered crowns, mid-storey trees, palms and tree ferns, plus a streamed understory of banana,
  monstera, heliconia and seedlings on dark leaf litter.

## Modules

`world.js` (original island fields) → `scene.js` (valley inset) → `shaders.js` → `trees.js` →
`falls.js` → `dressing.js` → `continent.js` (outer map, streamed stands) → `trails.js` → `fauna.js`
→ `jungle.js` → `engine.js` → `input.js`. Keep this order and the seed `824691`.

The original Fells build was generated with GPT Astra 6.3. Its handoff notes (geography,
rendering, print styles) still apply.

## Known limits

- The deep rainforest is the heaviest view (around 3.5M triangles when you're surrounded by it).
- Animals don't cast shadows (the shadow map is baked once at load).
- Trails and animals use the terrain directly, so steep ground can leave an animal briefly
  hovering or clipping.

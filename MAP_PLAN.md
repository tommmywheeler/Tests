# MAP_PLAN — groundwork for the 30 × 30 km world-map rebuild

Written for the Claude that does the rebuild. Nothing here is loaded by the game; v2.78 is untouched.

## Design rules from the user (settled, don't change without asking)
1. **The mountains are DEEP and snowy, like the old map's northern ranges: about 20% of the land.** The user
   first asked for a shallower band, then reversed that ("more like the map from before … 20% snowy mountains,
   20% rainforest … they need to feel very deep"). This rule is the current one. The ranges come in layered
   E–W rows (`TGT.rows`) from v ≈ −60 to the fjord coast (the user asked twice for them deeper and snowier), reached through taiga foothills. **The rainforest is
   just as deep in the south, ~20%** (from v ≈ 1050).
2. **The main river doesn't cut through the mountains.** It rises at their southern foot (the rain off their
   south face) and runs south past Hollowmere and Tamarind Landing to the sea.
3. **Canoe journey:** a canoe (a new feature; nothing in the game has one yet) takes you up the main river
   **most of the way north, but not all the way: it ends at the beginning of the mountains** (the user's
   words). After that there is **still quite a long walk** through the ranges to the hut on the Three Fingers.
4. **The main river is basically flat** along the canoe stretch: almost no gradient and no waterfalls, so
   you can paddle upstream. **Towards the north it can climb** like a real river does near its source.
5. **The river can pass through hilly terrain, but in canyons/gorges**: the hills rise either side and the
   water stays low and flat. It doesn't go round every hill, and its bed never climbs over one.
6. **No bare-rock 'mountain' biome.** The user doesn't want it. Around and below the snow there is **snowy
   forest** (snow-laden conifers): a NEW biome `snowforest` that the game doesn't have yet. The port needs to
   add it to BIOMES in world.js with its ground colour, trees (conifers with snow on them), forage and
   wildlife, and drop `mountain` from the generator (steep ground elsewhere keeps its local biome).
7. **No lakes on the main river (or any big river).** The user rejected a long lake along the river between
   Hollowmere and Tamarind. Lakes go **elsewhere**: between the rivers, on benches and in the hills, each with
   only a small outflow stream.
8. **The Three Fingers must have aura.** It's three sheer spires on one pedestal, standing alone (huge
   prominence), with **a rough flat of roughly 8–10 m at the very top** of the highest spire for the hut: not
   a perfect square, ±0.4 m roughness.
9. **No savanna biome** (the user: nobody really camps or hunts there). Use plains, steppe or wetland instead.

### How the current prototype does rules 3–5 (step 4a, `CANOE`)
The trunk is traced upstream from Hollowmere (largest donor) to `CANOE.endV` (−55, the mountain front). Its bed is
carved to a 2.2 m/km grade. Within 2.2 cells the channel is cut to the bed; out to 3.2 cells the walls rise
70 m, so where the foothills stand higher the river runs in a gorge. Result: **~7.5 km of paddleable river,
bed 16 → 29 m, ending at the landing (278, −52)** (the yellow square on both previews), right where the ranges
begin. From there it is ~8 km in a straight line and ~1200 m of climb to the hut on the summit (835, −789).

Above the landing the river climbs a **gorge of falls** (`FALLS`): pools of 5 cells at 15 m/km, then a fall of
11–28 m. Currently ten falls of 12–27 m over ~3.5 km bring it up to the natural bed, so there is no single
cliff. The path and beds are worked out first and carved afterwards (carving in one pass cut down the next
step). In the port these become entries in the game's `falls` / `cascades`.
Still to improve: the gorge walls are a fixed shape; vary them with noise.

### Implementing rules 4–5 in the port
- After the rescale, trace the trunk (follow the largest-area donor upstream from the mouth). Set the bed of
  each cell to a **monotone, gentle profile**: about 0 at the mouth, ~1–3 m/km up to the canoe limit, then
  the natural eroded profile. Clamp `W = min(W, profile)` for the channel.
- **Canyons:** wherever the original terrain beside the channel stands well above the profile, carve a
  channel a few cells wide down to the profile. Blend the banks with a steep falloff (walls), not a wide
  smooth valley, so hills show up as gorges.
- **End the canoe stretch at a set place:** put a rapids/waterfall at the canoe limit, so the boat clearly
  can't go further, with a landing and the start of the walk there. Waterfalls go above that point and on
  tributaries, never on the canoe stretch.
- Rule 2: keep the corridor fading in at its head (`target()`, `head` smoothstep).

## What exists

`tools/landform-proto.cjs` is a standalone node prototype of the new terrain generator.
`tools/landform-preview.png` (terrain), `tools/landform-preview-biomes.png` (biomes), `-fingers.png` (summit close-up) and `-grid.png` (biomes at 2× with a 1 km grid, bold every 5 km) are its output (400 × 400, one pixel = 75 m; Hollowmere and Tamarind Landing are
the white squares).

```
node tools/landform-proto.cjs [out.png] [seed]     # default out: tools/landform-preview.png, seed 824691
```

It takes about **17 s** on the cloud box (400², 150 erosion steps). It prints land share, the highest point and
the heights at Hollowmere and Tamarind.

### Pipeline (all in the one file, in order)
1. **Noise:** `random()` and `noiseField()` are copied verbatim from `js/world.js`, so it uses the game's noise.
2. **Continent mask** `coast(u,v)` (> 0 = land): a rounded rectangle whose edge is pushed by domain-warped fbm
   (bays, peninsulas), plus a very low-frequency lobe term so the east and west coasts aren't straight. North of
   `fjordFrom` a ridged-noise term stretched N–S cuts fjords. Offshore fbm bumps make islands. A Gaussian
   bump keeps solid ground under the Three Fingers massif, because fjords had eaten it.
3. **Target heights** `target(u,v,c)`, in **world metres**, in the `TGT` table:
   lowland 70 m → rolling hills (v 450→100, 220 m) → taiga foothills (v 220→−60, 360 m) → front ranges
   (v −60→−120, 460 m) → deep ranges (v −120→−650, 820 m), modulated into layered E–W rows (spacing 170,
   ±12%, noise-warped). This is a **deep band, ~20% of the land**; the Three Fingers massif is a Gaussian at
   (790, −690), r 120, 1180 m (it comes out at ~1250 m); jungle hills in the south (v 1050→1300, +260 m); W–E variety ×0.85–1.15; a
   **river corridor** polyline (mountain foot at (540, −50) → Hollowmere → Tamarind → SW coast) that cuts
   uplift by 75% so the trunk river is captured along it. It fades in at its head, so **the river rises in
   the mountains and does not cut through them** (the user's call: no river through the ranges); a ramp up from the shore over 220 units.
4. **Braun–Willett stream power** (`EROS`), 150 steps. Each step: a priority flood seeded from coastal land
   cells (its pop order is the processing order); receiver = steepest descent on the filled surface; drainage
   area accumulated in reverse order; implicit erosion `h = (h + U·dt + F·h_r)/(1+F)`, `F = K·dt·(A·D)^m / dist`;
   then one explicit diffusion pass. Uplift = normalised target × noise (0.75–1.25).
5. **Rescale:** `W = T · (1 − rel·(1 − h/localMax))`. `localMax` is a max filter (radius 12 cells) then a box
   blur (5). `rel` keeps all the relief in the ranges and half of it in the plains (via `T` from 90 to 420 m),
   so the lowlands roll instead of being cut into gullies.
6. **Preview:** a north-west hillshade over a height ramp, with rivers wherever the drainage is over 2 km²,
   written by a small zlib PNG encoder (no dependencies).

### Parameters that worked
```
COAST  {cx:500, cy:470, hw:1220, hh:1330, round:600, warp:260, amp:260, lobe:320, fjordFrom:-600, fjordAmp:520}
       fjord term: ridged(u/70, v/300) − .5, ×3.2
EROS   {steps:150, K:.05, m:.45, dt:2, upl:1, diff:.01}
SCALE  {R:12, blur:5, relLow:.5, relHigh:.6, relFrom:90, relTo:420}
```
The key lesson: with K ≈ 0.005 the landscape never reaches equilibrium and just copies the uplift (smooth,
no valleys). K 0.05 with dt 2 gives proper dendritic valleys and sharp ridges within 150 steps. Diffusion
above ~0.02 per step rounds everything off.

Result (deterministic per seed): land is 62% of the canvas. The highest point is ~1150 m on the massif, and Hollowmere and Tamarind sit
at about 10 m on the trunk river. The ranges grow clearly from foothills to the northern peaks.

### What still looks wrong / to do
- **The trunk river passes just west of Hollowmere**, not through it. Add a corridor vertex closer to (500, 500),
  or narrow the corridor near the village, or snap Hollowmere to the river afterwards.
- The corridor is fairly straight through the foothills; give the polyline more meander.
- Fjords: their depth now varies along the coast (a low-frequency factor 0.25–1.6), giving a few long ones and
  many short. Still somewhat comb-like; could use more irregular spacing.
- The jungle hills now rise inland (×smooth(60, 320, coast distance)), not as a wall along the shore.
- **The front ranges don't step up clearly** from the foothills; the two smoothsteps blur together. Use a
  sharper front (a narrower `front` interval, or a step in uplift).
- **No waterfalls yet** (and none on the canoe stretch of the main river; see the design rules). Plan: after the rescale, walk each river from source to mouth and, where the bed
  drops over a lip or a ridge band, flatten the reach above and concentrate the drop into one step. The
  existing `cascades` code in `js/world.js` (around line 480) shows how the game stores falls.
- Biome shares now: snow + snowy forest + tundra **29%** (snow alone 16%), rainforest group **18%**, temperate middle **48%**.
- **Lakes** (step 4b). Erosion's priority flood fills every pit, so eroded terrain has no lakes. Step 4b
  presses basins (each with a low moraine rim) into the finished heights. Then it floods from the sea, and
  wherever the spill level is above the ground is lake. Following rule 6:
  - Kettles are rejected if they are within `corridorGap` (160) units of the main-river corridor, or if any
    stream within 1.4 r drains more than `maxRiverKm2` (4 km²). They also may not overlap each other.
  - Water pooling on a river over `riverKm2` (3 km²) with no basin is a pit left by the rescale: it is
    **filled flat into the bed** (the flat floor rule 4 wants), never a lake. The same goes for specks under 18
    cells.
  - **Placement (the user rejected clumped lakes):** a natural mix of **one large lake**, a few medium ones and
    many small ones, scattered over the whole land.
    - The large lake (r 100 units ≈ 1 km; the user asked for it a bit smaller) is put on the flattest spot (lowest relief) in a search box away
      from the main river. It lands in the western hills.
    - Kettles and tarns come from a jittered grid (170 units, 60% of squares filled, at most one per square),
      so they spread evenly instead of clumping where the rules happen to pass.
    - Radius = 18 + 55·x^2.2, so most are small. Depth = 12 + 0.55·r m.
    - Frostgate's lake at the foot of the Three Fingers is the only hand-placed one; the Hollowmere mere was
      removed because it sat on the river.
  - Water that pools mostly outside a pressed basin (less than 30% basin cells) is filled flat, not a lake.
    This stops long fake lakes forming in the troughs between range rows.
  - Result: 40 basins, ~8 km² of water.
  Still to improve:
  - Rims are broken up by noise (factor 0.8–2) so they don't show as rings.
  - Frostgate's lake is small.
  - In the port, pass these basins to the game's own lake pipeline (`level`, `waterEdge` in generate()).

## Polish pass 2 (all the review points, done in the prototype)
1. **Three Fingers** (`TF`, step 4·): three spires 1380 / 1290 / 1235 m (radii 38 / 33 / 34 units, ragged
   outlines) in a row on a ribbed pedestal (r 240, 800 m), joined by knife-edge ridges at ~960 m. Everything
   within 520 units is pressed to 72–100% of its height, so the massif stands alone. A cirque under the south
   face holds a tarn, the natural last camp. The summit flat is `TF.summit` (r 0.45 units ≈ 4.5 m, ±0.4 m):
   in the port, stamp it at full atlas resolution and make sure the detail noise doesn't break it. Highest
   point ≈ 1390 m. See `tools/landform-preview-fingers.png` (a 4× close-up, height-coloured, 50 m contours).
   The massif was moved to (790, −630), so fjords reach almost to its foot.
2. **Wandering edges:** the band latitude is pushed warmer along southern river valleys (rainforest creeps up
   the rivers). The snowy-forest edge has its own noise and reaches down valleys. The mountain front itself
   wanders (`FRONT_WARP` 330, damped near the main river's exit so the canoe route keeps its line).
3. **Waterfalls on other rivers** (step 4c): wherever a river over 1.5 km² drops more than 16 m over two
   cells, the biggest within 7 cells is kept. Currently ~43 falls, most in the north (pale cyan dots on the
   terrain preview). The canoe stretch is excluded. Port them into the game's falls/cascades.
4. **Lakes are glacial:** the kettle grid keeps 90% of squares in the mountains, 80% in the foothills, 40% in
   the middle and 20% in the south, and basins are 1.8× deeper north of v 250 so they hold water on steep
   ground. Frostgate's lake now sits beside the canoe landing; the tarn is in the Fingers' cirque.
5. **Delta:** the main river is followed from Hollowmere to the sea; within 190 units of the mouth the land
   is pressed flat and low, with mangroves along the shore and **rainforest inland** (only rare swamp
   patches). The user disliked the pale wetland wedge it first made between the two rainforest lobes.
6. **Places to re-site in the port:** Frostgate → the canoe landing (beside its lake). Check that Emberwood is
   in autumn woods, Cragfold in highlands, Millbrook on a river in the western plains, and Gullhaven on the
   east coast. The lookout finds the highest crown by itself; check it lands on the west spire's flat.
7. **Start-valley INSET:** the new terrain on the inset box edge is 16–82 m (median ~32 m). Compare with the
   old valley's rim heights (legacyGenerate) and either lift or lower the surroundings, or widen `INSET_M`,
   so there is no step.
8. **Detail:** the prototype is 75 m per cell and the atlas is 13 m. Bake the heights offline (16-bit), upsample,
   and add detail noise in generate().
9. **Savanna dropped** (rule 9): band 5 gives plains instead, band 6 gives plains/wetland.
10. **Fjords:** fewer, longer, wobbling inlets (`ridged(u/115 + warp, v/460)`), and land patches under 40 cells
    are removed, so there are no slivers.
11. **Abrupt mountain front:** foothills reach only 270 m, then the front range jumps to ~540 m.
12. **Missing biomes placed:**
    - Tepuis: three flat-topped mesas in the deep jungle (430 / 385 / 350 m, sheer walls; `TEPUIS`).
    - Páramo: on the highest jungle hilltops, with cloud forest below.
    - ~~High desert and salt flat~~ **dropped**. The user didn't like them: the round patch in the south-west
      lobe read like a volcano/crater. The code stays behind `DRY.on = false`. The lobe is rainforest again.
      Don't bring desert or salt flat back without asking.

## Polish pass 3 (outline, lakes, edges)
1. **Coast outline** (`COAST.shape`, `COAST.mid`, `COAST.guard`): the land was a rounded square with long, nearly
   straight west and east coasts. Now low-order bulges and bays go round the outline (orders 2–7, random
   phases from seed + `COAST.salt`, damped in the fjorded north). Mid-sized headlands and bays (`mid`, ~3 km)
   act only near the shore, and a guard keeps land 150 units off the canvas edge. Salt `'d'` was picked from six
   tries: big north for the ranges, big south for the jungle, a deep east bay. To compare other outlines, run
   with `LF_SALT=x`. Land is 58% of the canvas.
2. **Lakes** (`LSHAPE`): no longer round dots. Each basin is stretched along its valley (the drainage direction a few
   cells downstream from its centre): ×1.7–3.2 in the north like finger lakes, ×1.1–1.7 in the south. Same area, two
   octaves of shore noise. The kettles are gathered into **lake districts** by low-frequency noise instead of one
   per grid square. The hand-placed lakes (Fingers tarn, Frostgate's lake) keep their designed shape.
   The big lake must now sit on a stream under 12 km² (was 30).
3. **Rule 7 bug fixed:** in pass 2, Frostgate's lake touched the canoe river and had an 18 km² stream through
   it. The stats line now checks rule 7 on every run (`biggest stream through a lake`, `nearest lake to the canoe
   river`). Now 8.4 km² and > 220 m.
4. **Rainforest edge** (`WARM_WARP` 400): a slow, large wobble on the southern bands only, so the jungle's
   northern edge no longer runs straight across. BANDS2 is now `[-90,150,360,740,930,1030]`. Rainforest
   group 22%, cold north 25%.
5. **Snow's southern limit** wanders (`SNOW.southWarp` 160). It was a ruler-straight line at v −70.
6. **Biome specks cleaned** (`PATCH_MIN` 6 cells ≈ 0.3 km²): small patches take the biome most common round
   their edge (two passes; water, beach, snow, tepui and mangrove are left alone). **Port:** do the same on the
   atlas after the `bio[k]=` block, scaled to 13 m cells (≈ 1800 cells).
7. **Tepuis** (`tepuiD`, `TEPSHAPE`): no longer round discs (they read as craters). They're stretched ×1.7,
   lobed and ragged. Each one is placed automatically on the nearest jungle spot well inland, away from the
   main river. The new coast had put two of the three in the sea. Now (880, 1550), (1160, 1390), (560, 1550).
8. **Falls above the landing** under `FALLS.min` 6 m count as rapids, not falls (there was a 2 m "fall").

## Biomes (step 6, `tools/landform-preview-biomes.png`)
This is a port of the game's biome rules (the `bio[k]=` block in generate(), js/world.js) to the new map, with
the same biome keys and map colours.
- **Latitude bands re-laid for the new canvas** (`BANDS2`, map v, north → south): 1 cold north (mountain,
  snow, tundra, taiga) < −90 < 2 boreal (conifer, taiga, birch, wetland) < 150 < 3 highland hills (highland,
  moor) < 360 < 4 temperate core (plains, meadow, broadleaf) < 740 < 5 warm temperate (autumn woods,
  savanna, steppe) < 930 < 6 wet margin (swamp, wetland) < 1040 < 7 rainforest (rainforest, cloud forest,
  deep jungle, mangroves).
- The band edges are warped by noise (`BAND_WARP` 420 × fbm), so the boundaries wander and interleave
  instead of making stripes. The user wants it natural.
- The height thresholds are the game's **atlas** heights: the script converts W first (see "Atlas heights"
  below). Slope is multiplied by `SLOPE_K` 1.6 because the 75 m grid reads gentler than the game's 13 m grid.
- Shares of the land (latest run: snow + snowy forest + tundra 25%, rainforest group 20%, temperate 51%). Earlier: snow + snowy forest + tundra **29%** (snow 16%, snowy forest 10%, no bare rock), rainforest group **18%**, temperate middle
  **48%** (rule 1: deep and snowy north, ~20% rainforest).
- **Snow (the user insisted the mountains be snow-capped):** the snow line is in **world metres**, not the
  game's per-band atlas values. It is 340 m on the front ranges, falling to 240 m deep in the north
  (`SNOW`), and there is no snow south of v −70. For this to work the mountain valley floors had to be raised:
  the rescale keeps only 60% of the eroded relief in the ranges (`SCALE.relHigh`). Before, the valleys were
  cut almost to sea level and the deep-range median was ~140 m, so nothing but the Three Fingers reached the
  snow. Every range now has white tops with snowy forest below (rule 6). Keep this in the port; check that the game's own
  snow rendering (`snowLine` in generate()) is replaced to match.
- **Not ported yet:** the south-west specials (cordillera, páramo, high desert, salt flat, tepuis), because the
  new map has no cordillera. Decide with the user where those go. `ridge` is replaced by slope alone.

## Ported (v2.79)
Done as planned, with these choices (see the README's v2.79 entry for the player-facing list):
- **Bake, not run:** `LF_BAKE=js/landdata.js node tools/landform-proto.cjs` writes the heights (world m ×20), the
  coast's signed distance (units ×8) and biome ids at 75 m, plus landmarks (`LANDFORM.fingers`, `.tepuis`,
  `.landing`, `.canoe`, `.mouth`, `.bands`, `.snow`). **Re-bake after any change to the prototype.**
- **world.js `landform()`** unpacks it once; `generate()` uses Catmull-Rom heights + finer relief (gentle low,
  ridged high), `atlasHeight()` (inverse squash), the start-valley inset as before (`INSET_M` 55 on this map),
  the baked biome through a small jitter, beaches re-drawn at 13 m. Water and beach cells in the bake take the
  nearest land biome (the game finds its own water). `atlas.frost` (snow + snowy forest) whitens trees and ground
  through scene.js `snow()`. `BANDS` comes from the bake. Lakes: a basin holds a lake only where the bake has one
  (or high tarns), so no ponds on the main river.
- **The start valley's fells** (prototype step 2·): the land round the INSET is lifted towards the old valley's
  rim heights (read from the game's own `legacyGenerate`), and the canoe route is guided round their west side
  (`CANOE.guide`, wider start search). The canoe now runs 10.6 km to the landing at (−128, −53).
- **Three Fingers:** `crown` is the bake's west spire (+14 m for the perch); the two lesser fingers' heights are
  relative to it. Summit path re-planned with tools/summit-route.js (`ROUTE_BOX`, `ROUTE_GR`, `ROUTE_GM`,
  `ROUTE_HPTOP` are now settable) and summit-bake.js (a final .9 grade hold); Frostgate stays at the foot of the
  path, on the tarn's shore (not at the canoe landing: the canoe isn't in the game yet).
- **Tepui ramp:** `tepuiRamp()` builds a broad buttress (flanks ~1.2) on the bake's first (great) tepui; story.js
  and Yawari Camp follow it.
- Not done: the canoe itself; the cordillera/páramo specials are only where the bake puts páramo and cloud forest.

## Porting into the game (the original plan)

**New file `js/landform.js`:** the pipeline above as a function, e.g.
`landform({seed, N, off, span}) → {W, land, area, rcv}`. Keep `random`/`noiseField` from world.js and don't
copy them again.

**Grid size and speed.** `MAP_N = round(MAP_SPAN·.768)+1` in `js/scene.js` keeps the 13 m cell. For a 3000
span that is a 2305² grid (5.3 M cells), and stream power at that size won't run at page load. Options, best
first:
1. Bake offline: run the generator in node and store the heights as a 16-bit PNG/binary in `img/`. The game
   loads it and adds fine detail noise. Deterministic and instant.
2. Erode at ~400–600² (as here), upsample bilinearly to MAP_N and add detail noise in generate(). This costs
   about 20–40 s in the browser, which is too slow without a worker.

**js/scene.js:** `MAP_OFF=-500, MAP_SPAN=2000` → `MAP_OFF=-1000, MAP_SPAN=3000` puts Hollowmere (500, 500) at
the canvas centre, which is what the prototype assumes. `MAPX0/MAPZ0/MAPW` follow from those. The world ↔ map
relation doesn't change: x = 10u − 4840, z = 10v − 3080.

**js/world.js generate():** today it builds `h` from `bed()/bedN()`, the `ROWS` ranges, `CORD`, the tepuis etc.,
inside the `coast` loop (from about line 120). Replace that height construction with the landform heights.
Keep the rest of the pipeline (shore, wet, flora, biomes, lakes, rivers) running on the new `h`, and retire
`ROWS`, `ROW_GAPS`, `CORD`, `BANDS` as the new map replaces them.

**Atlas heights vs world heights.** The prototype outputs **world metres**. The atlas `h` is not world height:
scene.js does `world = h − .56·max(0, h − 210)` (and world.js uses the same squash `sq` for cascades). So before
writing into the atlas, invert it:
```
h = w <= 210 ? w : 210 + (w − 210)/0.44
```
For example, the Three Fingers at 1120 m world becomes atlas h ≈ 2278. Check any thresholds in world.js
(biome bands, snow, treeline) that were tuned on atlas values.

**Keep the start valley.** `INSET=[375.2,592.8,199.2,416.8]` (map units) with `INSET_M=30` and
`insetWeight()` blend the hand-built start valley (the old generator, `legacyGenerate`) into the atlas. Keep
that: compute landform heights everywhere, then `h = mix(h_new, oldAt(x,y), insetWeight(x,y))` exactly as
now. Also keep the inset out of the uplift noise, and add an extra corridor/low uplift where the valley's
stream leaves through the south edge (`opts.outlet` in scene.js), so the eroded drainage meets it.

**Places.** Hollowmere is at (500, 500) and Tamarind Landing at (250, 838) (from `PLACE_DEFS` near:
world/10 + (484, 308)). The lookout is placed on the highest crown (places.js, around line 81), so it will
move to the new massif by itself. Frostgate goes to the lake shore below it. Check that the trail
(`PATHS.lookout`) still finds a way up.

Don't forget the user's rules: bump the version and run expedition-check after the port.

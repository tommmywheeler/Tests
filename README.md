# Tests — low-poly snow biome

## Frostpeak tests (v0.22, `index.html`)

Movement: WASD to fly at 120 m/s (double-tap W or hold Q for ×4), arrow keys turn the camera, and scroll steps the speed
(30–1200 m/s, shown on screen; small trackpad touches are ignored). Long frames are split into small steps, so movement never
goes into slow motion.

Press **T** (or **/**) for commands:

| Command | |
| --- | --- |
| `/test 3` | two mountains (Frostpeak + Jagged Stone Summit) with snow placed purely by a formula, with live tuning sliders (see below) |
| `/test path` | a natural trail found automatically: it follows the snow ledges and wraps round the mountain to the summit (~660 m) |
| `/test world` | the plain mountain with no path, plus the **world editor** |
| `E` or `/edit` | open/close the editor |
| `/walk`, `/top`, `/view` | walk the trail from its start · summit · overview |

`/test path` and `/test world` use version 5 (30k Frostpeak, flat colours + stylised shading).

### /test 3 · snow by formula

A second Frostpeak mountain and the Jagged Stone Summit (`assets/jagged/`), both geometry only, are coloured purely by a rule
in `src/snow.js`. The sliders drive both.

Processing keeps the **full 3D shape**:
- `tools/repair_obj.py` flips back-to-front triangles and closes the few real gaps.
- `tools/clean_mountain.py` tidies the mesh in 3D to 7k or 4k triangles.

The top-down single-sheet rebuild (`tools/solidify_obj.py`) is *not* used here: it turns sheer walls and overhangs into needle
artefacts, which made the Jagged Stone Summit look glitched. With `?holes`, both mountains show essentially no pink. Per triangle:

```
f = n.y                      flatness (1 flat, 0 vertical)
h = height / mountain height (0 foot, 1 summit)
s = how far the face turns away from the sun (shaded faces keep snow)
r = smooth 3D noise (-1..1)  so snow edges aren't contour lines

t = slope - altitude*h - shade*s + noise*r     (+ a lift below the snow line)

snow         if f > t
dusted rock  if f > t - dust
rock         otherwise
```

**Facets (`facet`, default 20°)**: neighbouring triangles that face within 20° of their group's average direction are grouped
into one facet, and snow/rock is decided for the whole facet from its average slope and height. Noisy little triangles no longer
flip back and forth, so snowfields and rock bands come out clean, like a hand-painted low-poly mountain. Set it to 0 for per-triangle.

**Tidied mesh** (`tools/clean_mountain.py`): the Meshy mesh has lots of small noisy triangles on the lower slopes. Quadric
edge-collapse simplification (in full 3D) merges them into larger flat facets and keeps ridges and cliffs. The panel's "mesh" menu switches
between the tidied 7k (default), the tidied 4k and the original 18.6k (`?mesh=clean|4k|full`).

Clean-up:
1. Majority passes (`smooth`): a lone triangle takes its neighbours' class.
2. Patch clean-up (`minRock`): every connected patch of rock is measured. A patch smaller than `minRock` m² whose border is
   (almost) all snow becomes snow. This removes the small rock specks inside snowfields and leaves big rock bands and cliffs untouched.

Defaults (hand-tuned): slope 0.95, altitude 0.5, shade 0, noise 0, dust 0, snowline 0, smooth 3, minRock 120 m², facet 20°, tidied 7k mesh.

### Trails and the world editor

**World editor** (`src/editor.js`):
- Left-drag on the mountain to draw a path. An orange guide follows the cursor. When you let go, the stroke
  is smoothed, the ground under it is levelled (small cut/fill only) and the textured trail is draped on
  (about 0.3 s).
- Erase tool (click a path), a path width slider (1.4–4.5 m) and a "level the ground" toggle.
- Undo/redo (Ctrl+Z / Ctrl+Y), Clear, Export/Import JSON. Paths auto-save in your browser.
- Right-drag to look, and WASD/Space/Shift to move while editing.

**How the automatic trail is found** (`planPath` in `src/path.js`): A* over a height map of the mountain.
Flat snow ledges are cheap, walking along rock faces is expensive and grades over 30% are ruled out, so the
cheapest route uses the natural ledges and wraps round the peak instead of zig-zagging up one face.

**Path look** (`buildPathMesh`, `buildPebbles`), matched against the hiker references:
- **Smooth route**: the centre-line is relaxed and resampled every 0.8 m along a Catmull-Rom spline, so bends flow and there are no kinks.
- **Sits in the hillside**: it tilts with the slope, and its height is a smooth upper envelope of the ground (never sinks into it, never rides high).
- **Crisp low-poly look at higher detail**: 7 dirt strips plus a snow bank and skirt on each side, with a row every 0.8 m.
  Each facet is one flat colour from 3 close dirt tones laid out by a soft noise field, with a lighter middle.
- **Snow banks**: a raised snow lip on both edges, then a skirt that tucks into the mountain's snow.
- **Drifts**: every so often the banks close in smoothly, the path tapers under the snow and then comes back.
- **Stones**: dark earth clods on the trail and pale stones along the edges.

**Mountain surface** (`tools/solidify_obj.py`): the Meshy shell was stitched inconsistently (gaps, cracks, back-to-front
triangles), so its top surface is rebuilt as **one watertight sheet**. Every vertex of the model is connected by a 2D Delaunay
triangulation, keeping its height and UV. No new points are added, so the shape and low-poly look are unchanged, but gaps are
impossible. `assets/frostpeak2/frostpeak2.obj` and `assets/frostpeak3/frostpeak3.obj` are rebuilt files (18.6k triangles each).
Hole check: open `index.html?holes` to paint the inside of the mountain bright pink. The original model shows ~10k pink pixels;
the rebuilt one shows none from 8 angles.

**Ground check**: flying and walking use instant height-map lookups (mountain + cabin), not a ray cast every frame.

**No flicker**: a logarithmic depth buffer and tighter camera range, duplicate cabin faces removed, and the glass and glazing bars
pushed cleanly in front of the wall.

**Summit** (`flattenSummit`): the peak is simply sliced off, leaving a flat cap about 16 m across. It keeps the
original low-poly triangles (no extra geometry).

**Cabin** (`src/cabin.js`, `assets/cabin/`): the Copperwood Cabin on the summit (turned 180° from facing the trail).
- Each triangle is one flat colour. The texture under it is averaged, clustered into a 6-colour palette and toned down to muted browns.
- Roof faces that see the sky get snow.
- The two front window frames were filled with wall, so glowing glass panes with glazing bars were added inside them.

The earlier procedural terrain is still at `terrain.html`.

---

# Procedural terrain (terrain v0.2, `terrain.html`)

First terrain test for the snow-mountain biome: a **300 × 300 m playable chunk** with the
big mountain in the middle (the single highest point, with a flat pad on top for the lookout
house), surrounded by a ring of ranges for the skyline. Ground / elevation / mountain shells
only: no snow, textures or trees yet.

## Run it

Browsers block `fetch` from `file://`, so serve the folder:

```
python3 -m http.server 8000
# open http://localhost:8000
```

(Also works on GitHub Pages as-is; three.js is vendored in `vendor/three`.)

## Controls (Minecraft-creative style flying)

| Key | Action |
| --- | --- |
| Mouse | look (click to capture the mouse) |
| W A S D | fly horizontally where you're facing |
| Space / Shift | up / down |
| Double-tap W, or hold Q | sprint (×3, FOV kick) |
| Scroll | change base fly speed (4–400 m/s, default 30) |
| F | toggle walk mode (gravity, Space to jump) |
| 1–6 | viewpoints: trailhead, valley, overview, summit, west flank, far view |
| R | back to spawn |
| `[` `]` / `-` `=` | rotate the sun / raise–lower the sun |
| G · B · H | wireframe · chunk bounds · HUD |

Ctrl isn't used for sprint because Ctrl+W closes the browser tab.

## How the terrain is made

`tools/build_terrain.py` (Python + numpy/scipy/opencv/matplotlib, needs `gcc`), modelled on the
concept art: a tiered hill of cliff bands in the middle, a river valley in front, shelves either
side, rolling hills, and ranges on the horizon.

- **Central massif** (summit at (-10, -55), **124 m**, a 7 m flat pad for the lookout house): built
  from ridge *spines* (`SPINES`) rather than a cone, so it's asymmetric. The summit sits at the
  west end of a long shoulder that steps down to the east, with spurs. The Amethyst Ridge shell
  adds surface detail.
- **Cliff tiers**: terracing makes level shelves joined by steep cliff bands. There's a tall bottom band,
  then about 17–25 m tiers. Where each cliff falls is driven by *faceted* noise (piecewise-flat
  on a jittered Delaunay mesh), so tier edges are angular and uneven rather than contour rings.
- **River** (`RIVER`) leaves the foot of the front cliff and winds south-west. A side stream (`STREAM`)
  comes off the east shelf. Beds are carved; water comes later.
- **Spawn** is on the south ridge looking north across the valley at the mountain.
- **Horizon**: rolling hills, then jagged ranges (ridged noise plus sharpened Meshy peaks).
- **Height rule**: every point in the world stays below the summit. The highest other point is
  about 105 m. `HORIZON_SCALE=2.6 python3 tools/build_terrain.py` builds a variant where the
  unreachable horizon ranges rise above it.
- The surface is triangulated adaptively (greedy error-driven insertion + Delaunay), for about
  60k triangles in total, about 23k of them in the chunk.

The viewer (`src/`) draws every facet with one flat colour and normal. Cliffs are purple-brown
and level shelves are a lighter lavender-grey (where snow will go). The sun comes from the
east-south-east (lighting the scene from the right like the concept), with a cool fill and
lavender haze.

To change the layout, edit `SUMMIT`, `SUMMIT_H`, `SPINES`, `RIVER`, `STREAM` and the shelf blobs in
`foothills()`, then run `python3 tools/build_terrain.py` (takes about 15 s).

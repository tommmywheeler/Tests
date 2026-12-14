# Tests — low-poly snow biome

## Frostpeak trails + world editor (v0.8, `index.html`)

Movement: WASD to fly at 120 m/s (double-tap W or hold Q for ×4), arrow keys turn the camera, and scroll sets the speed (4–1500 m/s).

Both worlds use version 5 (30k Frostpeak, flat colours + stylised shading). Press **T** (or **/**) for commands:

| Command | |
| --- | --- |
| `/test path` | a natural trail found automatically: it follows the snow ledges and wraps round the mountain to the summit (~660 m) |
| `/test world` | the plain mountain with no path, plus the **world editor** |
| `E` or `/edit` | open/close the editor |
| `/walk`, `/top`, `/view` | walk the trail from its start · summit · overview |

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

**Path look** (`buildPathMesh`, `buildPebbles`): flat-coloured low-poly facets on a 6-step ramp from trodden dirt in the middle
to snow at the edges.
- The edges break up into a lighter, slushy fringe that blends into the snow, and clumps of snow creep in.
- Every 30–60 m a stretch is drifted over with snow, with dirt only peeking through, then the trail reappears.
- Each edge wanders on its own (the trail narrows and widens), and the vertices are staggered so the facets never form a grid.
- Small warm-grey stones are scattered along the edges.

**Mountain repair** (`tools/repair_obj.py`): the Meshy mesh had 181 back-to-front triangles (culled, so they showed as holes)
and 27 open cracks. The script flips the triangles to agree with the vertex normals and closes each hole loop.
`assets/frostpeak2/frostpeak2.obj` is the repaired file. At load, any downward-facing triangle above the base is flipped, and the
mountain is drawn double-sided, so no back-to-front face can show as a hole.

**Ground check**: flying and walking use instant height-map lookups (mountain + cabin), not a ray cast against 30k triangles every frame.

**Summit** (`flattenSummit`): the peak is simply sliced off, leaving a flat cap about 16 m across. It keeps the
original low-poly triangles (no extra geometry).

**Cabin** (`src/cabin.js`, `assets/cabin/`): the Copperwood Cabin on the pad, with its door facing where the trail arrives.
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

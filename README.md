# Tests — low-poly snow biome (terrain v0.1)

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

`tools/build_terrain.py` (Python + numpy/scipy/opencv/matplotlib, needs `gcc`):

1. Each Meshy OBJ in `tools/models/` is rasterised by `tools/rast.c` into a top-down height
   "stamp". The vertical skirt at the base of each shell is faded into a sloped foot and
   the smaller peaks are sharpened so they read as mountains, not domes.
2. Stamps are placed, rotated and scaled and blended (smooth max) with gentle noise:
   - **Amethyst Ridge** is the central massif, summit at (0, -12), **150 m**, with a 7 m flat pad on top.
   - The other Meshy peaks form the chunk walls, outcrops (Solitary Stone) and the backdrop ranges.
   - Every other point is capped at least 18 m below the summit (the highest non-massif point is about 111 m).
   - A trail bench runs from the south edge to the foot of the massif.
3. The heightfield is triangulated adaptively (greedy error-driven insertion + Delaunay):
   big facets on calm ground and tighter ones on crests. That gives about 19.7k triangles
   in total, about 5.9k of them inside the chunk.
4. The script outputs `assets/terrain.bin` (mesh), `assets/height_near.bin` and `height_far.bin`
   (collision grids) and `assets/terrain.json` (metadata).

The viewer (`src/`) draws every facet with one flat colour and normal, coloured by slope
and height (neutral rock/earth). Lighting is a warm low sun with shadows, plus a cool sky
fill and lavender fog to match the concept art.

To change the layout, edit `SUMMIT`, `MAIN`, `INNER`, `OUTCROPS`, `RANGES` and `TRAIL` at the top
of `tools/build_terrain.py`, then run `python3 tools/build_terrain.py` (takes about 10 s).

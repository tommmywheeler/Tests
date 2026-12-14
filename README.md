# Tests — low-poly snow biome

## Frostpeak zig-zag trail (v0.6, `index.html`)

Version 5 only: the 30k Frostpeak with flat colours and stylised shading, plus a switchback trail
built by `src/path.js`. Press **T** (or **/**) for commands: `/walk` (walk the trail from the
bottom), `/view`, `/top` (summit pad) and `/path on|off`.

How the trail is made:
1. **Plan**: start at the foot of the face that looks toward the player and walk across the slope.
   The trail follows the ground where it can (6–34% grade, steeper only near the top), turns at
   half-circle hairpins, and the zig-zag narrows toward the summit. It's smoothed and resampled
   into ~2.6 m low-poly segments.
2. **Carve**: the mountain's own vertices are edited. A level bench is cut under the trail (small
   dips are filled), a cut bank is sliced into the slope above it, and a flat pad is made on the
   summit for the house.
3. **Build**: a low-poly ribbon is laid on the bench. It has a dirt surface (lighter centre strips),
   packed-snow shoulders and short rock walls where it crosses steep ground. It uses the same
   stylised material, so it gets the same light and shadows.

Settings are at the top of `planPath()` and `carvePath()`: grade, corridor width, hairpin
radius, trail width and bank steepness.

(Tests 1–7 from v0.5 are in git history.)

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

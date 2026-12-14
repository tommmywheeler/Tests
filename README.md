# Tests — low-poly snow biome

## Frostpeak mountain tests (v0.5, `index.html`)

Two Meshy mountains, each shown in a row of variants. Press **T** (or **/**) and type a command:

| Command | What you see |
| --- | --- |
| `/test 1` | Frostpeak 10k with its original Meshy texture |
| `/test 2` | Frostpeak 10k, every triangle a solid flat colour, stone or snow, chosen from the texture under that triangle |
| `/test 3` | Frostpeak 30k with its original Meshy texture |
| `/test 4` | Frostpeak 30k with flat stone/snow colour per triangle |
| `/test 5` | Frostpeak 30k with flat colours plus stylised shading (`src/stylize.js`), aimed at the reference render |
| `/test 6` | test 5 + **Painted** filter: oil-paint (Kuwahara) smoothing, hand-painted wobble, watercolour edge pooling, paper texture, colour grade, vignette |
| `/test 7` | cel shading (3 hard light bands) + **Ink** filter: violet ink outlines from normal and depth edges, pen hatching in shadow, paper texture |

The filters (`src/filters.js`) are full-screen effects that switch on when you're nearest test 6 or 7.

What `/test 5` adds on top of the flat colours:
- Snow is placed by slope as well as by the texture: it sits on ledges and gentle slopes, and cliffs stay rock.
- Ambient occlusion is baked per vertex (horizon-based, from a height map of the mesh). It gives soft dark-violet
  crevices on rock and lavender shadows in the snow.
- Rock has a vertical gradient: cool and darker at the foot, warm and lighter near the summit.
- Faint large-scale value noise breaks up big flat faces, and a small ambient lift keeps the shadows soft.

Fly with mouse + WASD, Space/Shift for up/down, double-tap W or hold Q to sprint and scroll to change speed.
G shows the wireframe. Textures are downsized from 8K PNG to 4K JPG.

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

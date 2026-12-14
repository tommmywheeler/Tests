#!/usr/bin/env python3
"""
Builds the low-poly snow-biome terrain for the test chunk.

Pipeline
  1. Every Meshy OBJ in tools/models is rasterised (tools/rast.c) into a top-down height
     "stamp" (max height per texel), so each sculpted mountain shell can be placed,
     rotated, scaled and blended into one continuous heightfield.
  2. Stamps + layered noise + carved valley/trail are composed into a height function h(x, z).
  3. The surface is triangulated adaptively (greedy error-driven point insertion + Delaunay):
     big flat facets where the ground is calm, tighter facets along crests and cliffs.
     That keeps the poly count low and gives the faceted low-poly look.
  4. Writes assets/terrain.bin (mesh) and assets/height_*.bin (collision grids) + assets/terrain.json.

Run:  python3 tools/build_terrain.py
"""
import json
import os
import struct
import subprocess
import sys
import time

import cv2
import numpy as np
from scipy.spatial import Delaunay
import matplotlib.tri as mtri

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from noise import Perlin2D, fbm, ridged  # noqa: E402

ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, ".cache")
ASSETS = os.path.join(ROOT, "assets")
os.makedirs(CACHE, exist_ok=True)
os.makedirs(ASSETS, exist_ok=True)

STAMP_RES = 512
CHUNK = 300.0          # playable chunk is CHUNK x CHUNK metres, centred on the origin
HALF = CHUNK / 2
WORLD = 3000.0         # backdrop ring extends to +-WORLD/2 (fogged-out horizon mountains)
SEED = 7

# --------------------------------------------------------------------------------------
# 1. stamps
# --------------------------------------------------------------------------------------

def load_stamp(name, sharpen=1.0, foot_px=22):
    obj = os.path.join(HERE, "models", name + ".obj")
    raw = os.path.join(CACHE, f"{name}_{STAMP_RES}.raw")
    if not os.path.exists(raw) or os.path.getmtime(raw) < os.path.getmtime(obj):
        exe = os.path.join(CACHE, "rast")
        if not os.path.exists(exe):
            subprocess.check_call(["gcc", "-O3", "-o", exe, os.path.join(HERE, "rast.c"), "-lm"])
        subprocess.check_call([exe, obj, raw, str(STAMP_RES)], stderr=subprocess.DEVNULL)
    h = np.fromfile(raw, np.float32).reshape(STAMP_RES, STAMP_RES)
    mask = (h > 0).astype(np.uint8)
    h[h < 0] = 0
    hmax = h.max()
    # Meshy shells sit on a flat base with a vertical skirt. Fade the skirt into a
    # sloping foot using the distance to the footprint edge, so stamps blend into the ground.
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    ramp = np.clip(dist / foot_px, 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)
    n = h / hmax
    # sharpen: pointier summits, broader shoulders (Meshy shapes are a bit domed)
    n = n ** sharpen
    h = (n * hmax * (0.25 + 0.75 * ramp)).astype(np.float32)
    h = cv2.GaussianBlur(h, (0, 0), 0.8)
    return h


STAMPS = {}


SHARPEN = {"Amethyst_Ridge": 1.15, "Solitary_Stone": 1.0, "Silent_Mesa": 1.0, "Stone_Arch": 1.0}


def stamp(name, sharpen=None):
    sh = SHARPEN.get(name, 1.6) if sharpen is None else sharpen
    key = (name, sh)
    if key not in STAMPS:
        STAMPS[key] = load_stamp(name, sh)
    return STAMPS[key]


def sample_stamp(name, X, Z, cx, cz, size, rot_deg, hscale, anchor=(0.5, 0.5), sharpen=None):
    """Height of a stamp placed so that its texel `anchor` (u, v) lands on (cx, cz)."""
    h = stamp(name, sharpen)
    r = np.radians(rot_deg)
    c, s = np.cos(r), np.sin(r)
    dx, dz = X - cx, Z - cz
    lx = (c * dx + s * dz) / size + anchor[0]
    lz = (-s * dx + c * dz) / size + anchor[1]
    shp = X.shape
    mx = (lx * (STAMP_RES - 1)).astype(np.float32).ravel()
    mz = (lz * (STAMP_RES - 1)).astype(np.float32).ravel()
    n = mx.size
    W = 2048
    pad = (-n) % W
    mx = np.concatenate([mx, np.full(pad, -10, np.float32)]).reshape(-1, W)
    mz = np.concatenate([mz, np.full(pad, -10, np.float32)]).reshape(-1, W)
    out = cv2.remap(h, mx, mz, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return out.ravel()[:n].reshape(shp).astype(np.float64) * size * hscale


def smax(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return a * (1 - h) + b * h + k * h * (1 - h)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# --------------------------------------------------------------------------------------
# 2. world layout  (x = east, z = south; the spawn is on a south hillside looking north)
# --------------------------------------------------------------------------------------
# The composition follows the concept art: a tiered "wedding-cake" mountain of cliff bands
# in the middle (house on top), a river that leaves its foot and winds south-west toward the
# viewer, cliff shelves either side of the river (the east one drops a side stream into it),
# rolling foothills, and jagged ranges on the horizon.

SUMMIT = (-10.0, -55.0)
SUMMIT_H = 124.0          # pad height: the single highest point of the world
SUMMIT_PAD = 7.0          # radius of the flat pad for the lookout house
OTHER_CAP_BELOW = 14.0
# Scenery ranges beyond this radius are unreachable backdrop. HORIZON_SCALE > 1 lets them rise
# above the summit (like the concept's snow peaks); 1.0 keeps every point below the summit.
HORIZON_R = 420.0
HORIZON_SCALE = float(os.environ.get("HORIZON_SCALE", "1.0"))    # every point away from the summit stays this far below it

# river: from the first shelf of the mountain, over the cliff, down the valley to the SW
RIVER = np.array([
    [-14, 30], [-10, 52], [-20, 72], [-42, 92], [-70, 110], [-104, 128], [-138, 152], [-180, 188],
])
# side stream off the east shelf
STREAM = np.array([[132, 28], [102, 44], [68, 54], [34, 60], [0, 58], [-20, 64]])

NOISE = Perlin2D(SEED)
NOISE2 = Perlin2D(SEED + 11)
NOISE3 = Perlin2D(SEED + 23)

def polyline_dist(X, Z, pts):
    """Distance from points to a polyline + parameter along it (0..1)."""
    best = np.full(X.shape, 1e9)
    seg_len = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    total = seg_len.sum()
    acc = 0.0
    t_best = np.zeros(X.shape)
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ab = b - a
        L2 = (ab ** 2).sum()
        t = np.clip(((X - a[0]) * ab[0] + (Z - a[1]) * ab[1]) / L2, 0, 1)
        px, pz = a[0] + ab[0] * t, a[1] + ab[1] * t
        d = np.hypot(X - px, Z - pz)
        m = d < best
        best = np.where(m, d, best)
        t_best = np.where(m, (acc + t * seg_len[i]) / total, t_best)
        acc += seg_len[i]
    return best, t_best


class FacetNoise:
    """Piecewise-linear noise on a jittered Delaunay mesh: values vary in flat facets with
    straight edges, so anything driven by it (cliff outlines, tier levels) gets the angular,
    chunky low-poly look instead of smooth wiggles."""

    def __init__(self, seed, cell, extent=420.0, octave_scale=None):
        rng = np.random.default_rng(seed)
        g = np.arange(-extent, extent + 1e-6, cell)
        PX, PZ = np.meshgrid(g, g)
        PX = PX + rng.uniform(-0.45, 0.45, PX.shape) * cell
        PZ = PZ + rng.uniform(-0.45, 0.45, PZ.shape) * cell
        self.vals = rng.uniform(-1, 1, PX.size)
        T = mtri.Triangulation(PX.ravel(), PZ.ravel())
        self.interp = mtri.LinearTriInterpolator(T, self.vals)

    def __call__(self, X, Z):
        v = self.interp(np.asarray(X, np.float64), np.asarray(Z, np.float64))
        return np.asarray(v.filled(0.0))


FACET_A = FacetNoise(101, 26.0)
FACET_B = FacetNoise(202, 13.0)
FACET_C = FacetNoise(303, 40.0)


def blob(X, Z, cx, cz, rx, rz, rot=0.0, power=5.0):
    """Soft elliptical plateau mask, 1 in the middle -> 0 at the rim (edge warped by noise)."""
    r = np.radians(rot)
    c, s = np.cos(r), np.sin(r)
    dx, dz = X - cx, Z - cz
    u = (c * dx + s * dz) / rx
    v = (-s * dx + c * dz) / rz
    d = np.sqrt(u * u + v * v)
    d = d * (1 + 0.16 * FACET_C(X, Z) + 0.06 * FACET_B(X, Z))
    return np.clip(1 - d ** power, 0, 1)


def terrace(h, step, riser=0.32, jitter=None):
    """Stylised terracing: flat shelves joined by steep risers (the cliff bands of the concept)."""
    hh = h if jitter is None else h + jitter
    t = hh / step
    f = np.floor(t)
    fr = t - f
    k = np.clip((fr - (1 - riser)) / riser, 0, 1)
    k = k * k * (3 - 2 * k)
    out = (f + k) * step
    # the noise only shifts WHERE the cliffs fall; shelves stay (nearly) level
    return out - (0 if jitter is None else 0.12 * jitter)


# The massif is built from ridge spines, not a radial cone, so it's asymmetric like the concept:
# the summit sits at the west end of a long shoulder that steps down to the east, with spurs.
# Each point: x, z, crest height, half-width.
_SPINES_REL = [
    # main ridge: short steep west end -> summit -> long stepped shoulder running ESE
    [(-70, -27, 64, 45), (-32, -15, 122, 58), (0, 0, 152, 62), (40, 13, 112, 66),
     (82, 29, 84, 60), (122, 49, 56, 52), (160, 75, 34, 44)],
    # south spur: the front cliff band the river leaves from
    [(0, 0, 140, 50), (-6, 33, 98, 58), (2, 57, 60, 48)],
    # north-west spur
    [(-32, -15, 120, 40), (-70, -75, 72, 50), (-95, -115, 44, 50)],
    # north-east spur behind the shoulder
    [(40, 13, 110, 45), (70, -45, 80, 55), (95, -95, 50, 50)],
]
MASSIF_SCALE = 0.9   # horizontal scale of the massif (heights scale with SUMMIT_H)
SPINES = [[(SUMMIT[0] + x * MASSIF_SCALE, SUMMIT[1] + z * MASSIF_SCALE, h * SUMMIT_H / 152.0, w * MASSIF_SCALE * 1.45)
           for (x, z, h, w) in sp] for sp in _SPINES_REL]


def ridge(X, Z, pts):
    pts = np.asarray(pts, np.float64)
    d, t = polyline_dist(X, Z, pts[:, :2])
    seg = np.linalg.norm(np.diff(pts[:, :2], axis=0), axis=1)
    cum = np.concatenate([[0], np.cumsum(seg)]) / seg.sum()
    hc = np.interp(t, cum, pts[:, 2])
    w = np.interp(t, cum, pts[:, 3])
    # wider, gently rounded shoulders near the crest, steeper lower flanks
    q = np.clip(d / (w * (1 + 0.22 * FACET_C(X, Z) + 0.08 * FACET_A(X, Z))), 0, 1.6)
    prof = np.clip(1 - q ** 1.15, 0, 1) ** 1.05
    # crest wobbles so the skyline is not a smooth line
    return hc * prof * (1 + 0.06 * FACET_A(X + 17, Z - 9))


def mountain(X, Z):
    """Central massif: asymmetric ridges with uneven cliff tiers, summit knob on top."""
    h = np.zeros(np.shape(X))
    for sp in SPINES:
        h = smax(h, ridge(X, Z, sp), 8)
    # a little of the Amethyst Ridge shell's own surface detail on the faces
    n = sample_stamp("Amethyst_Ridge", X, Z, SUMMIT[0], SUMMIT[1], 300.0, -8.0, 1.0,
                     anchor=(0.614, 0.509), sharpen=1.0)
    h = h + n * 0.08 * (h > 5)
    ds = np.hypot(X - SUMMIT[0], Z - SUMMIT[1])
    # uneven cliff tiers: levels, riser widths and step heights all wander (faceted noise)
    jit = 12 * FACET_C(X, Z) + 2.5 * FACET_A(X, Z) + 0.6 * FACET_B(X, Z)
    riser = 0.24 + 0.16 * (0.5 + 0.5 * FACET_A(X + 50, Z - 30))
    # tall bottom band (the big front cliff), then 3-ish shelves of varying height
    step = 17.0 + 8.0 * (0.5 + 0.5 * FACET_C(X - 80, Z + 40))
    base_band = 30.0 * smoothstep(8, 22, h)
    h = np.where(h < 30, terrace_var(h, 30.0, 0.35, jit * 0.5), 30 + terrace_var(h - 30, step, riser, jit)) * 0.95 + h * 0.05
    # summit knob
    rr = ds * (1 + 0.32 * FACET_B(X, Z))
    crag = SUMMIT_H - 2 - 34 * (rr / 34.0) ** 1.6
    # only the top knob: below that the tiers take over (no smooth cone fins on the flanks)
    h = np.maximum(h, np.where(rr < 30, crag, -1e9))
    return h


def terrace_var(h, step, riser, jitter):
    hh = h + jitter
    t = hh / step
    f = np.floor(t)
    fr = t - f
    k = np.clip((fr - (1 - riser)) / riser, 0, 1)
    k = k * k * (3 - 2 * k)
    return (f + k) * step - 0.12 * jitter


def foothills(X, Z):
    """Valley floor, side shelves and the hillside the spawn sits on (all terraced)."""
    wx = X + 20 * fbm(NOISE2, X / 150, Z / 150, 3)
    wz = Z + 20 * fbm(NOISE2, X / 150 + 40, Z / 150 - 13, 3)
    h = 12 + 15 * fbm(NOISE, wx / 110, wz / 110, 3)
    # rolling mid-ground hills around the valley (forest later), kept off the river
    rh = np.clip(fbm(NOISE3, wx / 85 + 2.3, wz / 85 - 1.1, 3), 0, 1)
    h += 34 * rh ** 1.2
    # cliff shelves either side of the river
    h = np.maximum(h, 30 * blob(X, Z, 120, 40, 60, 44, 20))     # east shelf (side stream falls off it)
    h = np.maximum(h, 32 * blob(X, Z, -128, 30, 50, 70, -15))   # west shelf
    h = np.maximum(h, 26 * blob(X, Z, -128, 122, 54, 40, 30))   # south-west knoll
    # the spawn hillside: a slope rising to the south-east, not a flat mesa
    ramp = smoothstep(100, 195, Z + 0.25 * X) ** 1.1 * 46
    h = np.maximum(h, ramp * (0.8 + 0.2 * fbm(NOISE2, X / 40, Z / 40, 2)))
    h = np.maximum(h, 30 * blob(X, Z, -30, 165, 48, 26, 0))     # low ridge in front, left
    # rolling ground everywhere else
    h += 7 * ridged(NOISE3, wx / 60, wz / 60, 3)
    jit = 7 * FACET_A(X, Z) + 2 * FACET_B(X, Z)
    h = terrace(h, 14.0, 0.3, jit) * 0.85 + h * 0.15
    # small lumps so close-up ground still has facets (rocks / snow drifts later)
    return h + 2.2 * fbm(NOISE, X / 16, Z / 16, 2)


def horizon(X, Z, r):
    """Rolling forest hills out to ~450m, then jagged ranges (sharpened Meshy peaks + ridged noise)."""
    wx = X + 40 * fbm(NOISE2, X / 300, Z / 300, 3)
    wz = Z + 40 * fbm(NOISE2, X / 300 + 9, Z / 300 + 4, 3)
    hills = smoothstep(150, 260, r) * (18 + 16 * fbm(NOISE, wx / 160, wz / 160, 3))
    hills = terrace(hills, 15.0, 0.4, 6 * fbm(NOISE3, X / 80, Z / 80, 2))
    rng_band = smoothstep(260, 400, r) * (1 - smoothstep(1250, 1450, r))
    peaks = rng_band * (34 + 74 * ridged(NOISE, wx / 300, wz / 300, 6) ** 1.6)
    return np.maximum(hills, peaks)


def backdrop_peaks():
    rng = np.random.default_rng(SEED + 1)
    names = ["Polygon_Peak", "Violet_Peak", "Amethyst_Peak", "Cluster_C", "Cluster_A", "Polygon_Peaks"]
    out = []
    for i in range(44):
        a = rng.uniform(0, 2 * np.pi)
        r = rng.uniform(320, 760)
        size = rng.uniform(260, 420)
        north = max(0.0, -np.sin(a))
        target = rng.uniform(80, 104) + 4 * north
        nm = names[i % len(names)]
        out.append(dict(name=nm, cx=r * np.cos(a), cz=r * np.sin(a), size=size,
                        rot=rng.uniform(0, 360), hscale=target / (stamp(nm, 2.6).max() * size)))
    return out


BACKDROP = backdrop_peaks()


def raw_height(X, Z):
    X = np.asarray(X, np.float64)
    Z = np.asarray(Z, np.float64)
    r = np.hypot(X, Z)
    h = foothills(X, Z)
    inner = 1 - smoothstep(190, 300, r)
    hz = horizon(X, Z, r)
    h = np.maximum(h * inner, hz)
    for s in BACKDROP:
        h = smax(h, sample_stamp(s["name"], X, Z, s["cx"], s["cz"], s["size"], s["rot"], s["hscale"], sharpen=2.6), 15)
    h = smax(h, mountain(X, Z), 6)
    return h


def carve(h, X, Z, pts, width, depth, bed_floor=None):
    """Carve a river channel. Upstream on shelves it cuts relative to the ground, so where the
    shelf ends at a cliff the bed drops too -> a waterfall step."""
    d, t = polyline_dist(X, Z, pts)
    near = d < width * 4
    if not near.any():
        return h
    hn = h[near]
    dn = d[near]
    # smooth local ground along the channel (avoid following every facet)
    prof = 1 - smoothstep(width * 0.45, width * 2.2, dn)
    bed = hn - depth
    if bed_floor is not None:
        bed = np.minimum(bed, bed_floor(t[near]))
    h[near] = hn * (1 - prof) + np.minimum(hn, bed) * prof
    return h


def height(X, Z):
    """The world height function. X, Z: arrays of metres."""
    X = np.asarray(X, np.float64)
    Z = np.asarray(Z, np.float64)
    h = raw_height(X, Z)
    ds = np.hypot(X - SUMMIT[0], Z - SUMMIT[1])
    # valley: pull the ground down along the river so it runs in a real valley
    d, t = polyline_dist(X, Z, RIVER)
    valley = 1 - smoothstep(18, 60, d)
    on_mtn = smoothstep(0.08, 0.2, t)  # don't dig the valley into the mountain's upper shelf
    valley_floor = 4.0 + 6.0 * (1 - smoothstep(0.1, 1.0, t))
    h = h * (1 - valley * on_mtn) + np.minimum(h, valley_floor + 7 * smoothstep(10, 60, d)) * valley * on_mtn
    h = carve(h, X, Z, RIVER, 9.0, 2.5, lambda tt: np.where(tt < 0.12, 1e9, 2.0 + 4.0 * (1 - tt)))
    h = carve(h, X, Z, STREAM, 4.0, 1.2)
    # cap everything below the summit, then the flat pad on top
    cap = SUMMIT_H - OTHER_CAP_BELOW * smoothstep(SUMMIT_PAD + 2, 45, ds)
    r = np.hypot(X, Z)
    far = smoothstep(HORIZON_R, HORIZON_R + 220, r)
    if HORIZON_SCALE != 1.0:
        h = h * (1 + (HORIZON_SCALE - 1) * far)
    h = np.minimum(h, cap + 1e6 * far * (HORIZON_SCALE > 1.0))
    pad = 1 - smoothstep(SUMMIT_PAD, SUMMIT_PAD + 2.5, ds)
    h = h * (1 - pad) + SUMMIT_H * pad
    return h


def SUMMIT_TOP():
    return SUMMIT_H


# --------------------------------------------------------------------------------------
# 3. adaptive triangulation
# --------------------------------------------------------------------------------------

def tolerance(X, Z):
    """Allowed vertical error (m). Tight in the playable chunk, loose on the horizon."""
    edge = np.maximum(np.abs(X), np.abs(Z))
    inner = 0.7
    outer = 1.6 + np.maximum(edge - HALF, 0) * 0.006
    return np.where(edge <= HALF + 30, inner, outer)


def jittered_grid(x0, x1, step, rng, jitter=0.42):
    xs = np.arange(x0, x1 + 1e-6, step)
    X, Z = np.meshgrid(xs, xs)
    X = X + rng.uniform(-jitter, jitter, X.shape) * step
    Z = Z + rng.uniform(-jitter, jitter, Z.shape) * step
    return np.stack([X.ravel(), Z.ravel()], 1)


def build():
    t0 = time.time()
    rng = np.random.default_rng(SEED)

    # evaluation grids
    gi = np.arange(-HALF - 32, HALF + 32 + 1e-6, 0.6)
    GXi, GZi = np.meshgrid(gi, gi)
    Hi = height(GXi, GZi)
    go = np.arange(-WORLD / 2, WORLD / 2 + 1e-6, 4.0)
    GXo, GZo = np.meshgrid(go, go)
    Ho = height(GXo, GZo)
    print(f"heightfields {time.time() - t0:.1f}s  inner max {Hi.max():.1f}m  outer max {Ho.max():.1f}m")

    outer_mask = np.maximum(np.abs(GXo), np.abs(GZo)) > HALF + 32
    EX = np.concatenate([GXi.ravel(), GXo[outer_mask]])
    EZ = np.concatenate([GZi.ravel(), GZo[outer_mask]])
    EH = np.concatenate([Hi.ravel(), Ho[outer_mask]])
    ET = tolerance(EX, EZ)

    # seed points: regular-ish facets so flats still look faceted, coarser outward
    pts = [jittered_grid(-HALF - 30, HALF + 30, 12.0, rng, 0.35)]
    ring = jittered_grid(-WORLD / 2, WORLD / 2, 60.0, rng, 0.3)
    ring = ring[np.maximum(np.abs(ring[:, 0]), np.abs(ring[:, 1])) > HALF + 15]
    mid = jittered_grid(-500, 500, 22.0, rng, 0.4)
    mid = mid[np.maximum(np.abs(mid[:, 0]), np.abs(mid[:, 1])) > HALF + 36]
    corners = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * WORLD / 2
    edge_pts = np.linspace(-WORLD / 2, WORLD / 2, 41)
    border = np.concatenate([
        np.stack([edge_pts, np.full(41, -WORLD / 2)], 1), np.stack([edge_pts, np.full(41, WORLD / 2)], 1),
        np.stack([np.full(41, -WORLD / 2), edge_pts], 1), np.stack([np.full(41, WORLD / 2), edge_pts], 1)])
    P = np.concatenate(pts + [mid, ring, corners, border])
    P = np.clip(P, -WORLD / 2, WORLD / 2)
    P = np.unique(np.round(P, 3), axis=0)

    for it in range(40):
        Hp = height(P[:, 0], P[:, 1])
        tri = Delaunay(P)
        T = mtri.Triangulation(P[:, 0], P[:, 1], tri.simplices)
        interp = mtri.LinearTriInterpolator(T, Hp)
        approx = interp(EX, EZ).filled(np.nan)
        err = np.abs(EH - approx) / ET
        tid = T.get_trifinder()(EX, EZ)
        ok = (tid >= 0) & np.isfinite(err) & (err > 1.0)
        if not ok.any():
            break
        idx = np.nonzero(ok)[0]
        order = np.lexsort((-err[idx], tid[idx]))
        idx = idx[order]
        first = np.concatenate([[True], tid[idx][1:] != tid[idx][:-1]])
        new = idx[first]
        P = np.concatenate([P, np.stack([EX[new], EZ[new]], 1)])
        print(f"  iter {it:2d}: tris {len(tri.simplices):6d}  bad samples {ok.sum():7d}  +{len(new)} pts  "
              f"max err {np.nanmax(err):.2f}x")
        if len(P) > 140000:
            break

    Hp = height(P[:, 0], P[:, 1]).astype(np.float32)
    tri = Delaunay(P)
    F = tri.simplices.astype(np.uint32)
    # consistent CCW winding seen from +Y (three.js: x east, z south)
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    cross = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    flip = cross > 0
    F[flip, 1], F[flip, 2] = F[flip, 2].copy(), F[flip, 1].copy()
    V = np.stack([P[:, 0], Hp, P[:, 1]], 1).astype(np.float32)

    inner = (np.maximum(np.abs(V[:, 0]), np.abs(V[:, 2])) <= HALF + 1)
    tri_inner = inner[F].all(1).sum()
    print(f"final: {len(V)} verts, {len(F)} tris ({tri_inner} inside chunk)  [{time.time() - t0:.1f}s]")

    with open(os.path.join(ASSETS, "terrain.bin"), "wb") as f:
        f.write(struct.pack("<4sII", b"LPT1", len(V), len(F)))
        f.write(V.tobytes())
        f.write(F.tobytes())

    # collision grids sampled from the final triangulated surface
    T = mtri.Triangulation(P[:, 0], P[:, 1], tri.simplices)
    interp = mtri.LinearTriInterpolator(T, Hp.astype(np.float64))
    grids = {}
    for key, half, step in (("near", HALF + 20, 1.0), ("far", WORLD / 2, 8.0)):
        g = np.arange(-half, half + 1e-6, step)
        GX, GZ = np.meshgrid(g, g)
        G = interp(GX, GZ).filled(0).astype(np.float32)
        G.tofile(os.path.join(ASSETS, f"height_{key}.bin"))
        grids[key] = dict(file=f"height_{key}.bin", origin=float(-half), step=step, n=len(g))

    vmax = V[:, 1].argmax()
    print(f"highest vertex at ({V[vmax,0]:.0f}, {V[vmax,2]:.0f}) = {V[vmax,1]:.1f}m; summit pad {SUMMIT_TOP():.1f}m")
    away = np.hypot(V[:, 0] - SUMMIT[0], V[:, 2] - SUMMIT[1]) > 60
    print(f"highest point away from the massif: {V[away,1].max():.1f}m")
    meta = dict(
        chunk=CHUNK, world=WORLD, verts=int(len(V)), tris=int(len(F)), trisInChunk=int(tri_inner),
        summit=dict(x=SUMMIT[0], z=SUMMIT[1], y=float(height(np.array([SUMMIT[0]]), np.array([SUMMIT[1]]))[0])),
        trail=[], river=RIVER.tolist(), stream=STREAM.tolist(), grids=grids,
        spawn=dict(x=34.0, z=152.0), summitPad=SUMMIT_PAD,
    )
    with open(os.path.join(ASSETS, "terrain.json"), "w") as f:
        json.dump(meta, f, indent=1)
    print(json.dumps({k: meta[k] for k in ("verts", "tris", "trisInChunk", "summit")}))
    return Hi, gi


if __name__ == "__main__":
    build()

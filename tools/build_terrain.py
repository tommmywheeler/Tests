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
# 2. world layout
# --------------------------------------------------------------------------------------
# x = east, z = south (three.js convention, camera starts in the south looking north)

# Main massif: the Amethyst Ridge shell. anchor = its summit texel, placed at SUMMIT.
# The summit is the highest point of the whole world (the lookout house goes on it).
SUMMIT = (0.0, -12.0)
MAIN = dict(name="Amethyst_Ridge", cx=SUMMIT[0], cz=SUMMIT[1], size=230.0, rot=-8.0,
            hscale=2.25, anchor=(0.614, 0.509))
SUMMIT_PAD = 7.0          # radius (m) of the flat pad on top for the house
OTHER_CAP_BELOW = 18.0    # every other point stays at least this far below the summit

# Inner chunk features (all walkable / climbable)
INNER = [
    # west wall
    dict(name="Polygon_Peak", cx=-165, cz=40, size=150, rot=35, hscale=0.9),
    # east shoulder
    dict(name="Violet_Peak", cx=170, cz=30, size=160, rot=80, hscale=0.85),
    # spiky sub-peaks behind the summit (north-east / north-west)
    dict(name="Cluster_C", cx=125, cz=-140, size=120, rot=-20, hscale=0.8),
    dict(name="Cluster_A", cx=-150, cz=-150, size=125, rot=60, hscale=0.7),
    # low southern hills that close the bowl
    dict(name="Cluster_B", cx=110, cz=160, size=110, rot=140, hscale=0.5),
    dict(name="Silent_Mesa", cx=-120, cz=160, size=115, rot=10, hscale=0.4),
]

# Rock outcrops / tors on the valley floor (Solitary Stone shell at small scale)
OUTCROPS = [
    (-70, 92, 24, 15, 0.8), (62, 100, 20, 80, 0.85), (112, 50, 28, 200, 0.7),
    (-118, 20, 26, 260, 0.75), (-100, 120, 16, 45, 0.75),
]

# Distant horizon ring (not meant for play, frames every view like the concept art)
# Ranges around the chunk: (start angle, end angle, radius min, radius max, height min, height max)
# angle 0 = east, 90 = south, 180 = west, 270 = north. A gap is left to the south so the
# approach opens out onto a view. All peaks stay below the summit.
RANGES = [
    (195, 345, 290, 360, 95, 128),   # north wall behind the summit: tallest
    (-40, 40, 300, 400, 70, 105),    # east
    (140, 200, 300, 400, 70, 105),   # west
    (40, 75, 280, 340, 45, 75),      # south-east shoulder
    (110, 140, 280, 340, 45, 75),    # south-west shoulder
    (0, 360, 560, 760, 60, 112),     # far ring, mostly a fogged silhouette
]


def backdrop_ring():
    rng = np.random.default_rng(SEED + 1)
    names = ["Amethyst_Peak", "Polygon_Peaks", "Violet_Peak", "Cluster_A", "Cluster_C", "Polygon_Peak"]
    out = []
    for (a0, a1, r0, r1, h0, h1) in RANGES:
        rmid = (r0 + r1) / 2
        arc = np.radians(a1 - a0) * rmid
        size_mean = 230 if rmid < 500 else 330
        n = max(2, int(arc / (size_mean * 0.42)))
        for k in range(n):
            t = (k + rng.uniform(0.2, 0.8)) / n
            a = np.radians(a0 + (a1 - a0) * t)
            r = rng.uniform(r0, r1)
            size = size_mean * rng.uniform(0.75, 1.25)
            # peaks rise toward the middle of a range
            target = h0 + (h1 - h0) * (0.45 + 0.55 * np.sin(np.pi * t)) * rng.uniform(0.8, 1.0)
            nm = names[rng.integers(len(names))]
            hmax = stamp(nm, 2.2).max()
            out.append(dict(name=nm, cx=r * np.cos(a), cz=r * np.sin(a), size=size,
                            rot=rng.uniform(0, 360), hscale=target / (hmax * size)))
    return out


BACKDROP = backdrop_ring()

# Hiking trail from the south edge to the summit shoulder (control points, x/z)
TRAIL = np.array([
    [-6, 168], [4, 140], [22, 118], [12, 96], [-14, 82], [-30, 66], [-24, 50],
])

NOISE = Perlin2D(SEED)
NOISE2 = Perlin2D(SEED + 11)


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


def height(X, Z):
    """The world height function. X, Z: arrays of metres."""
    X = np.asarray(X, np.float64)
    Z = np.asarray(Z, np.float64)
    h = raw_height(X, Z)
    # summit pad + global cap so the central summit is the single highest point
    top = SUMMIT_TOP()
    ds = np.hypot(X - SUMMIT[0], Z - SUMMIT[1])
    cap = top - OTHER_CAP_BELOW * smoothstep(SUMMIT_PAD, 60, ds)
    h = np.minimum(h, cap)  # only bites on the massif itself near the top / far stamps
    pad = 1 - smoothstep(SUMMIT_PAD, SUMMIT_PAD + 3, ds)
    h = h * (1 - pad) + top * pad
    # trail: a bench that follows the local average ground (no trench), 3-4m wide + soft shoulders
    d, t = polyline_dist(X, Z, TRAIL)
    near = d < 14
    if near.any():
        xs, zs = X[near], Z[near]
        acc = np.zeros(xs.shape)
        offs = [(0, 0)] + [(7 * np.cos(a), 7 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)]
        for ox, oz in offs:
            acc += raw_height(xs + ox, zs + oz)
        avg = acc / len(offs)
        w = 1 - smoothstep(2.5, 12, d[near])
        hn = h[near]
        h[near] = hn * (1 - w) + np.minimum(hn, avg + 0.3) * w
    return h


_TOP = []


def SUMMIT_TOP():
    """Height of the summit pad: the main stamp's peak (computed once)."""
    if not _TOP:
        gx, gz = np.meshgrid(np.linspace(-6, 6, 13) + SUMMIT[0], np.linspace(-6, 6, 13) + SUMMIT[1])
        _TOP.append(float(raw_height(gx, gz).max()) - 2.0)
    return _TOP[0]


def raw_height(X, Z):
    X = np.asarray(X, np.float64)
    Z = np.asarray(Z, np.float64)
    r = np.hypot(X, Z)

    # domain warp so nothing looks grid-aligned
    wx = X + 18 * fbm(NOISE2, X / 140, Z / 140, 3)
    wz = Z + 18 * fbm(NOISE2, X / 140 + 40, Z / 140 - 13, 3)

    # rolling valley floor
    h = 9.0 * fbm(NOISE, wx / 150, wz / 150, 3) + 4.0
    # gentle bowl: the chunk rim rises a little, so the playable area reads as a valley
    edge = np.maximum(np.abs(X), np.abs(Z))
    h += 14 * smoothstep(95, 175, edge) * (0.6 + 0.4 * fbm(NOISE, X / 60, Z / 60, 2))

    # horizon: big ridged ranges that grow with distance from the chunk
    far = smoothstep(175, 380, r)
    ang = (np.degrees(np.arctan2(Z, X)) + 360) % 360
    band = np.zeros_like(r)
    for (a0, a1, r0, r1, h0, h1) in RANGES:
        aa = (ang - a0) % 360
        span = (a1 - a0) % 360 or 360
        inside = smoothstep(0, 18, aa) * smoothstep(0, 18, span - aa) if span < 360 else 1.0
        rad = 1 - smoothstep(0, (r1 - r0) * 0.5 + 90, np.abs(r - (r0 + r1) / 2))
        band = np.maximum(band, inside * rad * (h0 + h1) / 2)
    h += far * (8 + band * (0.25 + 0.45 * ridged(NOISE2, wx / 150, wz / 150, 4)))

    # inner features
    for s in INNER:
        h = smax(h, sample_stamp(s["name"], X, Z, s["cx"], s["cz"], s["size"], s["rot"], s["hscale"]), 10)
    for (cx, cz, size, rot, hs) in OUTCROPS:
        h = smax(h, sample_stamp("Solitary_Stone", X, Z, cx, cz, size, rot, hs), 3.0)

    # backdrop ring
    for s in BACKDROP:
        h = smax(h, sample_stamp(s["name"], X, Z, s["cx"], s["cz"], s["size"], s["rot"], s["hscale"], sharpen=2.2) * far, 14)

    # main massif last so its silhouette dominates; add rocky break-up on its faces
    m = sample_stamp(MAIN["name"], X, Z, MAIN["cx"], MAIN["cz"], MAIN["size"], MAIN["rot"], MAIN["hscale"], MAIN["anchor"])
    m *= 1.0 + 0.10 * fbm(NOISE, X / 30, Z / 30, 3)
    # foothill apron so the massif rises out of the valley instead of sitting on it
    ds = np.hypot(X - SUMMIT[0], Z - SUMMIT[1])
    apron = 34 * np.exp(-ds / 70) * (0.75 + 0.25 * fbm(NOISE2, X / 50, Z / 50, 2))
    h = smax(h, apron, 10)
    h = smax(h, m, 12)

    return h


# --------------------------------------------------------------------------------------
# 3. adaptive triangulation
# --------------------------------------------------------------------------------------

def tolerance(X, Z):
    """Allowed vertical error (m). Tight in the playable chunk, loose on the horizon."""
    edge = np.maximum(np.abs(X), np.abs(Z))
    inner = 1.1
    outer = 2.5 + np.maximum(edge - HALF, 0) * 0.012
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
    pts = [jittered_grid(-HALF - 30, HALF + 30, 13.0, rng, 0.35)]
    ring = jittered_grid(-WORLD / 2, WORLD / 2, 60.0, rng, 0.3)
    ring = ring[np.maximum(np.abs(ring[:, 0]), np.abs(ring[:, 1])) > HALF + 15]
    mid = jittered_grid(-420, 420, 18.0, rng, 0.4)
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
        trail=TRAIL.tolist(), grids=grids,
        spawn=dict(x=-4.0, z=148.0), summitPad=SUMMIT_PAD,
    )
    with open(os.path.join(ASSETS, "terrain.json"), "w") as f:
        json.dump(meta, f, indent=1)
    print(json.dumps({k: meta[k] for k in ("verts", "tris", "trisInChunk", "summit")}))
    return Hi, gi


if __name__ == "__main__":
    build()

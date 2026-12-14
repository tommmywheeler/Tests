#!/usr/bin/env python3
"""Rebuild a Meshy mountain shell as one watertight surface: every vertex of the model is
connected by a 2D Delaunay triangulation over (x, z), keeping each point's height and UV.
No new points, so the low-poly shape stays the same, but there can be no gaps, cracks or
back-to-front triangles. Points almost on top of each other (vertical cliff edges) keep the
higher one. Underside/base points are dropped and replaced by the outline at base height.
Usage: solidify_obj.py in.obj out.obj"""
import sys
import numpy as np
from scipy.spatial import Delaunay

src, dst = sys.argv[1], sys.argv[2]
V, VT, faces = [], [], []
for l in open(src):
    if l.startswith('v '): V.append(list(map(float, l.split()[1:4])))
    elif l.startswith('vt '): VT.append(list(map(float, l.split()[1:3])))
    elif l.startswith('f '):
        faces.append([[int(x) - 1 if x else -1 for x in (p.split('/') + ['', ''])[:2]] for p in l.split()[1:]])
V, VT = np.array(V), np.array(VT)
uv_of = np.full(len(V), -1)
for f in faces:
    for vi, ti in f:
        if uv_of[vi] < 0 and ti >= 0: uv_of[vi] = ti
ymin = V[:, 1].min()
ext = (V[:, [0, 2]].max(0) - V[:, [0, 2]].min(0)).max()

# 1) top surface points: drop the underside (base plane) except its outline
top = V[:, 1] > ymin + ext * 0.002
pts = np.where(top)[0]
# 2) merge points that coincide in plan (cliff top/bottom edges): keep the higher one
cell = ext * 0.0006
keys = np.round(V[pts][:, [0, 2]] / cell).astype(np.int64)
order = np.lexsort((-V[pts, 1], keys[:, 1], keys[:, 0]))
k_sorted = keys[order]
first = np.ones(len(order), bool)
first[1:] = np.any(k_sorted[1:] != k_sorted[:-1], axis=1)
keep = pts[order[first]]
# 3) outline at base height so the mountain meets the ground without a gap
base = np.where(~top)[0]
if len(base):
    from scipy.spatial import ConvexHull
    hb = ConvexHull(V[base][:, [0, 2]])
    keep = np.concatenate([keep, base[hb.vertices]])
P = V[keep]
tri = Delaunay(P[:, [0, 2]])
F = tri.simplices
# orient every triangle upward (counter-clockwise seen from +y)
a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
n_y = (b[:, 2] - a[:, 2]) * (c[:, 0] - a[:, 0]) - (b[:, 0] - a[:, 0]) * (c[:, 2] - a[:, 2])
flip = n_y < 0
F[flip, 1], F[flip, 2] = F[flip, 2].copy(), F[flip, 1].copy()
uv = np.array([VT[uv_of[i]] if uv_of[i] >= 0 else [0.5, 0.5] for i in keep])
with open(dst, 'w') as o:
    o.write('# watertight surface rebuilt by tools/solidify_obj.py\n')
    for p in P: o.write(f'v {p[0]:.6f} {p[1]:.6f} {p[2]:.6f}\n')
    for t in uv: o.write(f'vt {t[0]:.6f} {t[1]:.6f}\n')
    for f in F: o.write(f'f {f[0]+1}/{f[0]+1} {f[1]+1}/{f[1]+1} {f[2]+1}/{f[2]+1}\n')
print(f'points {len(V)} -> {len(P)} kept, triangles {len(F)}')

#!/usr/bin/env python3
"""Tidy a (watertight) mountain surface into fewer, larger, cleaner low-poly facets.
Quadric edge-collapse simplification merges the noisy little bumps into flat facets but keeps
ridges and cliffs (where collapsing would change the shape a lot). Works on the full 3D shape. Usage: clean_mountain.py in.obj out.obj target_triangles [--up]
(--up turns every triangle to face up: only for single-sheet surfaces.)"""
import sys
import numpy as np
import pyfqmr

src, dst, target = sys.argv[1], sys.argv[2], int(sys.argv[3])
V, F = [], []
for l in open(src):
    if l.startswith('v '): V.append(list(map(float, l.split()[1:4])))
    elif l.startswith('f '): F.append([int(t.split('/')[0]) - 1 for t in l.split()[1:4]])
V, F = np.array(V, np.float64), np.array(F, np.int32)
s = pyfqmr.Simplify()
s.setMesh(V, F)
s.simplify_mesh(target_count=target, aggressiveness=6, preserve_border=True, verbose=False)
V2, F2, _ = s.getMesh()
a, b, c = V2[F2[:, 0]], V2[F2[:, 1]], V2[F2[:, 2]]
n = np.cross(b - a, c - a)
area = np.linalg.norm(n, axis=1)
F2 = F2[area > 1e-12]; n = n[area > 1e-12]
if '--up' in sys.argv:   # only for single-sheet surfaces; closed 3D shapes keep their own winding
    flip = n[:, 1] < 0
    F2[flip, 1], F2[flip, 2] = F2[flip, 2].copy(), F2[flip, 1].copy()
with open(dst, 'w') as o:
    o.write(f'# tidied by tools/clean_mountain.py ({len(F2)} triangles)\n')
    for v in V2: o.write(f'v {v[0]:.6f} {v[1]:.6f} {v[2]:.6f}\n')
    for f in F2: o.write(f'f {f[0]+1} {f[1]+1} {f[2]+1}\n')
print(f'{len(F)} -> {len(F2)} triangles, {len(V2)} vertices')

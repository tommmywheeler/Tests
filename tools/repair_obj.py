#!/usr/bin/env python3
"""Repair a Meshy OBJ: orient every triangle to agree with its vertex normals (flipped triangles
get back-face culled and show as holes) and close open boundary loops (cracks) above the base.
Usage: repair_obj.py in.obj out.obj"""
import sys
from collections import defaultdict
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
V, VT, VN, F = [], [], [], []
for l in open(src):
    if l.startswith('v '): V.append(list(map(float, l.split()[1:4])))
    elif l.startswith('vt '): VT.append(list(map(float, l.split()[1:3])))
    elif l.startswith('vn '): VN.append(list(map(float, l.split()[1:4])))
    elif l.startswith('f '):
        t = [[int(x) - 1 if x else -1 for x in (p.split('/') + ['', ''])[:3]] for p in l.split()[1:]]
        for k in range(1, len(t) - 1): F.append([t[0], t[k], t[k + 1]])
V, VT, VN = np.array(V), np.array(VT).reshape(-1, 2), np.array(VN).reshape(-1, 3)
if len(VT) == 0: VT = np.array([[0.5, 0.5]])  # models without UVs: one dummy UV

# 1) winding
flipped = 0
for f in F:
    a, b, c = (V[f[i][0]] for i in range(3))
    n = np.cross(b - a, c - a)
    vn = sum(VN[f[i][2]] for i in range(3)) if f[0][2] >= 0 else np.array([0, 1, 0])
    if np.dot(n, vn) < 0:
        f[1], f[2] = f[2], f[1]; flipped += 1

# 2) close holes: directed boundary edges -> loops
ymin = V[:, 1].min()
edges = defaultdict(int)
for f in F:
    for i in range(3):
        a, b = f[i][0], f[(i + 1) % 3][0]
        edges[(min(a, b), max(a, b))] += 1
uvof, nof = {}, {}
adj = defaultdict(list)
for f in F:
    for i in range(3):
        a, b = f[i][0], f[(i + 1) % 3][0]
        uvof.setdefault(a, f[i][1]); nof.setdefault(a, f[i][2])
        if edges[(min(a, b), max(a, b))] == 1:
            adj[a].append(b); adj[b].append(a)
# walk each boundary loop through the undirected adjacency (edge directions can disagree)
loops, seen = [], set()
for s0 in list(adj):
    if s0 in seen or len(adj[s0]) != 2: continue
    loop, prev, cur = [s0], None, s0
    seen.add(s0)
    while True:
        nxt = [x for x in adj[cur] if x != prev]
        if not nxt: break
        prev, cur = cur, nxt[0]
        if cur == s0 or cur in seen: break
        seen.add(cur); loop.append(cur)
    if len(loop) >= 3 and cur == s0: loops.append(loop)
filled = 0
for loop in loops:
    P = V[loop]
    if P[:, 1].max() < ymin + 0.004: continue  # the open base rim, leave it
    c = P.mean(0)
    V = np.vstack([V, c]); ci = len(V) - 1
    uvs = [VT[uvof[i]] for i in loop if uvof.get(i, -1) >= 0]
    VT = np.vstack([VT, np.mean(uvs, 0) if uvs else [0.5, 0.5]]); ti = len(VT) - 1
    nn = np.mean([VN[nof[i]] for i in loop if nof.get(i, -1) >= 0], 0) if len(VN) else np.array([0, 1, 0])
    VN = np.vstack([VN, nn / (np.linalg.norm(nn) + 1e-9)]); ni = len(VN) - 1
    for k in range(len(loop)):
        a, b = loop[k], loop[(k + 1) % len(loop)]
        tri = [[a, uvof.get(a, ti), nof.get(a, ni)], [b, uvof.get(b, ti), nof.get(b, ni)], [ci, ti, ni]]
        n = np.cross(V[tri[1][0]] - V[tri[0][0]], V[tri[2][0]] - V[tri[0][0]])
        if np.dot(n, nn) < 0: tri[1], tri[2] = tri[2], tri[1]
        F.append(tri)
    filled += 1

with open(dst, 'w') as o:
    o.write('# repaired by tools/repair_obj.py\n')
    for v in V: o.write(f'v {v[0]:.6f} {v[1]:.6f} {v[2]:.6f}\n')
    for t in VT: o.write(f'vt {t[0]:.6f} {t[1]:.6f}\n')
    for n in VN: o.write(f'vn {n[0]:.6f} {n[1]:.6f} {n[2]:.6f}\n')
    for f in F: o.write('f ' + ' '.join(f'{p[0]+1}/{max(p[1],0)+1}/{p[2]+1}' for p in f) + '\n')
nonman = sum(1 for c in edges.values() if c > 2)
print(f'non-manifold edges {nonman}; flipped {flipped} triangles, closed {filled} holes ({len(loops)} open loops incl. base rim), faces {len(F)}')

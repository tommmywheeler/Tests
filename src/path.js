import * as THREE from 'three';
import { makeHeightmap } from './stylize.js?v=0.7';

// Trails on a mountain mesh.
//  planPath      : least-cost route (A*) over a height map. Flat snow ledges are cheap, walking
//                  along rock faces is expensive and anything steeper than a walkable grade is
//                  ruled out, so the route finds the ledges itself and wraps around the mountain.
//  pathFromStroke: turns a hand-drawn stroke (editor) into the same trail format.
//  carvePaths    : light touch: levels the ground across trails (small cut/fill) + summit pad.
//  buildPathMesh : a ribbon draped onto the surface with a painted dirt texture.
//  makePathTexture: painted dirt (worn centre, dark rims, scuffs, pebbles, snow clumps, ragged edge).

export function planPath(geo, {
  facing = new THREE.Vector2(0.45, 0.89),
  maxGrade = 0.3,
  res = 220,
} = {}) {
  const H = makeHeightmap(geo, res);
  const N = H.res, hm = H.hm, cell = H.cell;
  const idx = (i, j) => j * N + i;
  const hAt = (i, j) => Math.max(0, hm[idx(Math.min(N - 1, Math.max(0, i)), Math.min(N - 1, Math.max(0, j)))]);
  const slope = new Float32Array(N * N);
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const gx = (hAt(i + 1, j) - hAt(i - 1, j)) / (2 * cell), gz = (hAt(i, j + 1) - hAt(i, j - 1)) / (2 * cell);
    slope[idx(i, j)] = Math.hypot(gx, gz);
  }
  // steepness around each cell, so the trail keeps off cliff edges
  const slope2 = new Float32Array(N * N);
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    let m = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) m = Math.max(m, slope[idx(i + a, j + b)]);
    slope2[idx(i, j)] = m;
  }
  let best = -1, bi = 0;
  for (let k = 0; k < hm.length; k++) if (hm[k] > best) { best = hm[k]; bi = k; }
  const gi = bi % N, gj = Math.floor(bi / N), sy = best;
  const S = new THREE.Vector2(H.ox + (gi + 0.5) * cell, H.oz + (gj + 0.5) * cell);
  const f = facing.clone().normalize();
  let B = S.clone();
  for (let r = 0; r < 800; r++) {
    const p = S.clone().addScaledVector(f, r);
    if (H.sample(p.x, p.y) < 2.5) { B = S.clone().addScaledVector(f, r - 3); break; }
  }
  const si = Math.round((B.x - H.ox) / cell - 0.5), sj = Math.round((B.y - H.oz) / cell - 0.5);

  const dirs = [];
  for (const [a, b] of [[1, 0], [1, 1], [2, 1], [1, 2]]) for (const [sa, sb] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    for (const [x, y] of [[a * sa, b * sb], [b * sa, a * sb]]) if (!dirs.some((d) => d[0] === x && d[1] === y)) dirs.push([x, y]);
  }
  const g = new Float32Array(N * N).fill(Infinity), came = new Int32Array(N * N).fill(-1), closed = new Uint8Array(N * N);
  const heap = new MinHeap();
  const h3 = (i, j) => Math.hypot((i - gi) * cell, (j - gj) * cell, hAt(i, j) - sy);
  g[idx(si, sj)] = 0;
  heap.push(idx(si, sj), h3(si, sj));
  const goal = idx(gi, gj);
  while (heap.size) {
    const cur = heap.pop();
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const ci = cur % N, cj = Math.floor(cur / N), ch = hAt(ci, cj);
    for (const [dx, dz] of dirs) {
      const ni = ci + dx, nj = cj + dz;
      if (ni < 1 || nj < 1 || ni >= N - 1 || nj >= N - 1) continue;
      const n = idx(ni, nj);
      if (closed[n] || hm[n] < 0) continue;
      const d = Math.hypot(dx, dz) * cell;
      const nh = hAt(ni, nj);
      const mh = hAt(Math.round(ci + dx / 2), Math.round(cj + dz / 2));
      const grade = Math.max(Math.abs(nh - ch), Math.abs(mh - ch) * 2, Math.abs(nh - mh) * 2) / d;
      let c;
      if (grade <= maxGrade) c = d * (1 + 3 * (grade / maxGrade) ** 2);
      else c = d * (4 + 400 * (grade - maxGrade)); // only where nothing else reaches (summit cone)
      const sl = slope2[n];
      c += d * (2.2 * smooth(0.35, 1.1, sl) + 6 * smooth(1.1, 2.0, sl));
      const ng = g[cur] + c;
      if (ng < g[n]) { g[n] = ng; came[n] = cur; heap.push(n, ng + h3(ni, nj)); }
    }
  }
  const cells = [];
  for (let k = goal; k !== -1; k = came[k]) cells.push(k);
  cells.reverse();
  const raw = cells.map((k) => new THREE.Vector2(H.ox + ((k % N) + 0.5) * cell, H.oz + (Math.floor(k / N) + 0.5) * cell));
  const path = finishPath(raw, H, 3);
  path.points = path.points.filter((q) => q.p.distanceTo(S) > 4);
  path.summit = { x: S.x, y: sy, z: S.y };
  return path;
}

// smooth a raw xz polyline, resample ~1.6 m, heights from the ground smoothed along the trail
export function finishPath(raw, H, chaikin = 3) {
  let pts = raw;
  for (let it = 0; it < chaikin; it++) {
    const q = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) q.push(pts[i].clone().lerp(pts[i + 1], 0.25), pts[i].clone().lerp(pts[i + 1], 0.75));
    q.push(pts[pts.length - 1]);
    pts = q;
  }
  const res = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += pts[i].distanceTo(pts[i - 1]);
    if (acc >= 1.6) { res.push(pts[i]); acc = 0; }
  }
  if (res[res.length - 1] !== pts[pts.length - 1]) res.push(pts[pts.length - 1]);
  let ys = res.map((p) => H.sample(p.x, p.y));
  for (let it = 0; it < 6; it++) ys = ys.map((y, i) => (ys[Math.max(0, i - 1)] + 2 * y + ys[Math.min(ys.length - 1, i + 1)]) / 4);
  const points = res.map((p, i) => ({ p, y: ys[i] }));
  let length = 0;
  for (let i = 1; i < points.length; i++) length += points[i].p.distanceTo(points[i - 1].p);
  return { points, length, start: { x: points[0].p.x, y: points[0].y, z: points[0].p.y } };
}

export function pathFromStroke(stroke, H, opts = {}) {
  // stroke: [{x,z}] in world metres (already relative to the mountain)
  const raw = [];
  for (const s of stroke) {
    const v = new THREE.Vector2(s.x, s.z);
    if (!raw.length || raw[raw.length - 1].distanceTo(v) > 0.8) raw.push(v);
  }
  if (raw.length < 2) return null;
  const p = finishPath(raw, H, 3);
  p.width = opts.width ?? 2.4;
  return p;
}

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; k.push(key); v.push(val);
    let i = k.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (v[p] <= v[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; }
  }
  pop() {
    const k = this.k, v = this.v, top = k[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      k[0] = lk; v[0] = lv;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < k.length && v[l] < v[m]) m = l;
        if (r < k.length && v[r] < v[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m;
      }
    }
    return top;
  }
}

function segmentGrid(paths, cell = 10, reach = 9) {
  const map = new Map();
  const key = (i, j) => i * 100003 + j;
  paths.forEach((path, pi) => {
    const points = path.points;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i].p, b = points[i + 1].p;
      const x0 = Math.floor((Math.min(a.x, b.x) - reach) / cell), x1 = Math.floor((Math.max(a.x, b.x) + reach) / cell);
      const z0 = Math.floor((Math.min(a.y, b.y) - reach) / cell), z1 = Math.floor((Math.max(a.y, b.y) + reach) / cell);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = key(x, z);
        if (!map.has(k)) map.set(k, []);
        map.get(k).push([pi, i]);
      }
    }
  });
  return (x, z) => map.get(key(Math.floor(x / cell), Math.floor(z / cell))) || [];
}

// level the ground across every trail (small cut/fill only) and optionally make a summit pad
export function carvePaths(geo, paths, { maxCut = 2.5, maxFill = 2.0, summit = null, padR = 7 } = {}) {
  const pos = geo.getAttribute('position');
  const grid = segmentGrid(paths);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = pos.getY(i);
    let bd = 1e9, by = 0, half = 2;
    for (const [pi, si] of grid(x, z)) {
      const pts = paths[pi].points, a = pts[si], b = pts[si + 1];
      const abx = b.p.x - a.p.x, abz = b.p.y - a.p.y;
      const L2 = abx * abx + abz * abz || 1;
      const t = Math.max(0, Math.min(1, ((x - a.p.x) * abx + (z - a.p.y) * abz) / L2));
      const d = Math.hypot(x - (a.p.x + abx * t), z - (a.p.y + abz * t));
      const hw = (paths[pi].width ?? 2.4) * 0.8;
      if (d - hw < bd - half) { bd = d; by = a.y + (b.y - a.y) * t; half = hw; }
    }
    if (bd < half + 2.5) {
      const k = 1 - smooth(half, half + 2.5, bd);
      const target = y > by ? Math.max(by, y - maxCut) : Math.min(by, y + maxFill);
      y = y + (target - y) * k;
    }
    if (summit) {
      const ds = Math.hypot(x - summit.x, z - summit.z);
      if (ds < padR + 4) {
        const pad = summit.y - 2.2;
        const k = 1 - smooth(padR, padR + 4, ds);
        if (y > pad) y = pad + (y - pad) * (1 - k);
      }
    }
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

// ------------------------------------------------------------------ painted path texture
let _tex = null;
export function makePathTexture(renderer) {
  if (_tex) return _tex;
  const W = 512, Hh = 1024;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d');
  const rnd = mulberry(7);
  const blob = (x, y, rx, ry, col, rot = 0) => {
    for (const oy of [-Hh, 0, Hh]) {
      g.save(); g.translate(x, y + oy); g.rotate(rot); g.fillStyle = col;
      g.beginPath(); g.ellipse(0, 0, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  };
  // how far the dirt reaches across (fraction of half-width), wobbling along the trail; tiles in v
  const edge = (y, side) => {
    const t = (y / Hh) * Math.PI * 2;
    return 0.7 + 0.07 * Math.sin(t * 3 + side * 1.7) + 0.05 * Math.sin(t * 7 + side * 4.1) + 0.03 * Math.sin(t * 13 + side);
  };
  const img = g.createImageData(W, Hh);
  for (let y = 0; y < Hh; y++) {
    const eL = edge(y, 0), eR = edge(y, 1);
    for (let x = 0; x < W; x++) {
      const u = (x / (W - 1)) * 2 - 1;
      const e = u < 0 ? eL : eR;
      const a = Math.abs(u);
      const n = vnoise(x * 0.05, y * 0.05) * 0.6 + vnoise(x * 0.012, y * 0.012) * 0.4;
      // worn, lighter centre and darker compacted edges
      const wear = 1 - smooth(0.0, 0.55, a);
      let r = 146 + 32 * wear + (n - 0.5) * 24, gg = 120 + 27 * wear + (n - 0.5) * 20, b = 100 + 20 * wear + (n - 0.5) * 18;
      // muddy rim just inside the edge
      const rim = smooth(e - 0.22, e - 0.04, a) * (1 - smooth(e - 0.04, e + 0.02, a));
      r -= 28 * rim; gg -= 25 * rim; b -= 14 * rim;
      const jag = (vnoise(x * 0.09, y * 0.09) - 0.5) * 0.1;
      const alpha = 1 - smooth(e - 0.02 + jag, e + 0.09 + jag, a);
      const o = (y * W + x) * 4;
      img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = 255 * alpha;
    }
  }
  g.putImageData(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 240; i++) {
    const x = W / 2 + (rnd() - 0.5) * W * 0.75, y = rnd() * Hh, s = 8 + rnd() * 30;
    const c = rnd() < 0.5 ? `rgba(116,90,74,${0.12 + rnd() * 0.15})` : `rgba(196,170,140,${0.1 + rnd() * 0.15})`;
    blob(x, y, s, s * (0.5 + rnd() * 0.6), c, rnd() * 3);
  }
  // boot tracks
  for (let i = 0; i < 80; i++) {
    const y = (i / 80) * Hh + rnd() * 6, side = i % 2 ? 1 : -1;
    const x = W / 2 + side * (18 + rnd() * 10) + (rnd() - 0.5) * 50;
    blob(x, y, 7 + rnd() * 3, 14 + rnd() * 5, `rgba(98,78,68,${0.16 + rnd() * 0.12})`, (rnd() - 0.5) * 0.4);
  }
  // melt-water streaks
  for (let i = 0; i < 25; i++) {
    const y = rnd() * Hh, x = W / 2 + (rnd() - 0.5) * W * 0.5;
    blob(x, y, 30 + rnd() * 50, 3 + rnd() * 3, `rgba(150,140,172,${0.08 + rnd() * 0.08})`, (rnd() - 0.5) * 0.6);
  }
  // pebbles with a shadow and a highlight
  for (let i = 0; i < 180; i++) {
    const big = rnd() < 0.15;
    const x = W / 2 + (rnd() - 0.5) * W * (big ? 0.95 : 0.7), y = rnd() * Hh;
    const s = big ? 6 + rnd() * 7 : 1.5 + rnd() * 3.5, rot = rnd() * 3;
    blob(x + s * 0.25, y + s * 0.3, s, s * 0.75, 'rgba(70,55,58,0.35)', rot);
    const sh = 120 + rnd() * 50;
    blob(x, y, s, s * 0.75, `rgb(${sh | 0},${(sh * 0.9) | 0},${(sh * 0.88) | 0})`, rot);
    blob(x - s * 0.25, y - s * 0.25, s * 0.5, s * 0.35, `rgba(236,230,242,${0.35 + rnd() * 0.2})`, rot);
  }
  g.globalCompositeOperation = 'source-over';
  // snow creeping in from the edges + a few clumps on the path
  for (let i = 0; i < 70; i++) {
    const side = rnd() < 0.5 ? -1 : 1, y = rnd() * Hh;
    const x = W / 2 + side * W * (0.32 + rnd() * 0.12), s = 8 + rnd() * 26;
    blob(x, y, s * (0.6 + rnd() * 0.5), s, `rgba(240,240,252,${0.75 + rnd() * 0.25})`, rnd() * 3);
  }
  for (let i = 0; i < 8; i++) blob(W / 2 + (rnd() - 0.5) * W * 0.4, rnd() * Hh, 4 + rnd() * 8, 3 + rnd() * 5, 'rgba(236,236,250,0.85)', rnd() * 3);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  _tex = tex;
  return tex;
}

export function pathMaterial(renderer) {
  return new THREE.MeshLambertMaterial({
    map: makePathTexture(renderer), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
}

function hashi(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hashi(i, j) * (1 - u) + hashi(i + 1, j) * u) * (1 - v) + (hashi(i, j + 1) * (1 - u) + hashi(i + 1, j + 1) * u) * v;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ draped ribbon
// H: height map of the ground the trail lies on (after carving)
export function buildPathMesh(path, H) {
  const half = (path.width ?? 2.4) * 1.0;
  const pts = path.points;
  const cols = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1];
  const P = [], UV = [], I = [];
  let dist = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) dist += pts[i].p.distanceTo(pts[i - 1].p);
    const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p;
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    for (const c of cols) {
      const x = pts[i].p.x + n.x * c * half, z = pts[i].p.y + n.y * c * half;
      const y = H.sample(x, z) + 0.14 + (1 - Math.abs(c)) * 0.05;
      P.push(x, y, z);
      UV.push((c + 1) / 2, dist / (half * 4));
    }
  }
  const C = cols.length;
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < C - 1; k++) {
    const a = i * C + k, b = a + 1, c = a + C, d = c + 1;
    I.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const nrm = g.getAttribute('normal');
  let down = 0;
  for (let i = 0; i < nrm.count; i++) if (nrm.getY(i) < 0) down++;
  if (down > nrm.count / 2) {
    for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    g.setIndex(I); g.computeVertexNormals();
  }
  return g;
}

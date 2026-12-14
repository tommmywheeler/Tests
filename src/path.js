import * as THREE from 'three';
import { makeHeightmap } from './stylize.js?v=0.9';

// Trails on a mountain mesh.
//  planPath      : least-cost route (A*) over a height map. Flat snow ledges are cheap, walking
//                  along rock faces is expensive and anything steeper than a walkable grade is
//                  ruled out, so the route finds the ledges itself and wraps around the mountain.
//  pathFromStroke: turns a hand-drawn stroke (editor) into the same trail format.
//  carvePaths    : light touch: levels the ground across trails (small cut/fill) + summit pad.
//  buildPathMesh / buildPebbles: simple faceted low-poly path + a few stones (hiker reference).
//  flattenSummit : level pad on the top for the house.

export function planPath(geo, {
  facing = new THREE.Vector2(0.45, 0.89),
  maxGrade = 0.3,
  res = 220,
  goal: goalPt = null,      // {x, z}: end here (e.g. the summit pad) instead of the highest point
  stopRadius = 4,           // trail stops this far from the goal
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
  let gi = bi % N, gj = Math.floor(bi / N), sy = best;
  if (goalPt) {
    gi = Math.min(N - 2, Math.max(1, Math.round((goalPt.x - H.ox) / cell - 0.5)));
    gj = Math.min(N - 2, Math.max(1, Math.round((goalPt.z - H.oz) / cell - 0.5)));
    sy = hAt(gi, gj);
  }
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
  const path = finishPath(raw, H, 4);
  path.points = path.points.filter((q) => q.p.distanceTo(S) > stopRadius);
  path.summit = { x: S.x, y: sy, z: S.y };
  return path;
}

// smooth a raw xz polyline, resample ~1.6 m, heights from the ground smoothed along the trail
export function finishPath(raw, H, chaikin = 4) {
  let pts = raw;
  // relax the grid staircase / hand jitter first (keeps the ends fixed)
  for (let it = 0; it < 4; it++) {
    pts = pts.map((p, i) => (i === 0 || i === pts.length - 1) ? p : p.clone().multiplyScalar(0.5).add(pts[i - 1].clone().add(pts[i + 1]).multiplyScalar(0.25)));
  }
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
  const p = finishPath(raw, H, 4);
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

// ------------------------------------------------------------------ summit pad
// Flatten the top of the mountain into a pad for the house: a level disc at a height that is
// mostly cut (not built up), blended into the slopes around it.
export function flattenSummit(geo, { radius = 8 } = {}) {
  // Keep the original low-poly triangles: just slice the peak off. The cut height is chosen so
  // the flat cap comes out roughly `radius` metres across; only vertices above it are lowered.
  const H0 = makeHeightmap(geo, 512);
  let best = -1, bi = 0;
  for (let k = 0; k < H0.hm.length; k++) if (H0.hm[k] > best) { best = H0.hm[k]; bi = k; }
  let sx = H0.ox + ((bi % H0.res) + 0.5) * H0.cell, sz = H0.oz + (Math.floor(bi / H0.res) + 0.5) * H0.cell;
  const ring = [];
  for (let a = 0; a < Math.PI * 2; a += 0.15) ring.push(H0.sample(sx + Math.cos(a) * radius, sz + Math.sin(a) * radius));
  ring.sort((x, y) => x - y);
  const padY = ring[Math.floor(ring.length * 0.5)];
  const pos = geo.getAttribute('position');
  let cx = 0, cz = 0, n = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > padY && Math.hypot(pos.getX(i) - sx, pos.getZ(i) - sz) < radius * 3) {
      cx += pos.getX(i); cz += pos.getZ(i); n++;
      pos.setY(i, padY);
    }
  }
  if (n) { sx = cx / n; sz = cz / n; } // centre of the flat cap
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return { x: sx, y: padY, z: sz, radius };
}

// ------------------------------------------------------------------ low-poly path (reference style)
// Simple and flat like the hiker reference: a clean brown band made of big faceted triangles in
// 3 close tones, slightly irregular edges, a few small grey pebbles. Same stylised lighting as the
// mountain.
// tones (sRGB) from the reference: pale worn centre, mid band, darker compacted rim
const T = (arr) => arr.map((c) => new THREE.Color(c));
const CENTRE = T(['#c8ad90', '#c2a587', '#ceb497', '#bc9f82']);
const CENTRE_PATCH = T(['#ad8e70', '#a98a6b']);
const MID = T(['#a88866', '#a28260', '#ad8d6b']);
const RIM = T(['#7c5c47', '#755743', '#83634d']);
const PEBBLE_TONES = T(['#cbc4cb', '#b9b1b9', '#a79fa8', '#d6d0d6']);

export function buildPathMesh(path, H) {
  const half = (path.width ?? 2.4) / 2 + 0.45;
  const pts = path.points;
  const rnd = mulberry(Math.floor(pts[0].p.x * 13 + pts[0].p.y * 7) >>> 0);
  // 9 strips across: rim | mid | centre ... centre | mid | rim
  const cols = [-1, -0.84, -0.64, -0.36, 0, 0.36, 0.64, 0.84, 1];
  const lift = [0.02, 0.06, 0.04, 0.03, 0.03, 0.03, 0.04, 0.06, 0.02]; // rim slightly raised
  const rows = [];
  let wobL = 1, wobR = 1;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p;
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    // edges wander slowly (not per-vertex noise) so the outline is organic, not jagged
    wobL = THREE.MathUtils.clamp(wobL + (rnd() - 0.5) * 0.12, 0.82, 1.15);
    wobR = THREE.MathUtils.clamp(wobR + (rnd() - 0.5) * 0.12, 0.82, 1.15);
    rows.push(cols.map((c, k) => {
      const w = c < 0 ? wobL : wobR;
      const inner = Math.abs(c) > 0 && Math.abs(c) < 1 ? (rnd() - 0.5) * 0.18 : 0;
      const off = (c + inner) * half * w;
      const x = pts[i].p.x + n.x * off, z = pts[i].p.y + n.y * off;
      const y = Math.max(H.sample(x, z), H.sample(x + 0.5, z), H.sample(x - 0.5, z), H.sample(x, z + 0.5), H.sample(x, z - 0.5));
      return new THREE.Vector3(x, y + 0.1 + lift[k], z);
    }));
  }
  const P = [], N = [], C = [], AO = [], SN = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const tri = (a, b, c, tone, ao) => {
    e1.subVectors(b, a); e2.subVectors(c, a); nn.crossVectors(e1, e2).normalize();
    if (nn.y < 0) { const t = b; b = c; c = t; nn.negate(); }
    for (const v of [a, b, c]) { P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); C.push(tone.r, tone.g, tone.b); AO.push(ao); SN.push(0); }
  };
  // blotchy patches: a slow random field along the path decides where the centre is darker
  const patch = [];
  let pv = 0;
  for (let i = 0; i < rows.length; i++) { pv = pv * 0.8 + (rnd() - 0.5) * 0.9; patch.push(pv); }
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < cols.length - 1; k++) {
    const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k], d = rows[i + 1][k + 1];
    const band = Math.max(Math.abs(cols[k]), Math.abs(cols[k + 1]));
    let tone, ao = 1;
    if (band >= 1) { tone = pick(RIM); ao = 0.9; }
    else if (band > 0.7) tone = pick(MID);
    else tone = (patch[i] + (k % 2 ? 0.1 : -0.1) > 0.28) ? pick(CENTRE_PATCH) : pick(CENTRE);
    const t2 = rnd() < 0.6 ? tone : (band >= 1 ? pick(RIM) : band > 0.7 ? pick(MID) : pick(CENTRE));
    if ((i + k) % 2) { tri(a, c, b, tone, ao); tri(b, c, d, t2, ao); } else { tri(a, c, d, tone, ao); tri(a, d, b, t2, ao); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('ao', new THREE.Float32BufferAttribute(AO, 1));
  g.setAttribute('snow', new THREE.Float32BufferAttribute(SN, 1));
  g.computeBoundingSphere();
  return g;
}

// small pale low-poly stones, mostly scattered along the edges (like the reference)
export function buildPebbles(path, H) {
  const half = (path.width ?? 2.4) / 2 + 0.45;
  const rnd = mulberry(99 + path.points.length);
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const items = [];
  let acc = 0, next = 1;
  const pts = path.points;
  for (let i = 1; i < pts.length; i++) {
    acc += pts[i].p.distanceTo(pts[i - 1].p);
    if (acc < next) continue;
    acc = 0; next = 0.4 + rnd() * 1.1;
    const a = pts[i - 1].p, b = pts[i].p;
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    const edge = rnd() < 0.75;
    const side = rnd() < 0.5 ? -1 : 1;
    const off = edge ? side * half * (0.85 + rnd() * 0.45) : (rnd() * 2 - 1) * half * 0.6;
    const along = (rnd() - 0.5) * 1.2;
    const x = b.x - t.y * off + t.x * along, z = b.y + t.x * off + t.y * along;
    const big = rnd() < 0.08;
    items.push({ x, z, y: H.sample(x, z), s: big ? 0.3 + rnd() * 0.25 : 0.07 + rnd() ** 2 * 0.16, r: rnd() * 6, flat: 0.45 + rnd() * 0.3 });
  }
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ flatShading: true }), items.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  items.forEach((it, i) => {
    q.setFromEuler(new THREE.Euler(rnd() * 0.5, it.r, rnd() * 0.5));
    sc.set(it.s * (1 + rnd() * 0.5), it.s * it.flat, it.s);
    m.compose(new THREE.Vector3(it.x, it.y + 0.12 + it.s * it.flat * 0.3, it.z), q, sc);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, PEBBLE_TONES[i % PEBBLE_TONES.length]);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function pathMaterial(styled) {
  styled.polygonOffset = true;
  styled.polygonOffsetFactor = -2;
  styled.polygonOffsetUnits = -4;
  return styled;
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

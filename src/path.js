import * as THREE from 'three';
import { makeHeightmap } from './stylize.js?v=0.6';

// Zig-zag (switchback) trail up a mountain mesh.
//  1. planPath   : walk up the face that looks toward `facing`, crossing the slope at a steady
//                  walkable grade and turning at hairpins. The zig-zag narrows toward the top.
//  2. carvePath  : edit the mountain's own vertices: flatten a bench under the trail and cut a
//                  bank into the slope above it (so it sits IN the mountain, not on top).
//  3. buildPathMesh : a low-poly dirt ribbon with packed-snow shoulders and small rock walls
//                  where the trail crosses steep ground, laid on the bench.

export function planPath(geo, {
  facing = new THREE.Vector2(0.45, 0.89),  // xz direction the trail's face looks toward
  grade = 0.19,                             // rise per metre walked
  widthBase = 40, widthTop = 24,            // half-width of the zig-zag corridor
  hairpinR = 6.5,
  seed = 3,
} = {}) {
  const H = makeHeightmap(geo, 768);
  // summit = highest texel
  let best = -1, bi = 0;
  for (let i = 0; i < H.hm.length; i++) if (H.hm[i] > best) { best = H.hm[i]; bi = i; }
  const S = new THREE.Vector2(H.ox + ((bi % H.res) + 0.5) * H.cell, H.oz + (Math.floor(bi / H.res) + 0.5) * H.cell);
  const sy = best;
  // trail foot: walk from the summit toward `facing` until we're near the ground
  const f = facing.clone().normalize();
  let B = S.clone();
  for (let r = 0; r < 600; r += 1) {
    const p = S.clone().addScaledVector(f, r);
    if (H.sample(p.x, p.y) < 3) { B = S.clone().addScaledVector(f, r - 4); break; }
  }
  const U = S.clone().sub(B).normalize();          // uphill axis
  const L = new THREE.Vector2(U.y, -U.x);          // across the slope
  const span = S.distanceTo(B);
  const pos = (u, l) => B.clone().addScaledVector(U, u).addScaledVector(L, l);

  const pts = [];
  let u = 0, l = 0, dir = 1;
  let h = H.sample(B.x, B.y);
  const h0 = h, rise = sy - 3 - h0;
  const rnd = mulberry(seed);
  let legJitter = 0.85 + rnd() * 0.3;
  for (let step = 0; step < 6000; step++) {
    const prog = THREE.MathUtils.clamp((h - h0) / rise, 0, 1);
    // stop zig-zagging near the top: the last leg heads straight for the summit pad
    if (prog >= 0.97 || u > span - 7) break;
    const W = THREE.MathUtils.lerp(widthBase, widthTop, Math.pow(prog, 0.8)) * legJitter;
    if (Math.abs(l) > W && Math.sign(l) === dir) {
      // hairpin: half circle uphill, reversing direction
      const R = THREE.MathUtils.lerp(hairpinR, 3.6, prog);
      const cu = u + R, n = 14;
      for (let k = 1; k <= n; k++) {
        const a = (k / n) * Math.PI;
        const uu = cu - Math.cos(a) * R;
        const ll = l + dir * Math.sin(a) * R * 0.7;
        h += grade * (Math.PI * R / n);
        pts.push({ p: pos(uu, ll), y: h });
      }
      u = cu + R; dir = -dir; legJitter = 0.8 + rnd() * 0.4;
      continue;
    }
    // walk 1 m across the slope; nudge uphill/downhill to stay close to the graded height
    l += dir * 0.98;
    const want = h + grade;
    let bestU = u, bestE = 1e9;
    for (let du = -1.4; du <= 1.41; du += 0.1) {
      const q = pos(u + du, l);
      const e = Math.abs(H.sample(q.x, q.y) - want) + Math.abs(du) * 0.35;
      if (e < bestE) { bestE = e; bestU = u + du; }
    }
    u = bestU;
    // follow the ground where it's walkable: grade between 6% and 30%
    const q = pos(u, l);
    h = THREE.MathUtils.clamp(H.sample(q.x, q.y), h + 0.06, h + THREE.MathUtils.lerp(0.28, 0.34, prog));
    pts.push({ p: q, y: h });
  }
  // final stretch to the summit: a gentle curve in from the side, ending on the pad
  const last = pts[pts.length - 1];
  const toTop = S.distanceTo(last.p);
  const side = L.clone().multiplyScalar(dir * Math.min(10, toTop * 0.3));
  const mid = last.p.clone().lerp(S, 0.5).add(side);
  const steps = Math.max(4, Math.floor(toTop / 2));
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const p = last.p.clone().multiplyScalar((1 - t) * (1 - t)).add(mid.clone().multiplyScalar(2 * t * (1 - t))).add(S.clone().multiplyScalar(t * t));
    if (p.distanceTo(S) < 3) break;
    pts.push({ p, y: Math.max(last.y, THREE.MathUtils.lerp(last.y, sy - 2.2, t)) });
  }

  // smooth (Chaikin) then resample into ~2.6 m low-poly segments
  let P = pts;
  for (let it = 0; it < 2; it++) {
    const Q = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      Q.push({ p: a.p.clone().lerp(b.p, 0.25), y: a.y * 0.75 + b.y * 0.25 });
      Q.push({ p: a.p.clone().lerp(b.p, 0.75), y: a.y * 0.25 + b.y * 0.75 });
    }
    Q.push(P[P.length - 1]);
    P = Q;
  }
  const out = [P[0]];
  let acc = 0;
  for (let i = 1; i < P.length; i++) {
    acc += P[i].p.distanceTo(P[i - 1].p);
    if (acc >= 2.6) { out.push(P[i]); acc = 0; }
  }
  out.push(P[P.length - 1]);
  // gentle height smoothing, never going downhill
  for (let it = 0; it < 3; it++) for (let i = 1; i < out.length - 1; i++) out[i].y = (out[i - 1].y + out[i].y * 2 + out[i + 1].y) / 4;
  for (let i = 1; i < out.length; i++) out[i].y = Math.max(out[i].y, out[i - 1].y);
  return { points: out, summit: { x: S.x, y: sy, z: S.y }, start: { x: out[0].p.x, y: out[0].y, z: out[0].p.y }, heightmap: H };
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// nearest point on the trail polyline (xz) -> distance + trail height there
function nearest(points, x, z, grid) {
  let bd = 1e9, by = 0;
  const cand = grid ? grid(x, z) : points.map((_, i) => i).slice(0, -1);
  for (const i of cand) {
    const a = points[i], b = points[i + 1];
    if (!b) continue;
    const abx = b.p.x - a.p.x, abz = b.p.y - a.p.y;
    const L2 = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.p.x) * abx + (z - a.p.y) * abz) / L2));
    const dx = x - (a.p.x + abx * t), dz = z - (a.p.y + abz * t);
    const d = Math.hypot(dx, dz);
    if (d < bd) { bd = d; by = a.y + (b.y - a.y) * t; }
  }
  return [bd, by];
}

// spatial hash of segments so carving 90k vertices stays fast
function segmentGrid(points, cell = 12) {
  const map = new Map();
  const key = (i, j) => i * 100003 + j;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i].p, b = points[i + 1].p;
    const x0 = Math.floor((Math.min(a.x, b.x) - 14) / cell), x1 = Math.floor((Math.max(a.x, b.x) + 14) / cell);
    const z0 = Math.floor((Math.min(a.y, b.y) - 14) / cell), z1 = Math.floor((Math.max(a.y, b.y) + 14) / cell);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const k = key(x, z);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(i);
    }
  }
  return (x, z) => map.get(key(Math.floor(x / cell), Math.floor(z / cell))) || [];
}

export function carvePath(geo, path, { half = 2.2, bank = 1.15, bankReach = 9, maxFill = 3.5, padR = 7 } = {}) {
  const pos = geo.getAttribute('position');
  const pts = path.points;
  const grid = segmentGrid(pts);
  const S = path.summit;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = pos.getY(i);
    const [d, py] = nearest(pts, x, z, grid);
    if (d < half + 1.2) {
      const bed = py - 0.25;
      if (y > bed || bed - y < maxFill) y = bed;               // flatten the bench (cut, or small fill)
    } else if (d < half + 1.2 + bankReach && y > py) {
      y = Math.min(y, py - 0.25 + (d - half - 1.2) * bank);    // cut bank above the trail
    }
    // small flat pad on the summit where the trail ends (house goes here later)
    const ds = Math.hypot(x - S.x, z - S.z);
    if (ds < padR + 4) {
      const pad = S.y - 2.2;
      const k = THREE.MathUtils.smoothstep(ds, padR + 4, padR);
      if (y > pad) y = pad + (y - pad) * (1 - k);
    }
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

export function buildPathMesh(path, { half = 2.2, shoulder = 1.1 } = {}) {
  const pts = path.points;
  const rnd = mulberry(11);
  const DIRT = [new THREE.Color('#a8825f'), new THREE.Color('#9c7756'), new THREE.Color('#b08b66')];
  const DIRT_EDGE = [new THREE.Color('#8f6f58'), new THREE.Color('#977660')];
  const SNOW = [new THREE.Color('#eceaf8'), new THREE.Color('#e4e2f4')];
  const ROCK = [new THREE.Color('#7f6f70'), new THREE.Color('#756668')];
  // cross-section offsets (across, up) for each sample: skirtL, shoulderL, edgeL, centre, edgeR, shoulderR, skirtR
  const sections = pts.map((pt, i) => {
    const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(pts.length - 1, i + 1)].p;
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    const w = half * (0.9 + rnd() * 0.22);
    const sh = shoulder * (0.8 + rnd() * 0.5);
    const y = pt.y;
    const prof = [[-(w + sh), -3.5], [-(w + sh), -0.55], [-w, 0.1], [0, 0.16 + rnd() * 0.06], [w, 0.1], [w + sh, -0.55], [w + sh, -3.5]];
    return prof.map(([o, dy]) => new THREE.Vector3(pt.p.x + n.x * o, y + dy, pt.p.y + n.y * o));
  });
  // strip index -> material kind
  const kinds = ['rock', 'snow', 'dirtEdge', 'dirt', 'dirtEdge', 'snow', 'rock'];
  const kindsStrip = ['rock', 'snow', 'dirt', 'dirt', 'snow', 'rock'];
  const P = [], C = [], N = [], SN = [], AO = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const pick = (arr, f) => arr[(f * 2654435761 >>> 0) % arr.length];
  let f = 0;
  const tri = (a, b, c, kind, centreStrip) => {
    e1.subVectors(b, a); e2.subVectors(c, a); nn.crossVectors(e1, e2).normalize();
    if (kind !== 'rock' && nn.y < 0) { const t = b; b = c; c = t; nn.negate(); } // top faces wind upward
    let col;
    if (kind === 'dirt') col = centreStrip ? pick(DIRT, f) : pick(DIRT_EDGE.concat(DIRT), f);
    else if (kind === 'snow') col = pick(SNOW, f);
    else col = pick(ROCK, f);
    for (const v of [a, b, c]) {
      P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); C.push(col.r, col.g, col.b);
      SN.push(kind === 'snow' ? 1 : 0); AO.push(kind === 'rock' ? 0.7 : kind === 'dirt' ? 0.92 : 1);
    }
    f++;
  };
  for (let i = 0; i < sections.length - 1; i++) {
    const A = sections[i], Bs = sections[i + 1];
    for (let s = 0; s < 6; s++) {
      const kind = kindsStrip[s];
      const a0 = A[s], a1 = A[s + 1], b0 = Bs[s], b1 = Bs[s + 1];
      // winding so top faces point up (left-to-right across, forward along)
      tri(a0, b0, a1, kind, s === 2 || s === 3);
      tri(a1, b0, b1, kind, s === 2 || s === 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('snow', new THREE.Float32BufferAttribute(SN, 1));
  g.setAttribute('ao', new THREE.Float32BufferAttribute(AO, 1));
  g.computeBoundingSphere();
  return g;
}

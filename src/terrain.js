import * as THREE from 'three';

// Palette (sRGB). Neutral rock/earth only — snow, grass and textures come later.
const PALETTE = {
  ground: new THREE.Color('#c2bbc9'),   // shelf tops / valley floor: muted lavender-grey (snow goes here later)
  slope: new THREE.Color('#9c8e9b'),    // in-between
  rock: new THREE.Color('#7c5c62'),     // cliff bands: the concept's purple-brown rock
  rockHigh: new THREE.Color('#87686c'), // high crags, a touch warmer/lighter
  bed: new THREE.Color('#6f6a78'),      // river / stream bed
};

export async function loadTerrain(base = './assets/') {
  // cache-bust: GitHub Pages caches files for ~10 min, and a stale terrain.bin paired with a
  // fresh terrain.json (or new code) renders the wrong world
  const bust = '?t=' + Date.now();
  const meta = await (await fetch(base + 'terrain.json' + bust, { cache: 'no-store' })).json();
  const buf = await (await fetch(base + 'terrain.bin' + bust, { cache: 'no-store' })).arrayBuffer();
  const dv = new DataView(buf);
  const nV = dv.getUint32(4, true), nF = dv.getUint32(8, true);
  const pos = new Float32Array(buf, 12, nV * 3);
  const idx = new Uint32Array(buf, 12 + nV * 12, nF * 3);

  const grids = {};
  for (const [k, g] of Object.entries(meta.grids)) {
    const b = await (await fetch(base + g.file + bust, { cache: 'no-store' })).arrayBuffer();
    grids[k] = { ...g, data: new Float32Array(b) };
  }
  return { meta, pos, idx, grids };
}

function hash(i) {
  let x = (i * 374761393) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

// Distance from a point to the trail polyline (x/z)
function trailDist(x, z, trail) {
  let best = 1e9;
  for (let i = 0; i < trail.length - 1; i++) {
    const [ax, az] = trail[i], [bx, bz] = trail[i + 1];
    const abx = bx - ax, abz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz)));
    const dx = x - (ax + abx * t), dz = z - (az + abz * t);
    best = Math.min(best, Math.hypot(dx, dz));
  }
  return best;
}

// Non-indexed, one colour + one normal per facet = crisp low-poly shading.
export function buildTerrainMesh({ meta, pos, idx }) {
  const nF = idx.length / 3;
  const P = new Float32Array(nF * 9);
  const N = new Float32Array(nF * 9);
  const C = new Float32Array(nF * 9);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  const col = new THREE.Color(), tmp = new THREE.Color();
  const half = meta.chunk / 2;

  for (let f = 0; f < nF; f++) {
    const i0 = idx[f * 3], i1 = idx[f * 3 + 1], i2 = idx[f * 3 + 2];
    a.fromArray(pos, i0 * 3); b.fromArray(pos, i1 * 3); c.fromArray(pos, i2 * 3);
    e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize();
    if (n.y < 0) n.negate();
    const cy = (a.y + b.y + c.y) / 3, cx = (a.x + b.x + c.x) / 3, cz = (a.z + b.z + c.z) / 3;

    const slope = n.y; // 1 = flat
    const steep = THREE.MathUtils.smoothstep(0.88, 0.7, slope);
    col.copy(PALETTE.ground).lerp(PALETTE.slope, THREE.MathUtils.smoothstep(0.95, 0.88, slope));
    tmp.copy(PALETTE.rock).lerp(PALETTE.rockHigh, THREE.MathUtils.smoothstep(40, 140, cy));
    col.lerp(tmp, steep);

    if (Math.max(Math.abs(cx), Math.abs(cz)) < half + 40) {
      const rd = Math.min(trailDist(cx, cz, meta.river), trailDist(cx, cz, meta.stream));
      if (rd < 6) col.lerp(PALETTE.bed, 0.7 * (1 - rd / 6));
    }

    // per-facet brightness jitter, stronger on rock
    const j = (hash(f) - 0.5) * (0.035 + 0.02 * steep);
    col.offsetHSL(0, 0, j);
    tmp.copy(col); // THREE.Color already stores linear values

    for (let k = 0; k < 3; k++) {
      const vi = [i0, i1, i2][k];
      P[f * 9 + k * 3] = pos[vi * 3];
      P[f * 9 + k * 3 + 1] = pos[vi * 3 + 1];
      P[f * 9 + k * 3 + 2] = pos[vi * 3 + 2];
      N[f * 9 + k * 3] = n.x; N[f * 9 + k * 3 + 1] = n.y; N[f * 9 + k * 3 + 2] = n.z;
      C[f * 9 + k * 3] = tmp.r; C[f * 9 + k * 3 + 1] = tmp.g; C[f * 9 + k * 3 + 2] = tmp.b;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Bilinear height lookup from the baked collision grids.
export function makeHeightSampler(grids) {
  const sample = (g, x, z) => {
    const fx = (x - g.origin) / g.step, fz = (z - g.origin) / g.step;
    if (fx < 0 || fz < 0 || fx >= g.n - 1 || fz >= g.n - 1) return null;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const d = g.data, n = g.n;
    const h00 = d[iz * n + ix], h10 = d[iz * n + ix + 1], h01 = d[(iz + 1) * n + ix], h11 = d[(iz + 1) * n + ix + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
  };
  return (x, z) => sample(grids.near, x, z) ?? sample(grids.far, x, z) ?? 0;
}

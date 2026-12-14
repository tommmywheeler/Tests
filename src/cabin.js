import * as THREE from 'three';
import { OBJLoader } from 'three/addons/OBJLoader.js';

// Copperwood Cabin, restyled to match the mountain:
//  - every triangle gets one flat colour: the texture under it is averaged, clustered into a
//    small palette (k-means) and nudged toward the concept's muted, cool-lit browns
//  - roof faces get a snow cap
//  - the two front window frames were filled in with wall: glass panes (warm, glowing) with a
//    cross of glazing bars are added inside them

// window openings in the model's own units, measured from an orthographic front view
const WINDOWS = [
  { x0: -0.25, x1: -0.155, y0: -0.121, y1: -0.013 },
  { x0: 0.126, x1: 0.242, y0: -0.121, y1: -0.013 },
];

export async function loadCabin(url, texUrl, { size = 14 } = {}) {
  const [obj, img] = await Promise.all([new OBJLoader().loadAsync(url), new THREE.ImageLoader().loadAsync(texUrl)]);
  let geo = null;
  obj.traverse((o) => { if (o.isMesh && !geo) geo = o.geometry; });
  geo = geo.index ? geo.toNonIndexed() : geo;

  // --- glass panes (in raw model coordinates, before scaling)
  const probe = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const glassP = [], barP = [];
  for (const w of WINDOWS) {
    const cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
    ray.set(new THREE.Vector3(cx, cy, 2), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(probe)[0];
    const z = (hit ? hit.point.z : 0.3) + 0.006;
    quad(glassP, w.x0, w.y0, w.x1, w.y1, z);
    const t = 0.006, mx = cx, my = cy;
    quad(barP, mx - t, w.y0, mx + t, w.y1, z + 0.004);
    quad(barP, w.x0, my - t, w.x1, my + t, z + 0.004);
  }

  // --- remove exact duplicate faces (Meshy sometimes stacks two copies of a face -> flicker)
  {
    const p0 = geo.getAttribute('position'), u0 = geo.getAttribute('uv');
    const seen = new Set(), keepP = [], keepU = [];
    for (let f = 0; f < p0.count / 3; f++) {
      const vs = [0, 1, 2].map((k) => [p0.getX(f * 3 + k), p0.getY(f * 3 + k), p0.getZ(f * 3 + k)].map((v) => v.toFixed(4)).join(','));
      const key = vs.slice().sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      for (let k = 0; k < 3; k++) { keepP.push(p0.getX(f * 3 + k), p0.getY(f * 3 + k), p0.getZ(f * 3 + k)); keepU.push(u0.getX(f * 3 + k), u0.getY(f * 3 + k)); }
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(keepP, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(keepU, 2));
    probe.geometry = geo;
  }
  // --- flat colours from the texture
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  const n = pos.count / 3;
  const S = 1024, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, S, S);
  const px = cx.getImageData(0, 0, S, S).data;
  const W = [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]];
  const avg = new Float32Array(n * 3), normal = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < n; f++) {
    let r = 0, g = 0, bl = 0;
    for (const w of W) {
      const u = uv.getX(f * 3) * w[0] + uv.getX(f * 3 + 1) * w[1] + uv.getX(f * 3 + 2) * w[2];
      const v = uv.getY(f * 3) * w[0] + uv.getY(f * 3 + 1) * w[1] + uv.getY(f * 3 + 2) * w[2];
      const x = Math.min(S - 1, Math.max(0, Math.floor(u * S))), y = Math.min(S - 1, Math.max(0, Math.floor((1 - v) * S)));
      const i = (y * S + x) * 4;
      r += px[i]; g += px[i + 1]; bl += px[i + 2];
    }
    avg[f * 3] = r / W.length; avg[f * 3 + 1] = g / W.length; avg[f * 3 + 2] = bl / W.length;
    a.fromBufferAttribute(pos, f * 3); b.fromBufferAttribute(pos, f * 3 + 1); c.fromBufferAttribute(pos, f * 3 + 2);
    normal.push(new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize());
  }
  const { labels, centres } = kmeans(avg, n, 6);
  const palette = centres.map((cc) => stylise(new THREE.Color().setRGB(cc[0] / 255, cc[1] / 255, cc[2] / 255, THREE.SRGBColorSpace)));
  const SNOW = new THREE.Color('#eef0fb'), SNOW2 = new THREE.Color('#e4e6f6');

  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const roofY = bb.min.y + (bb.max.y - bb.min.y) * 0.5;
  // which faces see the sky? (ray straight up hits nothing) -> those get snow, normal up
  const skyRay = new THREE.Raycaster();
  const isSky = (f) => {
    const p = new THREE.Vector3();
    for (let k = 0; k < 3; k++) p.add(new THREE.Vector3().fromBufferAttribute(pos, f * 3 + k));
    p.multiplyScalar(1 / 3);
    skyRay.set(p.add(new THREE.Vector3(0, 0.004, 0)), new THREE.Vector3(0, 1, 0));
    return skyRay.intersectObject(probe).length === 0;
  };
  const P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9);
  for (let f = 0; f < n; f++) {
    const nn = normal[f];
    const cy = (pos.getY(f * 3) + pos.getY(f * 3 + 1) + pos.getY(f * 3 + 2)) / 3;
    let col = palette[labels[f]].clone();
    if (Math.abs(nn.y) > 0.4 && cy > roofY && isSky(f)) {                       // snow on the roof
      col = (f % 3 ? SNOW : SNOW2).clone();
      if (nn.y < 0) nn.negate();
    }
    col.offsetHSL(0, 0, ((hash(f) % 1000) / 1000 - 0.5) * 0.03);
    for (let k = 0; k < 3; k++) {
      const o = f * 9 + k * 3;
      P[o] = pos.getX(f * 3 + k); P[o + 1] = pos.getY(f * 3 + k); P[o + 2] = pos.getZ(f * 3 + k);
      N[o] = nn.x; N[o + 1] = nn.y; N[o + 2] = nn.z;
      C[o] = col.r; C[o + 1] = col.g; C[o + 2] = col.b;
    }
  }
  const flat = new THREE.BufferGeometry();
  flat.setAttribute('position', new THREE.BufferAttribute(P, 3));
  flat.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  flat.setAttribute('color', new THREE.BufferAttribute(C, 3));

  const glass = new THREE.BufferGeometry();
  glass.setAttribute('position', new THREE.Float32BufferAttribute(glassP, 3));
  glass.computeVertexNormals();
  const bars = new THREE.BufferGeometry();
  bars.setAttribute('position', new THREE.Float32BufferAttribute(barP, 3));
  bars.computeVertexNormals();

  // centre, base at y=0, scale to metres (same transform for all parts)
  const s = size / Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
  const m = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2));
  for (const g of [flat, glass, bars]) { g.applyMatrix4(m); g.computeBoundingSphere(); }

  const group = new THREE.Group();
  const body = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  body.castShadow = body.receiveShadow = true;
  const glassMesh = new THREE.Mesh(glass, new THREE.MeshLambertMaterial({ color: '#ffcf86', emissive: '#ffb24d', emissiveIntensity: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  const barMesh = new THREE.Mesh(bars, new THREE.MeshLambertMaterial({ color: '#4a3229', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  group.add(body, glassMesh, barMesh);
  group.userData.height = (bb.max.y - bb.min.y) * s;
  group.userData.footprint = size;
  return group;
}

function quad(arr, x0, y0, x1, y1, z) {
  arr.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
}

// muted, slightly cooler and darker browns like the concept art (Meshy's are very orange)
function stylise(c) {
  const hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  hsl.h = hsl.h * 0.85 + 0.02 * 0.15; // nudge toward red-brown
  hsl.s *= 0.48;
  hsl.l = Math.min(0.6, hsl.l * 0.9);
  return new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l, THREE.SRGBColorSpace);
}

function kmeans(data, n, k, iters = 12) {
  // init: spread over brightness
  const idx = [...Array(n).keys()].sort((i, j) => (data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2]) - (data[j * 3] + data[j * 3 + 1] + data[j * 3 + 2]));
  let centres = [...Array(k).keys()].map((i) => { const p = idx[Math.floor(((i + 0.5) / k) * n)]; return [data[p * 3], data[p * 3 + 1], data[p * 3 + 2]]; });
  const labels = new Int32Array(n);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) {
      let bd = 1e18, bi = 0;
      for (let j = 0; j < k; j++) {
        const d = (data[i * 3] - centres[j][0]) ** 2 + (data[i * 3 + 1] - centres[j][1]) ** 2 + (data[i * 3 + 2] - centres[j][2]) ** 2;
        if (d < bd) { bd = d; bi = j; }
      }
      labels[i] = bi;
    }
    const sum = centres.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) { const s = sum[labels[i]]; s[0] += data[i * 3]; s[1] += data[i * 3 + 1]; s[2] += data[i * 3 + 2]; s[3]++; }
    centres = sum.map((s, j) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : centres[j]));
  }
  return { labels, centres };
}

function hash(i) { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return x >>> 0; }

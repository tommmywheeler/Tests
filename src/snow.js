import * as THREE from 'three';

// Snow by formula (no texture needed). Per triangle:
//
//   flatness   f = n.y                       (1 = flat ground, 0 = vertical cliff)
//   height     h = centroid height / mountain height   (0 = foot, 1 = summit)
//   shade      s = how much the face turns away from the sun (shaded faces keep snow)
//   noise      r = smooth 3D noise at the face (-1..1), so snow edges aren't contour lines
//
//   threshold  t = slope - altitude * h - shadeBonus * s + noise * r  (+ lift below the snow line)
//
//   snow           if f > t
//   dusted rock    if f > t - dust        (a lighter rock: a thin dusting on steep-ish faces)
//   rock           otherwise
//
// then smoothing passes (a lone face takes its neighbours' class), and finally a patch clean-up:
// every connected patch of rock is measured, and any patch smaller than `minRock` m^2 whose border
// is (almost) all snow becomes snow. Big rock bands and cliffs are untouched.

export const SNOW_DEFAULTS = {
  // tuned by hand in /test 3
  slope: 0.95,       // how flat a face must be to hold snow at the foot
  altitude: 0.5,     // higher up, steeper faces hold snow too
  shade: 0,          // faces turned away from the sun keep a bit more
  noise: 0,          // breaks up the snow edges
  dust: 0,           // width of the 'dusted rock' band
  snowline: 0,       // below this fraction of the height, less snow
  smooth: 3,         // majority-filter passes (0-3)
  minRock: 120,      // rock patches smaller than this (m^2) that are surrounded by snow become snow
  facet: 20,         // group neighbouring triangles that face within this many degrees into one facet (0 = off)
};

const SNOW = [new THREE.Color('#f1f0fb'), new THREE.Color('#ebeaf8'), new THREE.Color('#f4f2fc')];
const DUST = [new THREE.Color('#b3a6ac'), new THREE.Color('#aa9da4')];
const ROCK = [new THREE.Color('#8c7c7a'), new THREE.Color('#857471'), new THREE.Color('#91817d')];

export function buildSnowMountain(srcGeo, { sunDir = new THREE.Vector3(0.75, 0.5, 0.4) } = {}) {
  const pos = srcGeo.getAttribute('position');
  const n = pos.count / 3;
  const P = new Float32Array(n * 9), N = new Float32Array(n * 9);
  const face = []; // per face: normal, centroid
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let maxY = 0;
  for (let f = 0; f < n; f++) {
    a.fromBufferAttribute(pos, f * 3); b.fromBufferAttribute(pos, f * 3 + 1); c.fromBufferAttribute(pos, f * 3 + 2);
    const nn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    let vs = [a.clone(), b.clone(), c.clone()];
    if (nn.y < 0) { nn.negate(); vs = [vs[0], vs[2], vs[1]]; }
    vs.forEach((v, k) => { P.set([v.x, v.y, v.z], f * 9 + k * 3); N.set([nn.x, nn.y, nn.z], f * 9 + k * 3); });
    const cen = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    face.push({ n: nn, c: cen });
    maxY = Math.max(maxY, a.y, b.y, c.y);
  }
  // neighbours (faces sharing an edge) for the smoothing pass
  const key = (v) => `${v[0].toFixed(3)},${v[1].toFixed(3)},${v[2].toFixed(3)}`;
  const edgeMap = new Map();
  for (let f = 0; f < n; f++) {
    const vk = [0, 1, 2].map((k) => key([P[f * 9 + k * 3], P[f * 9 + k * 3 + 1], P[f * 9 + k * 3 + 2]]));
    for (let k = 0; k < 3; k++) {
      const e = [vk[k], vk[(k + 1) % 3]].sort().join('|');
      if (!edgeMap.has(e)) edgeMap.set(e, []);
      edgeMap.get(e).push(f);
    }
  }
  const nbr = Array.from({ length: n }, () => []);
  for (const fs of edgeMap.values()) if (fs.length === 2) { nbr[fs[0]].push(fs[1]); nbr[fs[1]].push(fs[0]); }

  const area = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    const ax = P[f * 9], ay = P[f * 9 + 1], az = P[f * 9 + 2];
    const e1 = new THREE.Vector3(P[f * 9 + 3] - ax, P[f * 9 + 4] - ay, P[f * 9 + 5] - az);
    const e2 = new THREE.Vector3(P[f * 9 + 6] - ax, P[f * 9 + 7] - ay, P[f * 9 + 8] - az);
    area[f] = e1.cross(e2).length() / 2;
  }

  // facets: grow regions of neighbouring triangles whose normals stay within `tol` degrees of
  // the region's (area-weighted) average normal. Snow/rock is then decided per facet.
  const regionCache = new Map();
  function facets(tol) {
    if (regionCache.has(tol)) return regionCache.get(tol);
    const reg = new Int32Array(n).fill(-1);
    const cosT = Math.cos(THREE.MathUtils.degToRad(tol));
    const order = [...Array(n).keys()].sort((x, y) => area[y] - area[x]);
    const regions = [];
    for (const seed of order) {
      if (reg[seed] >= 0) continue;
      const id = regions.length;
      const sum = face[seed].n.clone().multiplyScalar(area[seed]);
      const mean = face[seed].n.clone();
      const members = [seed];
      reg[seed] = id;
      const queue = [seed];
      while (queue.length) {
        const f = queue.shift();
        for (const g of nbr[f]) {
          if (reg[g] >= 0) continue;
          if (face[g].n.dot(mean) < cosT) continue;
          reg[g] = id; members.push(g); queue.push(g);
          sum.addScaledVector(face[g].n, area[g]);
          mean.copy(sum).normalize();
        }
      }
      let a = 0, cy = 0;
      for (const f of members) { a += area[f]; cy += face[f].c.y * area[f]; }
      regions.push({ members, n: mean.clone(), y: cy / a, area: a });
    }
    const out = { reg, regions };
    regionCache.set(tol, out);
    return out;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const C = new Float32Array(n * 9), SN = new Float32Array(n * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('snow', new THREE.BufferAttribute(SN, 1));
  geo.computeBoundingSphere();

  const sun = sunDir.clone().setY(0).normalize();
  const cls = new Uint8Array(n);
  const stats = { snow: 0, dust: 0, rock: 0 };

  function recolor(p = SNOW_DEFAULTS) {
    for (let f = 0; f < n; f++) {
      const { n: nn, c: cen } = face[f];
      const h = Math.max(0, cen.y / maxY);
      const shade = Math.max(0, -(nn.x * sun.x + nn.z * sun.z)) * (1 - nn.y);
      const r = vnoise3(cen.x / 22, cen.y / 22, cen.z / 22) * 2 - 1;
      let t = p.slope - p.altitude * h - p.shade * shade + p.noise * r;
      if (h < p.snowline) t += 0.25 * (1 - h / Math.max(1e-3, p.snowline));
      cls[f] = nn.y > t ? 2 : nn.y > t - p.dust ? 1 : 0;
    }
    if (p.facet > 0) {
      const { regions } = facets(p.facet);
      for (const r of regions) {
        const h = Math.max(0, r.y / maxY);
        const shade = Math.max(0, -(r.n.x * sun.x + r.n.z * sun.z)) * (1 - r.n.y);
        let t = p.slope - p.altitude * h - p.shade * shade;
        if (h < p.snowline) t += 0.25 * (1 - h / Math.max(1e-3, p.snowline));
        const k = r.n.y > t ? 2 : r.n.y > t - p.dust ? 1 : 0;
        for (const f of r.members) cls[f] = k;
      }
    }
    for (let pass = 0; pass < p.smooth; pass++) {
      const next = cls.slice();
      for (let f = 0; f < n; f++) {
        const cnt = [0, 0, 0];
        for (const g of nbr[f]) cnt[cls[g]]++;
        const best = cnt.indexOf(Math.max(...cnt));
        if (nbr[f].length >= 2 && cnt[best] >= 2 && cnt[cls[f]] === 0) next[f] = best; // only flip isolated faces
      }
      cls.set(next);
    }
    // patch clean-up: small rock patches surrounded by snow -> snow
    if (p.minRock > 0) {
      const comp = new Int32Array(n).fill(-1);
      for (let f0 = 0; f0 < n; f0++) {
        if (cls[f0] === 2 || comp[f0] >= 0) continue;
        const stack = [f0], members = [];
        comp[f0] = f0;
        let a = 0, border = 0, borderSnow = 0;
        while (stack.length) {
          const f = stack.pop();
          members.push(f); a += area[f];
          for (const g of nbr[f]) {
            if (cls[g] === 2) { border++; borderSnow++; }
            else if (comp[g] < 0) { comp[g] = f0; stack.push(g); }
          }
          if (nbr[f].length < 3) border++;              // touches the mesh edge: counts as not-snow
        }
        if (a < p.minRock && border > 0 && borderSnow / border >= 0.85) for (const f of members) cls[f] = 2;
      }
    }
    stats.snow = stats.dust = stats.rock = 0;
    for (let f = 0; f < n; f++) {
      const k = cls[f];
      const set = k === 2 ? SNOW : k === 1 ? DUST : ROCK;
      const col = set[(f * 2654435761 >>> 0) % set.length];
      for (let v = 0; v < 3; v++) { C[f * 9 + v * 3] = col.r; C[f * 9 + v * 3 + 1] = col.g; C[f * 9 + v * 3 + 2] = col.b; }
      SN[f * 3] = SN[f * 3 + 1] = SN[f * 3 + 2] = k === 2 ? 1 : 0;
      stats[k === 2 ? 'snow' : k === 1 ? 'dust' : 'rock']++;
    }
    geo.getAttribute('color').needsUpdate = true;
    geo.getAttribute('snow').needsUpdate = true;
    return stats;
  }
  recolor();
  return { geo, recolor, stats, faces: n };
}

// live tuning panel
export function snowPanel(onChange, params = { ...SNOW_DEFAULTS }) {
  const el = document.createElement('div');
  el.id = 'snowpanel';
  el.className = 'hidden';
  el.innerHTML = `
    <style>
      #snowpanel { position: fixed; right: 14px; top: 14px; width: 280px; background: rgba(26,24,44,.84); color: #f1edfb; border-radius: 12px;
        padding: 14px; font: 12.5px system-ui, -apple-system, Segoe UI, sans-serif; backdrop-filter: blur(8px); z-index: 5; user-select: none; }
      #snowpanel h2 { margin: 0 0 8px; font-size: 14px; }
      #snowpanel .f { font: 11.5px ui-monospace, Menlo, Consolas, monospace; background: rgba(255,255,255,.07); border-radius: 6px; padding: 7px 8px; margin-bottom: 10px; line-height: 1.5; }
      #snowpanel label { display: grid; grid-template-columns: 78px 1fr 40px; align-items: center; gap: 6px; margin: 5px 0; }
      #snowpanel input { accent-color: #e9a86a; }
      #snowpanel .v { text-align: right; font-variant-numeric: tabular-nums; opacity: .85; }
      #snowpanel .st { margin-top: 8px; color: #ffd9a8; }
      #snowpanel button { margin-top: 8px; width: 100%; background: rgba(255,255,255,.08); color: inherit; border: 1px solid rgba(255,255,255,.14); border-radius: 7px; padding: 6px; cursor: pointer; font: inherit; }
    </style>
    <h2>Snow formula</h2>
    <label style="grid-template-columns:78px 1fr"><span>mesh</span><select id="sp-mesh" style="background:#2b2840;color:#f1edfb;border:1px solid rgba(255,255,255,.15);border-radius:6px;padding:3px">
      <option value="clean">tidied · 7k triangles</option><option value="4k">tidied · 4k triangles</option><option value="full">original · 18.6k triangles</option></select></label>
    <div class="f">t = slope − altitude·h − shade·s + noise·r<br>snow if n.y &gt; t · dusted if n.y &gt; t − dust · else rock<br>rock patches &lt; minRock m² inside snow → snow<br>facet &gt; 0: decide per facet (triangles facing within facet°)</div>
    <div id="sp-rows"></div>
    <div class="st" id="sp-stats"></div>
    <button id="sp-reset">Reset to defaults</button>`;
  document.body.appendChild(el);
  const rows = el.querySelector('#sp-rows');
  const meshSel = el.querySelector('#sp-mesh');
  const q = new URLSearchParams(location.search);
  meshSel.value = q.get('mesh') || 'clean';
  meshSel.addEventListener('change', () => { q.set('mesh', meshSel.value); location.search = q.toString() + '#test3'; });
  meshSel.addEventListener('keydown', (e) => e.stopPropagation());
  const spec = [
    ['slope', 0.4, 0.95, 0.01], ['altitude', 0, 0.5, 0.01], ['shade', 0, 0.3, 0.01],
    ['noise', 0, 0.2, 0.01], ['dust', 0, 0.3, 0.01], ['snowline', 0, 0.4, 0.01], ['smooth', 0, 3, 1],
    ['minRock', 0, 400, 5], ['facet', 0, 40, 1],
  ];
  const inputs = {};
  for (const [k, mn, mx, st] of spec) {
    const lab = document.createElement('label');
    lab.innerHTML = `<span>${k}</span><input type="range" min="${mn}" max="${mx}" step="${st}"><span class="v"></span>`;
    const inp = lab.querySelector('input'), v = lab.querySelector('.v');
    inp.value = params[k]; v.textContent = (+params[k]).toFixed(st < 1 ? 2 : 0) + (k === 'minRock' ? ' m²' : k === 'facet' ? '°' : '');
    inp.addEventListener('input', () => { params[k] = +inp.value; v.textContent = (+inp.value).toFixed(st < 1 ? 2 : 0) + (k === 'minRock' ? ' m²' : k === 'facet' ? '°' : ''); onChange(params); });
    inp.addEventListener('keydown', (e) => e.stopPropagation());
    rows.appendChild(lab);
    inputs[k] = [inp, v, st];
  }
  el.querySelector('#sp-reset').addEventListener('click', () => {
    Object.assign(params, SNOW_DEFAULTS);
    for (const [k, [inp, v, st]] of Object.entries(inputs)) { inp.value = params[k]; v.textContent = (+params[k]).toFixed(st < 1 ? 2 : 0); }
    onChange(params);
  });
  return {
    el, params,
    show(on) { el.classList.toggle('hidden', !on); },
    stats(s, n) { el.querySelector('#sp-stats').textContent = `${Math.round(s.snow / n * 100)}% snow · ${Math.round(s.dust / n * 100)}% dusted · ${Math.round(s.rock / n * 100)}% rock`; },
  };
}

function h3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v),
           L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w);
}

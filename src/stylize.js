import * as THREE from 'three';

// Stylised look for flat-coloured low-poly meshes, aimed at the reference render:
//  - baked ambient occlusion per vertex (horizon-based, from a top-down height map of the mesh)
//    -> soft dark crevices, gradients across facets like a painted render
//  - rock gets a vertical gradient: cooler/darker low down, warmer/lighter near the top
//  - snow in occlusion turns lavender instead of grey (the reference's blue-violet snow shadows)
//  - very subtle large-scale value noise so big flat faces aren't dead flat
//  - a small ambient lift so shadows stay soft and readable

export function makeHeightmap(geo, res = 512) {
  const pos = geo.getAttribute('position');
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const size = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.02;
  const ox = (bb.min.x + bb.max.x) / 2 - size / 2, oz = (bb.min.z + bb.max.z) / 2 - size / 2;
  const cell = size / res;
  const hm = new Float32Array(res * res).fill(-1);
  for (let i = 0; i < pos.count; i += 3) {
    const X = [], Z = [], Y = [];
    for (let k = 0; k < 3; k++) {
      X.push((pos.getX(i + k) - ox) / cell); Z.push((pos.getZ(i + k) - oz) / cell); Y.push(pos.getY(i + k));
    }
    const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(res - 1, Math.ceil(Math.max(...X)));
    const z0 = Math.max(0, Math.floor(Math.min(...Z))), z1 = Math.min(res - 1, Math.ceil(Math.max(...Z)));
    const d = (Z[1] - Z[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Z[0] - Z[2]);
    if (Math.abs(d) < 1e-9) continue;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const a = ((Z[1] - Z[2]) * (x - X[2]) + (X[2] - X[1]) * (z - Z[2])) / d;
      const b = ((Z[2] - Z[0]) * (x - X[2]) + (X[0] - X[2]) * (z - Z[2])) / d;
      const g = 1 - a - b;
      if (a < -1e-3 || b < -1e-3 || g < -1e-3) continue;
      const y = a * Y[0] + b * Y[1] + g * Y[2];
      if (y > hm[z * res + x]) hm[z * res + x] = y;
    }
  }
  const at = (ix, iz) => Math.max(0, hm[Math.min(res - 1, Math.max(0, iz)) * res + Math.min(res - 1, Math.max(0, ix))]);
  // bilinear sample in world metres
  const sample = (x, z) => {
    const fx = (x - ox) / cell - 0.5, fz = (z - oz) / cell - 0.5;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    return (at(ix, iz) * (1 - tx) + at(ix + 1, iz) * tx) * (1 - tz) + (at(ix, iz + 1) * (1 - tx) + at(ix + 1, iz + 1) * tx) * tz;
  };
  return { hm, res, ox, oz, cell, size, sample };
}

export function bakeAO(geo, { res = 512, dirs = 16, strength = 1.15 } = {}) {
  const pos = geo.getAttribute('position');
  const { hm, ox, oz, cell } = makeHeightmap(geo, res);
  const H = (x, z) => {
    const fx = (x - ox) / cell, fz = (z - oz) / cell;
    const ix = Math.min(res - 1, Math.max(0, Math.round(fx))), iz = Math.min(res - 1, Math.max(0, Math.round(fz)));
    return Math.max(0, hm[iz * res + ix]);
  };

  // horizon AO: how much of the sky each vertex can see around it
  const steps = [1.5, 3, 5, 8, 12, 18, 26, 38, 55];
  const dirsXZ = [];
  for (let k = 0; k < dirs; k++) dirsXZ.push([Math.cos((k / dirs) * Math.PI * 2), Math.sin((k / dirs) * Math.PI * 2)]);
  const ao = new Float32Array(pos.count);
  const cache = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
    const c = cache.get(key);
    if (c !== undefined) { ao[i] = c; continue; }
    let occ = 0;
    for (const [dx, dz] of dirsXZ) {
      let maxSin = 0;
      for (const r of steps) {
        const h = H(x + dx * r * cell * 2, z + dz * r * cell * 2) - y - 0.5;
        if (h > 0) { const s = h / Math.hypot(h, r * cell * 2); if (s > maxSin) maxSin = s; }
      }
      occ += maxSin;
    }
    const v = Math.max(0, Math.min(1, 1 - (occ / dirs) * strength));
    cache.set(key, v);
    ao[i] = v;
  }
  geo.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  return ao;
}

export function styledMaterial({ height = 125 } = {}) {
  return applyStyle(new THREE.MeshLambertMaterial({ vertexColors: true }), height);
}

// Cel-shaded version: three hard light bands (toon ramp) + the same colour/AO treatment
export function toonMaterial({ height = 125 } = {}) {
  const ramp = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 255, 255, 255, 255]), 3, 1);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return applyStyle(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), height);
}

export function applyStyle(mat, height = 125) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uH = { value: height };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float ao; attribute float snow;
        varying float vAO; varying float vSnow; varying vec3 vWPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vAO = ao; vSnow = snow;
        vWPos = transformed; // model-local position`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uH;
        varying float vAO; varying float vSnow; varying vec3 vWPos;
        float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vnoise(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 lp = vWPos;
          float hN = clamp(lp.y / uH, 0.0, 1.0);
          float n = (vnoise(lp * 0.03) - 0.5) * 0.10 + (vnoise(lp * 0.11) - 0.5) * 0.05;
          // rock: cool + darker at the foot, warm + lighter toward the summit
          vec3 rockGrad = mix(vec3(0.74, 0.72, 0.86), vec3(1.10, 1.02, 0.96), smoothstep(0.0, 0.9, hN));
          vec3 snowGrad = mix(vec3(0.93, 0.93, 1.0), vec3(1.02, 1.0, 1.0), hN);
          diffuseColor.rgb *= mix(rockGrad, snowGrad, vSnow) * (1.0 + n);
          // ambient occlusion: dark violet crevices on rock, lavender on snow
          float o = smoothstep(0.15, 0.95, vAO);
          vec3 rockAO = mix(vec3(0.42, 0.40, 0.55), vec3(1.0), o);
          vec3 snowAO = mix(vec3(0.62, 0.62, 0.90), vec3(1.0), o);
          diffuseColor.rgb *= mix(rockAO, snowAO, vSnow);
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.10, 0.10, 0.14);`);
  };
  mat.customProgramCacheKey = () => 'styled-' + mat.type;
  return mat;
}

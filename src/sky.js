import * as THREE from 'three';

// Gradient sky dome: lavender horizon -> soft blue zenith, warm glow around the sun.
// Matches the palette of the concept art. Rendered behind everything, follows the camera.
export function createSky() {
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uZenith: { value: new THREE.Color('#6f86c9') },
    uHorizon: { value: new THREE.Color('#c3c2e6') },
    uGround: { value: new THREE.Color('#a9a6cf') },
    uSunGlow: { value: new THREE.Color('#ffd2a6') },
    uGlowStrength: { value: 0.55 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSunDir, uZenith, uHorizon, uGround, uSunGlow;
      uniform float uGlowStrength;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55));
        col = mix(col, uGround, smoothstep(0.0, -0.25, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunGlow * (pow(s, 6.0) * 0.35 + pow(s, 64.0) * 0.6) * uGlowStrength;
        col += vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, s) * 1.5;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.scale.setScalar(5000);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, uniforms };
}

// A few flat low-poly cloud slabs like the ones in the references.
export function createClouds() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9e6fb'), transparent: true, opacity: 0.85, fog: false, depthWrite: false });
  const rnd = mulberry32(42);
  for (let i = 0; i < 14; i++) {
    const shape = new THREE.Shape();
    const n = 5 + Math.floor(rnd() * 3);
    const w = 120 + rnd() * 260, hgt = 14 + rnd() * 20;
    shape.moveTo(-w / 2, 0);
    for (let k = 1; k < n; k++) {
      const x = -w / 2 + (w * k) / n + (rnd() - 0.5) * 20;
      shape.lineTo(x, (rnd() * 0.6 + 0.4) * hgt * (k % 2 ? 1 : 0.55));
    }
    shape.lineTo(w / 2, 0);
    shape.lineTo(-w / 2, 0);
    const g = new THREE.ShapeGeometry(shape);
    const m = new THREE.Mesh(g, mat);
    const a = rnd() * Math.PI * 2, r = 1700 + rnd() * 900;
    m.position.set(Math.cos(a) * r, 420 + rnd() * 380, Math.sin(a) * r);
    m.lookAt(0, m.position.y, 0);
    group.add(m);
  }
  return group;
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

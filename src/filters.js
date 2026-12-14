import * as THREE from 'three';

// Full-screen "creative filters". The scene is rendered into an HDR target (+ depth, + a normal
// pass for ink lines), then one of these shaders draws it to the screen with tone mapping.
//   painted : Kuwahara oil-paint filter + colour grade + paper grain + vignette
//   ink     : outlines from normal & depth edges (dark violet ink) + paper grain + slight grade

const VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const COMMON = /* glsl */`
  #include <packing>
  uniform sampler2D tColor, tDepth, tNormal;
  uniform vec2 uRes;
  uniform float uNear, uFar, uPx, uTime;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float paper(vec2 px) {
    // fibres + grain, screen-space so it reads like the image is printed on paper
    float n = vnoise(px * 0.9) * 0.5 + vnoise(px * 0.23) * 0.35 + vnoise(px * 0.05) * 0.15;
    float fib = vnoise(vec2(px.x * 0.02, px.y * 0.6)) * 0.5 + vnoise(vec2(px.x * 0.6, px.y * 0.02)) * 0.5;
    return 0.93 + n * 0.1 + fib * 0.04;
  }
  float viewZ(vec2 uv) {
    float d = texture2D(tDepth, uv).x;
    return -perspectiveDepthToViewZ(d, uNear, uFar);
  }
  vec3 grade(vec3 c) {
    // lift shadows toward lavender, warm the highlights a touch
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, c * vec3(0.92, 0.9, 1.12) + vec3(0.012, 0.01, 0.03), 1.0 - smoothstep(0.0, 0.5, l));
    c = mix(c, c * vec3(1.05, 1.0, 0.94), smoothstep(0.4, 1.2, l));
    return c;
  }
`;

const PAINTED = /* glsl */`${COMMON}
  // Kuwahara: for each pixel, look at 4 overlapping square regions and take the mean of the one
  // with the lowest variance -> flat brush-like patches with crisp edges between them.
  const int R = 6;
  void main() {
    vec2 t = uPx / uRes;
    vec2 pxw = vUv * uRes / uPx;
    // hand-painted wobble: shift the lookup by a low-frequency noise field
    vec2 wob = (vec2(vnoise(pxw * 0.035), vnoise(pxw * 0.035 + 17.3)) - 0.5) * 6.0 * t;
    vec2 uv0 = vUv + wob;
    vec3 m[4]; vec3 s[4];
    for (int k = 0; k < 4; k++) { m[k] = vec3(0.0); s[k] = vec3(0.0); }
    for (int j = -R; j <= R; j++) for (int i = -R; i <= R; i++) {
      vec3 c = texture2D(tColor, uv0 + vec2(float(i), float(j)) * t * 1.3).rgb;
      c = c / (1.0 + c); // compress HDR so bright snow doesn't dominate the variance
      vec3 c2 = c * c;
      if (i <= 0 && j <= 0) { m[0] += c; s[0] += c2; }
      if (i >= 0 && j <= 0) { m[1] += c; s[1] += c2; }
      if (i <= 0 && j >= 0) { m[2] += c; s[2] += c2; }
      if (i >= 0 && j >= 0) { m[3] += c; s[3] += c2; }
    }
    float n = float((R + 1) * (R + 1));
    float best = 1e9; vec3 col = vec3(0.0);
    for (int k = 0; k < 4; k++) {
      vec3 mu = m[k] / n;
      vec3 v = abs(s[k] / n - mu * mu);
      float sv = v.r + v.g + v.b;
      if (sv < best) { best = sv; col = mu; }
    }
    // pigment pooling: darken where the colour changes (watercolour edge)
    float e = 0.0;
    for (int k = 0; k < 6; k++) {
      float a = float(k) * 1.0472;
      vec3 o = texture2D(tColor, uv0 + vec2(cos(a), sin(a)) * t * 2.5).rgb; o = o / (1.0 + o);
      e = max(e, length(o - col));
    }
    col = col / max(vec3(1e-4), 1.0 - col); // back to HDR
    col *= 1.0 - smoothstep(0.03, 0.18, e) * 0.28;
    col = grade(col);
    // soft colour pooling inside regions (uneven pigment)
    col *= 0.94 + 0.12 * vnoise(pxw * 0.012 + 3.0);
    vec2 px = pxw;
    // canvas texture: brush-stroke-ish streaks + grain
    float stroke = vnoise(vec2(px.x * 0.08 + px.y * 0.03, px.y * 0.35)) - 0.5;
    col *= paper(px) * (1.0 + stroke * 0.05);
    // vignette
    vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.55;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const INK = /* glsl */`${COMMON}
  void main() {
    vec2 t = uPx / uRes;
    vec3 col = texture2D(tColor, vUv).rgb;
    // edge detection: normals (creases between facet groups) + depth (silhouettes)
    float zc = viewZ(vUv);
    vec3 nc = texture2D(tNormal, vUv).xyz * 2.0 - 1.0;
    float ne = 0.0, de = 0.0;
    for (int k = 0; k < 8; k++) {
      float a = float(k) * 0.785398;
      vec2 o = vec2(cos(a), sin(a)) * t * 1.8;
      vec3 nn = texture2D(tNormal, vUv + o).xyz * 2.0 - 1.0;
      ne = max(ne, 1.0 - dot(nc, nn));
      float z = viewZ(vUv + o);
      de = max(de, abs(z - zc) / max(zc, 1.0));
    }
    float sky = step(uFar * 0.6, zc);
    float edge = max(smoothstep(0.16, 0.38, ne) * (1.0 - smoothstep(600.0, 1200.0, zc)), smoothstep(0.03, 0.08, de));
    // thinner, fainter lines in the distance
    edge *= mix(1.0, 0.55, smoothstep(150.0, 900.0, zc));
    col = grade(col);
    // cross-hatching in the shadows (screen space, like pen strokes)
    vec2 hp = vUv * uRes / uPx;
    float lum = dot(col / (1.0 + col), vec3(0.2126, 0.7152, 0.0722));
    float h1 = smoothstep(0.55, 0.85, abs(fract((hp.x + hp.y) / 7.0) - 0.5) * 2.0);
    float h2 = smoothstep(0.55, 0.85, abs(fract((hp.x - hp.y) / 7.0) - 0.5) * 2.0);
    float shade1 = 1.0 - smoothstep(0.13, 0.17, lum), shade2 = 1.0 - smoothstep(0.075, 0.1, lum);
    float hatch = max(h1 * shade1, h2 * shade2) * (1.0 - sky) * (1.0 - smoothstep(300.0, 900.0, zc));
    col = mix(col, col * vec3(0.45, 0.4, 0.6), hatch * 0.7);
    // ink: deep violet, slightly wobbly strength so it feels hand-drawn
    float wob = 0.8 + 0.2 * vnoise(vUv * uRes / uPx * 0.15);
    col = mix(col, vec3(0.06, 0.045, 0.10), clamp(edge * wob, 0.0, 1.0) * 0.9);
    col *= paper(vUv * uRes / uPx);
    vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.4;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Filters {
  constructor(renderer) {
    this.renderer = renderer;
    const mk = () => {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 0 });
      return rt;
    };
    this.rtColor = mk();
    this.rtColor.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    this.rtNormal = new THREE.WebGLRenderTarget(1, 1);
    this.normalMat = new THREE.MeshNormalMaterial();
    const uniforms = () => ({
      tColor: { value: this.rtColor.texture }, tDepth: { value: this.rtColor.depthTexture }, tNormal: { value: this.rtNormal.texture },
      uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0.5 }, uFar: { value: 12000 }, uPx: { value: 1 }, uTime: { value: 0 },
    });
    this.mats = {
      painted: new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PAINTED, uniforms: uniforms(), depthTest: false, depthWrite: false }),
      ink: new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: INK, uniforms: uniforms(), depthTest: false, depthWrite: false }),
    };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mats.painted);
    this.quad.frustumCulled = false;
    this.qScene = new THREE.Scene();
    this.qScene.add(this.quad);
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  setSize() {
    const r = this.renderer, v = new THREE.Vector2();
    r.getDrawingBufferSize(v);
    this.rtColor.setSize(v.x, v.y);
    this.rtNormal.setSize(v.x, v.y);
    for (const m of Object.values(this.mats)) { m.uniforms.uRes.value.copy(v); m.uniforms.uPx.value = r.getPixelRatio(); }
  }

  render(scene, camera, mode) {
    const r = this.renderer;
    if (this.rtColor.width === 1) this.setSize();
    r.setRenderTarget(this.rtColor);
    r.render(scene, camera);
    if (mode === 'ink') {
      const bg = scene.background, fog = scene.fog;
      scene.overrideMaterial = this.normalMat; scene.background = null; scene.fog = null;
      r.setRenderTarget(this.rtNormal);
      r.setClearColor(0x8080ff, 1);
      r.clear();
      r.render(scene, camera);
      scene.overrideMaterial = null; scene.background = bg; scene.fog = fog;
    }
    r.setRenderTarget(null);
    const m = this.mats[mode];
    m.uniforms.uNear.value = camera.near; m.uniforms.uFar.value = camera.far;
    this.quad.material = m;
    r.render(this.qScene, this.qCam);
  }
}

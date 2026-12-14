import * as THREE from 'three';
import { OBJLoader } from 'three/addons/OBJLoader.js';
import { createSky } from './sky.js?v=0.6';
import { FlyControls } from './fly.js?v=0.6';
import { bakeAO, styledMaterial } from './stylize.js?v=0.6';
import { planPath, carvePath, buildPathMesh } from './path.js?v=0.6';

// Frostpeak test: one Meshy mountain shown two ways, side by side in the world.
//   /test 1  -> the model with its original Meshy texture
//   /test 2  -> the same mesh, every triangle filled with one solid flat colour (stone or snow),
//               picked by sampling the original texture under that triangle
const VERSION = 'v0.6';
const SCALE = 420;          // model is ~1 unit wide -> ~400 m wide, ~120 m tall
const SPACING = 650;        // distance between the test copies
const SHOT = new URLSearchParams(location.search).has('shot');
const bust = '?v=0.6';

// ------------------------------------------------------------ renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SHOT });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOG = new THREE.Color('#b9b8df');
scene.fog = new THREE.FogExp2(FOG, 0.00055);
scene.background = FOG;
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.5, 12000);

const sky = createSky();
scene.add(sky.mesh);
const hemi = new THREE.HemisphereLight(new THREE.Color('#aab3ee'), new THREE.Color('#7a6e80'), 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(new THREE.Color('#ffe2c0'), 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -320, right: 320, top: 320, bottom: -320, near: 10, far: 2000 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.5;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(new THREE.Color('#8f9ee0'), 0.6);
scene.add(fill);
let sunAz = THREE.MathUtils.degToRad(62), sunEl = THREE.MathUtils.degToRad(30);
function placeSun() {
  const d = new THREE.Vector3(Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), Math.cos(sunAz) * Math.cos(sunEl));
  sky.uniforms.uSunDir.value.copy(d);
  fill.position.set(-d.x * 500, 300, -d.z * 500);
}
placeSun();

// ------------------------------------------------------------ load models + textures
async function loadModel(dir, name) {
  const [obj, img] = await Promise.all([
    new OBJLoader().loadAsync(`./assets/${dir}/${name}.obj` + bust),
    new THREE.ImageLoader().loadAsync(`./assets/${dir}/${name}_4k.jpg` + bust),
  ]);
  let geo = null;
  obj.traverse((o) => { if (o.isMesh && !geo) geo = o.geometry; });
  geo = geo.index ? geo.toNonIndexed() : geo;
  // centre the model, base at y = 0, scale to metres
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(SCALE, SCALE, SCALE);
  geo.computeBoundingBox();
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.needsUpdate = true;
  return { geo, img, tex, H: geo.boundingBox.max.y };
}
const M2 = await loadModel('frostpeak2', 'frostpeak2');
const H = M2.H;
const texturedMesh = (m) => new THREE.Mesh(m.geo, new THREE.MeshLambertMaterial({ map: m.tex }));

// Test 2: solid flat colour per triangle (stone / snow) from the texture underneath it
const PAL_STYLED = {
  snow: [new THREE.Color('#f1f0fb'), new THREE.Color('#ebeaf8'), new THREE.Color('#f4f2fc')],
  stone: [new THREE.Color('#8c7c7a'), new THREE.Color('#857471'), new THREE.Color('#91817d')],
};
const PAL = {
  snow: [new THREE.Color('#eef0fb'), new THREE.Color('#e3e5f6'), new THREE.Color('#f6f4fb')],
  stone: [new THREE.Color('#7a5f63'), new THREE.Color('#6e5559'), new THREE.Color('#86696b')],
};
function buildFlat(model, rule = 'texture', pal = PAL) {
  const geo = model.geo, texImg = model.img;
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  const n = pos.count / 3;
  // small copy of the texture for sampling
  const S = 1024, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(texImg, 0, 0, S, S);
  const px = cx.getImageData(0, 0, S, S).data;
  const lum = (u, v) => {
    const x = Math.min(S - 1, Math.max(0, Math.floor(u * S)));
    const y = Math.min(S - 1, Math.max(0, Math.floor((1 - v) * S)));
    const i = (y * S + x) * 4;
    return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  };
  // threshold between the two clusters (snow is the light one)
  const hist = new Float64Array(256);
  for (let i = 0; i < px.length; i += 4 * 7) hist[Math.round(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2])]++;
  const thr = otsu(hist);

  const P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9), SN = new Float32Array(n * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const W = [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.45, 0.45, 0.1], [0.1, 0.45, 0.45], [0.45, 0.1, 0.45]];
  let snowCount = 0;
  for (let f = 0; f < n; f++) {
    const i0 = f * 3, i1 = i0 + 1, i2 = i0 + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    e1.subVectors(b, a); e2.subVectors(c, a);
    const nn = e1.cross(e2).normalize();
    let snowVotes = 0;
    for (const w of W) {
      const u = uv.getX(i0) * w[0] + uv.getX(i1) * w[1] + uv.getX(i2) * w[2];
      const v = uv.getY(i0) * w[0] + uv.getY(i1) * w[1] + uv.getY(i2) * w[2];
      if (lum(u, v) > thr) snowVotes++;
    }
    let snow = snowVotes * 2 > W.length;
    if (rule === 'styled') {
      // reference style: snow sits on ledges and gentle slopes, cliffs stay rock
      snow = (nn.y > 0.55 && snowVotes >= 2) || nn.y > 0.8;
      if (nn.y < 0.45) snow = false;
    }
    if (snow) snowCount++;
    SN[f * 3] = SN[f * 3 + 1] = SN[f * 3 + 2] = snow ? 1 : 0;
    const set = snow ? pal.snow : pal.stone;
    const col = set[hash(f) % set.length];
    for (let k = 0; k < 3; k++) {
      const o = f * 9 + k * 3;
      P[o] = pos.getX(i0 + k); P[o + 1] = pos.getY(i0 + k); P[o + 2] = pos.getZ(i0 + k);
      N[o] = nn.x; N[o + 1] = nn.y; N[o + 2] = nn.z;
      C[o] = col.r; C[o + 1] = col.g; C[o + 2] = col.b;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('snow', new THREE.BufferAttribute(SN, 1));
  g.computeBoundingSphere();
  return { geo: g, snowFrac: snowCount / n, thr };
}
function otsu(h) {
  let total = 0, sum = 0;
  for (let i = 0; i < 256; i++) { total += h[i]; sum += i * h[i]; }
  let sB = 0, wB = 0, best = 0, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += h[t]; if (!wB) continue;
    const wF = total - wB; if (!wF) break;
    sB += t * h[t];
    const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; thr = t; }
  }
  return thr;
}
function hash(i) {
  let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return x >>> 0;
}
// Version 5 only: flat colours + stylised shading, now with a zig-zag trail carved into it.
const plain = buildFlat(M2, 'styled', PAL_STYLED);
bakeAO(plain.geo);

const path = planPath(M2.geo);
const carvedGeo = M2.geo.clone();
carvePath(carvedGeo, path);
const carved = buildFlat({ ...M2, geo: carvedGeo }, 'styled', PAL_STYLED);
bakeAO(carved.geo);
const pathGeo = buildPathMesh(path);
const pathMat = styledMaterial({ height: M2.H });
pathMat.side = THREE.DoubleSide;
const trail = new THREE.Mesh(pathGeo, pathMat);
trail.castShadow = trail.receiveShadow = true;

const withPath = new THREE.Group();
const mountainCarved = new THREE.Mesh(carved.geo, styledMaterial({ height: M2.H }));
withPath.add(mountainCarved, trail);
const TESTS = [
  { name: 'Version 5 · with zig-zag trail', mesh: withPath, tris: carved.geo.getAttribute('position').count / 3 + pathGeo.getAttribute('position').count / 3, snow: carved.snowFrac },
];
const noPath = new THREE.Mesh(plain.geo, styledMaterial({ height: M2.H }));
noPath.visible = false;
TESTS.forEach((t, i) => { t.x = i * SPACING; });
for (const t of TESTS) {
  t.mesh.position.x = t.x;
  t.mesh.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(t.mesh);
}
noPath.castShadow = noPath.receiveShadow = true;
scene.add(noPath);
const wireMat = new THREE.MeshBasicMaterial({ color: 0x1a1830, wireframe: true, transparent: true, opacity: 0.3 });
const wires = [mountainCarved, trail].map((m) => { const w = new THREE.Mesh(m.geometry, wireMat); w.visible = false; scene.add(w); return w; });

// ------------------------------------------------------------ ground lookup (stay above the model)
const ray = new THREE.Raycaster();
const down = new THREE.Vector3(0, -1, 0);
const meshes = [mountainCarved, trail, noPath];
function groundAt(x, z) {
  ray.set(new THREE.Vector3(x, H + 500, z), down);
  ray.far = H + 2000;
  const hit = ray.intersectObjects(meshes.filter((m) => m.visible && m.parent.visible), false)[0];
  return hit ? hit.point.y : -1e9;
}

// ------------------------------------------------------------ controls, /test command
const controls = new FlyControls(camera, renderer.domElement, groundAt);
controls.baseSpeed = 45;
let current = 0;
function goTest(i, quiet) {
  const t = TESTS[i];
  current = i;
  // a 3/4 view from the south-east, like a player walking up to it
  controls.setPose(t.x + 170, H * 0.62, 235, 0, 0);
  controls.lookAt(t.x, H * 0.45, 0);
  controls.flying = true;
  controls.update(0);
  showLabel(t.name);
  if (!quiet) log(`Teleported to ${t.name}`);
}

const hud = document.getElementById('hud');
const label = document.getElementById('label');
const cross = document.getElementById('cross');
const start = document.getElementById('start');
const cmd = document.getElementById('cmd');
const logEl = document.getElementById('log');
let logTimer;
function log(msg) {
  logEl.textContent = msg;
  clearTimeout(logTimer);
  logTimer = setTimeout(() => { if (cmd.classList.contains('hidden')) logEl.textContent = ''; }, 4000);
}
let labelTimer;
function showLabel(t) {
  label.textContent = t; label.classList.remove('hidden');
  clearTimeout(labelTimer); labelTimer = setTimeout(() => label.classList.add('hidden'), 3500);
}

function runCommand(line) {
  const parts = line.trim().replace(/^\//, '').split(/\s+/);
  const name = (parts[0] || '').toLowerCase();
  if (name === 'test' || name === 'view') {
    goTest(0);
  } else if (name === 'path') {
    const on = parts[1] ? parts[1] !== 'off' : !withPath.visible;
    withPath.visible = on; noPath.visible = !on;
    log(on ? 'Trail on' : 'Trail off (original version 5)');
  } else if (name === 'walk') {
    const s0 = path.points[0], s1 = path.points[3];
    controls.setPose(s0.p.x, s0.y + 1.7, s0.p.y, 0, 0);
    controls.lookAt(s1.p.x, s1.y + 1.7, s1.p.y);
    controls.flying = false;
    controls.update(0);
    log('Walk mode at the trailhead. WASD to walk, Space to jump, F to fly');
  } else if (name === 'top') {
    const S = path.summit, n = path.points.length, q = path.points[Math.max(0, n - 40)];
    controls.setPose(S.x, S.y + 2, S.z, 0, 0); controls.lookAt(q.p.x, q.y - 10, q.p.y);
    controls.flying = false; controls.update(0);
    log('Summit pad');
  } else if (name === 'help' || name === '') {
    log('/view  overview\n/walk  start of the trail (walk mode)\n/top   summit pad\n/path  trail on/off');
  } else {
    log(`Unknown command: /${name}  (try /help)`);
  }
}
function openChat(prefix) {
  controls.pause(true);
  cmd.classList.remove('hidden');
  cmd.value = prefix;
  if (document.pointerLockElement) document.exitPointerLock();
  cmd.focus();
}
function closeChat() {
  cmd.classList.add('hidden');
  cmd.blur();
  controls.pause(false);
  renderer.domElement.requestPointerLock();
}
document.addEventListener('keydown', (e) => {
  if (!cmd.classList.contains('hidden')) return;
  if (e.code === 'KeyT' || e.key === '/') { e.preventDefault(); openChat(e.key === '/' ? '/' : '/'); }
});
cmd.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const v = cmd.value; closeChat(); runCommand(v); }
  else if (e.key === 'Escape') closeChat();
  e.stopPropagation();
});

controls.onToggle.KeyG = () => wires.forEach((w) => { w.visible = !w.visible; });
controls.onToggle.KeyH = () => hud.classList.toggle('hidden');
controls.onToggle.BracketLeft = () => { sunAz -= 0.12; placeSun(); };
controls.onToggle.BracketRight = () => { sunAz += 0.12; placeSun(); };
controls.onToggle.Minus = () => { sunEl = Math.max(0.05, sunEl - 0.06); placeSun(); };
controls.onToggle.Equal = () => { sunEl = Math.min(1.4, sunEl + 0.06); placeSun(); };

document.getElementById('loading').classList.add('hidden');
if (!SHOT) start.classList.remove('hidden');
start.addEventListener('click', () => renderer.domElement.requestPointerLock());
renderer.domElement.addEventListener('click', () => { if (!document.pointerLockElement && cmd.classList.contains('hidden')) renderer.domElement.requestPointerLock(); });
controls.onLockChange = (locked) => {
  start.classList.toggle('hidden', locked || !cmd.classList.contains('hidden'));
  hud.classList.toggle('hidden', !locked);
  cross.classList.toggle('hidden', !locked);
};
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
goTest(0, true);
log('Press T: /walk to walk the trail, /view, /top, /path on|off');

// ------------------------------------------------------------ loop
const timer = new THREE.Timer();
let fps = 0, acc = 0, frames = 0;
function frame() {
  timer.update();
  const dt = timer.getDelta();
  controls.update(dt);
  const p = camera.position;
  sky.mesh.position.copy(p);
  // shadows follow whichever test copy you're nearest
  const near = TESTS.reduce((a, t) => (Math.abs(t.x - p.x) < Math.abs(a.x - p.x) ? t : a));
  sun.target.position.set(near.x, 0, 0);
  sun.position.copy(sky.uniforms.uSunDir.value).multiplyScalar(900).add(sun.target.position);
  renderer.render(scene, camera);
  acc += dt; frames++;
  if (acc > 0.5) { fps = frames / acc; acc = 0; frames = 0; }
  if (!hud.classList.contains('hidden')) {
    hud.textContent = `Frostpeak ${VERSION}   ${fps.toFixed(0)} fps\n` +
      `nearest: ${near.name}  (${near.tris.toLocaleString()} tris${near.snow != null ? ', ' + (near.snow * 100).toFixed(0) + '% snow' : ''})\n` +
      `pos ${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}   speed ${controls.speed.toFixed(0)} m/s (scroll)`;
  }
}
if (!SHOT) renderer.setAnimationLoop(frame);

window.__app = { goTest, runCommand, render: frame, camera, controls, TESTS, path, setSun(a, e) { sunAz = THREE.MathUtils.degToRad(a); sunEl = THREE.MathUtils.degToRad(e); placeSun(); }, ready: true };

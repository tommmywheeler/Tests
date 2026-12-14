import * as THREE from 'three';
import { OBJLoader } from 'three/addons/OBJLoader.js';
import { createSky } from './sky.js?v=0.9';
import { FlyControls } from './fly.js?v=0.15';
import { bakeAO, styledMaterial, makeHeightmap } from './stylize.js?v=0.9';
import { planPath, carvePaths, buildPathMesh, buildPebbles, pathMaterial, flattenSummit } from './path.js?v=0.17';
import { WorldEditor } from './editor.js?v=0.17';
import { loadCabin } from './cabin.js?v=0.15';
import { buildSnowMountain, snowPanel, SNOW_DEFAULTS } from './snow.js?v=0.22';

// Frostpeak test: one Meshy mountain shown two ways, side by side in the world.
//   /test 1  -> the model with its original Meshy texture
//   /test 2  -> the same mesh, every triangle filled with one solid flat colour (stone or snow),
//               picked by sampling the original texture under that triangle
const VERSION = 'v0.22';
const SCALE = 420;          // model is ~1 unit wide -> ~400 m wide, ~120 m tall
const SPACING = 650;        // distance between the test copies
const SHOT = new URLSearchParams(location.search).has('shot');
const bust = '?v=0.22';

// ------------------------------------------------------------ renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SHOT, logarithmicDepthBuffer: true });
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
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.8, 9000);

const sky = createSky();
scene.add(sky.mesh);
const hemi = new THREE.HemisphereLight(new THREE.Color('#aab3ee'), new THREE.Color('#7a6e80'), 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(new THREE.Color('#ffe2c0'), 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -320, right: 320, top: 320, bottom: -320, near: 10, far: 2000 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.8;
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
async function loadGeoOnly(dir, name) {
  const obj = await new OBJLoader().loadAsync(`./assets/${dir}/${name}.obj` + bust);
  let geo = null;
  obj.traverse((o) => { if (o.isMesh && !geo) geo = o.geometry; });
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(SCALE, SCALE, SCALE);
  geo.computeBoundingBox();
  return geo;
}
const MESH_Q = new URLSearchParams(location.search).get('mesh') || 'clean';
const [M2, cabinProto, geo3, geo4] = await Promise.all([
  loadModel('frostpeak2', 'frostpeak2'),
  loadCabin('./assets/cabin/cabin.obj' + bust, './assets/cabin/cabin_4k.jpg' + bust, { size: 14 }),
  loadGeoOnly('frostpeak3', 'frostpeak3_' + ({ clean: 'clean', '4k': '4k', full: 'full' }[MESH_Q] || 'clean')),
  loadGeoOnly('jagged', 'jagged_' + ({ clean: 'clean', '4k': '4k', full: 'full' }[MESH_Q] || 'clean')),
]);
// flat pad on the summit for the house (both worlds use this mountain)
const pad = flattenSummit(M2.geo, { radius: 8 });
M2.geo.computeBoundingBox();
const H = M2.geo.boundingBox.max.y + 15;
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
    // Meshy winds some cliff triangles back to front (they'd be culled = holes). On a mountain
    // every visible face points up-ish, so flip any downward face above the base.
    let flip = false;
    if (nn.y < 0 && (a.y + b.y + c.y) / 3 > 0.5) { nn.negate(); flip = true; }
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
      const src = flip ? [i0, i2, i1][k] : i0 + k;
      P[o] = pos.getX(src); P[o + 1] = pos.getY(src); P[o + 2] = pos.getZ(src);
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
// Two worlds, both version 5 (30k Frostpeak, flat colours + stylised shading):
//   /test path  : a natural trail found automatically along the snow ledges, wrapping round
//   /test world : the plain mountain + a world editor to draw your own paths
const mountainMat = styledMaterial({ height: M2.H });
mountainMat.side = THREE.DoubleSide; // safety net: no stray back-facing triangle can show as a hole
const HOLES = new URLSearchParams(location.search).has('holes');
if (HOLES) mountainMat.side = THREE.FrontSide;
const HOLES_FRONT = HOLES;
const holeMat = new THREE.MeshBasicMaterial({ color: 0xff2bd6, side: THREE.BackSide, fog: false });
const buildMountain = (geo) => { const b = buildFlat({ ...M2, geo }, 'styled', PAL_STYLED); bakeAO(b.geo); return b.geo; };

// world 1: automatic trail
const worldPath = new THREE.Group();
const path = planPath(M2.geo, { goal: pad, stopRadius: pad.radius });
path.width = 2.2;
const carvedGeo = M2.geo.clone();
carvePaths(carvedGeo, [path]);
const mountainCarved = new THREE.Mesh(buildMountain(carvedGeo), mountainMat);
const carvedH = makeHeightmap(carvedGeo, 1024);
const trailGeo = buildPathMesh(path, carvedH);
const trail = new THREE.Mesh(trailGeo, pathMaterial(styledMaterial({ height: M2.H })));
trail.receiveShadow = true;
const pebbles = buildPebbles(path, carvedH, trailGeo);
worldPath.add(mountainCarved, trail, pebbles);

// the cabin on the summit pad, door facing where the trail arrives
function placeCabin(group, faceTo) {
  const c = cabinProto.clone();
  c.position.set(pad.x, pad.y - 0.05, pad.z);
  c.rotation.y = Math.atan2(faceTo.x - pad.x, faceTo.z - pad.z) + Math.PI; // turned 180 deg as requested
  c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(c);
  return c;
}
const arrive = path.points[path.points.length - 1].p;
const cabinA = placeCabin(worldPath, { x: arrive.x, z: arrive.y });

// world 2: editor
const worldEdit = new THREE.Group();
const cabinB = placeCabin(worldEdit, { x: pad.x + 0.45, z: pad.z + 0.89 });

// world 3: new mountain, snow placed purely by a slope/altitude formula (tunable live)
const worldSnow = new THREE.Group();
const snowM = buildSnowMountain(geo3);
bakeAO(snowM.geo);
const snowMat = styledMaterial({ height: geo3.boundingBox.max.y });
snowMat.side = HOLES ? THREE.FrontSide : THREE.DoubleSide;
const mountain3 = new THREE.Mesh(snowM.geo, snowMat);
mountain3.castShadow = mountain3.receiveShadow = true;
worldSnow.add(mountain3);
const H3 = makeHeightmap(snowM.geo, 1024);
// second mountain beside it (Jagged Stone Summit), same pipeline + same formula
const JAG_X = 470;
const snowJ = buildSnowMountain(geo4);
bakeAO(snowJ.geo);
const matJ = styledMaterial({ height: geo4.boundingBox.max.y });
matJ.side = HOLES ? THREE.FrontSide : THREE.DoubleSide;
const mountainJ = new THREE.Mesh(snowJ.geo, matJ);
mountainJ.position.x = JAG_X;
mountainJ.castShadow = mountainJ.receiveShadow = true;
worldSnow.add(mountainJ);
const HJ = makeHeightmap(snowJ.geo, 1024);

const TESTS = [
  { key: 'path', name: 'Trail test · natural path along the snow ledges', mesh: worldPath, tris: 30698 },
  { key: 'world', name: 'Test world · draw your own paths (E for the editor)', mesh: worldEdit, tris: 30698 },
  { key: 'snow', name: 'Test 3 · snow by formula · Frostpeak + Jagged Stone Summit', mesh: worldSnow, tris: snowM.faces },
];
TESTS.forEach((t, i) => { t.x = i * SPACING; });
TESTS[2].x = 2 * SPACING + 100;
for (const t of TESTS) {
  t.mesh.position.x = t.x;
  t.mesh.traverse((o) => { if (o.isMesh && o !== trail) o.receiveShadow = true; });
  mountainCarved.castShadow = true;
  scene.add(t.mesh);
}
// ?holes: draw the inside of each mountain bright pink so any gap is obvious
if (HOLES) for (const m of [mountainCarved, mountain3, mountainJ]) { const pink = new THREE.Mesh(m.geometry, holeMat); pink.position.copy(m.position); m.parent.add(pink); }
const wireMat = new THREE.MeshBasicMaterial({ color: 0x1a1830, wireframe: true, transparent: true, opacity: 0.3 });
const wires = [mountainCarved].map((m) => { const w = new THREE.Mesh(m.geometry, wireMat); w.visible = false; worldPath.add(w); return w; });

// ------------------------------------------------------------ ground lookup (stay above the model)
// Height-map lookups (instant) instead of ray-casting 30k triangles every frame.
const cabinH = (() => {
  const g = cabinA.children[0].geometry.clone();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(pad.x, pad.y - 0.05, 0).setZ(pad.z), new THREE.Quaternion().setFromEuler(cabinA.rotation), new THREE.Vector3(1, 1, 1)));
  return makeHeightmap(g, 128);
})();
const cabinHB = (() => {
  const g = cabinB.children[0].geometry.clone();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(pad.x, pad.y - 0.05, pad.z), new THREE.Quaternion().setFromEuler(cabinB.rotation), new THREE.Vector3(1, 1, 1)));
  return makeHeightmap(g, 128);
})();
const inCabin = (x, z) => Math.hypot(x - pad.x, z - pad.z) < cabinProto.userData.footprint * 0.75;
function groundAt(x, z) {
  let i = 0;
  for (let k = 1; k < TESTS.length; k++) if (Math.abs(x - TESTS[k].x) < Math.abs(x - TESTS[i].x)) i = k;
  const lx = x - TESTS[i].x;
  let mh = i === 0 ? carvedH : i === 1 ? (editor?.groundH || carvedH) : H3;
  let mx = lx;
  if (i === 2 && lx > JAG_X / 2) { mh = HJ; mx = lx - JAG_X; }
  const size = mh.size, inside = mx > mh.ox && mx < mh.ox + size && z > mh.oz && z < mh.oz + size;
  let h = inside ? mh.sample(mx, z) : 0;
  if (i < 2 && inCabin(lx, z)) h = Math.max(h, (i === 0 ? cabinH : cabinHB).sample(lx, z));
  return h;
}
let editor = null;

// ------------------------------------------------------------ controls, /test command
const controls = new FlyControls(camera, renderer.domElement, groundAt);
controls.baseSpeed = 120;
let current = 0;
function goTest(i, quiet) {
  const t = TESTS[i];
  current = i;
  // a 3/4 view from the south-east, like a player walking up to it
  if (t.key === 'snow') {           // frame both mountains of test 3
    controls.setPose(t.x + JAG_X * 0.62, H * 1.1, 600, 0, 0);
    controls.lookAt(t.x + JAG_X * 0.62, H * 0.25, 0);
  } else {
    controls.setPose(t.x + 170, H * 0.62, 235, 0, 0);
    controls.lookAt(t.x, H * 0.45, 0);
  }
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
  if (name === 'test') {
    const arg = (parts[1] || '').toLowerCase();
    const i = TESTS.findIndex((t) => t.key === arg || String(TESTS.indexOf(t) + 1) === arg);
    if (i < 0) { log('Usage: /test path, /test world or /test 3'); return; }
    goTest(i);
    if (TESTS[i].key === 'world') log('Test world. Press E (or /edit) to open the editor and draw paths');
    if (TESTS[i].key === 'snow') log('Snow formula: tune it with the sliders (free the mouse with Esc)');
  } else if (name === 'view') {
    goTest(current);
  } else if (name === 'edit') {
    if (TESTS[current].key !== 'world') goTest(TESTS.findIndex((t) => t.key === 'world'), true);
    editor.toggle();
  } else if (name === 'walk') {
    goTest(0, true);
    const s0 = path.points[0], s1 = path.points[3];
    controls.setPose(s0.p.x + TESTS[0].x, s0.y + 1.7, s0.p.y, 0, 0);
    controls.lookAt(s1.p.x + TESTS[0].x, s0.y + 1.7, s1.p.y);
    controls.flying = false;
    controls.update(0);
    log('Walk mode at the trailhead. WASD to walk, Space to jump, F to fly');
  } else if (name === 'top') {
    const ox = TESTS[current].x;
    const q = path.points[path.points.length - 1];
    const dx = q.p.x - pad.x, dz = q.p.y - pad.z, L = Math.hypot(dx, dz) || 1;
    controls.setPose(pad.x + ox + dx / L * 22, pad.y + 6, pad.z + dz / L * 22, 0, 0);
    controls.lookAt(pad.x + ox, pad.y + 5, pad.z);
    controls.flying = true; controls.update(0);
    log('Summit cabin');
  } else if (name === 'help' || name === '') {
    log('/test path   natural trail\n/test world  plain mountain + editor\n/edit  open/close the editor (E)\n/walk  walk the trail · /top summit · /view overview');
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
  if (!editor.open) renderer.domElement.requestPointerLock();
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
editor = new WorldEditor({ renderer, camera, controls, group: worldEdit, baseGeo: M2.geo, buildMountain, mountainMaterial: mountainMat });
window.__pad = pad;
controls.onToggle.KeyE = () => runCommand('/edit');
controls.onSpeed = (v) => log(`Fly speed: ${v} m/s`);
let snowTimer = 0;
const panel = snowPanel((p) => {
  clearTimeout(snowTimer);
  snowTimer = setTimeout(() => {
    const a = snowM.recolor(p), b = snowJ.recolor(p);
    panel.stats({ snow: a.snow + b.snow, dust: a.dust + b.dust, rock: a.rock + b.rock }, snowM.faces + snowJ.faces);
  }, 30);
}, { ...SNOW_DEFAULTS });
panel.stats({ snow: snowM.stats.snow + snowJ.stats.snow, dust: snowM.stats.dust + snowJ.stats.dust, rock: snowM.stats.rock + snowJ.stats.rock }, snowM.faces + snowJ.faces);
editor.onToggle = (on) => {
  start.classList.add('hidden');
  if (on) log('Editor open: left-drag on the mountain to draw, right-drag to look');
  else renderer.domElement.requestPointerLock();
};
controls.onToggle.KeyH = () => hud.classList.toggle('hidden');
controls.onToggle.BracketLeft = () => { sunAz -= 0.12; placeSun(); };
controls.onToggle.BracketRight = () => { sunAz += 0.12; placeSun(); };
controls.onToggle.Minus = () => { sunEl = Math.max(0.05, sunEl - 0.06); placeSun(); };
controls.onToggle.Equal = () => { sunEl = Math.min(1.4, sunEl + 0.06); placeSun(); };

document.getElementById('loading').classList.add('hidden');
if (!SHOT) start.classList.remove('hidden');
start.addEventListener('click', () => renderer.domElement.requestPointerLock());
renderer.domElement.addEventListener('click', () => { if (!document.pointerLockElement && cmd.classList.contains('hidden') && !editor.open) renderer.domElement.requestPointerLock(); });
controls.onLockChange = (locked) => {
  start.classList.toggle('hidden', locked || !cmd.classList.contains('hidden') || editor.open);
  hud.classList.toggle('hidden', !locked);
  cross.classList.toggle('hidden', !locked);
};
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
if (location.hash === '#test3') goTest(2, true); else goTest(0, true);
log('Press T: /test path, /test world, /walk, /top, /edit');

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
  panel.show(near.key === 'snow' && !editor.open);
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

window.__app = { goTest, runCommand, render: frame, camera, controls, TESTS, path, scene, sky, snowM, snowJ, get panel() { return panel; }, get editor() { return editor; }, setSun(a, e) { sunAz = THREE.MathUtils.degToRad(a); sunEl = THREE.MathUtils.degToRad(e); placeSun(); }, ready: true };

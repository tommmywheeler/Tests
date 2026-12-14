import * as THREE from 'three';
import { loadTerrain, buildTerrainMesh, makeHeightSampler } from './terrain.js?v=0.2.1';
import { createSky } from './sky.js?v=0.2.1';
import { FlyControls } from './fly.js?v=0.2.1';

const VERSION = 'terrain v0.2.1';
const params = new URLSearchParams(location.search);
const SHOT = params.has('shot'); // headless screenshot mode: no RAF loop

// ---------------------------------------------------------------- renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: SHOT });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOG = new THREE.Color('#b3b3dc');
scene.fog = new THREE.FogExp2(FOG, 0.00135);
scene.background = FOG;

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.3, 9000);

// ---------------------------------------------------------------- sky + light
const sky = createSky();
scene.add(sky.mesh);

const hemi = new THREE.HemisphereLight(new THREE.Color('#a4aef0'), new THREE.Color('#6f6378'), 1.7);
scene.add(hemi);
// cool bounce/sky fill from the opposite side: shadow-side facets read blue-violet, not black,
// and still keep facet-to-facet contrast (a hemisphere light alone flattens steep faces)
const fill = new THREE.DirectionalLight(new THREE.Color('#8f9ee0'), 0.75);
scene.add(fill, fill.target);
const sun = new THREE.DirectionalLight(new THREE.Color('#ffd9ad'), 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera;
sc.left = -300; sc.right = 300; sc.top = 300; sc.bottom = -300; sc.near = 10; sc.far = 1600;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

let sunAz = THREE.MathUtils.degToRad(62);   // from the east-south-east: lights the scene from the right like the concept (x = sin az, z = cos az; +z is south)
let sunEl = THREE.MathUtils.degToRad(34);
function placeSun() {
  const d = new THREE.Vector3(Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), Math.cos(sunAz) * Math.cos(sunEl));
  sun.position.copy(d).multiplyScalar(800);
  sun.target.position.set(0, 0, 0);
  sky.uniforms.uSunDir.value.copy(d);
  // warmer + dimmer when low
  const low = THREE.MathUtils.smoothstep(sunEl, 0.05, 0.6);
  sun.color.set('#ffc59a').lerp(new THREE.Color('#fff0dc'), low);
  sun.intensity = 1.6 + 1.4 * low;
  fill.position.set(-d.x * 500, 300, -d.z * 500);
}
placeSun();

// ---------------------------------------------------------------- terrain
const data = await loadTerrain();
const terrain = buildTerrainMesh(data);
scene.add(terrain);
const groundAt = makeHeightSampler(data.grids);
const meta = data.meta;

// chunk bounds helper
const half = meta.chunk / 2;
const boundsGeo = new THREE.BufferGeometry();
{
  const pts = [];
  const n = 120;
  const edge = (x0, z0, x1, z1) => { for (let i = 0; i <= n; i++) { const t = i / n; const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; pts.push(x, groundAt(x, z) + 0.6, z); } };
  edge(-half, -half, half, -half); edge(half, -half, half, half); edge(half, half, -half, half); edge(-half, half, -half, -half);
  boundsGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
}
const bounds = new THREE.Line(boundsGeo, new THREE.LineBasicMaterial({ color: 0xff7a59, fog: false }));
bounds.visible = false;
scene.add(bounds);

// wireframe overlay
const wire = new THREE.Mesh(terrain.geometry, new THREE.MeshBasicMaterial({ color: 0x1a1830, wireframe: true, transparent: true, opacity: 0.25 }));
wire.visible = false;
scene.add(wire);

// ---------------------------------------------------------------- controls + viewpoints
const controls = new FlyControls(camera, renderer.domElement, groundAt);
const S = meta.summit;
const VIEWS = [
  // [x, y-above-ground, z, lookAt x, y, z]
  { name: 'Spawn', p: [meta.spawn.x, 1.8, meta.spawn.z], at: [S.x + 18, S.y * 0.42, S.z] },
  { name: 'River', p: [-40, 4, 112], at: [S.x, S.y * 0.55, S.z] },
  { name: 'Overview', p: [90, 230, 300], at: [0, 20, -10] },
  { name: 'Summit', p: [S.x + 3, 8, S.z + 6], at: [-60, 20, 220] },
  { name: 'East shelf', p: [125, 3, 45], at: [S.x, S.y * 0.6, S.z] },
  { name: 'Far view', p: [60, 150, 470], at: [S.x, S.y * 0.5, S.z] },
];
function goView(i) {
  const v = VIEWS[i];
  const y = groundAt(v.p[0], v.p[2]) + v.p[1];
  controls.setPose(v.p[0], y, v.p[2], 0, 0);
  controls.lookAt(...v.at);
  controls.flying = true;
  controls.update(0);
}
goView(0);
for (let i = 0; i < VIEWS.length; i++) controls.onToggle['Digit' + (i + 1)] = () => goView(i);
controls.onToggle.KeyR = () => goView(0);
controls.onToggle.KeyG = () => { wire.visible = !wire.visible; };
controls.onToggle.KeyB = () => { bounds.visible = !bounds.visible; };
controls.onToggle.KeyH = () => hud.classList.toggle('hidden');
controls.onToggle.BracketLeft = () => { sunAz -= 0.12; placeSun(); };
controls.onToggle.BracketRight = () => { sunAz += 0.12; placeSun(); };
controls.onToggle.Minus = () => { sunEl = Math.max(0.03, sunEl - 0.06); placeSun(); };
controls.onToggle.Equal = () => { sunEl = Math.min(1.4, sunEl + 0.06); placeSun(); };

// ---------------------------------------------------------------- UI
const hud = document.getElementById('hud');
const start = document.getElementById('start');
const cross = document.getElementById('cross');
document.getElementById('loading').classList.add('hidden');
if (!SHOT) start.classList.remove('hidden');
start.addEventListener('click', () => renderer.domElement.requestPointerLock());
controls.onLockChange = (locked) => {
  start.classList.toggle('hidden', locked);
  hud.classList.toggle('hidden', !locked && hud.dataset.forced !== '1');
  cross.classList.toggle('hidden', !locked);
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------- loop
const timer = new THREE.Timer();
let fpsAcc = 0, fpsN = 0, fps = 0;
function frame() {
  timer.update();
  const dt = timer.getDelta();
  controls.update(dt);
  sky.mesh.position.copy(camera.position);
  // keep the shadow frustum over the area you're looking at (snapped to texels to avoid shimmer)
  const p = camera.position;
  const fx = THREE.MathUtils.clamp(p.x, -400, 400), fz = THREE.MathUtils.clamp(p.z, -400, 400);
  const texel = 600 / 4096;
  const tx = Math.round(fx / texel) * texel, tz = Math.round(fz / texel) * texel;
  sun.target.position.set(tx, 0, tz);
  sun.position.copy(sky.uniforms.uSunDir.value).multiplyScalar(800).add(sun.target.position);

  renderer.render(scene, camera);

  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (!hud.classList.contains('hidden')) {
    const g = groundAt(p.x, p.z);
    const inChunk = Math.abs(p.x) <= half && Math.abs(p.z) <= half;
    hud.textContent =
      `${VERSION}   ${fps.toFixed(0)} fps   ${meta.tris.toLocaleString()} tris (${meta.trisInChunk.toLocaleString()} in chunk)\n` +
      `pos ${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}   ground ${g.toFixed(1)} m   ${inChunk ? 'in chunk' : 'outside chunk'}\n` +
      `${controls.flying ? 'flying' : 'walking'}   speed ${controls.speed.toFixed(0)} m/s   base ${controls.baseSpeed.toFixed(0)} m/s (scroll)`;
  }
}
if (!SHOT) renderer.setAnimationLoop(frame);

// hooks for automated screenshots
window.__app = {
  views: VIEWS, goView, controls, camera, sun, renderer, scene, meta, wire, bounds,
  setSun(azDeg, elDeg) { sunAz = THREE.MathUtils.degToRad(azDeg); sunEl = THREE.MathUtils.degToRad(elDeg); placeSun(); },
  render() { timer.update(); frame(); },
  ready: true,
};

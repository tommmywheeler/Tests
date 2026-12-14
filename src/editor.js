import * as THREE from 'three';
import { makeHeightmap, styledMaterial } from './stylize.js?v=0.9';
import { pathFromStroke, carvePaths, buildPathMesh, buildPebbles, pathMaterial } from './path.js?v=0.16';

// World editor: paint trails onto the mountain with the mouse.
//  - Draw: left-drag on the mountain. A live guide line follows the cursor; when you let go the
//    stroke is smoothed, the ground under it is levelled (optional) and a textured trail is draped on.
//  - Erase: click a trail to delete it.
//  - Right-drag to look around, WASD / Space / Shift to move while editing.
//  - Undo (Ctrl+Z), Clear, Export / Import JSON. Everything is auto-saved in this browser.

const STORE = 'tests.frostpeak.editor.v1';

export class WorldEditor {
  constructor({ renderer, camera, controls, group, baseGeo, buildMountain, mountainMaterial, onRebuilt }) {
    Object.assign(this, { renderer, camera, controls, group, baseGeo, buildMountain, mountainMaterial, onRebuilt });
    this.strokes = [];
    this.redo = [];
    this.tool = 'draw';
    this.width = 2.4;
    this.carve = true;
    this.open = false;
    this.baseH = makeHeightmap(baseGeo, 768);
    this.ray = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.pathMeshes = [];
    this.mountain = null;
    this.mat = pathMaterial(styledMaterial());

    // live guide line while drawing
    this.guideGeo = new THREE.BufferGeometry();
    this.guideGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 4096), 3));
    this.guideGeo.setDrawRange(0, 0);
    this.guide = new THREE.Line(this.guideGeo, new THREE.LineBasicMaterial({ color: 0xffb35c, depthTest: false, transparent: true, opacity: 0.95 }));
    this.guide.renderOrder = 10;
    this.guide.frustumCulled = false;
    group.add(this.guide);
    // brush cursor ring on the surface
    const ring = new THREE.RingGeometry(0.85, 1, 40);
    ring.rotateX(-Math.PI / 2);
    this.cursor = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xfff1d6, depthTest: false, transparent: true, opacity: 0.9 }));
    this.cursor.renderOrder = 11;
    this.cursor.visible = false;
    group.add(this.cursor);

    this.buildUI();
    this.bindInput();
    this.load();
    this.rebuild(true);
  }

  // ------------------------------------------------------------ UI
  buildUI() {
    const css = document.createElement('style');
    css.textContent = `
      #ed { position: fixed; right: 14px; top: 14px; width: 260px; background: rgba(26,24,44,.84); color: #f1edfb; border-radius: 12px;
            padding: 14px 14px 12px; font: 13px system-ui, -apple-system, Segoe UI, sans-serif; backdrop-filter: blur(8px);
            box-shadow: 0 8px 30px rgba(0,0,0,.3); user-select: none; z-index: 5; }
      #ed h2 { margin: 0 0 10px; font-size: 14px; font-weight: 650; display: flex; justify-content: space-between; align-items: center; }
      #ed h2 span { font-weight: 500; font-size: 11px; opacity: .6; }
      #ed .row { display: flex; gap: 6px; margin-bottom: 10px; }
      #ed button { flex: 1; background: rgba(255,255,255,.08); color: inherit; border: 1px solid rgba(255,255,255,.12); border-radius: 7px;
                   padding: 7px 6px; font: inherit; cursor: pointer; }
      #ed button:hover { background: rgba(255,255,255,.16); }
      #ed button.on { background: #e9a86a; color: #2a1d12; border-color: #e9a86a; font-weight: 600; }
      #ed label { display: flex; align-items: center; justify-content: space-between; margin: 4px 0 10px; gap: 8px; }
      #ed input[type=range] { flex: 1; accent-color: #e9a86a; }
      #ed .val { width: 42px; text-align: right; font-variant-numeric: tabular-nums; opacity: .85; }
      #ed .hint { font-size: 11.5px; opacity: .72; line-height: 1.45; margin-top: 4px; }
      #ed .status { font-size: 12px; margin: 2px 0 10px; color: #ffd9a8; min-height: 16px; }
      #ed kbd { background: rgba(255,255,255,.12); border-radius: 4px; padding: 0 4px; font-size: 11px; }
    `;
    document.head.appendChild(css);
    const el = document.createElement('div');
    el.id = 'ed';
    el.className = 'hidden';
    el.innerHTML = `
      <h2>World editor <span>E to close</span></h2>
      <div class="row">
        <button data-tool="draw" class="on">✏︎ Draw path</button>
        <button data-tool="erase">⌫ Erase</button>
      </div>
      <label>Path width <input id="ed-w" type="range" min="1.4" max="4.5" step="0.1" value="2.4"><span class="val" id="ed-wv">2.4 m</span></label>
      <label><span>Level the ground under paths</span><input id="ed-carve" type="checkbox" checked></label>
      <div class="status" id="ed-status"></div>
      <div class="row">
        <button id="ed-undo">Undo</button><button id="ed-redo">Redo</button><button id="ed-clear">Clear</button>
      </div>
      <div class="row">
        <button id="ed-export">Export</button><button id="ed-import">Import</button>
      </div>
      <div class="hint">
        <b>Left-drag</b> on the mountain to draw a path. Let go and it's built with the path texture.<br>
        <b>Right-drag</b> to look · <kbd>WASD</kbd> <kbd>Space</kbd> <kbd>Shift</kbd> to move · <kbd>Ctrl Z</kbd> undo.<br>
        Paths are saved in this browser automatically.
      </div>
      <input id="ed-file" type="file" accept="application/json" style="display:none">`;
    document.body.appendChild(el);
    this.el = el;
    this.statusEl = el.querySelector('#ed-status');
    el.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => this.setTool(b.dataset.tool)));
    const w = el.querySelector('#ed-w'), wv = el.querySelector('#ed-wv');
    w.addEventListener('input', () => { this.width = +w.value; wv.textContent = this.width.toFixed(1) + ' m'; this.updateCursorSize(); });
    el.querySelector('#ed-carve').addEventListener('change', (e) => { this.carve = e.target.checked; this.rebuild(); });
    el.querySelector('#ed-undo').addEventListener('click', () => this.undo());
    el.querySelector('#ed-redo').addEventListener('click', () => this.redoStroke());
    el.querySelector('#ed-clear').addEventListener('click', () => {
      if (!this.strokes.length) return;
      this.redo = this.strokes.slice().reverse(); this.strokes = []; this.rebuild();
    });
    el.querySelector('#ed-export').addEventListener('click', () => this.export());
    const file = el.querySelector('#ed-file');
    el.querySelector('#ed-import').addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0]; if (!f) return;
      try { const j = JSON.parse(await f.text()); this.strokes = j.paths || []; this.redo = []; this.rebuild(); }
      catch { this.status('Could not read that file'); }
      file.value = '';
    });
    for (const n of el.querySelectorAll('button,input')) n.addEventListener('keydown', (e) => e.stopPropagation());
  }

  setTool(t) {
    this.tool = t;
    this.el.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    this.cursor.material.color.set(t === 'erase' ? 0xff8a8a : 0xfff1d6);
  }

  status(msg) { this.statusEl.textContent = msg; }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on && document.pointerLockElement) document.exitPointerLock();
    this.cursor.visible = false;
    this.renderer.domElement.style.cursor = on ? 'crosshair' : '';
    if (this.onToggle) this.onToggle(on);
  }

  updateCursorSize() { this.cursor.scale.setScalar(this.width); }

  // ------------------------------------------------------------ input
  hit(ev) {
    if (!this.mountain) return null;
    const r = this.renderer.domElement.getBoundingClientRect();
    this.mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.mouse, this.camera);
    const h = this.ray.intersectObject(this.mountain, false)[0];
    if (!h) return null;
    return this.group.worldToLocal(h.point.clone());
  }

  bindInput() {
    const dom = this.renderer.domElement;
    let drawing = null;
    dom.addEventListener('pointerdown', (ev) => {
      if (!this.open || ev.button !== 0) return;
      const p = this.hit(ev);
      if (!p) return;
      if (this.tool === 'erase') { this.eraseAt(p); return; }
      drawing = [{ x: p.x, z: p.z, y: p.y }];
      try { dom.setPointerCapture(ev.pointerId); } catch { /* not capturable (e.g. synthetic pointer) */ }
      this.drawGuide(drawing);
    });
    dom.addEventListener('pointermove', (ev) => {
      if (!this.open) return;
      const p = this.hit(ev);
      this.cursor.visible = !!p;
      if (p) {
        this.cursor.position.set(p.x, p.y + 0.3, p.z);
        this.updateCursorSize();
      }
      if (drawing && p) {
        const last = drawing[drawing.length - 1];
        if (Math.hypot(p.x - last.x, p.z - last.z) > 0.6) { drawing.push({ x: p.x, z: p.z, y: p.y }); this.drawGuide(drawing); }
      }
    });
    const end = () => {
      if (!drawing) return;
      const s = drawing; drawing = null;
      this.guideGeo.setDrawRange(0, 0);
      let len = 0;
      for (let i = 1; i < s.length; i++) len += Math.hypot(s[i].x - s[i - 1].x, s[i].z - s[i - 1].z);
      if (len < 3) { this.status('Drag a little further to draw a path'); return; }
      this.strokes.push({ points: s.map((q) => ({ x: +q.x.toFixed(2), z: +q.z.toFixed(2) })), width: this.width });
      this.redo = [];
      this.rebuild();
    };
    dom.addEventListener('pointerup', end);
    dom.addEventListener('pointercancel', end);
    document.addEventListener('keydown', (ev) => {
      if (!this.open) return;
      if ((ev.ctrlKey || ev.metaKey) && ev.code === 'KeyZ') { ev.preventDefault(); ev.shiftKey ? this.redoStroke() : this.undo(); }
      if ((ev.ctrlKey || ev.metaKey) && ev.code === 'KeyY') { ev.preventDefault(); this.redoStroke(); }
    });
  }

  drawGuide(s) {
    const a = this.guideGeo.getAttribute('position');
    const n = Math.min(s.length, 4096);
    for (let i = 0; i < n; i++) a.setXYZ(i, s[i].x, s[i].y + 0.6, s[i].z);
    a.needsUpdate = true;
    this.guideGeo.setDrawRange(0, n);
    this.guideGeo.computeBoundingSphere();
  }

  eraseAt(p) {
    let best = -1, bd = 6;
    this.strokes.forEach((s, i) => {
      for (const q of s.points) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = i; } }
    });
    if (best < 0) { this.status('No path there'); return; }
    this.redo.push(this.strokes.splice(best, 1)[0]);
    this.rebuild();
  }

  undo() { if (!this.strokes.length) return; this.redo.push(this.strokes.pop()); this.rebuild(); }
  redoStroke() { if (!this.redo.length) return; this.strokes.push(this.redo.pop()); this.rebuild(); }

  export() {
    const blob = new Blob([JSON.stringify({ version: 1, model: 'frostpeak2', paths: this.strokes }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'frostpeak-paths.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    this.status('Exported frostpeak-paths.json');
  }

  save() { try { localStorage.setItem(STORE, JSON.stringify(this.strokes)); } catch { /* storage unavailable */ } }
  load() { try { const s = JSON.parse(localStorage.getItem(STORE) || '[]'); if (Array.isArray(s)) this.strokes = s; } catch { /* ignore */ } }

  // ------------------------------------------------------------ build mountain + trails from strokes
  rebuild(initial = false) {
    this.status('Building…');
    const run = () => {
      const t0 = performance.now();
      const paths = this.strokes.map((s) => pathFromStroke(s.points, this.baseH, { width: s.width })).filter(Boolean);
      const geo = this.baseGeo.clone();
      if (this.carve && paths.length) carvePaths(geo, paths);
      const mGeo = this.buildMountain(geo);
      if (this.mountain) { this.group.remove(this.mountain); this.mountain.geometry.dispose(); }
      this.mountain = new THREE.Mesh(mGeo, this.mountainMaterial);
      this.mountain.castShadow = this.mountain.receiveShadow = true;
      this.group.add(this.mountain);
      for (const m of this.pathMeshes) { this.group.remove(m); m.geometry.dispose(); }
      this.pathMeshes = [];
      const H = makeHeightmap(geo, 1024);
      this.groundH = H;
      let total = 0;
      for (const p of paths) {
        const pg = buildPathMesh(p, H);
        const m = new THREE.Mesh(pg, this.mat);
        m.receiveShadow = true;
        const peb = buildPebbles(p, H, pg);
        this.group.add(m, peb);
        this.pathMeshes.push(m, peb);
        total += p.length;
      }
      this.save();
      const ms = performance.now() - t0;
      this.status(paths.length ? `${paths.length} path${paths.length > 1 ? 's' : ''} · ${total.toFixed(0)} m · built in ${ms.toFixed(0)} ms` : (initial ? 'Left-drag on the mountain to draw a path' : 'No paths'));
      if (this.onRebuilt) this.onRebuilt();
    };
    if (initial) run(); else setTimeout(run, 16);
  }
}

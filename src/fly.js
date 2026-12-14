import * as THREE from 'three';

// Minecraft-creative style flight:
//  - WASD moves on the horizontal plane relative to where you face (pitch doesn't tilt movement)
//  - Space up / Shift down
//  - double-tap W (or hold Q) to sprint (FOV kicks out a little, like MC).
//    Ctrl isn't used: Ctrl+W closes the browser tab and can't be blocked.
//  - momentum with quick damping so it feels snappy but smooth
//  - scroll wheel changes base speed in notches (30-1200 m/s), with a deadzone for trackpads
//  - F toggles walk mode (gravity + jump, double-tap Space to go back to flying)
export class FlyControls {
  constructor(camera, dom, groundAt) {
    this.camera = camera;
    this.dom = dom;
    this.groundAt = groundAt;
    this.yaw = 0;
    this.pitch = 0;
    this.vel = new THREE.Vector3();
    this.keys = new Set();
    this.baseSpeed = 30;        // m/s
    this.sprintMul = 4.0;
    this.turnSpeed = 2.2;       // rad/s for arrow-key turning
    this.sprinting = false;
    this.flying = true;
    this.eye = 1.7;
    this.onGround = false;
    this.baseFov = camera.fov;
    this.locked = false;
    this.sensitivity = 0.0022;
    this._lastW = 0;
    this._lastSpace = 0;
    this.onToggle = {};

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === dom;
      if (this.onLockChange) this.onLockChange(this.locked);
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked && !this._dragging) return;
      this.yaw -= e.movementX * this.sensitivity;
      this.pitch -= e.movementY * this.sensitivity;
      this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch));
    });
    // drag-to-look fallback when pointer lock isn't available
    dom.addEventListener('mousedown', (e) => { if (!this.locked && e.button === 2) this._dragging = true; });
    document.addEventListener('mouseup', () => { this._dragging = false; });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    // Scroll changes fly speed in clear notches. Small trackpad deltas are accumulated and need
    // a deliberate swipe, so a stray touch can't quietly drop you to a crawl. Never below 30 m/s.
    this._wheelAcc = 0;
    document.addEventListener('wheel', (e) => {
      if (this.paused || (!this.locked && !e.target.closest?.('canvas'))) return;
      this._wheelAcc += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (Math.abs(this._wheelAcc) < 120) return;
      const steps = Math.sign(this._wheelAcc);
      this._wheelAcc = 0;
      const notches = [30, 60, 120, 200, 320, 500, 800, 1200];
      let i = notches.findIndex((v) => v >= this.baseSpeed - 1);
      if (i < 0) i = notches.length - 1;
      i = Math.max(0, Math.min(notches.length - 1, i - steps));
      this.baseSpeed = notches[i];
      if (this.onSpeed) this.onSpeed(this.baseSpeed);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (this.paused) return;
      if (e.repeat) { this.keys.add(e.code); return; }
      const now = performance.now();
      if (e.code === 'KeyW') {
        if (now - this._lastW < 280) this.sprinting = true;
        this._lastW = now;
      }
      if (e.code === 'Space') {
        if (!this.flying && now - this._lastSpace < 280) { this.flying = true; this.vel.y = 0; }
        else if (this.flying && now - this._lastSpace < 280 && this.onGround) { /* noop */ }
        this._lastSpace = now;
      }
      if (e.code === 'KeyF') { this.flying = !this.flying; this.vel.y = 0; }
      if (this.onToggle[e.code]) this.onToggle[e.code]();
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    });
    document.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyW') this.sprinting = false;
    });
    window.addEventListener('blur', () => { this.keys.clear(); this.sprinting = false; });
  }

  setPose(x, y, z, yaw, pitch) {
    this.camera.position.set(x, y, z);
    this.yaw = yaw; this.pitch = pitch;
    this.vel.set(0, 0, 0);
  }

  lookAt(x, y, z) {
    const p = this.camera.position;
    const dx = x - p.x, dy = y - p.y, dz = z - p.z;
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  }

  pause(on) { this.paused = on; if (on) { this.keys.clear(); this.sprinting = false; } }

  update(dt) {
    // never slow-motion: long frames are split into small steps instead of being clamped
    dt = Math.min(dt, 0.25);
    if (dt > 0.034) {
      const n = Math.ceil(dt / 0.034);
      for (let i = 0; i < n; i++) this._step(dt / n);
      return;
    }
    this._step(dt);
  }

  _step(dt) {
    const k = this.keys;
    const fwd = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    const str = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    // arrow keys turn the camera (left/right = look around, up/down = look up/down)
    const turn = (k.has('ArrowLeft') ? 1 : 0) - (k.has('ArrowRight') ? 1 : 0);
    const tilt = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
    if (turn || tilt) {
      this._turnHeld = Math.min(1, (this._turnHeld || 0) + dt * 4); // ease in so taps are precise
      this.yaw += turn * this.turnSpeed * this._turnHeld * dt;
      this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch + tilt * this.turnSpeed * 0.7 * this._turnHeld * dt));
    } else this._turnHeld = 0;
    const up = (k.has('Space') ? 1 : 0) - (k.has('ShiftLeft') || k.has('ShiftRight') ? 1 : 0);
    if (fwd <= 0) this.sprinting = false;
    const sprint = this.sprinting || k.has('KeyQ');

    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // forward = (-sin, -cos), right = (cos, -sin)
    let wx = -sin * fwd + cos * str;
    let wz = -cos * fwd - sin * str;
    const len = Math.hypot(wx, wz) || 1;
    wx /= len; wz /= len;
    if (!fwd && !str) { wx = 0; wz = 0; }

    const p = this.camera.position;
    if (this.flying) {
      const speed = this.baseSpeed * (sprint ? this.sprintMul : 1);
      const target = new THREE.Vector3(wx * speed, up * speed * 0.8, wz * speed);
      const resp = 1 - Math.exp(-dt * (target.lengthSq() > 0 ? 7 : 6));
      this.vel.lerp(target, resp);
      p.addScaledVector(this.vel, dt);
      const g = this.groundAt(p.x, p.z) + 1.2;
      if (p.y < g) { p.y = g; if (this.vel.y < 0) this.vel.y = 0; }
    } else {
      const speed = (sprint ? 9 : 5.2);
      const resp = 1 - Math.exp(-dt * (this.onGround ? 12 : 2));
      this.vel.x += (wx * speed - this.vel.x) * resp;
      this.vel.z += (wz * speed - this.vel.z) * resp;
      this.vel.y -= 24 * dt;
      if (this.onGround && k.has('Space')) { this.vel.y = 8.2; this.onGround = false; }
      p.addScaledVector(this.vel, dt);
      const g = this.groundAt(p.x, p.z) + this.eye;
      if (p.y <= g) { p.y = g; this.vel.y = 0; this.onGround = true; } else if (p.y > g + 0.15) this.onGround = false;
    }

    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const targetFov = this.baseFov * (sprint && (fwd || str) ? 1.12 : 1);
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-dt * 10));
      this.camera.updateProjectionMatrix();
    }
  }

  get speed() { return this.vel.length(); }
}

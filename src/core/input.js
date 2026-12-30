// Keyboard / mouse input with pointer lock.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();   // keys pressed this frame
    this.mouse = { dx: 0, dy: 0, left: false, right: false, leftPressed: false, middlePressed: false, wheel: 0 };
    this.locked = false;
    this.enabled = true;
    this.onLockChange = null;

    addEventListener('keydown', (e) => {
      if (e.repeat) { if (this._isGameKey(e.code)) e.preventDefault(); return; }
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (this._isGameKey(e.code) && this.locked) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.left = this.mouse.right = false; });

    canvas.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 1) { this.mouse.middlePressed = true; e.preventDefault(); }
      if (e.button === 2) this.mouse.right = true;
    });
    addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // Guard against browser pointer-lock spikes
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.mouse.dx += e.movementX;
      this.mouse.dy += e.movementY;
    });
    addEventListener('wheel', (e) => { if (this.locked) this.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) { this.keys.clear(); this.mouse.left = this.mouse.right = false; }
      this.onLockChange && this.onLockChange(this.locked);
    });
  }

  _isGameKey(code) {
    return /^(Key[A-Z]|Digit\d|Space|ShiftLeft|ControlLeft|Tab)$/.test(code);
  }

  // Browsers refuse a re-lock for ~1 s after the user exits with Esc, and some reject
  // unadjustedMovement. Never let either surface as an error; retry once the cooldown passes.
  lock(retry = true) {
    const req = (opts) => { try { const r = this.canvas.requestPointerLock?.(opts); return r && r.then ? r : Promise.resolve(); } catch (e) { return Promise.reject(e); } };
    req({ unadjustedMovement: true })
      .catch(() => req())
      .catch(() => {
        if (!retry) return;
        clearTimeout(this._relockT);
        this._relockT = setTimeout(() => { if (!document.pointerLockElement && this.wantLock?.() !== false) this.lock(false); }, 1200);
      });
  }

  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  down(code) { return this.keys.has(code); }
  hit(code) { return this.pressed.has(code); }

  endFrame() {
    this.pressed.clear();
    this.mouse.dx = this.mouse.dy = 0;
    this.mouse.leftPressed = this.mouse.middlePressed = false;
    this.mouse.wheel = 0;
  }
}

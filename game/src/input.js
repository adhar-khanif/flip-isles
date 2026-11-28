// Keyboard and mouse. The rest of the game asks this class what the player
// wants; nothing here knows about blocks or gravity.

export class InputController {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.locked = false;
    this.enabled = false;

    this.onBreak = null;
    this.onPlace = null;
    this.onFlip = null;
    this.onRestart = null;
    this.onSelect = null;
    this.onLockChange = null;
    this.onAnyInput = null;

    window.addEventListener('keydown', (event) => this.handleKeyDown(event));
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.onLockChange) this.onLockChange(this.locked);
    });

    document.addEventListener('mousemove', (event) => {
      if (!this.locked) return;
      this.mouseDX += event.movementX || 0;
      this.mouseDY += event.movementY || 0;
    });

    canvas.addEventListener('mousedown', (event) => {
      if (!this.locked) return;
      event.preventDefault();
      if (event.button === 0 && this.onBreak) this.onBreak();
      if (event.button === 2 && this.onPlace) this.onPlace();
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  handleKeyDown(event) {
    if (event.code === 'Escape') return;
    if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyR'].includes(event.code) || /^Digit[1-9]$/.test(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    this.keys.add(event.code);
    if (!this.enabled) return;
    if (event.code === 'KeyF' && this.onFlip) this.onFlip();
    if (event.code === 'KeyR' && this.onRestart) this.onRestart();
    const digit = /^Digit([1-9])$/.exec(event.code);
    if (digit && this.onSelect) this.onSelect(Number(digit[1]) - 1);
  }

  isDown(code) {
    return this.keys.has(code);
  }

  takeMouseDelta() {
    const delta = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return delta;
  }

  clearKeys() {
    this.keys.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  requestLock() {
    const promise = this.canvas.requestPointerLock?.();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  }

  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }
}

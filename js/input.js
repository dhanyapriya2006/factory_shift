window.FactoryShift = window.FactoryShift || {};

FactoryShift.Input = class InputManager {
  constructor() {
    this.keys = new Set();
    this.actionQueued = false;
    this.pauseQueued = false;
    this.restartQueued = false;
    this.muteQueued = false;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'Space' || code === 'KeyE') {
          this.actionQueued = true;
        }
        if (code === 'KeyP' || code === 'Escape') {
          this.pauseQueued = true;
        }
        if (code === 'KeyR') {
          this.restartQueued = true;
        }
        if (code === 'KeyM') {
          this.muteQueued = true;
        }
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  consumeAction() {
    const val = this.actionQueued;
    this.actionQueued = false;
    return val;
  }

  consumePause() {
    const val = this.pauseQueued;
    this.pauseQueued = false;
    return val;
  }

  consumeRestart() {
    const val = this.restartQueued;
    this.restartQueued = false;
    return val;
  }

  consumeMute() {
    const val = this.muteQueued;
    this.muteQueued = false;
    return val;
  }
};

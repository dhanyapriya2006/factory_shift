window.FactoryShift = window.FactoryShift || {};

FactoryShift.Audio = class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'square', volume = 0.08, endFreq = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playGrab() {
    this.playTone(220, 0.08, 'triangle', 0.1, 340);
  }

  playDrop() {
    this.playTone(180, 0.09, 'triangle', 0.09, 110);
  }

  playDeliver() {
    this.playTone(523.25, 0.09, 'sine', 0.12);
    setTimeout(() => this.playTone(659.25, 0.12, 'sine', 0.12), 70);
    setTimeout(() => this.playTone(783.99, 0.18, 'sine', 0.12), 140);
  }

  playSwitch() {
    this.playTone(320, 0.07, 'square', 0.07, 480);
  }

  playError() {
    this.playTone(160, 0.22, 'sawtooth', 0.1, 90);
  }

  playDamage() {
    this.playTone(130, 0.28, 'sawtooth', 0.12, 55);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.2, 'triangle', 0.11), i * 100);
    });
  }
};

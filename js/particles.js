window.FactoryShift = window.FactoryShift || {};

FactoryShift.Particles = class ParticleSystem {
  constructor() {
    this.items = [];
    this.texts = [];
  }

  clear() {
    this.items.length = 0;
    this.texts.length = 0;
  }

  burst(x, y, color, count = 12, speed = 110) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.items.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 3 + Math.random() * 4,
        color,
      });
    }
  }

  steam(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      this.items.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 35,
        vy: -30 - Math.random() * 45,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 7 + Math.random() * 7,
        color: 'rgba(226, 232, 240, 0.55)',
      });
    }
  }

  floatingText(x, y, text, color = '#f8fafc') {
    this.texts.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y -= 36 * dt;
    }
  }
};

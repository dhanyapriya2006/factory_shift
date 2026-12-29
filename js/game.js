window.FactoryShift = window.FactoryShift || {};

FactoryShift.Game = class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;
    this.renderer = new FactoryShift.Renderer(canvas);
    this.audio = new FactoryShift.Audio();
    this.input = new FactoryShift.Input();
    this.particles = new FactoryShift.Particles();

    this.gameState = FactoryShift.Config.STATES.MENU;
    this.levelIndex = 0;
    this.level = null;
    this.player = null;
    this.conveyors = [];
    this.switches = [];
    this.crates = [];
    this.steamVents = [];
    this.drones = [];
    this.storageAreas = [];
    this.machines = [];
    this.workers = [];
    this.selectedWorkerId = null;

    this._onCanvasClick = (e) => {
      if (this.gameState !== FactoryShift.Config.STATES.PLAYING) return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;
      this.handleCanvasClick(mx, my);
    };
    this.canvas.addEventListener('click', this._onCanvasClick);

    this.score = 0;
    this.highScore = this.loadHighScore();
    this.level2Unlocked = this.loadLevel2Unlock();
    this.delivered = 0;
    this.targetProgress = {};
    this.lives = FactoryShift.Config.MAX_LIVES;
    this.timeLeft = 0;
    this.spawnTimer = 0;
    this.nextCrateId = 1;
    this.elapsedTime = 0;

    this._lastTs = 0;
    this._rafId = null;

    this.ui.updateHighScore(this.highScore);
    if (this.ui.updateLevelUnlock) this.ui.updateLevelUnlock(this.level2Unlocked);
    this.loadLevel(0, false);
    this.setState(FactoryShift.Config.STATES.MENU);
  }

  loadLevel2Unlock() {
    try {
      return localStorage.getItem(FactoryShift.Config.LEVEL2_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  }

  unlockLevel2() {
    this.level2Unlocked = true;
    try {
      localStorage.setItem(FactoryShift.Config.LEVEL2_UNLOCK_KEY, '1');
    } catch {
      // ignore storage errors
    }
    if (this.ui.updateLevelUnlock) this.ui.updateLevelUnlock(true);
  }

  loadHighScore() {
    try {
      return parseInt(localStorage.getItem(FactoryShift.Config.HIGH_SCORE_KEY) || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(FactoryShift.Config.HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // ignore storage errors
      }
      this.ui.updateHighScore(this.highScore);
    }
  }

  start() {
    this._lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, Math.max(0, (ts - this._lastTs) / 1000));
      this._lastTs = ts;
      this.update(dt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  startLevel(index) {
    this.audio.unlock();
    if (index === 0) {
      this.score = 0;
    }
    this.loadLevel(index, true);
    this.setState(FactoryShift.Config.STATES.PLAYING);
    this.ui.setStatus(`Running ${this.level.name} — ${this.level.subtitle}`);
  }

  restartLevel() {
    this.audio.unlock();
    this.loadLevel(this.levelIndex, true);
    this.setState(FactoryShift.Config.STATES.PLAYING);
    this.ui.setStatus(`Restarted ${this.level.name}.`);
  }

  nextLevel() {
    if (this.levelIndex + 1 < FactoryShift.Levels.length) {
      this.startLevel(this.levelIndex + 1);
    } else {
      this.setState(FactoryShift.Config.STATES.VICTORY);
    }
  }

  togglePause() {
    if (this.gameState === FactoryShift.Config.STATES.PLAYING) {
      this.setState(FactoryShift.Config.STATES.PAUSED);
    } else if (this.gameState === FactoryShift.Config.STATES.PAUSED) {
      this.setState(FactoryShift.Config.STATES.PLAYING);
    }
  }

  toggleMute() {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.ui.setMuteIcon(muted);
  }

  loadLevel(index, spawnInitial = true) {
    this.levelIndex = Math.max(0, Math.min(FactoryShift.Levels.length - 1, index));
    this.level = FactoryShift.Levels[this.levelIndex];
    this.player = FactoryShift.Entities.createPlayer(
      this.level.playerStart.x,
      this.level.playerStart.y
    );
    this.conveyors = this.level.conveyors.map((c) => ({ ...c }));
    this.switches = this.level.switches.map((s) => FactoryShift.Entities.createSwitch(s));
    this.steamVents = this.level.steamVents.map((v) => FactoryShift.Entities.createSteamVent(v));
    this.drones = this.level.drones.map((d) => FactoryShift.Entities.createDrone(d));
    this.storageAreas = (this.level.storageAreas || []).map((s) => ({ ...s }));
    this.machines = (this.level.machines || []).map((m) => ({
      ...m,
      status: 'RUNNING',
      powered: true,
      speedMult: 1.0,
      heat: Math.floor(Math.random() * 25),
      efficiency: 100,
      prodTimer: 0,
      prodInterval: m.type === 'press' ? 14 : m.type === 'cnc' ? 16 : 18,
    }));
    if (this.ui.buildMachineControls) {
      this.ui.buildMachineControls(this.machines, this);
    }
    this.workers = (this.level.workers || []).map((wk) => ({
      ...wk,
      x: wk.path[0].x,
      y: wk.path[0].y,
      dirX: 1,
      dirY: 0,
      radius: 13,
      targetIndex: 1,
      taskTarget: null,
      taskMachineId: null,
      taskCooldown: 0,
      bobPhase: Math.random() * Math.PI * 2,
    }));
    this.selectedWorkerId = this.workers.length ? this.workers[0].id : null;
    this.crates = [];
    this.particles.clear();

    this.delivered = 0;
    this.targetProgress = {};
    this.lives = FactoryShift.Config.MAX_LIVES;
    this.timeLeft = this.level.timeLimit;
    this.spawnTimer = 1.2;
    this.inventory = { raw: 20, storage: 0, finished: 0, maxRaw: 40 };
    if (this.ui.updateInventory) this.ui.updateInventory(this.inventory);

    if (spawnInitial) {
      this.spawnCrate(0);
      if (this.level.spawners.length > 1) {
        this.spawnCrate(1);
      }
    }
    this.syncHUD();
  }

  setState(newState) {
    this.gameState = newState;
    this.ui.showOverlay(newState);
    if (newState === FactoryShift.Config.STATES.PLAYING) {
      this.audio.startMusic();
    } else {
      this.audio.stopMusic();
    }
  }

  spawnCrate(spawnerIdx = null) {
    if (this.crates.length >= this.level.maxCrates) return;
    const sp =
      spawnerIdx !== null
        ? this.level.spawners[spawnerIdx % this.level.spawners.length]
        : this.level.spawners[Math.floor(Math.random() * this.level.spawners.length)];

    // Avoid stacking right on top of spawner
    const blocked = this.crates.some((c) => !c.carried && Math.hypot(c.x - sp.x, c.y - sp.y) < 38);
    if (blocked) return;

    const types = this.level.crateTypes;
    const typeKey = types[Math.floor(Math.random() * types.length)];
    const crate = FactoryShift.Entities.createCrate(
      this.nextCrateId++,
      typeKey,
      sp.x,
      sp.y,
      this.level.crateLife
    );
    this.crates.push(crate);
  }

  update(dt) {
    this.elapsedTime += dt;

    if (this.input.consumeMute()) {
      this.toggleMute();
    }
    if (this.input.consumePause()) {
      this.togglePause();
    }
    if (this.input.consumeRestart()) {
      if (
        this.gameState === FactoryShift.Config.STATES.PLAYING ||
        this.gameState === FactoryShift.Config.STATES.PAUSED ||
        this.gameState === FactoryShift.Config.STATES.GAME_OVER
      ) {
        this.restartLevel();
      }
    }

    if (this.gameState !== FactoryShift.Config.STATES.PLAYING) {
      this.particles.update(dt);
      return;
    }

    // Timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.triggerGameOver('Shift clock expired before quota was met.');
      return;
    }

    // Spawner
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCrate();
      this.spawnTimer = this.level.spawnInterval;
    }

    this.updatePlayer(dt);
    this.updateCrates(dt);
    this.updateHazards(dt);
    this.updateMachines(dt);
    this.updateWorkers(dt);
    this.particles.update(dt);

    if (this.input.consumeAction()) {
      this.handleAction();
    }

    this.syncHUD();
  }

  updatePlayer(dt) {
    const p = this.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    const move = this.input.getMoveVector();
    const speed = p.carrying
      ? FactoryShift.Config.PLAYER_CARRY_SPEED
      : FactoryShift.Config.PLAYER_SPEED;

    p.vx = move.x * speed;
    p.vy = move.y * speed;

    if (move.x !== 0 || move.y !== 0) {
      p.dirX = move.x;
      p.dirY = move.y;
      p.bobPhase += dt * 14;
    }

    const obstacles = this.getSolidObstacles();

    // Move & resolve solid obstacles X
    p.x += p.vx * dt;
    for (const w of obstacles) {
      if (this.circleRectOverlap(p.x, p.y, p.radius, w)) {
        const closestX = Math.max(w.x, Math.min(p.x, w.x + w.w));
        p.x = closestX + (p.x >= closestX ? p.radius : -p.radius);
      }
    }

    // Move & resolve solid obstacles Y
    p.y += p.vy * dt;
    for (const w of obstacles) {
      if (this.circleRectOverlap(p.x, p.y, p.radius, w)) {
        const closestY = Math.max(w.y, Math.min(p.y, w.y + w.h));
        p.y = closestY + (p.y >= closestY ? p.radius : -p.radius);
      }
    }
  }

  getSolidObstacles() {
    const solids = [...this.level.walls];
    for (const m of this.machines) {
      if (m.solid) solids.push(m);
    }
    for (const s of this.storageAreas) {
      if (s.solid) {
        solids.push({ x: s.rackX, y: s.rackY, w: s.rackW, h: s.rackH });
      }
    }
    for (const b of this.level.barriers || []) {
      if (b.solid) solids.push(b);
    }
    return solids;
  }

  toggleMachinePower(id) {
    const m = this.machines.find((mm) => mm.id === id);
    if (!m) return;
    m.powered = !m.powered;
    if (!m.powered) {
      m.status = 'OFF';
      m.efficiency = 0;
      this.ui.setStatus(`${m.label} powered OFF (cooling).`);
    } else {
      m.status = m.heat >= 100 ? 'OVERHEAT' : 'RUNNING';
      m.efficiency = m.status === 'OVERHEAT' ? 20 : Math.round(Math.max(40, 100 - m.heat * 0.45));
      this.ui.setStatus(`${m.label} powered ON.`);
    }
    this.audio.playSwitch();
    if (this.ui.updateMachineControls) this.ui.updateMachineControls(this.machines);
    this.syncHUD();
  }

  setMachineSpeed(id, mult) {
    const m = this.machines.find((mm) => mm.id === id);
    if (!m) return;
    m.speedMult = Math.max(0.5, Math.min(2.0, Number(mult) || 1.0));
    if (this.ui.updateMachineControls) this.ui.updateMachineControls(this.machines);
  }

  restockRaw(amount = 10) {
    if (!this.inventory) return;
    this.inventory.raw = Math.min(this.inventory.maxRaw, this.inventory.raw + amount);
    this.audio.playGrab();
    this.ui.setStatus(`Restocked +${amount} raw materials (${this.inventory.raw}/${this.inventory.maxRaw}).`);
    if (this.ui.updateInventory) this.ui.updateInventory(this.inventory);
  }

  updateMachines(dt) {
    for (const m of this.machines) {
      if (!m.powered) {
        m.status = 'OFF';
        m.efficiency = 0;
        m.heat = Math.max(0, m.heat - 8 * dt);
        continue;
      }

      if (m.status === 'STARVED') {
        if (this.inventory.raw >= 2) {
          m.status = 'RUNNING';
        } else {
          m.efficiency = 0;
          continue;
        }
      }

      if (m.status === 'RUNNING') {
        const assignedCount = this.workers.filter((wk) => wk.assignedMachineId === m.id).length;
        m.assignedWorkers = assignedCount;
        const workerBoost = 1 + assignedCount * 0.35;
        const heatMult = Math.max(0.4, 1 - assignedCount * 0.3);
        const baseHeat = m.type === 'generator' ? 3.2 : 4.2;
        m.heat = Math.min(100, m.heat + baseHeat * m.speedMult * heatMult * dt);
        m.efficiency = Math.round(Math.max(40, Math.min(100, 100 - m.heat * 0.45 + assignedCount * 8)));
        m.prodTimer += dt * m.speedMult * workerBoost * (m.efficiency / 100);

        if (m.prodTimer >= m.prodInterval) {
          m.prodTimer = 0;
          if (m.type === 'press' || m.type === 'cnc') {
            if (this.inventory.raw < 2) {
              m.status = 'STARVED';
              m.efficiency = 0;
              this.audio.playError();
              this.particles.floatingText(m.x + m.w / 2, m.y, 'NO RAW!', '#ef4444');
              this.ui.setStatus(`${m.label} paused — insufficient raw materials! Click +10 RAW.`);
              continue;
            }
            this.inventory.raw -= 2;
            this.inventory.storage += 1;
            this.spawnCrate();
            this.score += 25;
            this.particles.burst(m.x + m.w / 2, m.y + m.h / 2, '#f59e0b', 8, 60);
            this.particles.floatingText(m.x + m.w / 2, m.y, '+25 PROD', '#fbbf24');
          } else if (m.type === 'generator') {
            this.inventory.raw = Math.min(this.inventory.maxRaw, this.inventory.raw + 2);
            this.machines.forEach((other) => {
              if (other.id !== m.id) other.heat = Math.max(0, other.heat - 10);
            });
            this.particles.floatingText(m.x + m.w / 2, m.y, 'COOL +2 RAW', '#22d3ee');
          }
          if (this.ui.updateInventory) this.ui.updateInventory(this.inventory);
        }

        if (m.heat >= 100) {
          m.status = 'OVERHEAT';
          m.efficiency = 20;
          this.audio.playError();
          this.particles.steam(m.x + m.w / 2, m.y + m.h / 2, 6);
          this.ui.setStatus(`${m.label} overheated! Press E/Space nearby to service.`);
        }
      } else {
        m.heat = Math.max(0, m.heat - 2.5 * dt);
        m.efficiency = 20;
        if (m.heat <= 20) {
          m.status = 'RUNNING';
          m.efficiency = 90;
        }
      }
    }
    if (this.ui.updateMachineControls) this.ui.updateMachineControls(this.machines);
  }

  handleCanvasClick(mx, my) {
    // 1. Check if clicking a worker to select them
    for (const wk of this.workers) {
      if (Math.hypot(mx - wk.x, my - wk.y) <= 22) {
        this.selectedWorkerId = wk.id;
        this.audio.playSwitch();
        this.particles.burst(wk.x, wk.y, '#22d3ee', 6, 45);
        this.ui.setStatus(`Selected ${wk.name}. Click a machine or floor spot to dispatch.`);
        return;
      }
    }

    // 2. If a worker is selected, dispatch them to a machine or floor point
    const selected = this.workers.find((w) => w.id === this.selectedWorkerId);
    if (!selected) return;

    for (const m of this.machines) {
      const cx = m.x + m.w / 2;
      const cy = m.y + m.h / 2;
      if (mx >= m.x - 10 && mx <= m.x + m.w + 10 && my >= m.y - 10 && my <= m.y + m.h + 10) {
        selected.assignedMachineId = null; // Release previous assignment
        selected.taskTarget = { x: cx, y: Math.min(510, m.y + m.h + 18) };
        selected.taskMachineId = m.id;
        this.particles.burst(cx, cy, '#fbbf24', 6, 40);
        this.ui.setStatus(`${selected.name} reassigned to ${m.label}.`);
        return;
      }
    }

    selected.assignedMachineId = null;
    selected.taskTarget = {
      x: Math.max(52, Math.min(908, mx)),
      y: Math.max(52, Math.min(524, my)),
    };
    selected.taskMachineId = null;
    this.particles.burst(selected.taskTarget.x, selected.taskTarget.y, '#22d3ee', 5, 35);
    this.ui.setStatus(`${selected.name} moving to floor position.`);
  }

  updateWorkers(dt) {
    const obstacles = this.getSolidObstacles();
    for (const wk of this.workers) {
      if (wk.stunTimer > 0) {
        wk.stunTimer = Math.max(0, wk.stunTimer - dt);
        continue;
      }
      if (wk.taskCooldown > 0) wk.taskCooldown = Math.max(0, wk.taskCooldown - dt);

      let target = wk.taskTarget;
      let isPatrol = false;
      if (!target) {
        if (wk.assignedMachineId) continue; // Stay stationed at assigned machine
        if (!wk.path || wk.path.length < 2) continue;
        target = wk.path[wk.targetIndex];
        isPatrol = true;
      }

      const dx = target.x - wk.x;
      const dy = target.y - wk.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 6) {
        if (isPatrol) {
          wk.targetIndex = (wk.targetIndex + 1) % wk.path.length;
        } else if (wk.taskMachineId) {
          const m = this.machines.find((mm) => mm.id === wk.taskMachineId);
          if (m && wk.taskCooldown <= 0) {
            wk.assignedMachineId = m.id;
            m.heat = 0;
            m.status = 'RUNNING';
            m.efficiency = 100;
            this.score += 30;
            this.saveHighScore();
            wk.taskCooldown = 1.5;
            this.audio.playSwitch();
            this.particles.burst(m.x + m.w / 2, m.y + m.h / 2, '#10b981', 10, 70);
            this.particles.floatingText(m.x + m.w / 2, m.y - 4, `${wk.name} +35% SPD`, '#10b981');
            this.ui.setStatus(`${wk.name} assigned to ${m.label} (+35% speed, -30% heat).`);
          }
          wk.taskTarget = null;
          wk.taskMachineId = null;
        } else {
          wk.taskTarget = null;
        }
      } else {
        const moveSpd = isPatrol ? wk.speed : wk.speed * 1.45;
        wk.dirX = dx / dist;
        wk.dirY = dy / dist;
        wk.x += wk.dirX * moveSpd * dt;
        wk.y += wk.dirY * moveSpd * dt;
        wk.bobPhase += dt * 11;
      }

      // Solid obstacle collision handling
      for (const w of obstacles) {
        if (this.circleRectOverlap(wk.x, wk.y, wk.radius, w)) {
          const closestX = Math.max(w.x, Math.min(wk.x, w.x + w.w));
          const closestY = Math.max(w.y, Math.min(wk.y, w.y + w.h));
          const ox = wk.x - closestX;
          const oy = wk.y - closestY;
          const d = Math.hypot(ox, oy) || 1;
          wk.x = closestX + (ox / d) * wk.radius;
          wk.y = closestY + (oy / d) * wk.radius;
        }
      }
    }
  }

  updateCrates(dt) {
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      c.age += dt;
      if (c.age >= c.maxAge) {
        if (this.player.carrying === c.id) {
          this.player.carrying = null;
        }
        this.particles.burst(c.x, c.y, '#ef4444', 12, 95);
        this.particles.floatingText(c.x, c.y - 10, 'EXPIRED!', '#ef4444');
        this.crates.splice(i, 1);
        this.damagePlayer('A crate expired on the floor!');
        continue;
      }

      if (c.carried) continue;

      // Apply conveyor velocity
      c.onBelt = false;
      for (const belt of this.conveyors) {
        if (
          c.x >= belt.x &&
          c.x <= belt.x + belt.w &&
          c.y >= belt.y &&
          c.y <= belt.y + belt.h
        ) {
          c.onBelt = true;
          c.x += belt.dirX * belt.speed * dt;
          c.y += belt.dirY * belt.speed * dt;
          break;
        }
      }

      // Clamp inside walls
      c.x = Math.max(54, Math.min(FactoryShift.Config.CANVAS_WIDTH - 54, c.x));
      c.y = Math.max(54, Math.min(FactoryShift.Config.CANVAS_HEIGHT - 54, c.y));

      // Check delivery bays
      for (const bay of this.level.bays) {
        if (
          c.x >= bay.x &&
          c.x <= bay.x + bay.w &&
          c.y >= bay.y &&
          c.y <= bay.y + bay.h
        ) {
          this.resolveDelivery(c, bay, i);
          break;
        }
      }
    }
  }

  resolveDelivery(crate, bay, index) {
    this.crates.splice(index, 1);
    if (crate.type === bay.type) {
      const info = FactoryShift.Config.CRATE_TYPES[crate.type];
      this.delivered += 1;
      this.targetProgress[crate.type] = (this.targetProgress[crate.type] || 0) + 1;
      if (this.inventory) {
        if (this.inventory.storage > 0) this.inventory.storage -= 1;
        this.inventory.finished += 1;
        if (this.ui.updateInventory) this.ui.updateInventory(this.inventory);
      }
      const pts = 100 + Math.round(Math.max(0, crate.maxAge - crate.age) * 3);
      this.score += pts;
      this.saveHighScore();
      this.audio.playDeliver();
      this.particles.burst(crate.x, crate.y, info.color, 18, 130);
      this.particles.floatingText(crate.x, crate.y - 12, `+${pts}`, '#10b981');
      this.ui.setStatus(`Delivered Crate ${info.label}! (${this.delivered}/${this.level.quota})`);

      const allTargetsMet = this.level.targets
        ? this.level.targets.every((t) => (this.targetProgress[t.type] || 0) >= t.quota)
        : this.delivered >= this.level.quota;

      if (allTargetsMet) {
        this.completeLevel();
      }
    } else {
      this.audio.playError();
      this.particles.burst(crate.x, crate.y, '#ef4444', 16, 120);
      this.particles.floatingText(crate.x, crate.y - 12, 'WRONG BAY!', '#ef4444');
      this.damagePlayer('Wrong shipping bay! Check crate label.');
    }
  }

  updateHazards(dt) {
    // Steam vents
    for (const v of this.steamVents) {
      v.timer = (v.timer + dt) % v.interval;
      v.active = v.timer >= v.interval - v.activeDuration;
      v.warning = !v.active && v.timer >= v.interval - v.activeDuration - 0.9;

      if (v.active) {
        if (Math.random() < 0.35) {
          this.particles.steam(v.x, v.y, 1);
        }
        if (Math.hypot(this.player.x - v.x, this.player.y - v.y) < v.radius + this.player.radius - 4) {
          this.damagePlayer('Hit by steam vent!');
        }
        for (const wk of this.workers) {
          if ((wk.stunTimer || 0) <= 0 && Math.hypot(wk.x - v.x, wk.y - v.y) < v.radius + (wk.radius || 13)) {
            wk.stunTimer = 1.6;
            this.particles.floatingText(wk.x, wk.y - 16, 'STUNNED!', '#f59e0b');
            this.ui.setStatus(`${wk.name} caught in steam vent — recovering.`);
          }
        }
      }
    }

    // Patrol drones
    for (const d of this.drones) {
      const target = d.path[d.targetIndex];
      const dx = target.x - d.x;
      const dy = target.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        d.targetIndex = (d.targetIndex + 1) % d.path.length;
      } else {
        d.x += (dx / dist) * d.speed * dt;
        d.y += (dy / dist) * d.speed * dt;
        d.angle = Math.atan2(dy, dx);
      }

      if (Math.hypot(this.player.x - d.x, this.player.y - d.y) < d.radius + this.player.radius - 3) {
        this.damagePlayer('Collided with patrol drone!');
      }
      for (const wk of this.workers) {
        if ((wk.stunTimer || 0) <= 0 && Math.hypot(wk.x - d.x, wk.y - d.y) < d.radius + (wk.radius || 13)) {
          wk.stunTimer = 1.8;
          this.particles.burst(wk.x, wk.y, '#ef4444', 8, 60);
          this.particles.floatingText(wk.x, wk.y - 16, 'STUNNED!', '#ef4444');
          this.ui.setStatus(`${wk.name} hit by patrol drone — recovering.`);
        }
      }
    }
  }

  handleAction() {
    const p = this.player;

    // 1. Check nearby diverter switch first when not carrying
    if (!p.carrying) {
      for (const sw of this.switches) {
        if (Math.hypot(p.x - sw.x, p.y - sw.y) < 56) {
          sw.state = sw.state === 0 ? 1 : 0;
          const belt = this.conveyors.find((b) => b.id === sw.beltId);
          if (belt) {
            const dir = sw.state === 0 ? sw.dirA : sw.dirB;
            belt.dirX = dir.x;
            belt.dirY = dir.y;
          }
          this.audio.playSwitch();
          this.particles.burst(sw.x, sw.y, '#fbbf24', 8, 70);
          this.ui.setStatus('Conveyor diverter flipped.');
          return;
        }
      }
    }

    // 1b. Check nearby interactive machine when not carrying
    if (!p.carrying) {
      for (const m of this.machines) {
        const cx = m.x + m.w / 2;
        const cy = m.y + m.h / 2;
        if (Math.hypot(p.x - cx, p.y - cy) < Math.max(m.w, m.h) * 0.65 + 24) {
          const wasHot = m.status === 'OVERHEAT';
          m.heat = 0;
          m.status = 'RUNNING';
          m.efficiency = 100;
          m.prodTimer = Math.min(m.prodInterval - 1, m.prodTimer + 4);
          const bonus = wasHot ? 50 : 20;
          this.score += bonus;
          this.saveHighScore();
          this.audio.playSwitch();
          this.particles.burst(cx, cy, '#10b981', 12, 85);
          this.particles.floatingText(cx, m.y - 6, wasHot ? 'SERVICED +50' : 'BOOST +20', '#10b981');
          this.ui.setStatus(`${m.label} serviced — operating at 100% efficiency.`);
          return;
        }
      }
    }

    // 2. Drop carried crate
    if (p.carrying) {
      const crate = this.crates.find((c) => c.id === p.carrying);
      if (crate) {
        crate.carried = false;
        crate.x = Math.max(54, Math.min(906, p.x + p.dirX * FactoryShift.Config.DROP_OFFSET));
        crate.y = Math.max(54, Math.min(522, p.y + p.dirY * FactoryShift.Config.DROP_OFFSET));
        this.audio.playDrop();
      }
      p.carrying = null;
      return;
    }

    // 3. Grab nearest crate
    let nearest = null;
    let bestDist = FactoryShift.Config.GRAB_RANGE;
    for (const c of this.crates) {
      if (c.carried) continue;
      const dist = Math.hypot(c.x - p.x, c.y - p.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = c;
      }
    }
    if (nearest) {
      nearest.carried = true;
      p.carrying = nearest.id;
      this.audio.playGrab();
    }
  }

  damagePlayer(reason) {
    if (this.player.invuln > 0) return;
    this.lives -= 1;
    this.player.invuln = FactoryShift.Config.INVULN_TIME;
    this.audio.playDamage();
    this.particles.burst(this.player.x, this.player.y, '#ef4444', 14, 110);
    this.ui.setStatus(reason);

    if (this.lives <= 0) {
      this.triggerGameOver(reason);
    }
  }

  completeLevel() {
    const timeBonus = Math.round(this.timeLeft * 10);
    const machineAvg = this.machines.length > 0
      ? this.machines.reduce((sum, m) => sum + (m.efficiency || 100), 0) / this.machines.length
      : 100;
    const effBonus = Math.round(machineAvg * 3);
    const prodBonus = this.delivered * 25;
    const totalBonus = timeBonus + effBonus + prodBonus;
    this.score += totalBonus;
    this.saveHighScore();
    this.audio.playWin();
    this.syncHUD();

    if (this.levelIndex === 0) {
      this.unlockLevel2();
    }

    if (this.levelIndex + 1 >= FactoryShift.Levels.length) {
      this.ui.showVictory(this.score, this.highScore);
      this.setState(FactoryShift.Config.STATES.VICTORY);
    } else {
      this.ui.showLevelComplete(this.level.name, this.delivered, totalBonus, this.score);
      this.setState(FactoryShift.Config.STATES.LEVEL_COMPLETE);
    }
  }

  triggerGameOver(reason) {
    this.saveHighScore();
    this.audio.playError();
    this.ui.showGameOver(reason, this.score, this.highScore);
    this.setState(FactoryShift.Config.STATES.GAME_OVER);
  }

  circleRectOverlap(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  syncHUD() {
    let quotaText = `${this.delivered} / ${this.level.quota}`;
    let quotaPct = this.level.quota > 0 ? Math.min(100, (this.delivered / this.level.quota) * 100) : 0;
    let targetALabel = 'TARGET';
    let targetB = null;

    if (this.level.targets && this.level.targets.length >= 2) {
      const tA = this.level.targets[0];
      const tB = this.level.targets[1];
      const doneA = Math.min(tA.quota, this.targetProgress[tA.type] || 0);
      const doneB = Math.min(tB.quota, this.targetProgress[tB.type] || 0);
      targetALabel = tA.label;
      quotaText = `${doneA} / ${tA.quota}`;
      quotaPct = (doneA / tA.quota) * 100;
      targetB = {
        label: tB.label,
        text: `${doneB} / ${tB.quota}`,
        pct: (doneB / tB.quota) * 100,
      };
    }

    const timePct = this.level.timeLimit > 0 ? Math.max(0, Math.min(100, (this.timeLeft / this.level.timeLimit) * 100)) : 0;
    const workerCount = this.workers.length + 1;
    const machineAvg = this.machines.length > 0
      ? this.machines.reduce((sum, m) => sum + (m.efficiency || 100), 0) / this.machines.length
      : 100;
    const stunnedCount = this.workers.filter((wk) => (wk.stunTimer || 0) > 0).length;
    const integrityFactor = (this.lives / FactoryShift.Config.MAX_LIVES) * 40;
    const efficiencyPct = Math.round(Math.max(0, Math.min(100, machineAvg * 0.6 + integrityFactor - stunnedCount * 10)));

    this.ui.updateHUD({
      level: `${this.levelIndex + 1} / ${FactoryShift.Levels.length}`,
      targetALabel,
      quota: quotaText,
      quotaPct,
      targetB,
      score: String(this.score).padStart(4, '0'),
      time: this.formatTime(this.timeLeft),
      timePct,
      workers: String(workerCount),
      efficiency: `${efficiencyPct}%`,
      efficiencyPct,
      lives: '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, 3 - this.lives)),
    });
  }

  formatTime(sec) {
    const s = Math.ceil(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  render() {
    this.renderer.render(
      {
        level: this.level,
        conveyors: this.conveyors,
        switches: this.switches,
        crates: this.crates,
        steamVents: this.steamVents,
        drones: this.drones,
        storageAreas: this.storageAreas,
        machines: this.machines,
        workers: this.workers,
        selectedWorkerId: this.selectedWorkerId,
        player: this.player,
        particles: this.particles,
      },
      this.elapsedTime
    );
  }
};

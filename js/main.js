(function () {
  const canvas = document.getElementById('gameCanvas');

  const overlays = {
    MENU: document.getElementById('overlay-menu'),
    LEVELS: document.getElementById('overlay-levels'),
    INSTRUCTIONS: document.getElementById('overlay-instructions'),
    PAUSED: document.getElementById('overlay-pause'),
    LEVEL_COMPLETE: document.getElementById('overlay-level-complete'),
    GAME_OVER: document.getElementById('overlay-gameover'),
    VICTORY: document.getElementById('overlay-victory'),
  };

  const ui = {
    hudLevel: document.getElementById('hud-level'),
    hudQuota: document.getElementById('hud-quota'),
    barQuota: document.getElementById('bar-quota'),
    hudScore: document.getElementById('hud-score'),
    hudTime: document.getElementById('hud-time'),
    barTime: document.getElementById('bar-time'),
    hudWorkers: document.getElementById('hud-workers'),
    hudEfficiency: document.getElementById('hud-efficiency'),
    barEfficiency: document.getElementById('bar-efficiency'),
    hudLives: document.getElementById('hud-lives'),
    statusMsg: document.getElementById('status-message'),
    menuHighScore: document.getElementById('menu-highscore'),
    btnMute: document.getElementById('btn-mute'),
    btnMenuSound: document.getElementById('btn-menu-sound'),
    menuSoundLabel: document.getElementById('menu-sound-label'),
    machineControlsEl: document.getElementById('machine-controls'),

    updateInventory(inv) {
      const r = document.getElementById('inv-raw');
      const s = document.getElementById('inv-storage');
      const f = document.getElementById('inv-finished');
      if (r) r.textContent = `${inv.raw}/${inv.maxRaw}`;
      if (s) s.textContent = String(inv.storage);
      if (f) f.textContent = String(inv.finished);
    },

    buildMachineControls(machines, gameRef) {
      if (!this.machineControlsEl) return;
      this.machineControlsEl.innerHTML = '';
      machines.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'mc-card';
        card.innerHTML = `
          <span class="mc-label">${m.label}</span>
          <button type="button" class="mc-toggle" data-mid="${m.id}">${m.powered ? 'ON' : 'OFF'}</button>
          <input type="range" class="mc-speed" data-sid="${m.id}" min="0.5" max="2.0" step="0.1" value="${m.speedMult.toFixed(1)}" aria-label="${m.label} Speed" />
          <span class="mc-speed-val" data-sv="${m.id}">${m.speedMult.toFixed(1)}x</span>
          <span class="mc-workers" data-wv="${m.id}">👷0</span>
          <span class="mc-eff" data-ev="${m.id}">${m.efficiency}%</span>
        `;
        card.querySelector('.mc-toggle').addEventListener('click', () => gameRef.toggleMachinePower(m.id));
        card.querySelector('.mc-speed').addEventListener('input', (e) => gameRef.setMachineSpeed(m.id, e.target.value));
        this.machineControlsEl.appendChild(card);
      });
    },

    updateMachineControls(machines) {
      if (!this.machineControlsEl) return;
      machines.forEach((m) => {
        const btn = this.machineControlsEl.querySelector(`[data-mid="${m.id}"]`);
        const sv = this.machineControlsEl.querySelector(`[data-sv="${m.id}"]`);
        const wv = this.machineControlsEl.querySelector(`[data-wv="${m.id}"]`);
        const ev = this.machineControlsEl.querySelector(`[data-ev="${m.id}"]`);
        if (btn) {
          btn.textContent = m.powered ? (m.status === 'OVERHEAT' ? 'HOT' : m.status === 'STARVED' ? 'RAW' : 'ON') : 'OFF';
          btn.classList.toggle('off', !m.powered || m.status === 'OVERHEAT' || m.status === 'STARVED');
        }
        const workersAssigned = m.assignedWorkers || 0;
        const effMult = m.speedMult * (1 + workersAssigned * 0.35);
        if (sv) sv.textContent = `${effMult.toFixed(1)}x`;
        if (wv) wv.textContent = `👷${workersAssigned}`;
        if (ev) ev.textContent = `${m.efficiency}%`;
      });
    },

    updateHUD(data) {
      this.hudLevel.textContent = data.level;
      const lblA = document.getElementById('hud-target-a-label');
      if (lblA && data.targetALabel) lblA.textContent = data.targetALabel;
      this.hudQuota.textContent = data.quota;
      if (this.barQuota) this.barQuota.style.width = `${data.quotaPct}%`;

      const boxB = document.getElementById('target-b-box');
      if (boxB) {
        if (data.targetB) {
          boxB.style.display = '';
          const lblB = document.getElementById('hud-target-b-label');
          const valB = document.getElementById('hud-quota-b');
          const barB = document.getElementById('bar-quota-b');
          if (lblB) lblB.textContent = data.targetB.label;
          if (valB) valB.textContent = data.targetB.text;
          if (barB) barB.style.width = `${data.targetB.pct}%`;
        } else {
          boxB.style.display = 'none';
        }
      }
      this.hudScore.textContent = data.score;
      this.hudTime.textContent = data.time;
      if (this.barTime) {
        this.barTime.style.width = `${data.timePct}%`;
        this.barTime.classList.toggle('fill-danger', data.timePct < 25);
        this.barTime.classList.toggle('fill-cyan', data.timePct >= 25);
      }
      if (this.hudWorkers) this.hudWorkers.textContent = data.workers;
      if (this.hudEfficiency) this.hudEfficiency.textContent = data.efficiency;
      if (this.barEfficiency) {
        this.barEfficiency.style.width = `${data.efficiencyPct}%`;
        this.barEfficiency.classList.toggle('fill-danger', data.efficiencyPct < 45);
        this.barEfficiency.classList.toggle('fill-amber', data.efficiencyPct >= 45 && data.efficiencyPct < 75);
        this.barEfficiency.classList.toggle('fill-green', data.efficiencyPct >= 75);
      }
      this.hudLives.textContent = data.lives;
    },

    updateHighScore(val) {
      this.menuHighScore.textContent = String(val).padStart(4, '0');
    },

    updateLevelUnlock(unlocked) {
      const btn = document.getElementById('btn-start-l2');
      const badge = document.getElementById('l2-diff-badge');
      if (btn) btn.disabled = !unlocked;
      if (badge) badge.textContent = unlocked ? 'HAZARDOUS' : '🔒 LOCKED';
    },

    setStatus(text) {
      this.statusMsg.textContent = text;
    },

    setMuteIcon(muted) {
      this.btnMute.textContent = muted ? '🔇' : '🔊';
      if (this.menuSoundLabel) {
        this.menuSoundLabel.textContent = muted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON';
      }
      if (this.btnMenuSound) {
        this.btnMenuSound.classList.toggle('muted', muted);
      }
    },

    showOverlay(state) {
      Object.values(overlays).forEach((el) => el.classList.remove('active'));
      if (overlays[state]) {
        overlays[state].classList.add('active');
      }
    },

    showLevelComplete(title, delivered, bonus, total) {
      document.getElementById('lc-title').textContent = title + ' CLEAR';
      document.getElementById('lc-delivered').textContent = delivered;
      document.getElementById('lc-bonus').textContent = `+${bonus}`;
      document.getElementById('lc-score').textContent = total;
    },

    showGameOver(reason, score, best) {
      document.getElementById('go-reason').textContent = reason;
      document.getElementById('go-score').textContent = score;
      document.getElementById('go-best').textContent = best;
    },

    showVictory(score, best) {
      document.getElementById('vic-score').textContent = score;
      document.getElementById('vic-best').textContent = best;
    },
  };

  const game = new FactoryShift.Game(canvas, ui);

  // Menu buttons
  document.getElementById('btn-play').addEventListener('click', () => game.startLevel(0));
  document.getElementById('btn-open-levels').addEventListener('click', () =>
    ui.showOverlay('LEVELS')
  );
  document.getElementById('btn-open-instructions').addEventListener('click', () =>
    ui.showOverlay('INSTRUCTIONS')
  );
  document.getElementById('btn-levels-back').addEventListener('click', () =>
    ui.showOverlay('MENU')
  );
  document.getElementById('btn-instructions-back').addEventListener('click', () =>
    ui.showOverlay('MENU')
  );
  document.getElementById('btn-menu-sound').addEventListener('click', () => game.toggleMute());

  // Level selection buttons
  document.getElementById('btn-start-l1').addEventListener('click', () => game.startLevel(0));
  document.getElementById('btn-start-l2').addEventListener('click', () => game.startLevel(1));

  // HUD buttons
  document.getElementById('btn-mute').addEventListener('click', () => game.toggleMute());
  document.getElementById('btn-pause').addEventListener('click', () => game.togglePause());
  document.getElementById('btn-restart').addEventListener('click', () => game.restartLevel());

  // Pause buttons
  document.getElementById('btn-resume').addEventListener('click', () => game.togglePause());
  document.getElementById('btn-pause-restart').addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-pause-menu').addEventListener('click', () =>
    game.setState(FactoryShift.Config.STATES.MENU)
  );

  // Level complete buttons
  document.getElementById('btn-next-level').addEventListener('click', () => game.nextLevel());
  document.getElementById('btn-lc-menu').addEventListener('click', () =>
    game.setState(FactoryShift.Config.STATES.MENU)
  );

  // Game over buttons
  document.getElementById('btn-retry').addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-go-menu').addEventListener('click', () =>
    game.setState(FactoryShift.Config.STATES.MENU)
  );

  // Victory buttons
  document.getElementById('btn-play-again').addEventListener('click', () => game.startLevel(0));
  document.getElementById('btn-vic-menu').addEventListener('click', () =>
    game.setState(FactoryShift.Config.STATES.MENU)
  );

  // Inventory restock button
  const btnRestock = document.getElementById('btn-restock');
  if (btnRestock) {
    btnRestock.addEventListener('click', () => game.restockRaw(10));
  }

  // Subtle click SFX for all UI buttons
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest('button')) {
      game.audio.playClick();
    }
  });

  game.start();
})();

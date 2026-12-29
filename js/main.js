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

    updateHUD(data) {
      this.hudLevel.textContent = data.level;
      this.hudQuota.textContent = data.quota;
      if (this.barQuota) this.barQuota.style.width = `${data.quotaPct}%`;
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

  game.start();
})();

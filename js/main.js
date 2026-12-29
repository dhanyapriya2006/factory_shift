(function () {
  const canvas = document.getElementById('gameCanvas');

  const overlays = {
    MENU: document.getElementById('overlay-menu'),
    PAUSED: document.getElementById('overlay-pause'),
    LEVEL_COMPLETE: document.getElementById('overlay-level-complete'),
    GAME_OVER: document.getElementById('overlay-gameover'),
    VICTORY: document.getElementById('overlay-victory'),
  };

  const ui = {
    hudLevel: document.getElementById('hud-level'),
    hudQuota: document.getElementById('hud-quota'),
    hudScore: document.getElementById('hud-score'),
    hudTime: document.getElementById('hud-time'),
    hudLives: document.getElementById('hud-lives'),
    statusMsg: document.getElementById('status-message'),
    menuHighScore: document.getElementById('menu-highscore'),
    btnMute: document.getElementById('btn-mute'),

    updateHUD(data) {
      this.hudLevel.textContent = data.level;
      this.hudQuota.textContent = data.quota;
      this.hudScore.textContent = data.score;
      this.hudTime.textContent = data.time;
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

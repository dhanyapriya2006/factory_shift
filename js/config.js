window.FactoryShift = window.FactoryShift || {};

FactoryShift.Config = {
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 576,
  TILE_SIZE: 48,
  COLS: 20,
  ROWS: 12,
  PLAYER_SPEED: 235,
  PLAYER_CARRY_SPEED: 190,
  PLAYER_RADIUS: 18,
  CRATE_SIZE: 34,
  GRAB_RANGE: 58,
  DROP_OFFSET: 34,
  MAX_LIVES: 3,
  INVULN_TIME: 1.5,
  HIGH_SCORE_KEY: 'g0298_factory_shift_highscore',
  LEVEL2_UNLOCK_KEY: 'g0298_factory_shift_l2_unlocked',

  STATES: {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
  },

  CRATE_TYPES: {
    AMBER: {
      id: 'AMBER',
      label: 'A',
      color: '#f59e0b',
      dark: '#b45309',
      glow: 'rgba(245, 158, 11, 0.35)',
    },
    CYAN: {
      id: 'CYAN',
      label: 'B',
      color: '#22d3ee',
      dark: '#0e7490',
      glow: 'rgba(34, 211, 238, 0.35)',
    },
    CRIMSON: {
      id: 'CRIMSON',
      label: 'C',
      color: '#ef4444',
      dark: '#b91c1c',
      glow: 'rgba(239, 68, 68, 0.35)',
    },
  },
};

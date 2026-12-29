window.FactoryShift = window.FactoryShift || {};

FactoryShift.Entities = {
  createPlayer(x, y) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      dirX: 1,
      dirY: 0,
      radius: FactoryShift.Config.PLAYER_RADIUS,
      carrying: null,
      invuln: 0,
      bobPhase: 0,
    };
  },

  createCrate(id, typeKey, x, y, life = 26) {
    return {
      id,
      type: typeKey,
      x,
      y,
      size: FactoryShift.Config.CRATE_SIZE,
      carried: false,
      onBelt: false,
      age: 0,
      maxAge: life,
      pulse: Math.random() * Math.PI * 2,
    };
  },

  createSteamVent(def) {
    return {
      x: def.x,
      y: def.y,
      radius: def.radius || 28,
      interval: def.interval || 4.0,
      activeDuration: def.activeDuration || 1.4,
      timer: def.offset || 0,
      active: false,
      warning: false,
    };
  },

  createDrone(def) {
    return {
      x: def.path[0].x,
      y: def.path[0].y,
      path: def.path,
      speed: def.speed || 105,
      targetIndex: 1,
      radius: 17,
      angle: 0,
    };
  },

  createSwitch(def) {
    return {
      id: def.id,
      x: def.x,
      y: def.y,
      beltId: def.beltId,
      state: 0,
      dirA: def.dirA,
      dirB: def.dirB,
      cooldown: 0,
    };
  },
};

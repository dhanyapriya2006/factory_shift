window.FactoryShift = window.FactoryShift || {};

FactoryShift.Renderer = class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(state, time) {
    const ctx = this.ctx;
    const { width, height } = this.canvas;
    const level = state.level;

    // 1. Industrial floor base & detailed background
    ctx.fillStyle = '#141921';
    ctx.fillRect(0, 0, width, height);

    this.drawFloorGrid(ctx, width, height);
    this.drawIndustrialBackground(ctx, width, height, level);

    if (!level) return;

    // 1b. Storage areas (painted floor zones + racks)
    (state.storageAreas || []).forEach((s) => this.drawStorageArea(ctx, s));

    // 2. Shipping bays
    level.bays.forEach((bay) => this.drawBay(ctx, bay, time));

    // 3. Conveyors
    state.conveyors.forEach((belt) => this.drawConveyor(ctx, belt, time));

    // 4. Spawner chutes
    level.spawners.forEach((sp) => this.drawSpawner(ctx, sp));

    // 5. Steam vents
    state.steamVents.forEach((vent) => this.drawSteamVent(ctx, vent, time));

    // 6. Diverter switches
    state.switches.forEach((sw) => this.drawSwitch(ctx, sw, state.player));

    // 7. Walls & pillars
    level.walls.forEach((w) => this.drawWall(ctx, w));

    // 7a. Factory barriers & static storage boxes
    (level.barriers || []).forEach((b) => this.drawBarrier(ctx, b));

    // 7b. Industrial machines
    (state.machines || []).forEach((m) => this.drawMachine(ctx, m, time, state.player));

    // 7c. Ambient & selectable NPC factory workers
    (state.workers || []).forEach((wk) =>
      this.drawWorker(ctx, wk, time, wk.id === state.selectedWorkerId)
    );

    // 8. Ground crates
    state.crates.forEach((crate) => {
      if (!crate.carried) {
        this.drawCrate(ctx, crate, time);
      }
    });

    // 9. Patrol drones
    state.drones.forEach((drone) => this.drawDrone(ctx, drone, time));

    // 10. Player bot
    if (state.player) {
      this.drawPlayer(ctx, state.player, state.crates, time);
    }

    // 11. Particles & floating texts
    this.drawParticles(ctx, state.particles);
  }

  drawFloorGrid(ctx, width, height) {
    const tile = FactoryShift.Config.TILE_SIZE;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += tile) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += tile) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }

  drawIndustrialBackground(ctx, width, height, level) {
    // Subtle overhead steel beam shadows
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let x = 144; x < width; x += 240) {
      ctx.fillRect(x, 36, 18, height - 72);
    }

    // Subtle concrete wear patches
    ctx.fillStyle = 'rgba(30, 41, 59, 0.25)';
    ctx.beginPath();
    ctx.arc(310, 288, 62, 0, Math.PI * 2);
    ctx.arc(620, 230, 48, 0, Math.PI * 2);
    ctx.fill();

    // Yellow safety walkway markings
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(48, 48, width - 96, height - 96);
    ctx.setLineDash([]);

    // Floor zone stencils
    ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ZONE A // ASSEMBLY', 58, 68);
    ctx.textAlign = 'right';
    ctx.fillText('ZONE B // SHIPPING', width - 58, 68);

    // Subtle shift watermark on floor center
    if (level) {
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.055)';
      ctx.font = 'bold 44px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('G0298 // S' + level.id, width / 2, height / 2 + 12);
      ctx.restore();
    }
  }

  drawStorageArea(ctx, s) {
    // Painted floor zone
    ctx.fillStyle = 'rgba(51, 65, 85, 0.22)';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(s.x, s.y, s.w, s.h);
    ctx.setLineDash([]);

    // Label
    ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.font = 'bold 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, s.x + s.w / 2, s.y + s.h - 6);

    // Solid pallet rack inside storage area
    ctx.fillStyle = '#293548';
    ctx.fillRect(s.rackX, s.rackY, s.rackW, s.rackH);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(s.rackX, s.rackY, s.rackW, s.rackH);

    // Stacked wooden pallets/boxes on rack
    const boxColors = ['#b45309', '#92400e', '#475569'];
    if (s.rackH > s.rackW) {
      const count = 3;
      const step = (s.rackH - 12) / count;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = boxColors[i % boxColors.length];
        ctx.fillRect(s.rackX + 6, s.rackY + 6 + i * step, s.rackW - 12, step - 6);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(s.rackX + 6, s.rackY + 6 + i * step, s.rackW - 12, step - 6);
      }
    } else {
      const count = 3;
      const step = (s.rackW - 12) / count;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = boxColors[i % boxColors.length];
        ctx.fillRect(s.rackX + 6 + i * step, s.rackY + 6, step - 6, s.rackH - 12);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(s.rackX + 6 + i * step, s.rackY + 6, step - 6, s.rackH - 12);
      }
    }
  }

  drawMachine(ctx, m, time, player) {
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2 + 2;
    const near = player && !player.carrying && Math.hypot(player.x - cx, player.y - (m.y + m.h / 2)) < Math.max(m.w, m.h) * 0.65 + 24;
    const isHot = m.status === 'OVERHEAT';

    // Interactive highlight when player is near
    if (near) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(m.x - 4, m.y - 4, m.w + 8, m.h + 8);
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(m.x + 3, m.y + 5, m.w, m.h);

    // Steel chassis
    ctx.fillStyle = isHot ? '#3b1d1d' : '#243040';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.strokeStyle = isHot ? '#ef4444' : '#4b5e76';
    ctx.lineWidth = 2;
    ctx.strokeRect(m.x, m.y, m.w, m.h);

    // Top yellow caution bar
    ctx.fillStyle = isHot ? '#ef4444' : '#f59e0b';
    ctx.fillRect(m.x + 2, m.y + 2, m.w - 4, 5);

    if (m.type === 'press') {
      const piston = Math.sin(time * 5) * 4;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(m.x + 12, m.y + 12, m.w - 24, m.h - 22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 16, cy - 8 + piston, 32, 12);
    } else if (m.type === 'generator') {
      // Spinning cooling fan
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(time * 6);
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-2, -11, 4, 8);
      }
      ctx.restore();
    } else {
      // CNC / Robot station panel
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(m.x + 10, m.y + 14, m.w - 20, m.h - 26);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(m.x + 14, m.y + 18, m.w - 28, m.h - 34);
    }

    // Status LED
    const ledOn = Math.sin(time * (isHot ? 14 : 4) + m.x) > -0.2;
    ctx.fillStyle = isHot ? (ledOn ? '#ef4444' : '#7f1d1d') : (ledOn ? '#10b981' : '#065f46');
    ctx.beginPath();
    ctx.arc(m.x + m.w - 10, m.y + 12, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Label & live efficiency
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 8px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(near ? '[E] SERVICE' : `${m.label} ${m.efficiency || 100}%`, cx, m.y + m.h - 5);

    // Malfunction warning indicator (OVERHEAT or STARVED)
    if (m.status === 'OVERHEAT' || m.status === 'STARVED') {
      const pulse = 0.65 + Math.sin(time * 12) * 0.35;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = m.status === 'OVERHEAT' ? '#ef4444' : '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx, m.y - 16);
      ctx.lineTo(cx - 9, m.y - 2);
      ctx.lineTo(cx + 9, m.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.fillText('!', cx, m.y - 5);
      ctx.restore();
    }

    // Heat / efficiency bar
    const heatPct = Math.max(0, Math.min(1, (m.heat || 0) / 100));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(m.x + 6, m.y + m.h + 2, m.w - 12, 4);
    ctx.fillStyle = isHot ? '#ef4444' : heatPct > 0.65 ? '#f59e0b' : '#10b981';
    ctx.fillRect(m.x + 6, m.y + m.h + 2, (m.w - 12) * heatPct, 4);
  }

  drawWorker(ctx, wk, time, selected = false) {
    const bob = Math.sin(wk.bobPhase || time * 7 + wk.x * 0.1) * 1.4;
    ctx.save();
    ctx.translate(wk.x, wk.y + bob);

    // Selection ring
    if (selected) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17 + Math.sin(time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(1, 7, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hi-vis vest torso
    ctx.fillStyle = wk.vest;
    ctx.beginPath();
    ctx.roundRect(-8, -6, 16, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hard hat
    ctx.fillStyle = wk.hat;
    ctx.beginPath();
    ctx.arc(0, -6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Name tag when selected
    if (selected) {
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 8px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(wk.name, 0, -19);
    }

    ctx.restore();
  }

  drawBarrier(ctx, b) {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(b.x + 2, b.y + 4, b.w, b.h);

    if (b.kind === 'box') {
      // Wooden static storage box
      ctx.fillStyle = '#92400e';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.beginPath();
      ctx.moveTo(b.x + 3, b.y + 3);
      ctx.lineTo(b.x + b.w - 3, b.y + b.h - 3);
      ctx.stroke();
    } else {
      // Yellow/black industrial safety barrier
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      ctx.fillStyle = '#111827';
      const step = 14;
      for (let i = -b.h; i < b.w + b.h; i += step) {
        ctx.beginPath();
        ctx.moveTo(b.x + i, b.y);
        ctx.lineTo(b.x + i + 6, b.y);
        ctx.lineTo(b.x + i - 2, b.y + b.h);
        ctx.lineTo(b.x + i - 8, b.y + b.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }
  }

  drawWall(ctx, w) {
    ctx.fillStyle = '#252f3d';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = '#3b4a5e';
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);

    // Subtle steel rivets on pillars
    if (w.w < 200 && w.h < 200) {
      ctx.fillStyle = '#475569';
      const pad = 8;
      ctx.fillRect(w.x + pad, w.y + pad, 4, 4);
      ctx.fillRect(w.x + w.w - pad - 4, w.y + pad, 4, 4);
      ctx.fillRect(w.x + pad, w.y + w.h - pad - 4, 4, 4);
      ctx.fillRect(w.x + w.w - pad - 4, w.y + w.h - pad - 4, 4, 4);
    }
  }

  drawConveyor(ctx, belt, time) {
    // Frame
    ctx.fillStyle = '#1e2530';
    ctx.fillRect(belt.x, belt.y, belt.w, belt.h);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(belt.x, belt.y, belt.w, belt.h);

    // Inner belt track
    ctx.fillStyle = '#2a3342';
    ctx.fillRect(belt.x + 4, belt.y + 6, belt.w - 8, belt.h - 12);

    // Animated chevrons
    ctx.save();
    ctx.beginPath();
    ctx.rect(belt.x + 4, belt.y + 6, belt.w - 8, belt.h - 12);
    ctx.clip();

    const spacing = 28;
    const offset = ((time * belt.speed) % spacing) * (belt.dirX >= 0 ? 1 : -1);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 3;
    const cy = belt.y + belt.h / 2;
    const arrowDir = belt.dirX >= 0 ? 1 : -1;

    for (let x = belt.x - spacing; x < belt.x + belt.w + spacing; x += spacing) {
      const cx = x + offset;
      ctx.beginPath();
      ctx.moveTo(cx - 7 * arrowDir, cy - 11);
      ctx.lineTo(cx + 5 * arrowDir, cy);
      ctx.lineTo(cx - 7 * arrowDir, cy + 11);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSpawner(ctx, sp) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sp.x - 24, sp.y - 24, 48, 48);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(sp.x - 24, sp.y - 24, 48, 48);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBay(ctx, bay, time) {
    const info = FactoryShift.Config.CRATE_TYPES[bay.type];
    const pulse = 0.08 + Math.sin(time * 3.5) * 0.04;

    // Floor glow
    ctx.fillStyle = info.glow;
    ctx.globalAlpha = pulse * 3;
    ctx.fillRect(bay.x - 4, bay.y - 4, bay.w + 8, bay.h + 8);
    ctx.globalAlpha = 1;

    // Bay pad
    ctx.fillStyle = '#18202c';
    ctx.fillRect(bay.x, bay.y, bay.w, bay.h);

    // Striped border
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(bay.x + 2, bay.y + 2, bay.w - 4, bay.h - 4);
    ctx.setLineDash([]);

    // Label badge
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(bay.x + bay.w / 2, bay.y + bay.h / 2 - 10, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.label, bay.x + bay.w / 2, bay.y + bay.h / 2 - 9);

    ctx.fillStyle = info.color;
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.fillText('BAY ' + info.label, bay.x + bay.w / 2, bay.y + bay.h / 2 + 22);
  }

  drawSwitch(ctx, sw, player) {
    const dist = player ? Math.hypot(player.x - sw.x, player.y - sw.y) : 999;
    const near = dist < 56;

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = near ? '#fbbf24' : '#64748b';
    ctx.lineWidth = near ? 3 : 2;
    ctx.stroke();

    // Lever indicator
    const dir = sw.state === 0 ? sw.dirA : sw.dirB;
    ctx.strokeStyle = sw.state === 0 ? '#22d3ee' : '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.lineTo(sw.x + dir.x * 12, sw.y + dir.y * 12);
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SW', sw.x, sw.y + 28);
  }

  drawSteamVent(ctx, vent, time) {
    ctx.fillStyle = '#1c232d';
    ctx.beginPath();
    ctx.arc(vent.x, vent.y, vent.radius, 0, Math.PI * 2);
    ctx.fill();

    // Grate lines
    ctx.strokeStyle = vent.active
      ? '#f8fafc'
      : vent.warning
        ? `rgba(239, 68, 68, ${0.5 + Math.sin(time * 24) * 0.4})`
        : '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(vent.x, vent.y, vent.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    for (let i = -12; i <= 12; i += 8) {
      ctx.moveTo(vent.x - 14, vent.y + i);
      ctx.lineTo(vent.x + 14, vent.y + i);
    }
    ctx.stroke();

    if (vent.active) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.beginPath();
      ctx.arc(vent.x, vent.y, vent.radius + 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawDrone(ctx, drone, time) {
    ctx.save();
    ctx.translate(drone.x, drone.y);

    // Animated hazard proximity warning ring
    const ringAlpha = 0.18 + Math.sin(time * 8) * 0.1;
    ctx.strokeStyle = `rgba(239, 68, 68, ${ringAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius + 9 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(drone.angle);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(2, 4, drone.radius, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hazard beacon
    const blink = Math.sin(time * 10) > 0;
    ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(6, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawCrate(ctx, crate, time) {
    const info = FactoryShift.Config.CRATE_TYPES[crate.type];
    const half = crate.size / 2;
    const lifeRatio = crate.age / crate.maxAge;
    const blink = lifeRatio > 0.72 && Math.sin(time * 18) > 0;

    ctx.save();
    ctx.translate(crate.x, crate.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(-half + 3, -half + 5, crate.size, crate.size);

    // Box
    ctx.fillStyle = blink ? '#ffffff' : info.color;
    ctx.fillRect(-half, -half, crate.size, crate.size);

    // Border & tape
    ctx.strokeStyle = info.dark;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-half, -half, crate.size, crate.size);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(-half, -4, crate.size, 8);

    // Label
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.label, 0, 1);

    // Expiry bar
    if (!crate.carried && lifeRatio > 0.4) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(-half, half + 4, crate.size, 4);
      ctx.fillStyle = lifeRatio > 0.75 ? '#ef4444' : '#fbbf24';
      ctx.fillRect(-half, half + 4, crate.size * (1 - lifeRatio), 4);
    }

    ctx.restore();
  }

  drawPlayer(ctx, player, crates, time) {
    if (player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const angle = Math.atan2(player.dirY, player.dirX);
    const bob = Math.sin(player.bobPhase) * 1.5;

    ctx.save();
    ctx.translate(player.x, player.y + bob);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.arc(2, 5, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(angle);

    // Forklift prongs
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(10, -10, 14, 4);
    ctx.fillRect(10, 6, 14, 4);

    // Chassis
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-16, -14, 30, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Cab window
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(2, -9, 9, 18);

    // Roof stripe
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10, -10, 8, 20);

    ctx.restore();
    ctx.globalAlpha = 1;

    // Draw carried crate above player
    if (player.carrying) {
      const crate = crates.find((c) => c.id === player.carrying);
      if (crate) {
        const cx = player.x + player.dirX * 16;
        const cy = player.y + player.dirY * 16 - 4;
        crate.x = cx;
        crate.y = cy;
        this.drawCrate(ctx, crate, time);
      }
    }
  }

  drawParticles(ctx, particles) {
    particles.items.forEach((p) => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    particles.texts.forEach((t) => {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    });
    ctx.globalAlpha = 1;
  }
};

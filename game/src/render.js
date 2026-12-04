// Everything the eye sees: the belt, the ship, the HUD, the log panel,
// the minimap, and the title / end screens. Canvas 2D only, no images.
import { VIEW, WORLD, MISSION, PALETTE, SCAN } from './config.js';
import { shipSpeed } from './ship.js';
import { recentLog } from './log.js';
import { distanceToBase } from './world.js';
import { currentObjective } from './scan.js';

const TAU = Math.PI * 2;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Camera follows the ship, clamped so the view never leaves the belt. */
export function updateCamera(game) {
  const tx = clamp(game.ship.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
  const ty = clamp(game.ship.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
  game.camera.x += (tx - game.camera.x) * 0.12;
  game.camera.y += (ty - game.camera.y) * 0.12;
}

function drawBackground(ctx, game, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = game.camera;
  for (const neb of game.world.nebulas) {
    const x = neb.x - cam.x;
    const y = neb.y - cam.y;
    if (x < -neb.r || x > VIEW.width + neb.r || y < -neb.r || y > VIEW.height + neb.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, neb.r);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, neb.r, 0, TAU);
    ctx.fill();
  }
  for (const star of game.world.stars) {
    const par = [1, 0.7, 0.45][star.layer];
    const x = (((star.x - cam.x * par) % WORLD.width) + WORLD.width) % WORLD.width;
    const y = (((star.y - cam.y * par) % WORLD.height) + WORLD.height) % WORLD.height;
    if (x > VIEW.width || y > VIEW.height) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(t * 1.7 + star.tw);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.layer === 2 ? '#cfe6ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBase(ctx, game) {
  const cam = game.camera;
  const x = game.world.base.x - cam.x;
  const y = game.world.base.y - cam.y;
  if (x < -120 || x > VIEW.width + 120 || y < -120 || y > VIEW.height + 120) return;
  ctx.save();
  ctx.translate(x, y);
  // Home base: a ring station with a docking beacon.
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(-14, -10, 28, 20);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(-4, -4, 8, 8);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.fillRect(Math.cos(a) * 52 - 3, Math.sin(a) * 52 - 3, 6, 6);
  }
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOME BASE', 0, -70);
  ctx.restore();
}

function drawSite(ctx, game, site, t) {
  const cam = game.camera;
  const x = site.x - cam.x;
  const y = site.y - cam.y;
  if (x < -220 || x > VIEW.width + 220 || y < -220 || y > VIEW.height + 220) return;
  ctx.save();
  ctx.translate(x, y);

  if (!site.charted && !site.found) {
    // Uncharted signal: a pulsing question mark in the dark.
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + site.index);
    ctx.globalAlpha = 0.45 + 0.4 * pulse;
    ctx.strokeStyle = PALETTE.hudDim;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 0);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('UNCHARTED SIGNAL', 0, -site.radius - 14);
    ctx.restore();
    return;
  }

  const glow = ctx.createRadialGradient(0, 0, site.radius * 0.4, 0, 0, site.radius * 2.1);
  glow.addColorStop(0, site.color + '33');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 2.1, 0, TAU);
  ctx.fill();

  if (site.kind === 'ice planet') {
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(90,160,210,0.55)';
    ctx.beginPath();
    ctx.ellipse(-8, -12, site.radius * 0.7, 12, 0.3, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(10, 16, site.radius * 0.55, 9, -0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -site.radius + 10, 16, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius + 14, 8, -0.35, 0, TAU);
    ctx.stroke();
  } else if (site.kind === 'fuel depot' || site.kind === 'derelict station') {
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.62, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#1c2438';
    ctx.fillRect(-site.radius * 0.5, -10, site.radius, 20);
    ctx.fillStyle = site.color;
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(i * 16 - 3, -3, 6, 6);
    if (site.kind === 'derelict station') {
      ctx.strokeStyle = 'rgba(201,167,255,0.8)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i += 1) {
        const a = -0.9 + i * 0.45;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * site.radius * 0.6, Math.sin(a) * site.radius * 0.6);
        ctx.lineTo(Math.cos(a) * (site.radius + 16), Math.sin(a) * (site.radius + 16));
        ctx.stroke();
      }
    }
  } else if (site.kind === 'volcanic moon') {
    ctx.fillStyle = '#5a2a1a';
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff7a4d';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + site.seed * 0.01;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * site.radius * 0.45, Math.sin(a) * site.radius * 0.45, 7, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,190,90,0.9)';
    ctx.beginPath();
    ctx.arc(-10, 6, 4, 0, TAU);
    ctx.fill();
  } else if (site.kind === 'comet') {
    const tail = ctx.createLinearGradient(-site.radius * 3, 0, 0, 0);
    tail.addColorStop(0, 'rgba(215,246,255,0)');
    tail.addColorStop(1, 'rgba(215,246,255,0.75)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-site.radius * 3, 0);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#9fd8ef';
    ctx.beginPath();
    ctx.arc(-4, -4, 9, 0, TAU);
    ctx.fill();
  } else {
    // Alien artifact: a black monolith edged in green light.
    ctx.fillStyle = '#050705';
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -site.radius);
    ctx.lineTo(site.radius * 0.62, 0);
    ctx.lineTo(0, site.radius);
    ctx.lineTo(-site.radius * 0.62, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.arc(0, 0, 6 + 2 * Math.sin(t * 3), 0, TAU);
    ctx.fill();
  }

  if (site.found) {
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius + 12, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = PALETTE.green;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', 0, -site.radius - 16);
  } else if (!(game.scanSite === site && game.scanProgress > 0.02)) {
    ctx.fillStyle = PALETTE.hudInk;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(site.name.toUpperCase(), 0, -site.radius - 14);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${site.kind} · ${site.data} data`, 0, site.radius + 22);
  }
  ctx.restore();
}

function drawShip(ctx, game, t) {
  const cam = game.camera;
  const ship = game.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 26 + Math.sin(t * 42) * 8;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    flame.addColorStop(0, 'rgba(255,210,120,0.95)');
    flame.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Surveyor silhouette: dart hull, survey dish, amber running lights.
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fa8d8';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(2, -11, 4, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(-10, -7, 2, 0, TAU);
  ctx.arc(-10, 7, 2, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Scan ring while a reading is in progress.
  if (game.scanSite && game.scanProgress > 0.02) {
    const site = game.scanSite;
    const sx = site.x - cam.x;
    const sy = site.y - cam.y;
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius + 18, -Math.PI / 2, -Math.PI / 2 + TAU * game.scanProgress);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(111,227,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius + 18, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${site.name.toUpperCase()} ${Math.round(game.scanProgress * 100)}%`, sx, sy - site.radius - 56);
  }

  // Discovery burst: an expanding ring where a find landed.
  if (game.burst && game.burst.t < 1) {
    const bx = game.burst.x - cam.x;
    const by = game.burst.y - cam.y;
    ctx.globalAlpha = 1 - game.burst.t;
    ctx.strokeStyle = game.burst.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 30 + game.burst.t * 130, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Ping bearing line.
  if (game.pingTarget && game.pingTimer > 0) {
    const px = game.pingTarget.x - cam.x;
    const py = game.pingTarget.y - cam.y;
    ctx.strokeStyle = 'rgba(255,179,71,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawParticles(ctx, game) {
  const cam = game.camera;
  for (const p of game.particles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawObjectiveArrow(ctx, game) {
  const obj = currentObjective(game);
  if (!obj) return;
  const cam = game.camera;
  const sx = obj.x - cam.x;
  const sy = obj.y - cam.y;
  if (sx > 40 && sx < VIEW.width - 40 && sy > 90 && sy < VIEW.height - 40) return;
  const cx = clamp(sx, 50, VIEW.width - 50);
  const cy = clamp(sy, 110, VIEW.height - 50);
  const ang = Math.atan2(sy - cy, sx - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = obj.kind === 'base' ? PALETTE.amber : PALETTE.cyan;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(obj.d)}`, cx, cy + 26);
}

function drawHud(ctx, game) {
  const ship = game.ship;
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW.width, 64.5);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('FUEL', 16, 26);
  const fuelW = 180;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(16, 34, fuelW, 14);
  ctx.fillStyle = ship.fuel > 30 ? PALETTE.amber : PALETTE.red;
  ctx.fillRect(16, 34, fuelW * (ship.fuel / 100), 14);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`${Math.round(ship.fuel)}`, 204, 47);

  const mm = String(Math.floor(game.timeLeft / 60)).padStart(2, '0');
  const ss = String(Math.floor(game.timeLeft % 60)).padStart(2, '0');
  ctx.fillStyle = game.timeLeft < 60 ? PALETTE.red : PALETTE.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('TIME', 280, 26);
  ctx.fillStyle = game.timeLeft < 60 ? PALETTE.red : PALETTE.hudInk;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(`${mm}:${ss}`, 280, 50);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('DATA', 400, 26);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(`${game.data}`, 400, 50);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('CATALOG', 510, 26);
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(`${game.catalog}/${MISSION.catalogSize}`, 510, 50);

  const obj = currentObjective(game);
  if (obj) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(obj.kind === 'base' ? 'RETURN TO' : 'NEXT SITE', VIEW.width - 16, 26);
    ctx.fillStyle = obj.kind === 'base' ? PALETTE.amber : PALETTE.hudInk;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`${obj.name} · ${Math.round(obj.d)}u`, VIEW.width - 16, 50);
  }

  // Speed + drift readout, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`SPEED ${Math.round(shipSpeed(ship))} u/s   W thrust · A/D steer · S brake · E scan · Q ping · M mute`, 16, VIEW.height - 14);

  drawLogPanel(ctx, game);
  drawMinimap(ctx, game);
  drawObjectiveArrow(ctx, game);
}

function drawLogPanel(ctx, game) {
  const w = 330;
  const x = VIEW.width - w - 14;
  const entries = recentLog(game.log, 6);
  const lineH = 15;
  const headerH = 26;
  const h = headerH + 8 + entries.reduce((sum, e) => sum + wrapText(ctx, e.text, w - 76).length * lineH, 0) + 10;
  const y = 76;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('▸ DISCOVERY LOG', x + 12, y + 18);
  let cy = y + headerH + 8;
  ctx.font = '12px system-ui, sans-serif';
  for (const entry of entries) {
    const color = entry.kind === 'find' ? PALETTE.green : entry.kind === 'warn' ? PALETTE.red : entry.kind === 'win' ? PALETTE.amber : PALETTE.hudInk;
    const lines = wrapText(ctx, entry.text, w - 76);
    for (const line of lines) {
      ctx.fillStyle = PALETTE.hudDim;
      ctx.fillText(entry.at, x + 12, cy);
      ctx.fillStyle = color;
      ctx.fillText(line, x + 52, cy);
      cy += lineH;
    }
  }
}

function drawMinimap(ctx, game) {
  const w = 200;
  const h = 140;
  const x = 16;
  const y = VIEW.height - h - 36;
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BELT MAP', x + 8, y + 15);
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(232,241,255,0.4)';
  ctx.strokeRect(x + game.camera.x * sx, y + game.camera.y * sy, VIEW.width * sx, VIEW.height * sy);
  // Base.
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(x + game.world.base.x * sx - 3, y + game.world.base.y * sy - 3, 6, 6);
  for (const site of game.world.sites) {
    const px = x + site.x * sx;
    const py = y + site.y * sy;
    if (!site.charted && !site.found) {
      ctx.fillStyle = '#5a6b85';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', px, py + 3);
      continue;
    }
    ctx.fillStyle = site.found ? PALETTE.green : site.color;
    ctx.beginPath();
    ctx.arc(px, py, site.found ? 3.5 : 3, 0, TAU);
    ctx.fill();
  }
  // Ship.
  const shipX = x + game.ship.x * sx;
  const shipY = y + game.ship.y * sy;
  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.rotate(game.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('M A K E . F U N   ·   S P A C E   E X P L O R A T I O N', VIEW.width / 2, 140);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('STELLAR DRIFT', VIEW.width / 2, 215);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Cartographer of the Far Belt', VIEW.width / 2, 255);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Pilot the surveyor SV Kestrel across a procedurally charted belt.', VIEW.width / 2, 305);
  ctx.fillText('Scan 6 sites, fill the catalog, and bring the data home before the window closes.', VIEW.width / 2, 330);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('W / ↑ thrust    A D / ← → steer    S / ↓ brake    E hold to scan    Q signal ping', VIEW.width / 2, 398);
  ctx.fillText('Fuel burns when you thrust. The further a site, the richer its data.', VIEW.width / 2, 424);
  ctx.fillText('The derelict station hides a deep-scan array — find it to chart the far belt.', VIEW.width / 2, 448);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 520);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('6-minute mission · 100 fuel · 6 discoveries · return to Home Base to win', VIEW.width / 2, 560);
}

function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.86)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const won = game.result === 'win';
  ctx.fillStyle = won ? PALETTE.green : PALETTE.red;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION LOST', VIEW.width / 2, 170);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = '18px system-ui, sans-serif';
  if (won) {
    ctx.fillText('The catalog is full and the Kestrel is home. The Far Belt is mapped.', VIEW.width / 2, 212);
  } else if (game.result === 'lose-fuel') {
    ctx.fillText('Out of fuel, adrift between the stars. The survey ends here.', VIEW.width / 2, 212);
  } else {
    ctx.fillText('The survey window closed with the catalog unfinished.', VIEW.width / 2, 212);
  }
  const used = Math.round(MISSION.timeSeconds - game.timeLeft);
  const rows = [
    ['DATA COLLECTED', `${game.data}`],
    ['CATALOG', `${game.catalog} / ${MISSION.catalogSize} sites`],
    ['MISSION TIME', `${Math.floor(used / 60)}:${String(used % 60).padStart(2, '0')}`],
    ['FUEL REMAINING', `${Math.round(game.ship.fuel)}`],
    ['DISTANCE HOME', `${Math.round(distanceToBase(game.world, game.ship.x, game.ship.y))}u`],
  ];
  ctx.font = 'bold 17px system-ui, sans-serif';
  let y = 280;
  for (const [label, value] of rows) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.textAlign = 'right';
    ctx.fillText(label, VIEW.width / 2 - 20, y);
    ctx.fillStyle = PALETTE.hudInk;
    ctx.textAlign = 'left';
    ctx.fillText(value, VIEW.width / 2 + 20, y);
    y += 34;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  const foundNames = game.world.sites.filter((s) => s.found).map((s) => s.name).join('  ·  ');
  ctx.fillText(foundNames || 'No sites surveyed.', VIEW.width / 2, y + 16);
  const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW.width / 2, y + 72);
  ctx.globalAlpha = 1;
}

/** Draw one frame for the current screen. `t` is seconds of wall time. */
export function drawGame(ctx, game, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackground(ctx, game, t);
  drawBase(ctx, game);
  for (const site of game.world.sites) drawSite(ctx, game, site, t);
  drawShip(ctx, game, t);
  drawParticles(ctx, game);
  if (game.screen === 'title') {
    drawTitle(ctx, game, t);
  } else {
    drawHud(ctx, game);
    if (game.paused) {
      ctx.fillStyle = 'rgba(3, 6, 16, 0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = PALETTE.hudInk;
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — press P to resume', VIEW.width / 2, VIEW.height / 2);
    }
    if (game.screen === 'over') drawEnd(ctx, game);
  }
}

// Scanning and the long-range signal ping: the two ways a surveyor learns
// what is out there. A scan takes hold time; a find changes what happens
// next — fuel, a revealed far sector, or the end of the catalog.
import { SCAN, MISSION } from './config.js';
import { addLog } from './log.js';
import { unscannedSites, distanceToBase } from './world.js';

/** The nearest site close enough to scan, or null. */
export function scannableSite(world, ship) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.found) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    const reach = site.radius + SCAN.radiusPad;
    if (d < reach && d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

/** The current objective: the next site on the survey chain, or the base once catalogued. */
export function currentObjective(game) {
  const found = game.catalog;
  if (found >= MISSION.catalogSize) {
    const d = distanceToBase(game.world, game.ship.x, game.ship.y);
    return { kind: 'base', name: 'Home Base', x: game.world.base.x, y: game.world.base.y, d };
  }
  const next = game.world.sites.find((site) => !site.found);
  if (!next) return null;
  const d = Math.hypot(next.x - game.ship.x, next.y - game.ship.y);
  // An uncharted site is only a signal until the deep scan names it.
  const name = next.charted ? next.name : 'Uncharted Signal';
  return { kind: 'site', name, x: next.x, y: next.y, d, site: next };
}

/**
 * One scan step. While the scan key is held inside a site's reach the ring
 * fills; leaving the reach lets it decay. A full ring logs the discovery.
 */
export function stepScan(game, dt, scanning) {
  const site = scannableSite(game.world, game.ship);
  game.scanSite = site;
  if (!site) {
    game.scanProgress = Math.max(0, game.scanProgress - dt / SCAN.seconds);
    return;
  }
  if (!scanning) {
    game.scanProgress = Math.max(0, game.scanProgress - dt / SCAN.seconds);
    return;
  }
  game.scanProgress += dt / SCAN.seconds;
  if (game.scanProgress >= 1) {
    game.scanProgress = 0;
    applyDiscovery(game, site);
  }
}

/** What a discovery does: log it, pay data, and change the next move. */
export function applyDiscovery(game, site) {
  site.found = true;
  game.catalog += 1;
  game.data += site.data;
  game.ship.fuel = Math.min(100, game.ship.fuel + 8);
  addLog(game.log, game.elapsed, `FOUND ${site.name} — ${site.blurb}`, 'find');
  addLog(game.log, game.elapsed, `+${site.data} data  ·  salvaged cells +8 fuel`, 'info');
  game.burst = { x: site.x, y: site.y, t: 0, color: site.color };
  if (site.id === 'kestrel') {
    game.ship.fuel = 100;
    addLog(game.log, game.elapsed, 'KESTREL DEPOT: tanks refilled to 100 fuel', 'info');
  }
  if (site.id === 'choir') {
    for (const other of game.world.sites) other.charted = true;
    addLog(game.log, game.elapsed, 'DEEP SCAN ONLINE: far belt charted — 3 new signals', 'info');
  }
  if (site.id === 'artifact') {
    game.ship.fuel = Math.min(100, game.ship.fuel + 30);
    addLog(game.log, game.elapsed, 'ARTIFACT: +30 fuel — the monolith feeds the tanks', 'info');
  }
  if (game.catalog >= MISSION.catalogSize) {
    addLog(game.log, game.elapsed, 'CATALOG COMPLETE — return to Home Base!', 'win');
  }
}

/**
 * The signal ping: Q, or automatically every cooldown, points at the
 * nearest uncharted signal with a bearing line for a few seconds.
 */
export function stepPing(game, dt, pingPressed) {
  if (game.pingCooldown > 0) game.pingCooldown -= dt;
  if (game.pingTimer > 0) {
    game.pingTimer -= dt;
    if (game.pingTimer <= 0) game.pingTarget = null;
  }
  if (pingPressed && game.pingCooldown <= 0) {
    game.pingCooldown = SCAN.pingCooldown;
    firePing(game);
  }
}

function firePing(game) {
  const hidden = game.world.sites.filter((s) => !s.found && !s.charted);
  const target = hidden.length > 0
    ? hidden[0]
    : (unscannedSites(game.world, game.ship.x, game.ship.y)[0] || {}).site;
  if (!target) return;
  game.pingTarget = target;
  game.pingTimer = SCAN.pingShow;
  const bearing = Math.atan2(target.y - game.ship.y, target.x - game.ship.x);
  const deg = ((bearing * 180) / Math.PI + 360) % 360;
  const precise = target.charted;
  const d = Math.round(Math.hypot(target.x - game.ship.x, target.y - game.ship.y));
  addLog(
    game.log, game.elapsed,
    precise
      ? `PING: ${target.name} bearing ${deg.toFixed(0)}° · ${d} units`
      : `PING: faint signal bearing ${deg.toFixed(0)}° · far out`,
    'info',
  );
}

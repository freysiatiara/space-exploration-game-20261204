// Screenshot scenes: each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. Query: ?shot=start|play|scan|end&seed=N
import { currentObjective, stepScan, stepPing } from './scan.js';
import { stepShip } from './ship.js';

const PLAY_SECONDS = 34;
const SCAN_SECONDS = 78;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 60;

function angleTo(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Steer toward `target`: turn to face it, thrust when roughly aligned and
 * far away, brake when close and fast. Returns the pilot's input.
 */
function steer(ship, target, stopDist) {
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  const want = angleTo(ship, target);
  const diff = angleDiff(want, ship.angle);
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = { turn: 0, thrust: false, brake: false };
  if (diff > 0.12) input.turn = 1;
  else if (diff < -0.12) input.turn = -1;
  if (d > stopDist && Math.abs(diff) < 0.6) input.thrust = true;
  if (d < stopDist * 1.6 && speed > 90) input.brake = true;
  return input;
}

/** One fixed step of the real game, driven by the pilot. */
function pilotStep(game, input, dt) {
  game.elapsed += dt;
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  stepShip(game.ship, input, dt);
  stepScan(game, dt, input.scan);
  stepPing(game, dt, false);
  if (game.burst) {
    game.burst.t += dt / 0.9;
    if (game.burst.t >= 1) game.burst = null;
  }
  const cam = game.camera;
  const tx = Math.max(0, Math.min(7000 - 1280, game.ship.x - 640));
  const ty = Math.max(0, Math.min(5000 - 720, game.ship.y - 360));
  cam.x = tx;
  cam.y = ty;
}

/**
 * Stage the named scene on a fresh game and return the screen to draw.
 * 'start' shows the title over a drifting ship; 'play' flies to the
 * second site and is mid-scan; 'scan' is mid-scan on the derelict with
 * two finds already logged; 'end' plays a full winning mission.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'scan' && name !== 'end') {
    // Title: the ship holds station well off the base, so the base and the
    // ship sit clear of the centred title block.
    game.ship.x = game.world.base.x + 430;
    game.ship.y = game.world.base.y - 280;
    game.ship.angle = -0.4;
    game.camera.x = Math.max(0, Math.min(7000 - 1280, game.ship.x - 640));
    game.camera.y = Math.max(0, Math.min(5000 - 720, game.ship.y - 360));
    game.screen = 'title';
    return;
  }

  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'scan' ? SCAN_SECONDS : PLAY_SECONDS;
  const wantScanCount = name === 'end' ? 99 : name === 'scan' ? 2 : 1;
  let scannedAtStart = 0;
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    const obj = currentObjective(game);
    if (!obj) break;
    if (game.catalog >= 6 && game.screen !== 'over') {
      // Catalog full: head home; arriving ends the mission a winner.
      const input = steer(game.ship, game.world.base, 120);
      input.scan = false;
      pilotStep(game, input, SAMPLE);
      const d = Math.hypot(game.ship.x - game.world.base.x, game.ship.y - game.world.base.y);
      if (d < 150) {
        game.result = 'win';
        game.screen = 'over';
        break;
      }
      continue;
    }
    const site = obj.site;
    const reach = site.radius + 120;
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y);
    const input = steer(game.ship, site, reach * 0.55);
    input.scan = d < reach;
    if (name === 'play' && game.catalog >= 1 && game.scanProgress > 0.35) break;
    if (name === 'scan' && game.catalog >= wantScanCount && game.scanProgress > 0.45) break;
    if (game.catalog > scannedAtStart) scannedAtStart = game.catalog;
    pilotStep(game, input, SAMPLE);
    if (game.screen === 'over') break;
  }
  if (name === 'end' && game.screen !== 'over') {
    game.result = game.catalog >= 6 ? 'win' : 'lose-time';
    game.screen = 'over';
  } else if (game.screen !== 'over') {
    game.screen = 'play';
  }
  // Keep the scan ring visible in the staged frame.
  if (name === 'play' || name === 'scan') game.scanProgress = Math.max(game.scanProgress, 0.55);
}

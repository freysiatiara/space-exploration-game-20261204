// The whole game state in one place: what screen is up, the ship, the
// world, the mission clock and everything the HUD reads.
import { MISSION } from './config.js';
import { generateWorld } from './world.js';
import { createShip } from './ship.js';
import { createLog, addLog } from './log.js';

/** A fresh mission for a seed. */
export function createGame(seed) {
  const world = generateWorld(seed);
  const game = {
    seed,
    screen: 'title', // title | play | over
    world,
    ship: createShip(world.base.x, world.base.y),
    log: createLog(),
    elapsed: 0,
    timeLeft: MISSION.timeSeconds,
    data: 0,
    catalog: 0,
    scanProgress: 0,
    scanSite: null,
    pingTarget: null,
    pingTimer: 0,
    pingCooldown: 0,
    burst: null,
    result: null, // 'win' | 'lose-fuel' | 'lose-time' once the mission ends
    particles: [],
    camera: { x: world.base.x, y: world.base.y },
    paused: false,
    muted: false,
    won: false,
  };
  addLog(game.log, 0, 'MISSION: survey the Far Belt — catalogue 6 sites, return home.', 'info');
  addLog(game.log, 0, 'Thrust W/↑ · steer A D/← → · brake S/↓ · scan E · ping Q', 'info');
  return game;
}

/** Restart the same seed after a win or a loss. */
export function resetGame(game) {
  const fresh = createGame(game.seed);
  Object.keys(fresh).forEach((key) => { game[key] = fresh[key]; });
  game.screen = 'play';
}

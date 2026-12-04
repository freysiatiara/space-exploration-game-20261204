// The surveyor ship: inertia, thrust and drift. Fuel is the only thing
// that buys acceleration, so every burn is a decision.
import { SHIP, WORLD } from './config.js';

/** A fresh ship sitting at the home base, nose pointing at the belt. */
export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: 0,
    fuel: SHIP.startFuel, thrusting: false, braking: false,
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

/**
 * One physics step. `input` carries turn (-1, 0, 1), thrust, brake booleans.
 * Returns nothing; mutates the ship.
 */
export function stepShip(ship, input, dt) {
  ship.angle += input.turn * SHIP.turnRate * dt;
  ship.thrusting = false;
  ship.braking = false;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
  }
  if (input.brake) {
    const damp = Math.exp(-SHIP.brake * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    ship.braking = true;
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft bounce off the edge of the charted belt.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

/** Current speed in world units per second. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Tunables for Stellar Drift: Cartographer of the Far Belt.
// One place for every number the rules care about: mission clock, fuel,
// ship handling, scan timing and the win condition.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 7000, height: 5000 };

export const MISSION = {
  timeSeconds: 360, // 6-minute survey window
  fuelMax: 100,
  catalogSize: 6, // discoveries needed to complete the survey
  returnRadius: 150, // how close to base counts as "home"
  winFuelBonus: 25, // bonus data for fuel left when the survey closes
  winTimeBonus: 30, // bonus data for time left when the survey closes
};

export const SHIP = {
  thrustAccel: 260, // world units per second squared
  turnRate: 3.4, // radians per second
  drag: 0.28, // velocity lost per second while coasting
  brake: 1.9, // extra damping while braking
  maxSpeed: 430,
  fuelBurn: 3.0, // fuel per second at full thrust
  startFuel: 100,
};

export const SCAN = {
  radiusPad: 120, // scan reach beyond a site's drawn radius
  seconds: 1.6, // hold-to-scan time for a full reading
  pingCooldown: 25, // seconds between long-range signal pings
  pingShow: 4, // seconds a ping bearing stays on screen
};

// Colours of the fiction: deep-space ink, surveyor amber, signal cyan.
export const PALETTE = {
  spaceTop: '#050914',
  spaceBottom: '#0b1026',
  hudInk: '#e8f1ff',
  hudDim: '#9db4d6',
  amber: '#ffb347',
  cyan: '#6fe3ff',
  green: '#7dff9e',
  red: '#ff6b6b',
  panel: 'rgba(8, 16, 36, 0.82)',
  panelEdge: 'rgba(111, 227, 255, 0.35)',
};

// The belt itself: a seeded starfield, nebulae, the home base and the six
// survey sites. Sites sit further from base the more they are worth, so the
// map rewards going further — and the far three stay uncharted until the
// derelict station's deep scan reveals them.
import { WORLD } from './config.js';
import { mulberry32, range, rangeInt, pick } from './random.js';

const SITE_DEFS = [
  {
    id: 'vireo', name: 'Vireo Reef', kind: 'ice planet', data: 120,
    blurb: 'Frozen methane seas under a cracked ice shelf.',
    color: '#8fd8ff', radius: 64, dx: 950, dy: -450,
  },
  {
    id: 'kestrel', name: 'Kestrel Depot', kind: 'fuel depot', data: 100,
    blurb: 'Abandoned refuelling ring. Tanks still read three-quarters full.',
    color: '#ffb347', radius: 46, dx: 1600, dy: 700,
  },
  {
    id: 'choir', name: 'The Hollow Choir', kind: 'derelict station', data: 200,
    blurb: 'A silent choir of antennae. Its deep-scan array still answers.',
    color: '#c9a7ff', radius: 52, dx: 2300, dy: -900,
  },
  {
    id: 'ember', name: 'Ember Maw', kind: 'volcanic moon', data: 260,
    blurb: 'Lava vents breathe through a basalt crust.',
    color: '#ff7a4d', radius: 58, dx: 3100, dy: 1100,
  },
  {
    id: 'ilya', name: 'Pale Comet Ilya', kind: 'comet', data: 300,
    blurb: 'A slow comet trailing ice crystals older than the belt.',
    color: '#d7f6ff', radius: 40, dx: 3900, dy: -600,
  },
  {
    id: 'artifact', name: "Cartographer's Artifact", kind: 'alien artifact', data: 500,
    blurb: 'A smooth black monolith that maps the stars back at you.',
    color: '#7dff9e', radius: 56, dx: 4700, dy: 500,
  },
];

const NEBULA_COLORS = [
  'rgba(88, 60, 160, 0.20)', 'rgba(24, 90, 130, 0.18)',
  'rgba(150, 60, 90, 0.16)', 'rgba(40, 110, 90, 0.15)',
];

/** Build the whole world for a seed. Pure: no DOM, no time, no I/O. */
export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const base = { x: 650, y: WORLD.height / 2 };

  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [900, 600, 320][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: range(rng, 0, WORLD.width),
        y: range(rng, 0, WORLD.height),
        r: range(rng, 0.7, 1.6 + layer * 0.6),
        tw: range(rng, 0, Math.PI * 2),
        layer,
      });
    }
  }

  const nebulas = [];
  for (let i = 0; i < 14; i += 1) {
    nebulas.push({
      x: range(rng, 0, WORLD.width),
      y: range(rng, 0, WORLD.height),
      r: range(rng, 420, 900),
      color: pick(rng, NEBULA_COLORS),
    });
  }

  const sites = SITE_DEFS.map((def, index) => {
    const jx = range(rng, -140, 140);
    const jy = range(rng, -140, 140);
    return {
      ...def,
      index,
      x: base.x + def.dx + jx,
      y: base.y + def.dy + jy,
      found: false,
      // The far three are uncharted until the derelict's deep scan.
      charted: index < 3,
      seed: rangeInt(rng, 1, 99999),
    };
  });

  return { seed, base, stars, nebulas, sites };
}

/** Sites still unscanned, nearest first from a point. */
export function unscannedSites(world, x, y) {
  return world.sites
    .filter((site) => !site.found)
    .map((site) => ({ site, d: Math.hypot(site.x - x, site.y - y) }))
    .sort((a, b) => a.d - b.d);
}

/** Distance from a point to the home base. */
export function distanceToBase(world, x, y) {
  return Math.hypot(world.base.x - x, world.base.y - y);
}

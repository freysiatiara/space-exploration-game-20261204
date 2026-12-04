// Deterministic randomness for the star map: the same seed always builds
// the same belt, so a screenshot scene and a replayed mission agree.

/** Mulberry32: a small seeded generator with a long, even period. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from the generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] from the generator. */
export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

/** One element of an array, picked by the generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

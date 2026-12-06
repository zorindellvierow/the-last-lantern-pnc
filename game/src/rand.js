// Seeded randomness for The Last Lantern: rain, clouds and Pip's idle
// behaviour must look the same on every staged screenshot (seed=1).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A soft 0..1 wobble, used for glints, flames and the sea.
export function sway(t, speed, phase) {
  return 0.5 + 0.5 * Math.sin(t * speed + phase);
}

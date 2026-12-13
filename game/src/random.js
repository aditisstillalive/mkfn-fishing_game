// Seeded randomness: the same seed always plays the same lake, which is how the screenshot
// scenes are staged from real play. mulberry32, plus the few helpers the rules need.

/** Spread a small seed over all 32 bits (murmur3's finaliser) so seeds 1, 2, 3 start far apart. */
function scramble(seed) {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createRandom(seed) {
  let s = scramble(seed);
  function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range: (a, b) => a + (b - a) * next(),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
    /** One item from [[item, weight], ...], by weight. */
    weighted(entries) {
      let total = 0;
      for (const entry of entries) total += entry[1];
      let r = next() * total;
      for (const entry of entries) {
        r -= entry[1];
        if (r <= 0) return entry[0];
      }
      return entries[entries.length - 1][0];
    },
  };
}

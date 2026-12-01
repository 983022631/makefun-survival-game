// A tiny seeded generator: the same seed always grows the same hollow,
// which keeps screenshot presets and play-tests reproducible.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  }
  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    chance(p) {
      return next() < p;
    },
  };
}

export function seedFromQuery(params) {
  const text = params.get('seed');
  if (!text) return 7;
  const raw = Number(text);
  if (Number.isInteger(raw) && raw > 0) return raw;
  // A word seed hashes to a stable number, so ?seed=ember is a hollow too.
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 7;
}

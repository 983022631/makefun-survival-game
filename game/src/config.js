// Lantern Hollow tuning: every number the survival loop depends on lives
// here so balance changes never hide inside rendering or input code.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600 };
export const STEP = 1 / 60;

/** One full dawn-to-dawn cycle, in seconds of play. */
export const CYCLE_SECONDS = 150;
/** Survive this many nights to win: dawn of day NIGHTS_TO_WIN + 1 ends it. */
export const NIGHTS_TO_WIN = 5;

export const PLAYER = {
  radius: 16,
  walkSpeed: 215,
  sprintSpeed: 305,
  maxHealth: 100,
  maxHunger: 100,
  maxStamina: 100,
  hungerPerSecond: 0.42,
  sprintHungerBonus: 0.55,
  staminaDrain: 26,
  staminaRegen: 20,
  starveDamage: 2.2,
  campfireHeal: 2.4,
  gatherRange: 62,
  gatherSeconds: 0.38,
  swingSeconds: 0.32,
  swingRange: 82,
  swingArc: 1.9,
  baseDamage: 12,
  axeDamage: 22,
  hurtInvulnerable: 0.45,
};

export const WOLF = {
  radius: 20,
  health: 34,
  speed: 172,
  lungeSpeed: 285,
  lungeEvery: [2.6, 4.2],
  biteDamage: 9,
  biteCooldown: 0.85,
  wallDamage: 7,
  knockback: 150,
  lightSlowFactor: 0.45,
};

export const NODE_YIELD = {
  tree: { resource: 'wood', amount: 4, respawn: 55 },
  rock: { resource: 'stone', amount: 3, respawn: 65 },
  bush: { resource: 'berry', amount: 3, respawn: 45 },
  grass: { resource: 'fiber', amount: 2, respawn: 35 },
};

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', key: '1', cost: { wood: 3, stone: 2 }, radius: 26, light: 205,
    blurb: 'Light, healing rest, roasted berries.' },
  { id: 'wall', name: 'Log Wall', key: '2', cost: { wood: 2 }, radius: 24, health: 70,
    blurb: 'Blocks fangs until they chew through.' },
  { id: 'spikes', name: 'Thorn Spikes', key: '3', cost: { wood: 2, stone: 1 }, radius: 24, health: 45,
    blurb: 'Wounds anything that crosses it.' },
  { id: 'lantern', name: 'Lantern Post', key: '4', cost: { wood: 2, fiber: 1 }, radius: 16, light: 165,
    blurb: 'A wide, steady pool of safe light.' },
  { id: 'axe', name: 'Stone Axe', key: '5', cost: { wood: 2, stone: 3 }, tool: true,
    blurb: 'Gathers 2× faster, hits far harder.' },
];

export const RESOURCE_NAMES = { wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber' };

export const PALETTE = {
  grassDark: '#3f6b35',
  grass: '#578a42',
  grassLight: '#79a855',
  dirt: '#8a6a45',
  pond: '#3d7ea6',
  pondDeep: '#2c5f80',
  trunk: '#6b4a2f',
  canopy: ['#2f6b33', '#3c7f3a', '#4c9440', '#67a84b'],
  rock: '#8d9299',
  rockDark: '#6e747c',
  berry: '#d94f5c',
  cloak: '#2e7f86',
  cloakDark: '#1f5a61',
  skin: '#f2c79b',
  wolf: '#23202e',
  wolfLight: '#3a3550',
  eye: '#ffb03a',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  panel: 'rgba(18, 28, 20, 0.88)',
  panelEdge: '#c9a86a',
  text: '#f4ecd8',
  muted: '#cdbf9f',
  health: '#e5534b',
  hunger: '#f2a03c',
  stamina: '#7fd08a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'lantern-hollow.best';

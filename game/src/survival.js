// The survival clock and body: day/night phases, hunger, health, eating,
// night spawning and the win/lose judgement. Entities move elsewhere.
import { CYCLE_SECONDS, NIGHTS_TO_WIN, PLAYER, WORLD } from './config.js';
import { createWolf } from './entities.js';

/** Daylight 0..1 across the cycle: dawn ramp, bright day, dusk, dark night. */
export function daylightAt(cycleT) {
  const t = cycleT / CYCLE_SECONDS;
  if (t < 0.07) return 0.25 + (t / 0.07) * 0.75;
  if (t < 0.42) return 1;
  if (t < 0.54) return 1 - ((t - 0.42) / 0.12) * 0.92;
  if (t < 0.93) return 0.08;
  return 0.08 + ((t - 0.93) / 0.07) * 0.17;
}

export function phaseName(cycleT) {
  const t = cycleT / CYCLE_SECONDS;
  if (t < 0.07) return 'Dawn';
  if (t < 0.42) return 'Day';
  if (t < 0.54) return 'Dusk';
  if (t < 0.93) return 'Night';
  return 'Deep Night';
}

export function isNight(cycleT) {
  const name = phaseName(cycleT);
  return name === 'Night' || name === 'Deep Night';
}

export function createSurvivalState() {
  return {
    day: 1,
    cycleT: CYCLE_SECONDS * 0.1,
    wasNight: false,
    spawnTimer: 0,
    score: 0,
    stats: { gathered: 0, built: 0, fangsDown: 0, meals: 0 },
    banner: '',
    bannerTimer: 0,
    outcome: '',
  };
}

export function setBanner(state, text, seconds = 3.2) {
  state.banner = text;
  state.bannerTimer = seconds;
}

function spawnWolfAtEdge(random, player) {
  const side = random.int(0, 3);
  const margin = 60;
  let x = player.x;
  let y = player.y;
  if (side === 0) { x = random.range(0, WORLD.width); y = margin; }
  else if (side === 1) { x = random.range(0, WORLD.width); y = WORLD.height - margin; }
  else if (side === 2) { x = margin; y = random.range(0, WORLD.height); }
  else { x = WORLD.width - margin; y = random.range(0, WORLD.height); }
  if (Math.hypot(x - player.x, y - player.y) < 520) {
    x = player.x + (x < player.x ? -560 : 560);
    y = player.y + (y < player.y ? -420 : 420);
    x = Math.max(50, Math.min(WORLD.width - 50, x));
    y = Math.max(50, Math.min(WORLD.height - 50, y));
  }
  return createWolf(x, y, random);
}

export function updateSurvival(state, player, wolves, world, random, dt, events) {
  state.cycleT += dt;
  if (state.cycleT >= CYCLE_SECONDS) {
    state.cycleT -= CYCLE_SECONDS;
    state.day += 1;
    if (state.day > NIGHTS_TO_WIN) {
      state.outcome = 'won';
      return;
    }
    setBanner(state, `Dawn of Day ${state.day} — you survived the night`);
    state.score += 250;
    events.push({ type: 'dawn' });
  }
  const night = isNight(state.cycleT);
  if (night && !state.wasNight) {
    const pack = 2 + state.day;
    for (let i = 0; i < pack; i += 1) wolves.push(spawnWolfAtEdge(random, player));
    setBanner(state, `Night ${state.day} — the gloomfangs are hunting`);
    events.push({ type: 'nightfall' });
  }
  state.wasNight = night;
  if (night) {
    state.spawnTimer -= dt;
    const cap = 3 + state.day * 2;
    if (state.spawnTimer <= 0 && wolves.length < cap) {
      wolves.push(spawnWolfAtEdge(random, player));
      state.spawnTimer = random.range(7, 13);
    }
  }
  if (state.bannerTimer > 0) state.bannerTimer -= dt;

  // Body: hunger always ticks, sprinting costs extra, starvation bites,
  // and a lit campfire nearby is rest that actually restores health.
  let drain = PLAYER.hungerPerSecond;
  if (player.sprinting) drain += PLAYER.sprintHungerBonus;
  const wasFed = player.hunger >= 25;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (wasFed && player.hunger < 25) events.push({ type: 'hungry' });
  if (player.hunger <= 0) player.health -= PLAYER.starveDamage * dt;
  const nearFire = world.structures.some(
    (s) => s.kind === 'campfire' && Math.hypot(s.x - player.x, s.y - player.y) < 120,
  );
  player.resting = nearFire;
  if (nearFire && player.hunger > 25 && player.health < PLAYER.maxHealth) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.campfireHeal * dt);
  }
  if (player.health <= 0) {
    player.health = 0;
    state.outcome = 'lost';
  }
}

export function eatBerry(player, world, state) {
  if (player.inventory.berry <= 0) return 'No berries — gather from a red bush';
  player.inventory.berry -= 1;
  state.stats.meals += 1;
  if (player.resting) {
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 34);
    player.health = Math.min(PLAYER.maxHealth, player.health + 10);
    return 'Roasted berries by the fire (+34 hunger, +10 health)';
  }
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 20);
  player.health = Math.min(PLAYER.maxHealth, player.health + 3);
  return 'Ate berries (+20 hunger)';
}

export function objectiveFor(state, player, world) {
  const hasFire = world.structures.some((s) => s.kind === 'campfire');
  if (!hasFire) return 'Gather 3 wood + 2 stone, then press B and build a campfire before dark';
  if (player.inventory.berry < 2) return 'Pick berries (E at a red bush) — Q eats, the fire roasts them';
  if (isNight(state.cycleT)) return 'Stay near firelight, swing with mouse or Space, watch your hunger';
  if (!player.hasAxe) return 'Craft a Stone Axe (B, then 5) to gather and fight faster';
  if (world.structures.length < 4) return 'Ring your camp with walls and thorn spikes before nightfall';
  return `Survive to dawn — night ${state.day} of ${NIGHTS_TO_WIN} is coming`;
}

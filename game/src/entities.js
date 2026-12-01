// Moving things: Wren the lantern-keeper and the gloomfangs that hunt her.
// Movement, gathering swings, bites and knockback live here.
import { NODE_YIELD, PLAYER, WOLF, WORLD } from './config.js';
import { isInPond, nearestNode } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1,
    aim: 0,
    health: PLAYER.maxHealth,
    hunger: 82,
    stamina: PLAYER.maxStamina,
    sprinting: false,
    resting: false,
    walkPhase: 0,
    gatherTimer: 0,
    swingTimer: 0,
    swingCooldown: 0,
    hurtTimer: 0,
    hasAxe: false,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0 },
  };
}

export function createWolf(x, y, random) {
  return {
    x, y,
    vx: 0, vy: 0,
    health: WOLF.health,
    facing: 1,
    phase: random.range(0, Math.PI * 2),
    biteTimer: 0,
    lungeTimer: random.range(WOLF.lungeEvery[0], WOLF.lungeEvery[1]),
    lunging: 0,
    flash: 0,
    wobble: random.range(0, Math.PI * 2),
  };
}

function clampToWorld(e) {
  e.x = Math.max(30, Math.min(WORLD.width - 30, e.x));
  e.y = Math.max(30, Math.min(WORLD.height - 30, e.y));
}

function pushOutOfStructures(e, structures, radius, solidKinds) {
  for (const s of structures) {
    if (!solidKinds.includes(s.kind)) continue;
    const dx = e.x - s.x;
    const dy = e.y - s.y;
    const dist = Math.hypot(dx, dy);
    const min = radius + s.radius;
    if (dist > 0.01 && dist < min) {
      e.x = s.x + (dx / dist) * min;
      e.y = s.y + (dy / dist) * min;
    }
  }
}

export function lightAt(world, x, y) {
  let light = 0;
  for (const s of world.structures) {
    if (!s.light) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    light = Math.max(light, 1 - d / s.light);
  }
  return Math.max(0, light);
}

export function updatePlayer(player, input, world, state, dt, events) {
  const move = input.moveVector();
  const wantSprint = input.held.sprint && move.moving && player.stamina > 1;
  player.sprinting = wantSprint;
  if (wantSprint) player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  else player.stamina = Math.min(PLAYER.maxStamina, player.stamina + PLAYER.staminaRegen * dt);
  let speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (isInPond(player.x, player.y)) speed *= 0.55;
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (move.moving) {
    player.facing = move.x < 0 ? -1 : move.x > 0 ? 1 : player.facing;
    player.walkPhase += dt * (wantSprint ? 13 : 9);
  }
  clampToWorld(player);
  pushOutOfStructures(player, world.structures, PLAYER.radius, ['campfire', 'wall', 'lantern']);
  if (player.hurtTimer > 0) player.hurtTimer -= dt;
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.swingCooldown > 0) player.swingCooldown -= dt;

  // Gathering: hold E beside a node; each tick yields one resource and
  // visibly shakes the tree, rock or bush being worked.
  const node = nearestNode(world, player.x, player.y, PLAYER.gatherRange);
  player.nearNode = node;
  if (input.held.gather && node) {
    player.gatherTimer += dt * (player.hasAxe ? 2 : 1);
    player.facing = node.x < player.x ? -1 : 1;
    if (player.gatherTimer >= PLAYER.gatherSeconds) {
      player.gatherTimer = 0;
      node.amount -= 1;
      node.shake = 1;
      const resource = NODE_YIELD[node.kind].resource;
      player.inventory[resource] += 1;
      state.stats.gathered += 1;
      state.score += 5;
      events.push({ type: 'gather', resource, x: node.x, y: node.y });
      if (node.amount <= 0) node.respawnAt = world.time + NODE_YIELD[node.kind].respawn;
    }
  } else {
    player.gatherTimer = 0;
  }
  return node;
}

export function swingAt(player, wolves, state, events) {
  if (player.swingCooldown > 0) return;
  player.swingCooldown = PLAYER.swingSeconds;
  player.swingTimer = PLAYER.swingSeconds;
  const damage = player.hasAxe ? PLAYER.axeDamage : PLAYER.baseDamage;
  let hit = false;
  for (const wolf of wolves) {
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > PLAYER.swingRange + WOLF.radius) continue;
    let diff = Math.atan2(dy, dx) - player.aim;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > PLAYER.swingArc / 2) continue;
    wolf.health -= damage;
    wolf.flash = 0.18;
    wolf.vx += (dx / (dist || 1)) * WOLF.knockback;
    wolf.vy += (dy / (dist || 1)) * WOLF.knockback;
    hit = true;
    events.push({ type: 'hitWolf', x: wolf.x, y: wolf.y, damage });
  }
  events.push({ type: hit ? 'swingHit' : 'swing' });
}

export function updateWolves(wolves, player, world, state, dt, events) {
  for (let i = wolves.length - 1; i >= 0; i -= 1) {
    const wolf = wolves[i];
    if (wolf.health <= 0) {
      wolves.splice(i, 1);
      state.stats.fangsDown += 1;
      state.score += 60;
      player.inventory.berry += 1;
      events.push({ type: 'wolfDown', x: wolf.x, y: wolf.y });
      continue;
    }
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    wolf.facing = dx < 0 ? -1 : 1;
    wolf.phase += dt * 10;
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
    wolf.lungeTimer -= dt;
    if (wolf.lungeTimer <= 0 && dist < 260 && dist > 70) {
      wolf.lunging = 0.32;
      wolf.lungeTimer = 2.6 + ((wolf.wobble * 7) % 1.6);
      events.push({ type: 'growl', x: wolf.x, y: wolf.y });
    }
    if (wolf.lunging > 0) wolf.lunging -= dt;
    // Firelight makes fangs cautious: they slow inside it and circle.
    // The pond slows them too, so its shore is a fair escape route.
    const light = lightAt(world, wolf.x, wolf.y);
    let speed = WOLF.speed * (light > 0.25 ? WOLF.lightSlowFactor : 1);
    if (isInPond(wolf.x, wolf.y)) speed *= 0.6;
    if (wolf.lunging > 0) speed = WOLF.lungeSpeed;
    const orbit = light > 0.35 && wolf.lunging <= 0 ? 0.55 : 0;
    const ox = (-dy / dist) * orbit * Math.sin(wolf.wobble + world.time * 0.7);
    const oy = (dx / dist) * orbit * Math.sin(wolf.wobble + world.time * 0.7);
    wolf.vx += ((dx / dist + ox) * speed - wolf.vx) * Math.min(1, dt * 4);
    wolf.vy += ((dy / dist + oy) * speed - wolf.vy) * Math.min(1, dt * 4);
    wolf.x += wolf.vx * dt;
    wolf.y += wolf.vy * dt;
    clampToWorld(wolf);
    // Walls stop a fang; a blocked fang chews the wall instead.
    for (const s of world.structures) {
      if (s.kind === 'spikes') {
        if (Math.hypot(s.x - wolf.x, s.y - wolf.y) < s.radius + WOLF.radius) {
          wolf.health -= 16 * dt;
          s.health -= 6 * dt;
          wolf.flash = Math.max(wolf.flash, 0.05);
        }
        continue;
      }
      if (s.kind !== 'wall' && s.kind !== 'campfire' && s.kind !== 'lantern') continue;
      const sx = wolf.x - s.x;
      const sy = wolf.y - s.y;
      const sd = Math.hypot(sx, sy);
      const min = WOLF.radius + s.radius;
      if (sd > 0.01 && sd < min) {
        wolf.x = s.x + (sx / sd) * min;
        wolf.y = s.y + (sy / sd) * min;
        if (s.kind === 'wall' && wolf.biteTimer <= 0) {
          s.health -= WOLF.wallDamage;
          wolf.biteTimer = WOLF.biteCooldown;
          events.push({ type: 'wallHit', x: s.x, y: s.y });
        }
      }
    }
    if (dist < WOLF.radius + PLAYER.radius + 4 && wolf.biteTimer <= 0 && player.hurtTimer <= 0) {
      player.health -= WOLF.biteDamage;
      player.hurtTimer = PLAYER.hurtInvulnerable;
      wolf.biteTimer = WOLF.biteCooldown;
      player.x += (dx / dist) * 14;
      player.y += (dy / dist) * 14;
      events.push({ type: 'playerHurt', x: player.x, y: player.y });
    }
  }
  // Broken builds crumble away.
  for (let i = world.structures.length - 1; i >= 0; i -= 1) {
    const s = world.structures[i];
    if (s.health !== undefined && s.health <= 0) {
      events.push({ type: 'structureDown', x: s.x, y: s.y, kind: s.kind });
      world.structures.splice(i, 1);
    }
  }
}

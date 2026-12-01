// Screenshot presets: ?shot=cover|gather|build|night stages a real moment
// of play — same world, same systems, frozen at a readable instant — so
// the entry's pictures show the game exactly as it plays.
import { CYCLE_SECONDS } from './config.js';
import { createWolf } from './entities.js';
import { setBanner } from './survival.js';
import { CLEARING } from './world.js';

function addStructure(world, kind, x, y, radius, light = 0, health = undefined) {
  world.structures.push({ kind, x, y, radius, light, health, maxHealth: health, bornAt: 0 });
}

function stockCamp(world, cx, cy) {
  // The staged camp sits in a kept clearing: nodes that would hide the
  // fire, walls or an approaching fang from the camera are cleared.
  world.nodes = world.nodes.filter((n) => Math.hypot(n.x - cx, n.y - cy) > 330 || n.kind === 'grass');
  addStructure(world, 'campfire', cx + 70, cy + 46, 26, 205);
  addStructure(world, 'wall', cx + 150, cy - 34, 24, 0, 70);
  addStructure(world, 'wall', cx + 150, cy + 22, 24, 0, 70);
  addStructure(world, 'spikes', cx + 200, cy + 78, 24, 0, 45);
  addStructure(world, 'lantern', cx - 120, cy - 70, 16, 165);
}

export function applyShotPreset(name, game) {
  if (!name) return false;
  const { player, world, state, wolves, build, random } = game;
  game.shotMode = true;
  game.screen = 'playing';
  const cx = CLEARING.x;
  const cy = CLEARING.y;
  player.x = cx;
  player.y = cy;
  player.facing = 1;
  player.aim = 0.4;
  player.walkPhase = 1.2;

  if (name === 'cover') {
    state.day = 2;
    state.cycleT = CYCLE_SECONDS * 0.5;
    state.score = 640;
    player.health = 86;
    player.hunger = 63;
    player.inventory = { wood: 8, stone: 5, berry: 4, fiber: 3 };
    player.hasAxe = true;
    stockCamp(world, cx, cy);
    wolves.push(createWolf(cx + 278, cy + 108, random));
    wolves.push(createWolf(cx - 292, cy + 96, random));
    wolves[0].facing = -1;
    setBanner(state, 'Dusk of Day 2 — the fangs are coming', 99);
    game.popups.push({ text: '+3 Wood gathered', x: cx - 210, y: cy - 130, t: 1.5, color: '#ffe9b0' });
    game.message = 'Camp built: fire, walls, spikes and a lantern';
  } else if (name === 'gather') {
    state.day = 1;
    state.cycleT = CYCLE_SECONDS * 0.2;
    state.score = 120;
    const bush = world.nodes.find((n) => n.kind === 'bush' && Math.abs(n.x - (cx - 215)) < 4);
    if (bush) {
      player.x = bush.x + 42;
      player.y = bush.y + 10;
      player.nearNode = bush;
      player.facing = -1;
    }
    player.health = 100;
    player.hunger = 74;
    player.inventory = { wood: 3, stone: 1, berry: 2, fiber: 1 };
    game.popups.push({ text: '+2 Berries picked', x: player.x - 20, y: player.y - 96, t: 1.5, color: '#ffb3ba' });
    game.message = 'Hold E to gather — berries answer hunger';
  } else if (name === 'build') {
    state.day = 1;
    state.cycleT = CYCLE_SECONDS * 0.34;
    state.score = 310;
    player.health = 96;
    player.hunger = 58;
    player.inventory = { wood: 9, stone: 6, berry: 3, fiber: 2 };
    addStructure(world, 'campfire', cx + 80, cy + 60, 26, 205);
    addStructure(world, 'wall', cx + 160, cy - 30, 24, 0, 70);
    build.open = true;
    build.selected = 2;
    build.ghostValid = true;
    build.ghostReason = 'Click to build';
    game.mouseWorld = { x: cx + 118, y: cy + 118 };
    game.message = 'Build menu open — thorn spikes selected';
  } else if (name === 'night') {
    state.day = 3;
    state.cycleT = CYCLE_SECONDS * 0.7;
    state.score = 1180;
    player.health = 71;
    player.hunger = 44;
    player.inventory = { wood: 5, stone: 3, berry: 2, fiber: 2 };
    player.hasAxe = true;
    player.swingTimer = 0.16;
    player.aim = 0.35;
    stockCamp(world, cx, cy);
    wolves.push(createWolf(cx + 248, cy + 96, random));
    wolves.push(createWolf(cx + 205, cy - 128, random));
    wolves.push(createWolf(cx - 255, cy + 120, random));
    wolves[0].health = 18;
    wolves[0].facing = -1;
    wolves[1].facing = -1;
    setBanner(state, 'Night 3 — stay in the firelight', 99);
    game.popups.push({ text: 'Fang hit −22', x: cx + 248, y: cy + 52, t: 1.5, color: '#ff9a8a' });
    game.message = 'Firelight slows the fangs — swing when they lunge';
  } else {
    return false;
  }
  return true;
}

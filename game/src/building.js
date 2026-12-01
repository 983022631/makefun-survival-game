// Crafting and placing: recipes, costs, the build ghost's rules and what
// happens when a structure goes up (or the stone axe is finished).
import { RECIPES } from './config.js';
import { placementBlocked } from './world.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function canAfford(player, recipe) {
  if (recipe.tool && player.hasAxe) return false;
  return Object.entries(recipe.cost).every(([k, v]) => player.inventory[k] >= v);
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([k, v]) => `${v} ${k}`)
    .join(' + ');
}

export function createBuildState() {
  return { open: false, selected: 0, ghostValid: false, ghostReason: '' };
}

export function updateGhost(build, player, world, mouseWorld) {
  const recipe = RECIPES[build.selected];
  if (recipe.tool) {
    build.ghostValid = canAfford(player, recipe);
    build.ghostReason = player.hasAxe ? 'Already crafted' : canAfford(player, recipe) ? 'Click to craft' : `Needs ${costText(recipe)}`;
    return;
  }
  const dist = Math.hypot(mouseWorld.x - player.x, mouseWorld.y - player.y);
  if (dist > 170) {
    build.ghostValid = false;
    build.ghostReason = 'Too far — stand closer';
    return;
  }
  const blocked = placementBlocked(world, mouseWorld.x, mouseWorld.y, recipe.radius);
  if (blocked) {
    build.ghostValid = false;
    build.ghostReason = blocked;
    return;
  }
  // One fire per camp: a second campfire inside the first one's light
  // would waste wood the walls need more.
  if (recipe.id === 'campfire'
    && world.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - mouseWorld.x, s.y - mouseWorld.y) < 280)) {
    build.ghostValid = false;
    build.ghostReason = 'A fire already burns nearby';
    return;
  }
  if (!canAfford(player, recipe)) {
    build.ghostValid = false;
    build.ghostReason = `Needs ${costText(recipe)}`;
    return;
  }
  build.ghostValid = true;
  build.ghostReason = 'Click to build';
}

export function tryBuild(build, player, world, state, mouseWorld, events) {
  const recipe = RECIPES[build.selected];
  updateGhost(build, player, world, mouseWorld);
  if (!build.ghostValid) {
    events.push({ type: 'buildDenied', reason: build.ghostReason });
    return false;
  }
  for (const [k, v] of Object.entries(recipe.cost)) player.inventory[k] -= v;
  if (recipe.tool) {
    player.hasAxe = true;
    state.score += 80;
    events.push({ type: 'crafted', name: recipe.name, x: player.x, y: player.y });
    return true;
  }
  world.structures.push({
    kind: recipe.id,
    x: mouseWorld.x,
    y: mouseWorld.y,
    radius: recipe.radius,
    health: recipe.health,
    maxHealth: recipe.health,
    light: recipe.light || 0,
    bornAt: world.time,
  });
  state.stats.built += 1;
  state.score += 40;
  events.push({ type: 'built', name: recipe.name, x: mouseWorld.x, y: mouseWorld.y });
  return true;
}

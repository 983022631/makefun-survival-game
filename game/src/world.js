// The hollow itself: where the pond sits, where gatherable things grow,
// and when a stripped tree or bush comes back. Pure data, no drawing.
import { NODE_YIELD, WORLD } from './config.js';

export const POND = { x: 430, y: 1180, rx: 300, ry: 165 };
export const CLEARING = { x: WORLD.width / 2, y: WORLD.height / 2, r: 190 };

function insidePond(x, y, pad = 0) {
  const dx = (x - POND.x) / (POND.rx + pad);
  const dy = (y - POND.y) / (POND.ry + pad);
  return dx * dx + dy * dy < 1;
}

function farFromOthers(nodes, x, y, gap) {
  return nodes.every((n) => (n.x - x) ** 2 + (n.y - y) ** 2 > gap * gap);
}

function scatter(random, nodes, kind, count, gap) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 60) {
    guard += 1;
    const x = random.range(70, WORLD.width - 70);
    const y = random.range(70, WORLD.height - 70);
    if (insidePond(x, y, 30)) continue;
    const dc = Math.hypot(x - CLEARING.x, y - CLEARING.y);
    if (kind !== 'grass' && dc < CLEARING.r) continue;
    if (!farFromOthers(nodes, x, y, gap)) continue;
    nodes.push({
      kind,
      x,
      y,
      amount: NODE_YIELD[kind].amount,
      maxAmount: NODE_YIELD[kind].amount,
      respawnAt: 0,
      variant: random.next(),
      shake: 0,
      wobble: random.range(0, Math.PI * 2),
    });
    placed += 1;
  }
}

export function createWorld(random) {
  const nodes = [];
  scatter(random, nodes, 'tree', 96, 92);
  scatter(random, nodes, 'rock', 46, 84);
  scatter(random, nodes, 'bush', 38, 78);
  scatter(random, nodes, 'grass', 64, 56);
  // A friendly starter grove near the clearing so the first minute teaches
  // gathering without a hike: two trees, a rock and a berry bush.
  const starters = [
    { kind: 'tree', x: CLEARING.x - 230, y: CLEARING.y - 120 },
    { kind: 'tree', x: CLEARING.x + 250, y: CLEARING.y - 90 },
    { kind: 'rock', x: CLEARING.x + 210, y: CLEARING.y + 150 },
    { kind: 'bush', x: CLEARING.x - 215, y: CLEARING.y + 135 },
    { kind: 'grass', x: CLEARING.x - 60, y: CLEARING.y + 210 },
    { kind: 'grass', x: CLEARING.x + 90, y: CLEARING.y - 215 },
  ];
  for (const s of starters) {
    nodes.push({
      ...s,
      amount: NODE_YIELD[s.kind].amount,
      maxAmount: NODE_YIELD[s.kind].amount,
      respawnAt: 0,
      variant: random.next(),
      shake: 0,
      wobble: random.range(0, Math.PI * 2),
    });
  }
  return { nodes, structures: [], time: 0 };
}

export function updateWorld(world, dt) {
  world.time += dt;
  for (const node of world.nodes) {
    if (node.shake > 0) node.shake = Math.max(0, node.shake - dt * 3.2);
    if (node.amount <= 0 && world.time >= node.respawnAt) {
      node.amount = node.maxAmount;
      node.shake = 0.6;
    }
  }
}

export function nearestNode(world, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const node of world.nodes) {
    if (node.amount <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

export function isInPond(x, y) {
  return insidePond(x, y, -6);
}

export function placementBlocked(world, x, y, radius) {
  if (x < 40 || y < 40 || x > WORLD.width - 40 || y > WORLD.height - 40) return 'Too close to the hollow edge';
  if (insidePond(x, y, 10)) return 'Not in the pond';
  for (const node of world.nodes) {
    if (node.amount > 0 && Math.hypot(node.x - x, node.y - y) < radius + 26) return 'Something grows there';
  }
  for (const s of world.structures) {
    if (Math.hypot(s.x - x, s.y - y) < radius + s.radius + 6) return 'Too close to another build';
  }
  return '';
}

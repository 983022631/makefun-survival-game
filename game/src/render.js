// Drawing the hollow: a pre-painted ground, then everything that stands
// on it in depth order, then night darkness with firelight cut through.
import { PALETTE, PLAYER, VIEW, WOLF, WORLD } from './config.js';
import { createRandom } from './random.js';
import { CLEARING, POND } from './world.js';

export function createCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(camera, player) {
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2));
}

export function screenToWorld(camera, sx, sy) {
  return { x: camera.x + sx, y: camera.y + sy };
}

export function paintGround() {
  const ground = document.createElement('canvas');
  ground.width = WORLD.width;
  ground.height = WORLD.height;
  const g = ground.getContext('2d');
  const random = createRandom(20261201);
  g.fillStyle = PALETTE.grass;
  g.fillRect(0, 0, WORLD.width, WORLD.height);
  for (let i = 0; i < 520; i += 1) {
    g.fillStyle = random.pick([PALETTE.grassDark, PALETTE.grassLight, '#639a48', '#4c7d3c']);
    g.globalAlpha = random.range(0.12, 0.3);
    g.beginPath();
    g.ellipse(random.range(0, WORLD.width), random.range(0, WORLD.height), random.range(24, 120), random.range(14, 60), random.range(0, 3), 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  // The home clearing: worn dirt where Wren starts her camp, kept patchy
  // so it reads as trodden ground rather than a painted oval.
  g.fillStyle = PALETTE.dirt;
  for (let i = 0; i < 26; i += 1) {
    g.globalAlpha = random.range(0.14, 0.3);
    const a = random.range(0, Math.PI * 2);
    const d = random.range(0, CLEARING.r * 0.85);
    g.beginPath();
    g.ellipse(CLEARING.x + Math.cos(a) * d, CLEARING.y + Math.sin(a) * d * 0.72,
      random.range(26, 74), random.range(14, 36), a, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.32;
  g.beginPath();
  g.ellipse(CLEARING.x, CLEARING.y, CLEARING.r * 0.42, CLEARING.r * 0.3, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  // Pond with a sandy rim and a darker heart.
  g.fillStyle = '#c9b183';
  g.beginPath();
  g.ellipse(POND.x, POND.y, POND.rx + 16, POND.ry + 12, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.pond;
  g.beginPath();
  g.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.pondDeep;
  g.globalAlpha = 0.55;
  g.beginPath();
  g.ellipse(POND.x - 40, POND.y + 10, POND.rx * 0.55, POND.ry * 0.5, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    g.beginPath();
    g.ellipse(POND.x + random.range(-160, 160), POND.y + random.range(-70, 70), random.range(18, 46), random.range(5, 10), 0, 0, Math.PI * 2);
    g.stroke();
  }
  // Scattered flowers and pebbles for texture at a glance.
  for (let i = 0; i < 240; i += 1) {
    const x = random.range(20, WORLD.width - 20);
    const y = random.range(20, WORLD.height - 20);
    g.fillStyle = random.pick(['#f2d06b', '#e8e3f5', '#e58bb1', '#ffffff']);
    g.beginPath();
    g.arc(x, y, random.range(1.6, 3), 0, Math.PI * 2);
    g.fill();
  }
  return ground;
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(10, 20, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 0.8 + node.wobble) * 2 + (node.shake > 0 ? Math.sin(time * 40) * 3 * node.shake : 0);
  shadow(ctx, node.x, node.y + 8, 34, 10);
  if (node.amount <= 0) {
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(node.x - 7, node.y - 8, 14, 14);
    ctx.fillStyle = '#a87f52';
    ctx.beginPath();
    ctx.ellipse(node.x, node.y - 8, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = PALETTE.trunk;
  ctx.fillRect(node.x - 5, node.y - 6, 10, 16);
  const color = PALETTE.canopy[Math.floor(node.variant * PALETTE.canopy.length) % PALETTE.canopy.length];
  ctx.fillStyle = color;
  const blobs = [[0, -34, 30], [-22, -18, 21], [22, -18, 21], [0, -14, 24]];
  for (const [dx, dy, r] of blobs) {
    ctx.beginPath();
    ctx.arc(node.x + dx + sway, node.y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.arc(node.x - 8 + sway, node.y - 38, 13, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, node) {
  shadow(ctx, node.x, node.y + 8, 24, 8);
  if (node.amount <= 0) {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.arc(node.x, node.y + 4, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(node.x - 20, node.y + 8);
  ctx.lineTo(node.x - 12, node.y - 12);
  ctx.lineTo(node.x + 4, node.y - 18);
  ctx.lineTo(node.x + 20, node.y - 4);
  ctx.lineTo(node.x + 16, node.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(node.x + 4, node.y - 18);
  ctx.lineTo(node.x + 20, node.y - 4);
  ctx.lineTo(node.x + 16, node.y + 8);
  ctx.lineTo(node.x + 2, node.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(node.x - 12, node.y - 12);
  ctx.lineTo(node.x + 4, node.y - 18);
  ctx.stroke();
}

function drawBush(ctx, node, time) {
  const sway = node.shake > 0 ? Math.sin(time * 36) * 2.4 * node.shake : 0;
  shadow(ctx, node.x, node.y + 7, 22, 7);
  ctx.fillStyle = '#38683a';
  for (const [dx, dy, r] of [[-12, 0, 13], [12, 0, 13], [0, -9, 16]]) {
    ctx.beginPath();
    ctx.arc(node.x + dx + sway, node.y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (node.amount > 0) {
    ctx.fillStyle = PALETTE.berry;
    const spots = [[-12, -4], [6, -12], [14, 2], [-2, 2], [0, -18]];
    for (let i = 0; i < node.amount * 2 && i < spots.length; i += 1) {
      ctx.beginPath();
      ctx.arc(node.x + spots[i][0] + sway, node.y + spots[i][1], 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrass(ctx, node, time) {
  if (node.amount <= 0) return;
  ctx.strokeStyle = '#7fb85c';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    const bend = Math.sin(time * 1.6 + node.wobble + i) * 2;
    ctx.beginPath();
    ctx.moveTo(node.x + i * 4, node.y + 6);
    ctx.quadraticCurveTo(node.x + i * 4 + bend, node.y - 4, node.x + i * 5 + bend * 1.6, node.y - 11);
    ctx.stroke();
  }
}

function drawCampfire(ctx, s, time) {
  shadow(ctx, s.x, s.y + 10, 30, 9);
  ctx.fillStyle = PALETTE.rockDark;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 10, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.trunk;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s.x - 12, s.y + 6);
  ctx.lineTo(s.x + 12, s.y - 2);
  ctx.moveTo(s.x + 12, s.y + 6);
  ctx.lineTo(s.x - 12, s.y - 2);
  ctx.stroke();
  const flicker = Math.sin(time * 11 + s.x) * 3 + Math.sin(time * 23 + s.y) * 2;
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath();
  ctx.moveTo(s.x - 11, s.y + 2);
  ctx.quadraticCurveTo(s.x - 4, s.y - 16 + flicker, s.x, s.y - 26 + flicker);
  ctx.quadraticCurveTo(s.x + 5, s.y - 15 - flicker, s.x + 11, s.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.moveTo(s.x - 6, s.y + 2);
  ctx.quadraticCurveTo(s.x, s.y - 12 + flicker * 0.6, s.x + 6, s.y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawWall(ctx, s) {
  shadow(ctx, s.x, s.y + 14, 28, 8);
  const hurt = s.maxHealth ? 1 - s.health / s.maxHealth : 0;
  // Sharpened log stakes: pointed tops read as a palisade, not a barrel.
  for (let i = -1; i <= 1; i += 1) {
    const lx = s.x + i * 14;
    ctx.fillStyle = i === 0 ? '#7d5a38' : '#6b4a2f';
    ctx.fillRect(lx - 6, s.y - 26, 12, 38);
    ctx.beginPath();
    ctx.moveTo(lx - 6, s.y - 26);
    ctx.lineTo(lx, s.y - 36);
    ctx.lineTo(lx + 6, s.y - 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 26, 12, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, s.y - 24);
    ctx.lineTo(lx, s.y + 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#593d24';
  ctx.fillRect(s.x - 22, s.y - 12, 44, 5);
  ctx.fillRect(s.x - 22, s.y + 2, 44, 5);
  if (hurt > 0.3) {
    ctx.strokeStyle = 'rgba(20,10,4,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(s.x - 6, s.y - 20);
    ctx.lineTo(s.x + 2, s.y - 4);
    ctx.lineTo(s.x - 3, s.y + 6);
    ctx.stroke();
  }
}

function drawSpikes(ctx, s) {
  shadow(ctx, s.x, s.y + 9, 24, 7);
  ctx.fillStyle = '#5d4429';
  ctx.fillRect(s.x - 20, s.y + 2, 40, 6);
  ctx.fillStyle = '#c8b18a';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(s.x + i * 9 - 4, s.y + 3);
    ctx.lineTo(s.x + i * 9, s.y - 15);
    ctx.lineTo(s.x + i * 9 + 4, s.y + 3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLantern(ctx, s, time) {
  shadow(ctx, s.x, s.y + 10, 14, 5);
  ctx.fillStyle = '#4a3823';
  ctx.fillRect(s.x - 3, s.y - 30, 6, 38);
  ctx.fillRect(s.x - 3, s.y - 34, 16, 4);
  const glow = 0.75 + Math.sin(time * 7 + s.x) * 0.12;
  ctx.fillStyle = `rgba(255, 196, 84, ${glow})`;
  ctx.fillRect(s.x + 6, s.y - 30, 10, 13);
  ctx.strokeStyle = '#2c2114';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(s.x + 6, s.y - 30, 10, 13);
}

function drawStructure(ctx, s, time) {
  if (s.kind === 'campfire') drawCampfire(ctx, s, time);
  else if (s.kind === 'wall') drawWall(ctx, s);
  else if (s.kind === 'spikes') drawSpikes(ctx, s);
  else if (s.kind === 'lantern') drawLantern(ctx, s, time);
}

export function drawPlayer(ctx, player, time) {
  const bob = Math.sin(player.walkPhase) * (Math.abs(player.vx) + Math.abs(player.vy) > 4 ? 2 : 0.6);
  shadow(ctx, player.x, player.y + 20, 19, 7);
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(1.32, 1.32);
  ctx.translate(-player.x, -player.y);
  if (player.swingTimer > 0) {
    const progress = 1 - player.swingTimer / PLAYER.swingSeconds;
    const angle = player.aim - PLAYER.swingArc / 2 + PLAYER.swingArc * progress;
    ctx.strokeStyle = 'rgba(255, 244, 200, 0.95)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.swingRange * 0.66, angle - 0.65, angle + 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#d8c49a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(player.x + Math.cos(angle) * 34, player.y + Math.sin(angle) * 34);
    ctx.stroke();
  }
  const hurt = player.hurtTimer > 0.2;
  ctx.fillStyle = hurt ? '#c65b4e' : PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(player.x - 11, player.y + 14 + bob * 0.3);
  ctx.quadraticCurveTo(player.x - 13, player.y - 8, player.x, player.y - 12 + bob * 0.4);
  ctx.quadraticCurveTo(player.x + 13, player.y - 8, player.x + 11, player.y + 14 + bob * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.fillRect(player.x - 11, player.y + 10 + bob * 0.3, 22, 4);
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 14 + bob * 0.4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurt ? '#c65b4e' : PALETTE.cloakDark;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 16 + bob * 0.4, 9, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  // The hand lantern: Wren's namesake light, always with her.
  const lx = player.x + player.facing * 15;
  const ly = player.y + 2 + bob * 0.5;
  ctx.strokeStyle = '#2c2114';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(lx - 4, ly - 5, 8, 10);
  ctx.fillStyle = `rgba(255, 205, 92, ${0.8 + Math.sin(time * 9) * 0.15})`;
  ctx.fillRect(lx - 3, ly - 4, 6, 8);
  if (player.hasAxe) {
    const hx = player.x - player.facing * 9;
    const hy = player.y + 5;
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - player.facing * 7, hy - 13);
    ctx.stroke();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(hx - player.facing * 7, hy - 16);
    ctx.lineTo(hx - player.facing * 15, hy - 11);
    ctx.lineTo(hx - player.facing * 7, hy - 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawWolf(ctx, wolf, time, daylight) {
  const run = Math.sin(wolf.phase) * 3;
  shadow(ctx, wolf.x, wolf.y + 12, 24, 7);
  ctx.fillStyle = wolf.flash > 0 ? '#e8e2f2' : PALETTE.wolf;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.flash > 0 ? '#ffffff' : PALETTE.wolfLight;
  ctx.beginPath();
  ctx.ellipse(wolf.x - wolf.facing * 4, wolf.y - 4, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = wolf.flash > 0 ? '#e8e2f2' : PALETTE.wolf;
  ctx.lineWidth = 4;
  for (const leg of [-14, 12]) {
    ctx.beginPath();
    ctx.moveTo(wolf.x + leg, wolf.y + 8);
    ctx.lineTo(wolf.x + leg + run * (leg < 0 ? 1 : -1), wolf.y + 16);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(wolf.x - wolf.facing * 22, wolf.y - 4);
  ctx.quadraticCurveTo(wolf.x - wolf.facing * 32, wolf.y - 10, wolf.x - wolf.facing * 34, wolf.y - 2 + run * 0.4);
  ctx.stroke();
  const hx = wolf.x + wolf.facing * 24;
  const hy = wolf.y - 6;
  ctx.fillStyle = wolf.flash > 0 ? '#e8e2f2' : PALETTE.wolf;
  ctx.beginPath();
  ctx.arc(hx, hy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 6, hy - 7);
  ctx.lineTo(hx - 3, hy - 15);
  ctx.lineTo(hx + 1, hy - 7);
  ctx.moveTo(hx + 3, hy - 7);
  ctx.lineTo(hx + 7, hy - 14);
  ctx.lineTo(hx + 9, hy - 6);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(hx + wolf.facing * 9, hy + 3, 7, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Amber eyes with a halo: the threat must read at a glance, even in
  // the dark at the edge of the firelight.
  const halo = ctx.createRadialGradient(hx + wolf.facing * 5, hy - 2, 0, hx + wolf.facing * 5, hy - 2, 15);
  halo.addColorStop(0, `rgba(255, 176, 58, ${daylight < 0.4 ? 0.5 : 0.22})`);
  halo.addColorStop(1, 'rgba(255, 176, 58, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(hx + wolf.facing * 5, hy - 2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.eye;
  ctx.beginPath();
  ctx.arc(hx + wolf.facing * 2, hy - 2, 2.6, 0, Math.PI * 2);
  ctx.arc(hx + wolf.facing * 8, hy - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(hx + wolf.facing * 2, hy - 2, 1.1, 0, Math.PI * 2);
  ctx.arc(hx + wolf.facing * 8, hy - 2, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 170, 220, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y - 3, 23, 11, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  if (wolf.health < WOLF.health) {
    ctx.fillStyle = 'rgba(10,10,14,0.65)';
    ctx.fillRect(wolf.x - 18, wolf.y - 30, 36, 5);
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(wolf.x - 17, wolf.y - 29, 34 * Math.max(0, wolf.health / WOLF.health), 3);
  }
}

function drawGhost(ctx, build, recipe, mouseWorld, player) {
  if (!build.open || recipe.tool) return;
  ctx.strokeStyle = 'rgba(244, 236, 216, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = build.ghostValid ? '#8fd07a' : '#e5534b';
  ctx.beginPath();
  ctx.arc(mouseWorld.x, mouseWorld.y, recipe.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = build.ghostValid ? '#d6ffb8' : '#ff9a8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(mouseWorld.x, mouseWorld.y, recipe.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.95;
  drawStructure(ctx, { kind: recipe.id, x: mouseWorld.x, y: mouseWorld.y, radius: recipe.radius, health: recipe.health, maxHealth: recipe.health, light: recipe.light || 0 }, 0);
  ctx.globalAlpha = 1;
}

function drawPrompt(ctx, player, time) {
  const node = player.nearNode;
  if (!node) return;
  const labels = { tree: 'E — Chop wood', rock: 'E — Break stone', bush: 'E — Pick berries', grass: 'E — Gather fiber' };
  const text = labels[node.kind];
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 22;
  const x = node.x - w / 2;
  const y = node.y - 74 + Math.sin(time * 3) * 2;
  ctx.fillStyle = 'rgba(16, 26, 18, 0.88)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(text, node.x, y + 18);
}

export function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.t));
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(10,16,10,0.65)';
    ctx.fillText(p.text, p.x + 1, p.y - (1.6 - p.t) * 34 + 1);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y - (1.6 - p.t) * 34);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, camera, time, daylight, world) {
  // Fireflies drift at night; embers rise from every lit fire.
  if (daylight < 0.45) {
    ctx.fillStyle = 'rgba(255, 226, 130, 0.8)';
    for (let i = 0; i < 36; i += 1) {
      const x = camera.x + ((i * 173 + Math.sin(time * 0.4 + i * 2.1) * 60 + time * (4 + (i % 5))) % VIEW.width);
      const y = camera.y + ((i * 211 + Math.cos(time * 0.5 + i * 1.7) * 40) % VIEW.height);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.8 + i));
      ctx.globalAlpha = twinkle * (0.45 - daylight);
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(255, 170, 70, 0.85)';
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    for (let i = 0; i < 7; i += 1) {
      const rise = ((time * (14 + i * 3) + i * 17) % 46);
      ctx.globalAlpha = 1 - rise / 46;
      ctx.beginPath();
      ctx.arc(s.x + Math.sin(time * 3 + i * 2.4) * 7, s.y - 14 - rise, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

const darkness = document.createElement('canvas');
darkness.width = VIEW.width;
darkness.height = VIEW.height;

export function drawLighting(ctx, camera, player, world, daylight, time) {
  const alpha = (1 - daylight) * 0.84;
  if (alpha > 0.02) {
    const d = darkness.getContext('2d');
    d.clearRect(0, 0, VIEW.width, VIEW.height);
    d.globalCompositeOperation = 'source-over';
    d.fillStyle = `rgba(7, 11, 26, ${alpha})`;
    d.fillRect(0, 0, VIEW.width, VIEW.height);
    d.globalCompositeOperation = 'destination-out';
    const cut = (wx, wy, r, strength) => {
      const x = wx - camera.x;
      const y = wy - camera.y;
      const grad = d.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(0.65, `rgba(0,0,0,${strength * 0.55})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = grad;
      d.beginPath();
      d.arc(x, y, r, 0, Math.PI * 2);
      d.fill();
    };
    cut(player.x, player.y, 175, 0.92);
    for (const s of world.structures) {
      if (s.light) cut(s.x, s.y, s.light, 0.95);
    }
    ctx.drawImage(darkness, camera.x, camera.y);
  }
  // Warm additive glow so firelight reads even at dusk.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = (wx, wy, r, a) => {
    const grad = ctx.createRadialGradient(wx, wy, 0, wx, wy, r);
    grad.addColorStop(0, `rgba(255, 176, 72, ${a})`);
    grad.addColorStop(1, 'rgba(255, 176, 72, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(wx, wy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const base = 0.1 + (1 - daylight) * 0.16;
  glow(player.x, player.y, 90, base);
  for (const s of world.structures) {
    if (s.light) glow(s.x, s.y, s.light * 0.75, base + 0.05 + Math.sin(time * 8 + s.x) * 0.015);
  }
  ctx.restore();
}

export function drawWorld(ctx, ground, camera, world, player, wolves, build, recipe, mouseWorld, popups, daylight, time) {
  ctx.drawImage(ground, camera.x, camera.y, VIEW.width, VIEW.height, camera.x, camera.y, VIEW.width, VIEW.height);
  const inView = (x, y, pad = 90) => x > camera.x - pad && x < camera.x + VIEW.width + pad && y > camera.y - pad && y < camera.y + VIEW.height + pad;
  const drawables = [];
  for (const node of world.nodes) {
    if (!inView(node.x, node.y)) continue;
    drawables.push({ y: node.y, draw: () => {
      if (node.kind === 'tree') drawTree(ctx, node, time);
      else if (node.kind === 'rock') drawRock(ctx, node);
      else if (node.kind === 'bush') drawBush(ctx, node, time);
      else drawGrass(ctx, node, time);
    } });
  }
  for (const s of world.structures) {
    if (!inView(s.x, s.y)) continue;
    drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, time) });
  }
  for (const wolf of wolves) {
    if (!inView(wolf.x, wolf.y)) continue;
    drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, time, daylight) });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawGhost(ctx, build, recipe, mouseWorld, player);
  drawPrompt(ctx, player, time);
  drawParticles(ctx, camera, time, daylight, world);
  drawLighting(ctx, camera, player, world, daylight, time);
  drawPopups(ctx, popups);
}

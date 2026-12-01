// Everything the player reads at a glance: body bars, the day clock,
// inventory, minimap, objective, build menu and the full-screen cards.
import { CYCLE_SECONDS, FONT, NIGHTS_TO_WIN, PALETTE, PLAYER, RECIPES, VIEW, WORLD } from './config.js';
import { canAfford, costText } from './building.js';
import { phaseName } from './survival.js';
import { POND } from './world.js';

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(16, 26, 18, ${alpha})`;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, color, label, value) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.75)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  const filled = Math.max(0, Math.min(1, fraction)) * (w - 4);
  if (filled > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, filled, h - 4, 3);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.round(value)}`, x + 8, y + h - 5);
}

function drawBodyBars(ctx, player) {
  panel(ctx, 16, 14, 252, 116);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('WREN · LANTERN KEEPER', 28, 36);
  bar(ctx, 28, 44, 228, 19, player.health / PLAYER.maxHealth, PALETTE.health, '♥ Health', player.health);
  bar(ctx, 28, 67, 228, 19, player.hunger / PLAYER.maxHunger, PALETTE.hunger, 'Hunger', player.hunger);
  ctx.fillStyle = 'rgba(8, 12, 8, 0.75)';
  ctx.beginPath();
  ctx.roundRect(28, 90, 228, 13, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.stamina;
  ctx.beginPath();
  ctx.roundRect(30, 92, Math.max(0, Math.min(1, player.stamina / PLAYER.maxStamina)) * 224, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#10240f';
  ctx.font = `bold 9.5px ${FONT}`;
  ctx.fillText('Stamina', 36, 100);
  if (player.hunger < 25) {
    ctx.fillStyle = '#ffb03a';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('Hungry — press Q to eat berries', 28, 124);
  } else if (player.resting) {
    ctx.fillStyle = '#9fe8a8';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('Resting by the fire — health returns', 28, 124);
  }
}

function drawDayClock(ctx, state) {
  panel(ctx, VIEW.width / 2 - 150, 14, 300, 86);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText(`Day ${state.day} · ${phaseName(state.cycleT)}`, VIEW.width / 2, 42);
  const x0 = VIEW.width / 2 - 128;
  const w = 256;
  ctx.fillStyle = 'rgba(8,12,8,0.75)';
  ctx.beginPath();
  ctx.roundRect(x0, 52, w, 12, 6);
  ctx.fill();
  const grad = ctx.createLinearGradient(x0, 0, x0 + w, 0);
  grad.addColorStop(0, '#f2a65a');
  grad.addColorStop(0.25, '#ffd23c');
  grad.addColorStop(0.5, '#e07a4a');
  grad.addColorStop(0.62, '#2c3a6e');
  grad.addColorStop(1, '#1b2447');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x0 + 2, 54, w - 4, 8, 4);
  ctx.fill();
  const t = state.cycleT / CYCLE_SECONDS;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + 4 + t * (w - 8), 58, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`Survive ${NIGHTS_TO_WIN} nights · score ${state.score}`, VIEW.width / 2, 92);
}

function drawResourceIcon(ctx, kind, cx, cy) {
  if (kind === 'wood') {
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(cx - 12, cy - 4, 24, 8);
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy, 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 6);
    ctx.lineTo(cx - 5, cy - 8);
    ctx.lineTo(cx + 6, cy - 10);
    ctx.lineTo(cx + 12, cy + 2);
    ctx.lineTo(cx + 8, cy + 7);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'berry') {
    ctx.fillStyle = PALETTE.berry;
    for (const [dx, dy] of [[-6, 2], [5, -3], [0, 6], [7, 5]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#38683a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx + 3, cy - 10);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7fb85c';
    ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 6, cy + 8);
      ctx.quadraticCurveTo(cx + i * 6 + 2, cy, cx + i * 7, cy - 9);
      ctx.stroke();
    }
  }
}

function drawInventory(ctx, player) {
  const kinds = ['wood', 'stone', 'berry', 'fiber'];
  const labels = { wood: 'Wood', stone: 'Stone', berry: 'Berry · Q', fiber: 'Fiber' };
  const slotW = 92;
  const totalW = slotW * kinds.length + (player.hasAxe ? 92 : 0) + 18;
  const x0 = VIEW.width / 2 - totalW / 2;
  const y = VIEW.height - 86;
  panel(ctx, x0 - 8, y - 8, totalW + 16, 80);
  ctx.textAlign = 'center';
  kinds.forEach((kind, i) => {
    const cx = x0 + i * slotW + slotW / 2;
    ctx.strokeStyle = 'rgba(201,168,106,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - 38, y, 76, 62, 8);
    ctx.stroke();
    drawResourceIcon(ctx, kind, cx, y + 22);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(`× ${player.inventory[kind]}`, cx, y + 52);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(labels[kind], cx, y + 64);
  });
  if (player.hasAxe) {
    const cx = x0 + kinds.length * slotW + 46;
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - 38, y, 76, 62, 8);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 8, y + 34);
    ctx.lineTo(cx + 8, y + 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.rock;
    ctx.fillRect(cx + 4, y + 6, 12, 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('Stone Axe', cx, y + 54);
  }
}

function drawMinimap(ctx, player, wolves, world) {
  const w = 172;
  const h = 116;
  const x = VIEW.width - w - 16;
  const y = 14;
  panel(ctx, x, y, w, h);
  const sx = (wx) => x + 8 + (wx / WORLD.width) * (w - 16);
  const sy = (wy) => y + 8 + (wy / WORLD.height) * (h - 16);
  ctx.fillStyle = '#2f5527';
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.pond;
  ctx.beginPath();
  ctx.ellipse(sx(POND.x), sy(POND.y), (POND.rx / WORLD.width) * (w - 16), (POND.ry / WORLD.height) * (h - 16), 0, 0, Math.PI * 2);
  ctx.fill();
  for (const s of world.structures) {
    ctx.fillStyle = s.kind === 'campfire' ? '#ffb03a' : '#d8c49a';
    ctx.fillRect(sx(s.x) - 2.5, sy(s.y) - 2.5, 5, 5);
  }
  ctx.fillStyle = '#ff5a4e';
  for (const wolf of wolves) {
    ctx.beginPath();
    ctx.arc(sx(wolf.x), sy(wolf.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(player.x), sy(player.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('HOLLOW MAP · red = fangs', x + 10, y + h - 6);
}

function drawObjective(ctx, objective, message) {
  panel(ctx, 16, VIEW.height - 86, 360, 72);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('NEXT STEP', 28, VIEW.height - 62);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `14px ${FONT}`;
  const words = objective.split(' ');
  let line = '';
  let ly = VIEW.height - 42;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > 332) {
      ctx.fillText(line, 28, ly);
      ly += 17;
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  ctx.fillText(line, 28, ly);
  if (message) {
    ctx.fillStyle = '#9fe8a8';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(message, 28, VIEW.height - 98);
  }
}

function drawControlsHint(ctx) {
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244,236,216,0.82)';
  ctx.font = `12.5px ${FONT}`;
  ctx.fillText('WASD move · Shift sprint · E gather · Mouse aim + click swing', VIEW.width - 18, VIEW.height - 54);
  ctx.fillText('B build · 1–5 pick · Q eat · H help · P pause · R restart · M mute', VIEW.width - 18, VIEW.height - 34);
}

export function buildPanelRects() {
  const x = VIEW.width - 316;
  const y = 150;
  return RECIPES.map((_, i) => ({ x: x + 12, y: y + 44 + i * 62, w: 276, h: 54 }));
}

function drawBuildPanel(ctx, build, player) {
  const x = VIEW.width - 316;
  const y = 150;
  panel(ctx, x, y, 300, 44 + RECIPES.length * 62 + 44, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('BUILD & CRAFT  (B to close)', x + 14, y + 28);
  const rects = buildPanelRects();
  RECIPES.forEach((recipe, i) => {
    const r = rects[i];
    const afford = canAfford(player, recipe);
    ctx.fillStyle = i === build.selected ? 'rgba(255,210,60,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = i === build.selected ? '#ffd23c' : 'rgba(201,168,106,0.45)';
    ctx.lineWidth = i === build.selected ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = afford ? PALETTE.text : '#9a8f74';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`${recipe.key}  ${recipe.name}`, r.x + 10, r.y + 20);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = afford ? '#9fe8a8' : '#e58a7a';
    ctx.fillText(recipe.tool && player.hasAxe ? 'crafted' : costText(recipe), r.x + 10, r.y + 38);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11.5px ${FONT}`;
    ctx.fillText(recipe.blurb, r.x + 10, r.y + 50);
  });
  ctx.fillStyle = build.ghostValid ? '#9fe8a8' : '#ffb03a';
  ctx.font = `bold 13.5px ${FONT}`;
  ctx.fillText(build.ghostReason, x + 14, y + 44 + RECIPES.length * 62 + 24);
}

export function drawHud(ctx, state, player, wolves, world, build, objective, message) {
  drawBodyBars(ctx, player);
  drawDayClock(ctx, state);
  drawMinimap(ctx, player, wolves, world);
  drawInventory(ctx, player);
  drawObjective(ctx, objective, message);
  drawControlsHint(ctx);
  if (build.open) drawBuildPanel(ctx, build, player);
  if (state.bannerTimer > 0 && state.banner) {
    const alpha = Math.min(1, state.bannerTimer);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = 'rgba(8,12,8,0.55)';
    ctx.fillText(state.banner, VIEW.width / 2 + 2, 158);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(state.banner, VIEW.width / 2, 156);
    ctx.globalAlpha = 1;
  }
}

export function hitRect(rect, point) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export const TITLE_BUTTONS = {
  start: { x: VIEW.width / 2 - 150, y: 452, w: 300, h: 58 },
  help: { x: VIEW.width / 2 - 150, y: 524, w: 300, h: 48 },
};
export const END_BUTTON = { x: VIEW.width / 2 - 150, y: 500, w: 300, h: 58 };

function drawButton(ctx, rect, label, primary = true) {
  ctx.fillStyle = primary ? 'rgba(255, 176, 58, 0.92)' : 'rgba(22, 38, 26, 0.92)';
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = primary ? '#2c1e08' : PALETTE.text;
  ctx.font = `bold 21px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 7);
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('LANTERN HOLLOW', VIEW.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `21px ${FONT}`;
  ctx.fillText('Gather by day. Build by dusk. Keep the fire lit for five nights.', VIEW.width / 2, 190);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WASD move · E gather · B build · Q eat · mouse aims your swing', VIEW.width / 2, 224);
  ctx.fillText('Gloomfangs hunt after dark — firelight, walls and thorn spikes answer them.', VIEW.width / 2, 248);
  panel(ctx, VIEW.width / 2 - 300, 278, 600, 140, 0.9);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `15px ${FONT}`;
  const lines = [
    '1 · Chop trees, break rocks, pick berries and fiber (hold E).',
    '2 · Press B: campfire first, then walls, spikes and a lantern.',
    '3 · Eat berries with Q; rest by the fire to heal. Hunger kills too.',
    '4 · At night, swing at fangs (click / Space) and mind the minimap.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2 - 272, 312 + i * 26));
  drawButton(ctx, TITLE_BUTTONS.start, '▶  LIGHT THE LANTERN');
  drawButton(ctx, TITLE_BUTTONS.help, 'HOW TO PLAY  (H)', false);
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Best score so far: ${best}`, VIEW.width / 2, 610);
  }
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 340, 110, 680, 500, 0.96);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('HOW TO SURVIVE', VIEW.width / 2 - 300, 162);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${FONT}`;
  const lines = [
    'Move — WASD / arrows. Sprint — Shift (drains stamina and hunger).',
    'Gather — hold E beside a tree, rock, berry bush or grass tuft.',
    'Swing — mouse aims, click or Space swings. Fangs flash when hit.',
    'Eat — Q or F. Berries restore hunger; by a fire they roast for more.',
    'Build — B opens the menu, 1–5 or click picks, mouse places, click builds.',
    'Campfire — light that slows fangs, heals you while you rest nearby.',
    'Walls block fangs (they chew through). Spikes wound what crosses.',
    'Lantern posts widen your safe light. A stone axe gathers 2× faster.',
    'Win — see dawn after night 5. Lose — health reaches zero.',
    'Pause — P / Esc. Restart — R. Mute — M. This help — H.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2 - 300, 206 + i * 34));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Click anywhere or press H to return.', VIEW.width / 2 - 300, 580);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P or Esc to resume · R to restart · H for help', VIEW.width / 2, VIEW.height / 2 + 28);
}

export function drawEnd(ctx, state, player) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const won = state.outcome === 'won';
  ctx.fillStyle = won ? '#9fe8a8' : '#ff8a7a';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(won ? 'THE LANTERN STILL BURNS' : 'THE HOLLOW GOES DARK', VIEW.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(
    won ? 'Five nights survived. Wren keeps her hollow.' : `Wren fell on day ${state.day}. The fangs keep the hollow tonight.`,
    VIEW.width / 2, 252,
  );
  ctx.fillStyle = '#ffd23c';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`SCORE ${state.score}`, VIEW.width / 2, 310);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  ctx.fillText(
    `Days reached ${state.day} · gathered ${state.stats.gathered} · built ${state.stats.built} · fangs down ${state.stats.fangsDown} · meals ${state.stats.meals}`,
    VIEW.width / 2, 350,
  );
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`Health ${Math.round(player.health)} · hunger ${Math.round(player.hunger)} · wood ${player.inventory.wood} · stone ${player.inventory.stone} · berries ${player.inventory.berry}`, VIEW.width / 2, 380);
  drawButton(ctx, END_BUTTON, '↻  TRY ANOTHER NIGHT');
}

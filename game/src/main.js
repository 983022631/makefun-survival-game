// Lantern Hollow boot and loop: title, play, pause, help and the two
// endings, around the world, survival, entity, building and HUD modules.
import {
  playBuild, playDawn, playDenied, playEat, playGather, playGrowl, playHurt,
  playNight, playSwing, playWolfDown, createAudio, startAudio,
} from './audio.js';
import { RECIPES, STEP, VIEW, BEST_KEY } from './config.js';
import { swingAt, updatePlayer, updateWolves } from './entities.js';
import { buildPanelRects, drawEnd, drawHelp, drawHud, drawPause, drawTitle, END_BUTTON, hitRect, TITLE_BUTTONS } from './hud.js';
import { createInput, PRESS } from './input.js';
import { createRandom, seedFromQuery } from './random.js';
import { createCamera, drawWorld, paintGround, screenToWorld, updateCamera } from './render.js';
import { applyShotPreset } from './shots.js';
import { createSurvivalState, daylightAt, eatBerry, objectiveFor, updateSurvival } from './survival.js';
import { createBuildState, tryBuild, updateGhost } from './building.js';
import { createWorld, CLEARING, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = seedFromQuery(params);

const input = createInput(canvas);
const audio = createAudio();
const ground = paintGround();
const camera = createCamera();

let viewScale = 1;
let viewOffsetX = 0;
let viewOffsetY = 0;

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewOffsetX = (canvas.width - VIEW.width * viewScale) / 2;
  viewOffsetY = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function toLogical(point) {
  return { x: (point.x - viewOffsetX) / viewScale, y: (point.y - viewOffsetY) / viewScale };
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    if (score > loadBest()) window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage may be unavailable; the game plays the same without it.
  }
}

function newGame() {
  const random = createRandom(seed);
  const world = createWorld(random);
  const game = {
    random,
    world,
    player: null,
    wolves: [],
    state: createSurvivalState(),
    build: createBuildState(),
    screen: 'title',
    helpReturn: 'title',
    shotMode: false,
    popups: [],
    message: '',
    messageTimer: 0,
    mouseWorld: { x: CLEARING.x, y: CLEARING.y },
    best: loadBest(),
  };
  game.player = {
    x: CLEARING.x, y: CLEARING.y, vx: 0, vy: 0, facing: 1, aim: 0,
    health: 100, hunger: 82, stamina: 100, sprinting: false, resting: false,
    walkPhase: 0, gatherTimer: 0, swingTimer: 0, swingCooldown: 0, hurtTimer: 0,
    hasAxe: false, nearNode: null,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0 },
  };
  return game;
}

let game = newGame();
applyShotPreset(params.get('shot'), game);
updateCamera(camera, game.player);

function setMessage(text, seconds = 3.4) {
  game.message = text;
  game.messageTimer = seconds;
}

function addPopup(text, x, y, color = '#ffe9b0') {
  game.popups.push({ text, x, y, t: 1.6, color });
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'gather') {
      playGather(audio, e.resource);
      const names = { wood: '+1 Wood', stone: '+1 Stone', berry: '+1 Berry', fiber: '+1 Fiber' };
      addPopup(names[e.resource], e.x, e.y - 30);
    } else if (e.type === 'swing') playSwing(audio, false);
    else if (e.type === 'swingHit') playSwing(audio, true);
    else if (e.type === 'hitWolf') addPopup(`−${e.damage}`, e.x, e.y - 26, '#ff9a8a');
    else if (e.type === 'wolfDown') {
      playWolfDown(audio);
      addPopup('Gloomfang down! +1 Berry', e.x, e.y - 30, '#9fe8a8');
    } else if (e.type === 'playerHurt') {
      playHurt(audio);
      addPopup('Bitten!', e.x, e.y - 34, '#ff8a7a');
    } else if (e.type === 'growl') playGrowl(audio);
    else if (e.type === 'built') {
      playBuild(audio);
      addPopup(`${e.name} built`, e.x, e.y - 34, '#9fe8a8');
      setMessage(`${e.name} built — the camp grows safer`);
    } else if (e.type === 'crafted') {
      playBuild(audio);
      addPopup(`${e.name} crafted!`, e.x, e.y - 40, '#ffd23c');
      setMessage('Stone Axe ready: faster gathering, harder swings');
    } else if (e.type === 'buildDenied') {
      playDenied(audio);
      setMessage(e.reason);
    } else if (e.type === 'hungry') {
      setMessage('Hunger is biting — eat berries (Q) or roast some by the fire');
    }
    else if (e.type === 'wallHit') addPopup('Wall chewed!', e.x, e.y - 34, '#ffb03a');
    else if (e.type === 'structureDown') addPopup('A build crumbled!', e.x, e.y - 30, '#ff8a7a');
    else if (e.type === 'dawn') playDawn(audio);
    else if (e.type === 'nightfall') playNight(audio);
  }
}

function startPlay() {
  startAudio(audio);
  const fresh = newGame();
  fresh.screen = 'playing';
  game = fresh;
  updateCamera(camera, game.player);
  status.textContent = 'Day 1. Gather wood and stone, then build a campfire before dark.';
  setMessage('Gather 3 wood + 2 stone, then press B for a campfire');
}

function endRun() {
  saveBest(game.state.score);
  game.best = loadBest();
  game.screen = 'ended';
  status.textContent = game.state.outcome === 'won'
    ? `You survived five nights with a score of ${game.state.score}.`
    : `The hollow went dark on day ${game.state.day}. Score ${game.state.score}.`;
}

function handlePresses(presses, click) {
  if (presses & PRESS.mute) audio.muted = !audio.muted;
  if (game.screen === 'title') {
    if (hitRect(TITLE_BUTTONS.start, click) || (presses & PRESS.confirm)) startPlay();
    else if (hitRect(TITLE_BUTTONS.help, click) || (presses & PRESS.help)) {
      game.helpReturn = 'title';
      game.screen = 'help';
    }
    return;
  }
  if (game.screen === 'help') {
    // Help returns to wherever it was opened from, so reading the rules
    // mid-run never throws the run away.
    if (click || (presses & (PRESS.help | PRESS.pause | PRESS.confirm))) game.screen = game.helpReturn;
    return;
  }
  if (game.screen === 'ended') {
    if (hitRect(END_BUTTON, click) || (presses & (PRESS.confirm | PRESS.restart))) startPlay();
    return;
  }
  if (presses & PRESS.help) {
    game.helpReturn = game.screen === 'paused' ? 'paused' : 'playing';
    game.screen = 'help';
    return;
  }
  if (presses & PRESS.pause) {
    if (game.build.open && game.screen === 'playing') game.build.open = false;
    else game.screen = game.screen === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (game.screen !== 'playing') return;
  if (presses & PRESS.restart) {
    startPlay();
    return;
  }
  if (presses & PRESS.build) game.build.open = !game.build.open;
  if (input.takeRightClick()) game.build.open = false;
  const choice = input.takeBuildChoice();
  if (choice >= 0) {
    game.build.selected = choice;
    game.build.open = true;
  }
  const wheel = input.takeWheel();
  if (wheel !== 0 && game.build.open) {
    game.build.selected = (game.build.selected + wheel + RECIPES.length) % RECIPES.length;
  }
  if (presses & PRESS.eat) {
    const result = eatBerry(game.player, game.world, game.state);
    if (result.startsWith('No berries')) setMessage(result);
    else {
      playEat(audio);
      setMessage(result);
    }
  }
  if (click) {
    const rects = buildPanelRects();
    let picked = -1;
    if (game.build.open) rects.forEach((r, i) => { if (hitRect(r, click)) picked = i; });
    if (picked >= 0) {
      game.build.selected = picked;
    } else if (game.build.open) {
      const events = [];
      tryBuild(game.build, game.player, game.world, game.state, game.mouseWorld, events);
      handleEvents(events);
    } else if (presses & PRESS.swing) {
      const events = [];
      swingAt(game.player, game.wolves, game.state, events);
      handleEvents(events);
    }
  } else if (presses & PRESS.swing) {
    const events = [];
    swingAt(game.player, game.wolves, game.state, events);
    handleEvents(events);
  }
}

function step(dt) {
  const events = [];
  const mouseLogical = toLogical(input.mouse);
  game.mouseWorld = screenToWorld(camera, mouseLogical.x, mouseLogical.y);
  game.player.aim = Math.atan2(game.mouseWorld.y - game.player.y, game.mouseWorld.x - game.player.x);
  updateWorld(game.world, dt);
  updatePlayer(game.player, input, game.world, game.state, dt, events);
  updateSurvival(game.state, game.player, game.wolves, game.world, game.random, dt, events);
  updateWolves(game.wolves, game.player, game.world, game.state, dt, events);
  if (game.build.open) updateGhost(game.build, game.player, game.world, game.mouseWorld);
  handleEvents(events);
  for (let i = game.popups.length - 1; i >= 0; i -= 1) {
    game.popups[i].t -= dt;
    if (game.popups[i].t <= 0) game.popups.splice(i, 1);
  }
  if (game.messageTimer > 0) game.messageTimer -= dt;
  updateCamera(camera, game.player);
  if (game.state.outcome) endRun();
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1410';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOffsetX, viewOffsetY);
  const daylight = daylightAt(game.state.cycleT);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, ground, camera, game.world, game.player, game.wolves, game.build,
    RECIPES[game.build.selected], game.mouseWorld, game.popups, daylight, game.world.time);
  ctx.restore();
  if (game.screen === 'title') {
    drawHud(ctx, game.state, game.player, game.wolves, game.world, game.build,
      objectiveFor(game.state, game.player, game.world), '');
    drawTitle(ctx, game.best);
  } else if (game.screen === 'help') {
    drawHelp(ctx);
  } else {
    drawHud(ctx, game.state, game.player, game.wolves, game.world, game.build,
      objectiveFor(game.state, game.player, game.world), game.messageTimer > 0 ? game.message : '');
    if (game.screen === 'paused') drawPause(ctx);
    if (game.screen === 'ended') drawEnd(ctx, game.state, game.player);
  }
}

let last = performance.now();
let accumulator = 0;
let shotFrames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.12, (now - last) / 1000);
  last = now;
  const presses = input.takePresses();
  const rawClick = input.takeClick();
  const click = rawClick ? toLogical(rawClick) : null;
  if (game.shotMode) {
    render();
    shotFrames += 1;
    if (shotFrames === 3) window.__shotReady = true;
    return;
  }
  handlePresses(presses, click);
  if (game.screen === 'playing') {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
      if (game.screen !== 'playing') break;
    }
  } else {
    updateCamera(camera, game.player);
  }
  render();
}

requestAnimationFrame(frame);

// Boot and the loop. The canvas keeps the 1280 x 800 stage letterboxed in the window; the world
// advances in fixed steps from the held button and the queued commands; sounds the rules asked
// for are played; the scene is painted every frame. P pauses, L opens the day log (and pauses).
//
// ?seed=N fixes the lake's randomness. ?shot=fight|bite|landed|ledger (&seed=N) stages that scene
// from a real autopiloted day instead of running the loop and sets window.__shotReady.
import { STEP, VIEW } from './config.js';
import { buyItem, changeDepth, changeSpot, createWorld, nextDay, selectLure, stepWorld } from './rules/world.js';
import { drawScene } from './paint/scene.js';
import { createInput } from './ui/input.js';
import { createAudio } from './ui/audio.js';
import { stageShot } from './play/shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/** Size the canvas to the window and set the transform that maps the stage into it. */
function fitStage() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const scale = Math.min(w / VIEW.width, h / VIEW.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081018';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ((w - VIEW.width * scale) / 2) * dpr, ((h - VIEW.height * scale) / 2) * dpr);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
}

function paint(state, ui) {
  fitStage();
  drawScene(ctx, state, ui);
  ctx.restore();
}

function runShot(name) {
  const world = stageShot(name, seed);
  let frames = 0;
  function frame() {
    paint(world.state, { paused: false, showLog: false });
    frames += 1;
    if (frames < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const world = createWorld(seed);
  const audio = createAudio();
  const ui = { paused: false, showLog: false };
  const input = createInput(canvas, () => world.state.mode);
  let accumulator = 0;
  let last = performance.now();
  let tick = 0;
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });

  function apply(command) {
    const mode = world.state.mode;
    if (command.type === 'pause' && mode !== 'title' && mode !== 'ledger') ui.paused = !ui.paused;
    else if (command.type === 'log' && mode !== 'title' && mode !== 'ledger') ui.showLog = !ui.showLog;
    else if (command.type === 'mute') audio.toggleMute();
    else if (ui.paused || ui.showLog) return;
    else if (command.type === 'lure') selectLure(world, command.index);
    else if (command.type === 'spot') changeSpot(world, command.delta);
    else if (command.type === 'depth') changeDepth(world, command.delta);
    else if (command.type === 'buy') buyItem(world, command.id);
    else if (command.type === 'next') nextDay(world);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    for (const command of input.takeCommands()) apply(command);
    if (ui.paused || ui.showLog || document.hidden) accumulator = 0;
    while (accumulator >= STEP) {
      stepWorld(world, STEP, input.holding());
      accumulator -= STEP;
      const fight = world.state.fight;
      if (fight && fight.reeling) {
        tick += STEP;
        if (tick > 0.07) {
          tick = 0;
          audio.play('tick');
        }
      }
    }
    for (const cue of world.state.sounds.splice(0)) audio.play(cue);
    paint(world.state, ui);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state.mode !== 'title' && world.state.mode !== 'ledger') ui.paused = true;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

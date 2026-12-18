// Entry point: canvas sizing, seed/shot query parsing, input wiring and the animation loop.

import { WIDTH, HEIGHT } from './config.js';
import { attachInput } from './input.js';
import { Sfx } from './audio.js';
import { SHOT_SCENES, buildShot } from './shots.js';
import {
  createApp, update, render, handleMove, handleDown, handleLeave, handleKey,
} from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam === null || seedParam === ''
  ? 1
  : (Number.isFinite(Number(seedParam)) ? Number(seedParam) : seedParam);
const shotName = params.get('shot');
const shotData = shotName && SHOT_SCENES.includes(shotName) ? buildShot(shotName, seed) : null;

const sfx = new Sfx();
const app = createApp(seed, sfx, shotData ? { scene: shotName, ...shotData } : null);

let dpr = 1;

function resize() {
  dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  canvas.width = Math.round(WIDTH * dpr);
  canvas.height = Math.round(HEIGHT * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  const cssW = Math.max(1, Math.floor(WIDTH * scale));
  const cssH = Math.max(1, Math.floor(HEIGHT * scale));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - cssW) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - cssH) / 2)}px`;
}

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  render(app, ctx);
  if (statusEl) {
    const { state, ui } = app;
    const p = state.player;
    const e = state.enemy;
    statusEl.textContent = ui.scene === 'title'
      ? 'Lantern Reef Duel title screen. Press Enter or click START.'
      : ui.scene === 'reward'
        ? 'Duel won. Choose reward card 1, 2 or 3.'
        : ui.scene === 'victory'
          ? `Victory! Score ${state.finalScore}, grade ${state.grade}.`
          : ui.scene === 'defeat'
            ? `Defeat. Score ${state.finalScore}. Press Enter to retry or R to restart.`
            : ui.paused
              ? 'Paused. Press P or Escape to resume.'
              : `Turn ${state.turn}. You have ${p ? p.life : 0} life, ${p ? p.energy : 0} of ${p ? p.maxEnergy : 0} energy. Foe has ${e ? e.life : 0} life. ${state.phase === 'enemy' ? 'Enemy turn.' : 'Your turn: pick a card with 1 to 7.'}`;
  }
}

resize();
window.addEventListener('resize', resize);

if (shotData) {
  draw();
  requestAnimationFrame(draw);
} else {
  attachInput(canvas, {
    onMove(x, y) {
      handleMove(app, x, y);
      canvas.style.cursor = app.ui.hoverButton || app.ui.hoverCard >= 0 || app.ui.hoverReward >= 0 ? 'pointer' : 'default';
    },
    onDown(x, y) {
      handleDown(app, x, y);
      draw();
    },
    onLeave() {
      handleLeave(app);
      canvas.style.cursor = 'default';
    },
    onKey(action) {
      handleKey(app, action);
      draw();
    },
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(app, dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

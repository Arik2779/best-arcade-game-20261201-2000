// VOID HARVEST — bootstrap and main loop.
// Owns the canvas, the fixed-step loop, the debug hook the play-test reads,
// and the ?shot= scenes. All gameplay lives in world.js, all drawing in
// render.js.

import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { makeGame, updateGame } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;

const input = new Input(canvas);
const sound = new SoundEngine();
const game = makeGame(seed);

const isShot = applyShot(game, params);

// Debug hook for the play-test driver: read-only state, no cheats.
window.__voidHarvest = {
  get screen() { return game.screen; },
  get score() { return game.score; },
  get hiScore() { return game.hiScore; },
  get lives() { return game.lives; },
  get wave() { return game.wave; },
  get kills() { return game.kills; },
  get enemies() { return game.enemies.length; },
};

canvas.addEventListener('mousedown', () => sound.unlock(), { once: true });
window.addEventListener('keydown', () => sound.unlock(), { once: true });

let last = performance.now();
let shotReadyAt = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateGame(game, input, dt, sound);
  render(ctx, game);
  input.endFrame();
  if (isShot && !window.__shotReady) {
    // Let the staged scene settle for two frames, then signal the driver.
    shotReadyAt += 1;
    if (shotReadyAt >= 2) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

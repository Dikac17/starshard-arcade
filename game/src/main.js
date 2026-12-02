// STARSHARD — entry point. Wires the canvas, the loop and the screens
// together. `?shot=title|play|combo|over&seed=N` renders one deterministic
// screenshot scene instead of starting the game.
import { FIELD, SHOT_SEED } from './config.js';
import { attachInput, input, pressedOnce, readInput } from './input.js';
import { drawWorld } from './render.js';
import { loadBest, newWorld, saveBest, startGame, stepWorld } from './world.js';
import { stageShot, demoInput } from './shots.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

function fitCanvas() {
  const scale = Math.min(innerWidth / FIELD.width, innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();
attachInput(canvas);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || SHOT_SEED) || SHOT_SEED;
const world = newWorld(seed, loadBest());

// ---- screenshot mode: one staged frame, then stop ----
if (shotName) {
  stageShot(shotName, world);
  drawWorld(ctx, world);
  document.title = `STARSHARD — shot ${shotName}`;
  window.__shotReady = true;
} else {
  // ---- live game: fixed-step loop, screens, restart ----
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  let lastStatus = '';

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    if (pressedOnce('m')) toggleMute();
    if (world.screen === 'play' && pressedOnce('p')) world.paused = !world.paused;

    const snap = readInput();
    if (world.screen === 'title') {
      world.time += dt;
      // A quiet demo drifts behind the title: simulate one fixed step as
      // play, then put the title screen back. A demo death restarts the demo.
      if (!world.demo) {
        world.demo = true;
        startGame(world);
        world.screen = 'title';
      }
      world.screen = 'play';
      stepWorld(world, STEP, demoInput(world));
      if (world.screen === 'over') startGame(world);
      world.screen = 'title';
      if (snap.anyKey || snap.restart) {
        ensureAudio();
        world.demo = false;
        startGame(world);
      }
    } else if (world.screen === 'play') {
      if (!world.paused) {
        acc += dt;
        let n = 0;
        while (acc >= STEP && n < 5) {
          stepWorld(world, STEP, snap);
          acc -= STEP;
          n += 1;
        }
        if (n === 5) acc = 0;
      }
      if (world.screen === 'over') saveBest(world.best);
    } else if (world.screen === 'over') {
      world.time += dt;
      if (snap.restart || pressedOnce('r')) {
        ensureAudio();
        startGame(world);
      }
    }

    drawWorld(ctx, world);

    const status = world.screen === 'play'
      ? `Score ${world.score}, wave ${world.wave}, ${world.lives} ships left`
      : world.screen === 'over'
        ? `Game over. Final score ${world.score}`
        : 'STARSHARD title screen. Press Enter to start.';
    if (status !== lastStatus && statusEl) {
      statusEl.textContent = status;
      lastStatus = status;
    }
  }
  requestAnimationFrame(frame);
}

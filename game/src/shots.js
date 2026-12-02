// The screenshot scenes behind ?shot=title|play|combo|over. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by an autopilot, so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { FIELD, PLAYER } from './config.js';
import { startGame, stepWorld } from './world.js';
import { dist2 } from './random.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 5;
const PLAY_SECONDS = 26;
const COMBO_LIMIT_SECONDS = 90;
const OVER_LIMIT_SECONDS = 600;

/** A blank input snapshot the autopilot fills in each step. */
function blankInput() {
  return {
    moveX: 0, moveY: 0, firing: true, dash: false,
    pause: false, mute: false, restart: false, anyKey: false,
    mouseX: FIELD.width / 2, mouseY: FIELD.height / 3, mouseSeen: false,
  };
}

/**
 * Steer the ship: chase the nearest shard, keep clear of anything close,
 * aim at the nearest enemy and fire. `skill` 1 plays well; lower values
 * wander and forget to dash, so the end scene dies the way a hurried
 * player does.
 */
function autopilot(state, skill) {
  const p = state.player;
  const input = blankInput();
  const rng = state.rng;

  let nearestEnemy = null;
  let nearestD = Infinity;
  for (const e of state.enemies) {
    const d = dist2(p.x, p.y, e.x, e.y);
    if (d < nearestD) {
      nearestD = d;
      nearestEnemy = e;
    }
  }
  let nearestShard = null;
  let shardD = Infinity;
  for (const s of state.shards) {
    const d = dist2(p.x, p.y, s.x, s.y);
    if (d < shardD) {
      shardD = d;
      nearestShard = s;
    }
  }

  // Aim at the nearest enemy (or straight up when the field is empty).
  if (nearestEnemy) {
    input.mouseX = nearestEnemy.x;
    input.mouseY = nearestEnemy.y;
    input.mouseSeen = true;
  }

  // Sloppy play: most steps just drift in a random direction.
  if (rng() > skill) {
    const a = rng() * Math.PI * 2;
    input.moveX = Math.cos(a);
    input.moveY = Math.sin(a);
    input.firing = rng() < 0.5;
    return input;
  }

  let tx = FIELD.width / 2;
  let ty = FIELD.height - 200;
  if (nearestShard && shardD < 260 * 260) {
    tx = nearestShard.x;
    ty = nearestShard.y;
  } else if (nearestEnemy && nearestD < 220 * 220) {
    // Back away from the threat, sideways to the line of approach.
    const d = Math.sqrt(nearestD) || 1;
    tx = p.x + ((p.x - nearestEnemy.x) / d) * 160;
    ty = p.y + ((p.y - nearestEnemy.y) / d) * 160;
  } else if (nearestEnemy) {
    tx = nearestEnemy.x;
    ty = nearestEnemy.y - 40;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  input.moveX = dx / len;
  input.moveY = dy / len;

  // Dash when something is right on top of the ship.
  if (nearestEnemy && nearestD < 75 * 75 && p.dashCooldown <= 0) input.dash = true;
  return input;
}

function runSteps(state, seconds, skill) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== 'play') break;
    stepWorld(state, STEP, autopilot(state, skill));
  }
}

/** The live title screen's demo pilot: the same autopilot, full skill. */
export function demoInput(state) {
  return autopilot(state, 1);
}

/**
 * Set `world` to the named scene and return the screen to draw. The world
 * keeps simulating behind the title, so the cover shows a live field.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    startGame(world);
    runSteps(world, TITLE_SECONDS, 1);
    world.screen = 'title';
    world.shake = 0;
    return { screen: 'title', best: world.best };
  }
  if (name === 'combo') {
    startGame(world);
    const steps = Math.floor(COMBO_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      if (world.screen !== 'play') break;
      stepWorld(world, STEP, autopilot(world, 1));
      if (world.combo >= 5 && world.popups.length > 0) {
        runSteps(world, 0.35, 1);
        break;
      }
    }
    world.shake = 0;
    return { screen: 'play', best: world.best };
  }
  if (name === 'over') {
    // The end scene: a pilot that flies straight into the swarm and barely
    // fires, so the run ends the way a hurried player's does — on the
    // game-over screen, with a real final score behind it.
    startGame(world);
    const steps = Math.floor(OVER_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      if (world.screen !== 'play') break;
      const input = blankInput();
      const p = world.player;
      let nearest = null;
      let nearestD = Infinity;
      for (const e of world.enemies) {
        const d = dist2(p.x, p.y, e.x, e.y);
        if (d < nearestD) {
          nearestD = d;
          nearest = e;
        }
      }
      if (nearest) {
        const dx = nearest.x - p.x;
        const dy = nearest.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        input.moveX = dx / len;
        input.moveY = dy / len;
        input.mouseX = nearest.x;
        input.mouseY = nearest.y;
        input.mouseSeen = true;
      }
      input.firing = world.rng() < 0.2;
      stepWorld(world, STEP, input);
    }
    if (world.screen !== 'over') {
      // A run that somehow survived the full limit still ends here: the
      // scene is the game-over screen, and its score is the run's own.
      world.lives = 0;
      world.screen = 'over';
      world.best = Math.max(world.best, world.score);
    }
    world.shake = 0;
    return { screen: 'over', best: world.best };
  }
  // Default: the play scene — run until wave 2 is underway with a busy
  // field (at least 4 enemies alive, 2 of them well inside the field), and
  // stop right there, so the frame reads as a firefight.
  startGame(world);
  const playSteps = Math.floor(60 / STEP);
  for (let i = 0; i < playSteps; i += 1) {
    if (world.screen !== 'play') break;
    stepWorld(world, STEP, autopilot(world, 1));
    const inside = world.enemies.filter((e) => e.y > 150).length;
    if (world.wave >= 2 && world.enemies.length >= 4 && inside >= 2) break;
  }
  world.shake = 0;
  return { screen: world.screen === 'play' ? 'play' : world.screen, best: world.best };
}

// The game state and its rules: waves, spawning, scoring, lives and the
// step function that moves a whole frame forward.
import { COLORS, FIELD, HUD, PLAYER, SCORING, WAVES } from './config.js';
import { addPopup, makeEnemy, makePlayer, pickSpawnKind, resolveCollisions, updateBullets, updateEnemies, updateParticles, updatePlayer } from './entities.js';
import { makeRng, range } from './random.js';
import { sfx } from './audio.js';

export function newWorld(seed, best = 0) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: range(rng, 0, FIELD.width),
      y: range(rng, 0, FIELD.height),
      size: range(rng, 1, 2.4),
      twinkle: range(rng, 0.6, 2.2),
      phase: range(rng, 0, Math.PI * 2),
    });
  }
  return {
    rng,
    stars,
    screen: 'title',
    paused: false,
    time: 0,
    score: 0,
    best,
    lives: 3,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    kills: 0,
    shardsCollected: 0,
    nearMisses: 0,
    player: makePlayer(),
    bullets: [],
    enemies: [],
    shards: [],
    particles: [],
    popups: [],
    shake: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    waveBanner: 0,
    waveClearTimer: 0,
    demo: false,
  };
}

export function startGame(state) {
  state.screen = 'play';
  state.score = 0;
  state.lives = 3;
  state.wave = 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.multiplier = 1;
  state.kills = 0;
  state.shardsCollected = 0;
  state.nearMisses = 0;
  state.player = makePlayer();
  state.bullets = [];
  state.enemies = [];
  state.shards = [];
  state.particles = [];
  state.popups = [];
  state.shake = 0;
  state.spawnQueue = waveSize(1);
  state.spawnTimer = 0.4;
  state.waveBanner = 2.2;
  state.waveClearTimer = 0;
  sfx.start();
}

function waveSize(wave) {
  return WAVES.baseCount + WAVES.perWave * wave;
}

function spawnInterval(wave) {
  return Math.max(WAVES.spawnIntervalMin, WAVES.spawnInterval - (wave - 1) * 0.08);
}

function spawnOne(state) {
  const kind = pickSpawnKind(state.wave, state.kills, state.rng);
  const edge = state.rng();
  let x;
  let y;
  if (edge < 0.6) {
    x = range(state.rng, 40, FIELD.width - 40);
    y = -30;
  } else if (edge < 0.8) {
    x = -30;
    y = range(state.rng, HUD.top + 30, 320);
  } else {
    x = FIELD.width + 30;
    y = range(state.rng, HUD.top + 30, 320);
  }
  const speedMul = 1 + (state.wave - 1) * WAVES.speedGrowth;
  state.enemies.push(makeEnemy(kind, x, y, state.rng, speedMul));
}

/** Advance the world one fixed step. `input` is this frame's snapshot. */
export function stepWorld(state, dt, input) {
  if (state.screen !== 'play') return;
  if (state.paused) return;
  state.time += dt;

  // Combo decays when no shard has been picked up lately.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.multiplier = 1;
    }
  }
  state.waveBanner = Math.max(0, state.waveBanner - dt);

  updatePlayer(state.player, input, dt, state, state.rng);
  updateBullets(state, dt);
  updateEnemies(state, dt, state.rng);
  resolveCollisions(state, state.rng);
  updateParticles(state, dt);

  // Spawning: the wave's queue drains on a timer, then a clear bonus.
  if (state.spawnQueue > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = spawnInterval(state.wave);
      state.spawnQueue -= 1;
      spawnOne(state);
    }
  } else if (state.enemies.length === 0 && state.screen === 'play') {
    if (state.waveClearTimer <= 0) {
      state.waveClearTimer = 2.0;
      const bonus = SCORING.waveBonus + SCORING.waveBonusPerWave * state.wave;
      state.score += bonus;
      addPopup(state, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE ${state.wave} CLEAR  +${bonus}`, COLORS.gold);
      sfx.waveClear();
    }
    state.waveClearTimer -= dt;
    if (state.waveClearTimer <= 0) {
      state.wave += 1;
      state.spawnQueue = waveSize(state.wave);
      state.spawnTimer = 0.6;
      state.waveBanner = 2.2;
      state.waveClearTimer = 0;
    }
  }

  // Best score follows live, so the title and game-over screens agree.
  if (state.score > state.best) state.best = state.score;
}

/** A best score that survives reloads; guarded for file:// and sandboxes. */
export function loadBest() {
  try {
    return Number(localStorage.getItem('starshard-best') || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(best) {
  try {
    localStorage.setItem('starshard-best', String(best));
  } catch {
    // No storage available: the score simply does not persist.
  }
}

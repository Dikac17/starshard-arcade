// STARSHARD — tuning and constants. One place for every number the game
// balances on, so a tweak here is a tweak everywhere.
export const FIELD = { width: 1280, height: 720 };

// The HUD owns the top 64 pixels and the bottom 44; the playfield is the
// band between them. Popups are clamped to stay below the top bar, and the
// hint pill sits 18px above the bottom edge, so no text ever overlaps or
// gets clipped by a screen edge.
export const HUD = { top: 64, bottom: 44, pad: 24 };

export const COLORS = {
  void: '#05060f',
  voidEdge: '#0a0d24',
  grid: '#12173a',
  star: '#c8d2ff',
  nebulaA: '#1b0f3d',
  nebulaB: '#061e33',
  player: '#37f5ff',
  playerCore: '#eafcff',
  bullet: '#aef7ff',
  drone: '#ff3d7e',
  weaver: '#ff9f2e',
  splitter: '#b06bff',
  mini: '#d98cff',
  shard: '#ffd94a',
  shardCore: '#fff6c8',
  dash: '#7dffce',
  text: '#eef2ff',
  dim: '#8b93b8',
  danger: '#ff5470',
  gold: '#ffd94a',
};

export const PLAYER = {
  radius: 14,
  speed: 350,
  fireInterval: 0.14,
  bulletSpeed: 640,
  bulletRadius: 4,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.6,
  invulnerableAfterHit: 1.6,
  magnetRadius: 150,
  collectRadius: 28,
  grazeRadius: 48,
};

export const ENEMY = {
  drone: { radius: 16, speed: 95, score: 100, shards: 2, hp: 1 },
  weaver: { radius: 15, speed: 130, score: 150, shards: 2, hp: 1 },
  splitter: { radius: 24, speed: 70, score: 200, shards: 3, hp: 2 },
  mini: { radius: 9, speed: 185, score: 50, shards: 1, hp: 1 },
};

export const SCORING = {
  shard: 25,
  graze: 50,
  // Multiplier grows with the shard combo: +0.25 per shard, capped at x6.
  comboStep: 0.25,
  comboCap: 6,
  comboWindow: 3.0,
  waveBonus: 200,
  waveBonusPerWave: 100,
};

export const WAVES = {
  baseCount: 5,
  perWave: 4,
  spawnInterval: 0.9,
  spawnIntervalMin: 0.4,
  speedGrowth: 0.07,
};

export const SHOT_SEED = 7;

// The things in the void: the player, bullets, four enemy kinds, shards,
// particles and floating score text. Plain objects, updated in place.
import { COLORS, ENEMY, FIELD, PLAYER, SCORING } from './config.js';
import { angleTo, clamp, dist2, pick, range } from './random.js';
import { sfx } from './audio.js';

export function makePlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 150,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    trail: [],
  };
}

export function makeEnemy(kind, x, y, rng, speedMul) {
  const base = ENEMY[kind];
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: base.speed * speedMul,
    radius: base.radius,
    hp: base.hp,
    score: base.score,
    shards: base.shards,
    speed: base.speed * speedMul,
    phase: rng() * Math.PI * 2,
    grazed: false,
    flash: 0,
    dead: false,
  };
}

export function makeShard(x, y, rng) {
  const a = rng() * Math.PI * 2;
  const sp = range(rng, 30, 110);
  return {
    x, y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    life: 9,
    dead: false,
  };
}

export function makeParticle(x, y, color, rng, count = 1) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = rng() * Math.PI * 2;
    const sp = range(rng, 40, 260);
    out.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: range(rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(rng, 2, 5),
      color,
    });
  }
  return out;
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

/**
 * Add a floating score text, stacked below any live popup it would print
 * over, so two kills in the same spot never print over each other. The
 * stack is re-checked a few times because one nudge can land on another
 * popup; the gap survives because every popup rises at the same speed.
 */
export function addPopup(state, x, y, text, color) {
  let py = y;
  for (let pass = 0; pass < 5; pass += 1) {
    let moved = false;
    for (const other of state.popups) {
      if (Math.abs(other.x - x) < 80 && Math.abs(other.y - py) < 30) {
        py = other.y + 28;
        moved = true;
      }
    }
    if (!moved) break;
  }
  state.popups.push(makePopup(x, py, text, color));
}

/** Move the player, fire, dash. Returns true when a shot was fired. */
export function updatePlayer(p, input, dt, state, rng) {
  const accel = 2600;
  const len = Math.hypot(input.moveX, input.moveY) || 1;
  const nx = input.moveX / len;
  const ny = input.moveY / len;
  p.vx += nx * accel * dt;
  p.vy += ny * accel * dt;
  const damp = Math.exp(-6 * dt);
  p.vx *= damp;
  p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  const max = p.dashTimer > 0 ? PLAYER.dashSpeed : PLAYER.speed;
  if (speed > max) {
    p.vx = (p.vx / speed) * max;
    p.vy = (p.vy / speed) * max;
  }

  // Dash: a short invulnerable burst in the direction of movement (or aim).
  if (input.dash && p.dashCooldown <= 0 && p.dashTimer <= 0 && speed > 40) {
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.05);
    sfx.dash();
  }
  p.dashTimer = Math.max(0, p.dashTimer - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);

  p.x = clamp(p.x + p.vx * dt, 20, FIELD.width - 20);
  p.y = clamp(p.y + p.vy * dt, 96, FIELD.height - 60);

  // Aim: at the mouse when it has moved, else at the nearest enemy.
  let aimX = input.mouseX;
  let aimY = input.mouseY;
  if (!input.mouseSeen && state.enemies.length > 0) {
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      const d = dist2(p.x, p.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (best) {
      aimX = best.x;
      aimY = best.y;
    }
  }
  p.angle = angleTo(p.x, p.y, aimX, aimY);

  // Afterimages while dashing.
  p.trail.push({ x: p.x, y: p.y, angle: p.angle, life: 0.22 });
  if (p.trail.length > 14) p.trail.shift();
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);

  p.fireTimer -= dt;
  if (input.firing && p.fireTimer <= 0) {
    p.fireTimer = PLAYER.fireInterval;
    state.bullets.push({
      x: p.x + Math.cos(p.angle) * 20,
      y: p.y + Math.sin(p.angle) * 20,
      vx: Math.cos(p.angle) * PLAYER.bulletSpeed,
      vy: Math.sin(p.angle) * PLAYER.bulletSpeed,
      radius: PLAYER.bulletRadius,
      dead: false,
    });
    sfx.shoot();
    return true;
  }
  return false;
}

export function updateBullets(state, dt) {
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) b.dead = true;
  }
  state.bullets = state.bullets.filter((b) => !b.dead);
}

/** One enemy's steering: drones chase, weavers sine, splitters drift down. */
export function updateEnemies(state, dt, rng) {
  const p = state.player;
  for (const e of state.enemies) {
    e.flash = Math.max(0, e.flash - dt * 6);
    if (e.kind === 'drone') {
      const a = angleTo(e.x, e.y, p.x, p.y);
      e.vx = Math.cos(a) * e.speed;
      e.vy = Math.sin(a) * e.speed * 0.9;
    } else if (e.kind === 'weaver') {
      e.vy = e.speed * 0.75;
      e.vx = Math.sin(state.time * 3.2 + e.phase) * e.speed * 1.1;
    } else if (e.kind === 'splitter') {
      e.vy = e.speed;
      e.vx = Math.sin(state.time * 1.4 + e.phase) * 30;
    } else {
      const a = angleTo(e.x, e.y, p.x, p.y);
      e.vx = Math.cos(a) * e.speed;
      e.vy = Math.sin(a) * e.speed;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = clamp(e.x, 12, FIELD.width - 12);
    if (e.y > FIELD.height + 40) {
      e.y = -30;
      e.x = range(rng, 40, FIELD.width - 40);
    }

    // Graze: an enemy sweeping close past the ship without touching it.
    const d2 = dist2(e.x, e.y, p.x, p.y);
    const grazeR = PLAYER.grazeRadius + e.radius;
    if (!e.grazed && d2 < grazeR * grazeR && d2 > (e.radius + p.radius) * (e.radius + p.radius)) {
      e.grazed = true;
      state.score += SCORING.graze;
      state.nearMisses += 1;
      addPopup(state, p.x, p.y - 34, `GRAZE +${SCORING.graze}`, COLORS.dash);
      sfx.graze();
    }
  }
}

/** Bullets vs enemies, enemies vs the player, shards vs the player. */
export function resolveCollisions(state, rng) {
  const p = state.player;
  for (const b of state.bullets) {
    if (b.dead) continue;
    for (const e of state.enemies) {
      if (e.dead) continue;
      const r = b.radius + e.radius;
      if (dist2(b.x, b.y, e.x, e.y) < r * r) {
        b.dead = true;
        e.hp -= 1;
        e.flash = 1;
        if (e.hp <= 0) killEnemy(state, e, rng);
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => !b.dead);
  state.enemies = state.enemies.filter((e) => !e.dead);

  if (p.invulnerable <= 0) {
    for (const e of state.enemies) {
      const r = e.radius + p.radius - 3;
      if (dist2(e.x, e.y, p.x, p.y) < r * r) {
        hitPlayer(state, e, rng);
        break;
      }
    }
  }

  for (const s of state.shards) {
    s.life -= 1 / 60;
    const d2 = dist2(s.x, s.y, p.x, p.y);
    if (d2 < PLAYER.magnetRadius * PLAYER.magnetRadius) {
      const d = Math.sqrt(d2) || 1;
      const pull = 620 * (1 - d / PLAYER.magnetRadius) + 180;
      s.vx += ((p.x - s.x) / d) * pull * (1 / 60);
      s.vy += ((p.y - s.y) / d) * pull * (1 / 60);
    }
    s.vx *= 0.985;
    s.vy *= 0.985;
    s.x += s.vx * (1 / 60);
    s.y += s.vy * (1 / 60);
    if (d2 < PLAYER.collectRadius * PLAYER.collectRadius) {
      s.dead = true;
      collectShard(state);
    }
    if (s.life <= 0) s.dead = true;
  }
  state.shards = state.shards.filter((s) => !s.dead);
}

function killEnemy(state, e, rng) {
  e.dead = true;
  state.kills += 1;
  const gained = Math.round(e.score * state.multiplier);
  state.score += gained;
  addPopup(state, e.x, Math.max(92, e.y - 10), `+${gained}`, COLORS.text);
  const color = e.kind === 'drone' ? COLORS.drone : e.kind === 'weaver' ? COLORS.weaver : e.kind === 'splitter' ? COLORS.splitter : COLORS.mini;
  state.particles.push(...makeParticle(e.x, e.y, color, rng, e.kind === 'splitter' ? 22 : 12));
  for (let i = 0; i < e.shards; i += 1) state.shards.push(makeShard(e.x, e.y, rng));
  if (e.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      const mini = makeEnemy('mini', e.x + (i === 0 ? -18 : 18), e.y, rng, 1);
      mini.vx = (i === 0 ? -1 : 1) * 120;
      state.enemies.push(mini);
    }
    sfx.explosion(true);
  } else {
    sfx.explosion(false);
  }
}

function hitPlayer(state, e, rng) {
  const p = state.player;
  state.lives -= 1;
  state.combo = 0;
  state.multiplier = 1;
  state.shake = 14;
  p.invulnerable = PLAYER.invulnerableAfterHit;
  p.x = FIELD.width / 2;
  p.y = FIELD.height - 150;
  p.vx = 0;
  p.vy = 0;
  state.particles.push(...makeParticle(p.x, p.y, COLORS.player, rng, 26));
  sfx.hit();
  if (state.lives <= 0) {
    state.screen = 'over';
    // The game-over screen speaks for itself: clear the floating score
    // text so nothing prints over the final score.
    state.popups = [];
    state.best = Math.max(state.best, state.score);
    sfx.gameOver();
  }
}

function collectShard(state) {
  state.shardsCollected += 1;
  state.combo += 1;
  state.comboTimer = SCORING.comboWindow;
  state.multiplier = Math.min(SCORING.comboCap, 1 + state.combo * SCORING.comboStep);
  state.score += Math.round(SCORING.shard * state.multiplier);
  sfx.shard(state.combo);
}

export function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const pop of state.popups) {
    pop.y -= 42 * dt;
    pop.life -= dt;
  }
  state.popups = state.popups.filter((pop) => pop.life > 0);
  state.shake = Math.max(0, state.shake - 30 * dt);
}

/** Which kind spawns at this point of the wave's queue. */
export function pickSpawnKind(wave, index, rng) {
  const roll = rng();
  if (wave >= 3 && roll < 0.18) return 'splitter';
  if (wave >= 2 && roll < 0.45) return 'weaver';
  return 'drone';
}

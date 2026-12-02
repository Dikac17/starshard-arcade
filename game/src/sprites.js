// Every sprite is drawn from code — paths, arcs and gradients, no image
// files. The look is one signature: thin neon outlines, a hot core, and a
// soft glow, on a deep void with a faint grid and drifting stars.
import { COLORS, FIELD } from './config.js';

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

export function drawBackground(ctx, stars, t) {
  const g = ctx.createRadialGradient(
    FIELD.width / 2, FIELD.height / 2, 80,
    FIELD.width / 2, FIELD.height / 2, 780,
  );
  g.addColorStop(0, '#0a0e28');
  g.addColorStop(0.55, COLORS.void);
  g.addColorStop(1, '#03040a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Two slow nebula washes, drawn as big soft circles.
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = COLORS.nebulaA;
  ctx.beginPath();
  ctx.arc(240 + Math.sin(t * 0.05) * 30, 190, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.nebulaB;
  ctx.beginPath();
  ctx.arc(1060 + Math.cos(t * 0.04) * 30, 540, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Faint grid, 64px cells.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 64) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, FIELD.height);
  }
  for (let y = 0; y <= FIELD.height; y += 64) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(FIELD.width, y + 0.5);
  }
  ctx.stroke();

  // Stars, twinkling on a slow sine each.
  for (const s of stars) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.twinkle + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

/** The player's shard-runner: a swept dart with a cyan outline and white core. */
export function drawShip(ctx, x, y, angle, scale = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  glow(ctx, COLORS.player, 16);
  ctx.strokeStyle = COLORS.player;
  ctx.fillStyle = COLORS.playerCore;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

/** A small ship icon for the lives counter — same dart, upright. */
export function drawShipIcon(ctx, x, y, size, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alive ? 1 : 0.22;
  ctx.strokeStyle = COLORS.player;
  ctx.fillStyle = alive ? COLORS.player : COLORS.dim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.72, size * 0.7);
  ctx.lineTo(0, size * 0.28);
  ctx.lineTo(-size * 0.72, size * 0.7);
  ctx.closePath();
  ctx.stroke();
  if (alive) ctx.fill();
  ctx.restore();
}

export function drawDrone(ctx, x, y, angle, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.sin(t * 3 + x) * 0.15);
  glow(ctx, COLORS.drone, 14);
  ctx.strokeStyle = COLORS.drone;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * 15;
    const py = Math.sin(a) * 15;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = COLORS.drone;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

export function drawWeaver(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, COLORS.weaver, 14);
  ctx.strokeStyle = COLORS.weaver;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.weaver;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

export function drawSplitter(ctx, x, y, t, hp) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.6);
  glow(ctx, COLORS.splitter, 16);
  ctx.strokeStyle = COLORS.splitter;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    const px = Math.cos(a) * 22;
    const py = Math.sin(a) * 22;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = hp > 1 ? COLORS.splitter : COLORS.mini;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

export function drawMini(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 5);
  glow(ctx, COLORS.mini, 10);
  ctx.strokeStyle = COLORS.mini;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.stroke();
  noGlow(ctx);
  ctx.restore();
}

/** A shard: a spinning gold diamond with a white-hot centre. */
export function drawShard(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 2.4);
  glow(ctx, COLORS.shard, 12);
  ctx.fillStyle = COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

export function drawBullet(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  glow(ctx, COLORS.bullet, 8);
  ctx.strokeStyle = COLORS.bullet;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();
  noGlow(ctx);
  ctx.restore();
}

export function drawParticle(ctx, p) {
  ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

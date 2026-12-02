// Everything the player sees: the playfield, the HUD and the three
// screens. The HUD is laid out so nothing overlaps and nothing is clipped:
// score centred at the top, wave at the top-left, lives as icons at the
// top-right, the dash meter bottom-left, the combo bottom-right, and the
// controls hint as a centred pill 18px above the bottom edge. Floating
// score text is clamped to stay below the top bar.
import { COLORS, FIELD, HUD, PLAYER } from './config.js';
import { drawBackground, drawBullet, drawDrone, drawMini, drawParticle, drawShard, drawShip, drawShipIcon, drawSplitter, drawWeaver } from './sprites.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function padScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function pill(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
  ctx.strokeStyle = 'rgba(139, 147, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawWorld(ctx, state) {
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(ctx, state.stars, state.time);

  for (const s of state.shards) drawShard(ctx, s.x, s.y, state.time + s.x * 0.01);
  for (const b of state.bullets) drawBullet(ctx, b.x, b.y, Math.atan2(b.vy, b.vx));
  for (const e of state.enemies) {
    if (e.flash > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * e.flash;
    }
    if (e.kind === 'drone') drawDrone(ctx, e.x, e.y, Math.atan2(e.vy, e.vx), state.time);
    else if (e.kind === 'weaver') drawWeaver(ctx, e.x, e.y, state.time);
    else if (e.kind === 'splitter') drawSplitter(ctx, e.x, e.y, state.time, e.hp);
    else drawMini(ctx, e.x, e.y, state.time);
    if (e.flash > 0) ctx.restore();
  }
  for (const pt of state.particles) drawParticle(ctx, pt);

  const p = state.player;
  for (const t of p.trail) drawShip(ctx, t.x, t.y, t.angle, 0.9, t.life * 2.2);
  const blink = p.invulnerable > 0 && p.dashTimer <= 0 && Math.floor(state.time * 12) % 2 === 0;
  if (!blink) drawShip(ctx, p.x, p.y, p.angle, 1, 1);
  if (p.dashCooldown > 0 && p.dashTimer <= 0) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = COLORS.dash;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCooldown / PLAYER.dashCooldown));
    ctx.stroke();
    ctx.restore();
  }

  // Floating score text: clamped below the top bar and inside the side
  // edges, never over the HUD and never clipped by a screen edge.
  for (const pop of state.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pop.life / 0.5);
    const px = Math.min(FIELD.width - 80, Math.max(80, pop.x));
    text(ctx, pop.text, px, Math.max(HUD.top + 28, pop.y), 20, pop.color, 'center', 800);
    ctx.restore();
  }
  ctx.restore();

  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
  if (state.paused && state.screen === 'play') drawPaused(ctx);
}

function drawHud(ctx, state) {
  // Top bar: a translucent strip so the HUD reads over any action.
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, HUD.top);
  ctx.fillStyle = 'rgba(139, 147, 184, 0.35)';
  ctx.fillRect(0, HUD.top - 1, FIELD.width, 1);
  ctx.restore();

  // Wave, top-left with a full pad of clear space around it.
  text(ctx, `WAVE ${String(state.wave).padStart(2, '0')}`, HUD.pad, HUD.top / 2 + 1, 22, COLORS.text, 'left', 800);

  // Score, centred at the top — the biggest text on the screen.
  ctx.save();
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 12;
  text(ctx, padScore(state.score), FIELD.width / 2, HUD.top / 2 + 1, 34, COLORS.text, 'center', 800);
  ctx.restore();
  text(ctx, 'SCORE', FIELD.width / 2, HUD.top - 12, 11, COLORS.dim, 'center', 700);

  // Lives, top-right: the word SHIPS, then one icon per life, spaced apart.
  const iconSize = 11;
  const gap = 26;
  const label = 'SHIPS';
  ctx.save();
  ctx.font = '700 15px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const labelW = ctx.measureText(label).width;
  ctx.restore();
  const iconsW = 3 * gap;
  const blockW = labelW + 14 + iconsW;
  const startX = FIELD.width - HUD.pad - blockW;
  text(ctx, label, startX, HUD.top / 2 + 1, 15, COLORS.dim, 'left', 700);
  for (let i = 0; i < 3; i += 1) {
    drawShipIcon(ctx, startX + labelW + 14 + i * gap + iconSize, HUD.top / 2 + 1, iconSize, i < state.lives);
  }

  // Dash meter, bottom-left, labelled and clear of the edges.
  const barW = 130;
  const barH = 9;
  const barX = HUD.pad;
  const barY = FIELD.height - HUD.bottom - 4;
  text(ctx, 'DASH', barX, barY - 14, 12, COLORS.dim, 'left', 700);
  ctx.save();
  ctx.fillStyle = 'rgba(139, 147, 184, 0.35)';
  ctx.fillRect(barX, barY - barH / 2, barW, barH);
  const frac = state.player.dashCooldown <= 0 ? 1 : 1 - state.player.dashCooldown / PLAYER.dashCooldown;
  ctx.fillStyle = frac >= 1 ? COLORS.dash : COLORS.player;
  ctx.fillRect(barX, barY - barH / 2, barW * frac, barH);
  ctx.restore();

  // Combo, bottom-right, only while a combo is alive.
  if (state.combo > 1) {
    const mult = state.multiplier.toFixed(2).replace(/\.?0+$/, '');
    text(ctx, `COMBO x${mult}`, FIELD.width - HUD.pad, barY - 14, 18, COLORS.gold, 'right', 800);
    ctx.save();
    ctx.fillStyle = 'rgba(139, 147, 184, 0.35)';
    ctx.fillRect(FIELD.width - HUD.pad - barW, barY - barH / 2, barW, barH);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(FIELD.width - HUD.pad - barW, barY - barH / 2, barW * (state.comboTimer / 3), barH);
    ctx.restore();
  }

  // Controls hint: one centred pill, 18px above the bottom edge.
  const hint = 'WASD / ARROWS move   ·   MOUSE aim   ·   CLICK fire   ·   SHIFT dash   ·   P pause   ·   M mute';
  ctx.save();
  ctx.font = '600 15px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const hintW = ctx.measureText(hint).width;
  ctx.restore();
  pill(ctx, FIELD.width / 2, FIELD.height - 18, hintW + 36, 28);
  text(ctx, hint, FIELD.width / 2, FIELD.height - 18, 15, COLORS.dim, 'center', 600);

  // Wave banner, centred in the playfield, fading out.
  if (state.waveBanner > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.waveBanner / 0.6);
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 18;
    text(ctx, `WAVE ${state.wave}`, FIELD.width / 2, 190, 44, COLORS.text, 'center', 800);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.waveBanner / 0.6);
    text(ctx, state.wave === 1 ? 'THE SWARM IS COMING — COLLECT SHARDS, GRAZE FOR BONUS' : 'THE SWARM GROWS FASTER', FIELD.width / 2, 232, 16, COLORS.dim, 'center', 600);
    ctx.restore();
  }
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 30;
  text(ctx, 'STARSHARD', FIELD.width / 2, 218, 84, COLORS.text, 'center', 800);
  ctx.restore();
  text(ctx, 'A  N E O N  V O I D  A R C A D E', FIELD.width / 2, 282, 20, COLORS.player, 'center', 700);
  text(ctx, 'Pilot the last shard-runner. Blast the swarm, catch the shards it drops,', FIELD.width / 2, 348, 18, COLORS.text, 'center', 600);
  text(ctx, 'graze an enemy for a bonus — and never let the void touch you.', FIELD.width / 2, 376, 18, COLORS.text, 'center', 600);

  const lines = [
    ['WASD / ARROWS', 'move'],
    ['MOUSE', 'aim'],
    ['CLICK / SPACE', 'fire'],
    ['SHIFT', 'dash — brief invulnerability'],
  ];
  lines.forEach(([key, desc], i) => {
    const y = 440 + i * 30;
    text(ctx, key, FIELD.width / 2 - 8, y, 16, COLORS.player, 'right', 800);
    text(ctx, desc, FIELD.width / 2 + 8, y, 16, COLORS.dim, 'left', 600);
  });

  if (state.best > 0) text(ctx, `BEST  ${padScore(state.best)}`, FIELD.width / 2, 596, 18, COLORS.gold, 'center', 800);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO START', FIELD.width / 2, 640, 20, COLORS.text, 'center', 800);
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 26;
  text(ctx, 'GAME OVER', FIELD.width / 2, 208, 72, COLORS.text, 'center', 800);
  ctx.restore();
  text(ctx, 'THE VOID CLAIMS ANOTHER RUNNER', FIELD.width / 2, 268, 16, COLORS.danger, 'center', 700);

  text(ctx, 'FINAL SCORE', FIELD.width / 2, 348, 15, COLORS.dim, 'center', 700);
  ctx.save();
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 16;
  text(ctx, padScore(state.score), FIELD.width / 2, 396, 52, COLORS.gold, 'center', 800);
  ctx.restore();
  text(ctx, `BEST  ${padScore(state.best)}`, FIELD.width / 2, 452, 17, COLORS.text, 'center', 700);

  const stats = `WAVE ${state.wave}   ·   ${state.kills} DESTROYED   ·   ${state.shardsCollected} SHARDS   ·   ${state.nearMisses} GRAZES`;
  text(ctx, stats, FIELD.width / 2, 510, 16, COLORS.dim, 'center', 600);

  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) text(ctx, 'PRESS R TO FLY AGAIN', FIELD.width / 2, 580, 20, COLORS.text, 'center', 800);
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();
  text(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2 - 10, 48, COLORS.text, 'center', 800);
  text(ctx, 'Press P to resume', FIELD.width / 2, FIELD.height / 2 + 38, 17, COLORS.dim, 'center', 600);
}

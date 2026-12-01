// All drawing for VOID HARVEST: neon background, entities, HUD and screens.
// One canvas, one fixed 1280x800 world; nothing here loads an external asset.

import { WORLD_W, WORLD_H } from './entities.js';
import { comboMultiplier } from './world.js';

const TAU = Math.PI * 2;

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawBackground(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  grad.addColorStop(0, '#070418');
  grad.addColorStop(0.55, '#0a0626');
  grad.addColorStop(1, '#12041f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  for (const nebula of game.nebulae) {
    const g = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    g.addColorStop(0, hexToRgba(nebula.color, 0.16));
    g.addColorStop(1, hexToRgba(nebula.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }

  for (const star of game.stars) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(star.twinkle));
    ctx.fillStyle = `rgba(220,235,255,${alpha * star.depth})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
}

function drawShip(ctx, game) {
  const p = game.player;
  const blink = game.time < p.invulnerableUntil && Math.floor(game.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;

  // Engine flame.
  if (p.thrust > 0.05) {
    const flame = 14 + Math.sin(game.time * 30) * 5 + p.thrust * 8;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + flame);
    fg.addColorStop(0, 'rgba(255,220,120,0.95)');
    fg.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a swept salvage skiff.
  ctx.shadowColor = '#37e0ff';
  ctx.shadowBlur = 16;
  const hull = ctx.createLinearGradient(0, -20, 0, 14);
  hull.addColorStop(0, '#d9fbff');
  hull.addColorStop(0.45, '#37b6ff');
  hull.addColorStop(1, '#1a4fd6');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(13, 8);
  ctx.lineTo(7, 14);
  ctx.lineTo(0, 9);
  ctx.lineTo(-7, 14);
  ctx.lineTo(-13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#062a4d';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#9ff3ff';
  ctx.beginPath();
  ctx.arc(0, -6, 2.2, 0, TAU);
  ctx.fill();

  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = 'rgba(122,217,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26 + Math.sin(game.time * 4) * 2, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx, game, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.kind === 'drifter') {
    ctx.rotate(enemy.seed * 6 + game.time * 0.3);
    ctx.shadowColor = '#ff9a3c';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#5e2b12';
    ctx.strokeStyle = '#ff9a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const r = enemy.radius;
    ctx.moveTo(r, 0);
    for (let i = 1; i <= 8; i += 1) {
      const a = (i / 8) * TAU;
      const rr = r * (0.78 + 0.22 * Math.sin(i * 2.7 + enemy.seed * 10));
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffcf8a';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.2, r * 0.16, 0, TAU);
    ctx.arc(r * 0.3, r * 0.25, r * 0.12, 0, TAU);
    ctx.fill();
    // HP pips for tough rocks.
    if (enemy.hp > 1) {
      ctx.fillStyle = '#ffd94d';
      for (let i = 0; i < enemy.hp; i += 1) ctx.fillRect(-12 + i * 9, -r - 12, 6, 3);
    }
  } else if (enemy.kind === 'stinger') {
    ctx.rotate(Math.sin(enemy.t * 5 + enemy.seed * 9) * 0.4);
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff4d6d';
    ctx.strokeStyle = '#ffb3c1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 10);
    ctx.lineTo(0, 4);
    ctx.lineTo(-13, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, -4, 3, 0, TAU);
    ctx.fill();
  } else {
    ctx.shadowColor = '#c07dff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#3a1b6b';
    ctx.strokeStyle = '#c07dff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e9ccff';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU + game.time * 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * (enemy.radius + 6), Math.sin(a) * (enemy.radius + 6));
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.spin);
  ctx.shadowColor = '#ffd94d';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffe27a';
  ctx.strokeStyle = '#ffae00';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    const x = Math.cos(a) * 9;
    const y = Math.sin(a) * 9;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPowerup(ctx, powerup) {
  ctx.save();
  ctx.translate(powerup.x, powerup.y);
  ctx.rotate(Math.sin(powerup.spin) * 0.3);
  const colors = { shield: '#7ad9ff', rapid: '#ff7ad9', magnet: '#9dff6e' };
  const color = colors[powerup.kind];
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(5,10,30,0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(powerup.kind === 'shield' ? 'S' : powerup.kind === 'rapid' ? 'R' : 'M', 0, 1);
  ctx.restore();
}

function drawBullet(ctx, bullet) {
  ctx.save();
  ctx.shadowColor = bullet.friendly ? '#7df9ff' : '#ff5d7a';
  ctx.shadowBlur = 10;
  ctx.fillStyle = bullet.friendly ? '#bffbff' : '#ff8ba0';
  ctx.beginPath();
  ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const particle of game.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, game) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const popup of game.popups) {
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx, game) {
  const y = 26;
  for (let i = 0; i < 3; i += 1) {
    const x = 30 + i * 30;
    const alive = i < game.lives;
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = alive ? '#ff4d6d' : '#333';
    ctx.shadowBlur = alive ? 8 : 0;
    ctx.fillStyle = alive ? '#ff4d6d' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, -2, -7, -11, 0, -4);
    ctx.bezierCurveTo(7, -11, 11, -2, 0, 8);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HULL', 30, 48);
}

function drawHud(ctx, game) {
  // Top bar.
  ctx.fillStyle = 'rgba(4,6,20,0.55)';
  ctx.fillRect(0, 0, WORLD_W, 64);
  ctx.fillStyle = 'rgba(122,217,255,0.35)';
  ctx.fillRect(0, 64, WORLD_W, 1);

  drawLives(ctx, game);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('S C O R E', WORLD_W / 2, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), WORLD_W / 2, 40);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WAVE', WORLD_W - 30, 16);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(game.wave), WORLD_W - 30, 40);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('HI-SCORE', 130, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(Math.max(game.hiScore, game.score)).padStart(6, '0'), 130, 40);

  // Combo meter under the score.
  if (game.combo >= 4) {
    const mult = comboMultiplier(game);
    const w = 180;
    const frac = game.comboTimer / 4;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`COMBO x${mult} — ${game.combo} CHAIN`, WORLD_W / 2, 82);
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.fillRect(WORLD_W / 2 - w / 2, 92, w, 5);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(WORLD_W / 2 - w / 2, 92, w * frac, 5);
  }

  // Active power-up timers, bottom-left.
  const timers = [];
  if (game.player.rapidTimer > 0) timers.push(`RAPID ${Math.ceil(game.player.rapidTimer)}s`);
  if (game.player.magnetTimer > 0) timers.push(`MAGNET ${Math.ceil(game.player.magnetTimer)}s`);
  if (game.player.shield) timers.push('SHIELD');
  if (timers.length > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ff3ff';
    ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    ctx.fillText(timers.join('   •   '), 24, WORLD_H - 24);
  }

  // Wave banner.
  if (game.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, game.messageTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.shadowColor = '#37e0ff';
    ctx.shadowBlur = 18;
    ctx.fillText(game.message, WORLD_W / 2, 150);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(4,6,20,0.45)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#37e0ff';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('S A L V A G E   A R C A D E', WORLD_W / 2, 170);

  ctx.shadowColor = '#37e0ff';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px "Segoe UI", Arial, sans-serif';
  ctx.fillText('VOID HARVEST', WORLD_W / 2, 260);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffd94d';
  ctx.font = '22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Blast the swarm. Harvest the shards. Chain the combo.', WORLD_W / 2, 330);

  ctx.fillStyle = '#d7e6ff';
  ctx.font = '18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('MOVE  —  WASD / Arrow keys / Mouse', WORLD_W / 2, 420);
  ctx.fillText('FIRE  —  Hold SPACE or mouse button', WORLD_W / 2, 452);
  ctx.fillText('PAUSE  —  P        MUTE  —  M', WORLD_W / 2, 484);
  ctx.fillText('Shards raise your combo multiplier up to x8. Weavers shoot back.', WORLD_W / 2, 516);

  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS SPACE TO LAUNCH', WORLD_W / 2, 600);
  ctx.globalAlpha = 1;

  if (game.hiScore > 0) {
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`HI-SCORE  ${String(game.hiScore).padStart(6, '0')}`, WORLD_W / 2, 660);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('An original arcade game — art, sound and code made for this entry.', WORLD_W / 2, 740);
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(4,6,20,0.6)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PAUSED', WORLD_W / 2, 360);
  ctx.fillStyle = '#d7e6ff';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press P to resume', WORLD_W / 2, 420);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`SCORE ${String(game.score).padStart(6, '0')}   •   WAVE ${game.wave}`, WORLD_W / 2, 460);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10,2,12,0.62)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 76px "Segoe UI", Arial, sans-serif';
  ctx.fillText('GAME OVER', WORLD_W / 2, 240);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#8fa8c8';
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillText('THE VOID KEEPS ITS SALVAGE — THIS TIME', WORLD_W / 2, 300);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FINAL SCORE', WORLD_W / 2, 380);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(game.finalScore).padStart(6, '0'), WORLD_W / 2, 440);

  ctx.fillStyle = '#d7e6ff';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`WAVE REACHED  ${game.finalWave}      KILLS  ${game.kills}      SHARDS  ${game.shardsCollected}`, WORLD_W / 2, 520);
  ctx.fillText(`BEST COMBO  x${comboMultiplier({ combo: game.comboBest })} (${game.comboBest} chain)`, WORLD_W / 2, 552);
  if (game.finalScore >= game.hiScore && game.finalScore > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText('★ NEW HI-SCORE ★', WORLD_W / 2, 600);
  }

  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS SPACE TO FLY AGAIN', WORLD_W / 2, 670);
  ctx.globalAlpha = 1;
}

export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(ctx, game);

  for (const enemy of game.enemies) drawEnemy(ctx, game, enemy);
  for (const shard of game.shards) drawShard(ctx, shard);
  for (const powerup of game.powerups) drawPowerup(ctx, powerup);
  for (const bullet of game.bullets) drawBullet(ctx, bullet);
  for (const bullet of game.enemyBullets) drawBullet(ctx, bullet);
  if (game.screen === 'play' || game.screen === 'paused') drawShip(ctx, game);
  drawParticles(ctx, game);
  drawPopups(ctx, game);

  if (game.screen !== 'title') drawHud(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'paused') drawPaused(ctx, game);
  if (game.screen === 'over') drawGameOver(ctx, game);

  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,60,80,${game.flash})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
  ctx.restore();
}

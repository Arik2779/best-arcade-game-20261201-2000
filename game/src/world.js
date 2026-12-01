// Game state for VOID HARVEST: screens, waves, scoring, combo and collisions.
// Owns every rule that turns "a ship and some rocks" into an arcade game.

import { makeRng, pick, range, rangeInt } from './random.js';
import {
  WORLD_W, WORLD_H, makePlayer, makeEnemy, updateEnemy, makeBullet,
  updateBullet, makeShard, updateShard, makePowerup, updatePowerup,
  burst, updateParticle, makePopup, updatePopup,
} from './entities.js';

export const SCREENS = ['title', 'play', 'paused', 'over'];

export function makeGame(seed = 1) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: 'title',
    time: 0,
    score: 0,
    hiScore: 0,
    wave: 1,
    lives: 3,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    kills: 0,
    shardsCollected: 0,
    waveState: 'announce', // 'announce' | 'fighting' | 'clear'
    waveTimer: 1.6,
    spawnQueue: [],
    spawnTimer: 0,
    player: makePlayer(),
    enemies: [],
    bullets: [],
    enemyBullets: [],
    shards: [],
    powerups: [],
    particles: [],
    popups: [],
    shake: 0,
    flash: 0,
    message: '',
    messageTimer: 0,
    stars: makeStars(rng),
    nebulae: makeNebulae(rng),
    finalScore: 0,
    finalWave: 0,
  };
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      depth: range(rng, 0.25, 1),
      size: range(rng, 0.6, 2.2),
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

function makeNebulae(rng) {
  const colors = ['#1b2a6b', '#4b1b6b', '#0b4b5e', '#5e1b3a'];
  const nebulae = [];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      radius: range(rng, 180, 320),
      color: pick(rng, colors),
      drift: range(rng, 2, 8),
    });
  }
  return nebulae;
}

export function comboMultiplier(game) {
  if (game.combo < 4) return 1;
  if (game.combo < 8) return 2;
  if (game.combo < 14) return 3;
  if (game.combo < 22) return 4;
  if (game.combo < 32) return 6;
  return 8;
}

export function startGame(game) {
  const fresh = makeGame(game.seed);
  fresh.hiScore = game.hiScore;
  fresh.screen = 'play';
  fresh.waveState = 'announce';
  fresh.waveTimer = 1.6;
  fresh.message = 'WAVE 1 — HARVEST THE VOID';
  fresh.messageTimer = 1.6;
  Object.assign(game, fresh);
}

export function startWave(game) {
  const count = 5 + game.wave * 3;
  const queue = [];
  for (let i = 0; i < count; i += 1) {
    const roll = game.rng();
    let kind = 'drifter';
    if (game.wave >= 2 && roll > 0.55) kind = 'stinger';
    if (game.wave >= 3 && roll > 0.82) kind = 'weaver';
    queue.push(kind);
  }
  game.spawnQueue = queue;
  game.spawnTimer = 0.4;
  game.waveState = 'fighting';
}

function awardScore(game, base, x, y, label) {
  const mult = comboMultiplier(game);
  const gained = base * mult;
  game.score += gained;
  game.popups.push(makePopup(x, y, `+${gained}${label ? ` ${label}` : ''}`, mult > 1 ? '#ffd94d' : '#9ff3ff'));
}

function killEnemy(game, enemy, index) {
  game.enemies.splice(index, 1);
  game.kills += 1;
  game.combo += 1;
  game.comboTimer = 4;
  if (game.combo > game.comboBest) game.comboBest = game.combo;
  awardScore(game, enemy.score, enemy.x, enemy.y);
  burst(game.particles, enemy.x, enemy.y, '#ff7a3c', enemy.kind === 'drifter' ? 22 : 14, 260, game.rng);
  burst(game.particles, enemy.x, enemy.y, '#ffd94d', 8, 180, game.rng);
  for (let i = 0; i < enemy.shards; i += 1) {
    game.shards.push(makeShard(enemy.x + range(game.rng, -14, 14), enemy.y + range(game.rng, -14, 14), game.rng));
  }
  if (game.rng() < 0.09) {
    game.powerups.push(makePowerup(enemy.x, enemy.y, game.rng));
  }
  game.shake = Math.max(game.shake, enemy.kind === 'drifter' ? 7 : 4);
}

function damagePlayer(game) {
  const now = game.time;
  if (now < game.player.invulnerableUntil) return;
  if (game.player.shield) {
    game.player.shield = false;
    game.player.invulnerableUntil = now + 1.2;
    game.message = 'SHIELD ABSORBED THE HIT';
    game.messageTimer = 1.2;
    burst(game.particles, game.player.x, game.player.y, '#7ad9ff', 18, 240, game.rng);
    return;
  }
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 14;
  game.flash = 0.35;
  burst(game.particles, game.player.x, game.player.y, '#ff4d6d', 26, 320, game.rng);
  if (game.lives <= 0) {
    gameOver(game);
  } else {
    game.player.invulnerableUntil = now + 2;
    game.message = `HULL BREACH — ${game.lives} ${game.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`;
    game.messageTimer = 1.4;
  }
}

export function gameOver(game) {
  game.screen = 'over';
  game.lives = 0;
  game.message = '';
  game.messageTimer = 0;
  game.finalScore = game.score;
  game.finalWave = game.wave;
  if (game.score > game.hiScore) game.hiScore = game.score;
  burst(game.particles, game.player.x, game.player.y, '#ff4d6d', 40, 380, game.rng);
  burst(game.particles, game.player.x, game.player.y, '#ffd94d', 24, 260, game.rng);
}

function firePlayerBullet(game) {
  const p = game.player;
  const speed = 640;
  game.bullets.push(makeBullet(p.x - 10, p.y - 14, -30, -speed, true));
  game.bullets.push(makeBullet(p.x + 10, p.y - 14, 30, -speed, true));
  if (game.combo >= 14) {
    game.bullets.push(makeBullet(p.x - 18, p.y - 6, -140, -speed * 0.92, true));
    game.bullets.push(makeBullet(p.x + 18, p.y - 6, 140, -speed * 0.92, true));
  }
  p.fireCooldown = p.rapidTimer > 0 ? 0.09 : p.fireInterval;
}

function updatePlayer(game, input, dt) {
  const p = game.player;
  const steer = input.steerVector();
  const speed = 380;
  if (steer.x !== 0 || steer.y !== 0) {
    p.vx = steer.x * speed;
    p.vy = steer.y * speed;
    p.thrust = 1;
  } else if (input.mouseSeen) {
    // Mouse steering: ease toward the pointer when no keys are held.
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const s = Math.min(speed, d * 6);
      p.vx = (dx / d) * s;
      p.vy = (dy / d) * s;
      p.thrust = Math.min(1, d / 120);
    } else {
      p.vx = 0;
      p.vy = 0;
      p.thrust = 0;
    }
  } else {
    p.vx = 0;
    p.vy = 0;
    p.thrust = 0;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(p.radius, Math.min(WORLD_W - p.radius, p.x));
  p.y = Math.max(90, Math.min(WORLD_H - p.radius - 8, p.y));

  p.fireCooldown -= dt;
  if (p.rapidTimer > 0) p.rapidTimer -= dt;
  if (p.magnetTimer > 0) p.magnetTimer -= dt;
  if (input.firing() && p.fireCooldown <= 0) firePlayerBullet(game);
}

function collide(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

function updateCollisions(game, sound) {
  // Player bullets vs enemies.
  for (let bi = game.bullets.length - 1; bi >= 0; bi -= 1) {
    const bullet = game.bullets[bi];
    let consumed = false;
    for (let ei = game.enemies.length - 1; ei >= 0; ei -= 1) {
      const enemy = game.enemies[ei];
      if (collide(bullet, enemy)) {
        game.bullets.splice(bi, 1);
        consumed = true;
        enemy.hp -= 1;
        burst(game.particles, bullet.x, bullet.y, '#9ff3ff', 5, 140, game.rng);
        if (enemy.hp <= 0) {
          killEnemy(game, enemy, ei);
          sound.explosion(enemy.kind === 'drifter');
        }
        break;
      }
    }
    if (consumed) continue;
  }
  // Enemy bullets vs player.
  for (let i = game.enemyBullets.length - 1; i >= 0; i -= 1) {
    if (collide(game.enemyBullets[i], game.player)) {
      game.enemyBullets.splice(i, 1);
      damagePlayer(game);
      sound.hit();
      if (game.screen !== 'play') return;
    }
  }
  // Enemies vs player.
  for (let ei = game.enemies.length - 1; ei >= 0; ei -= 1) {
    if (collide(game.enemies[ei], game.player)) {
      killEnemy(game, game.enemies[ei], ei);
      sound.explosion(true);
      damagePlayer(game);
      sound.hit();
      if (game.screen !== 'play') return;
    }
  }
  // Shards vs player.
  for (let i = game.shards.length - 1; i >= 0; i -= 1) {
    if (collide(game.shards[i], game.player)) {
      const shard = game.shards.splice(i, 1)[0];
      game.shardsCollected += 1;
      game.combo += 1;
      game.comboTimer = 4;
      if (game.combo > game.comboBest) game.comboBest = game.combo;
      awardScore(game, shard.value, shard.x, shard.y, 'SHARD');
      sound.pickup(game.combo);
      burst(game.particles, shard.x, shard.y, '#ffd94d', 6, 120, game.rng);
    }
  }
  // Power-ups vs player.
  for (let i = game.powerups.length - 1; i >= 0; i -= 1) {
    if (collide(game.powerups[i], game.player)) {
      const powerup = game.powerups.splice(i, 1)[0];
      if (powerup.kind === 'shield') {
        game.player.shield = true;
        game.message = 'SHIELD ONLINE';
      } else if (powerup.kind === 'rapid') {
        game.player.rapidTimer = 8;
        game.message = 'RAPID FIRE — 8s';
      } else {
        game.player.magnetTimer = 8;
        game.message = 'SHARD MAGNET — 8s';
      }
      game.messageTimer = 1.4;
      awardScore(game, 50, powerup.x, powerup.y, 'POWER-UP');
      sound.powerup();
    }
  }
}

export function updateGame(game, input, dt, sound) {
  game.time += dt;
  // Background always drifts, even on the title screen.
  for (const star of game.stars) {
    star.y += star.depth * 24 * dt;
    star.twinkle += dt * 3;
    if (star.y > WORLD_H) { star.y = -2; star.x = game.rng() * WORLD_W; }
  }
  for (const nebula of game.nebulae) {
    nebula.y += nebula.drift * dt;
    if (nebula.y - nebula.radius > WORLD_H) nebula.y = -nebula.radius;
  }
  game.shake = Math.max(0, game.shake - 30 * dt);
  game.flash = Math.max(0, game.flash - dt);
  if (game.messageTimer > 0) game.messageTimer -= dt;

  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    if (updateParticle(game.particles[i], dt).life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i -= 1) {
    if (updatePopup(game.popups[i], dt).life <= 0) game.popups.splice(i, 1);
  }

  if (game.screen === 'title') {
    // Idle drift: a few drifters float by behind the title.
    if (game.enemies.length < 4 && game.rng() < dt * 0.8) {
      game.enemies.push(makeEnemy('drifter', game.rng, 1));
    }
    for (let i = game.enemies.length - 1; i >= 0; i -= 1) {
      updateEnemy(game.enemies[i], dt, game.time);
      if (game.enemies[i].y > WORLD_H + 60) game.enemies.splice(i, 1);
    }
    if (input.wasPressed('Space', 'Enter')) {
      sound.unlock();
      startGame(game);
      sound.waveStart();
    }
    return;
  }

  if (game.screen === 'over') {
    for (let i = game.enemies.length - 1; i >= 0; i -= 1) {
      updateEnemy(game.enemies[i], dt, game.time);
      if (game.enemies[i].y > WORLD_H + 60) game.enemies.splice(i, 1);
    }
    if (input.wasPressed('Space', 'Enter')) {
      sound.unlock();
      startGame(game);
      sound.waveStart();
    }
    return;
  }

  if (game.screen === 'paused') {
    if (input.wasPressed('KeyP', 'Escape')) game.screen = 'play';
    return;
  }

  // screen === 'play'
  if (input.wasPressed('KeyP', 'Escape')) {
    game.screen = 'paused';
    return;
  }
  if (input.wasPressed('KeyM')) sound.toggleMute();

  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  if (game.waveState === 'announce') {
    game.waveTimer -= dt;
    if (game.waveTimer <= 0) startWave(game);
  } else if (game.waveState === 'fighting') {
    if (game.spawnQueue.length > 0) {
      game.spawnTimer -= dt;
      if (game.spawnTimer <= 0) {
        game.enemies.push(makeEnemy(game.spawnQueue.shift(), game.rng, game.wave));
        game.spawnTimer = range(game.rng, 0.35, 0.9);
      }
    } else if (game.enemies.length === 0) {
      game.waveState = 'clear';
      game.waveTimer = 2.2;
      const bonus = 100 * game.wave;
      game.score += bonus;
      game.message = `WAVE ${game.wave} CLEAR — BONUS +${bonus}`;
      game.messageTimer = 2.2;
      sound.waveStart();
    }
  } else if (game.waveState === 'clear') {
    game.waveTimer -= dt;
    if (game.waveTimer <= 0) {
      game.wave += 1;
      game.waveState = 'announce';
      game.waveTimer = 1.6;
      game.message = `WAVE ${game.wave} — HARVEST THE VOID`;
      game.messageTimer = 1.6;
    }
  }

  updatePlayer(game, input, dt);

  for (let i = game.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = game.enemies[i];
    updateEnemy(enemy, dt, game.time);
    if (enemy.kind === 'weaver' && enemy.fireCooldown <= 0 && enemy.y > 40 && enemy.y < WORLD_H * 0.6) {
      const dx = game.player.x - enemy.x;
      const dy = game.player.y - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      game.enemyBullets.push(makeBullet(enemy.x, enemy.y + enemy.radius, (dx / d) * 220, (dy / d) * 220, false));
      enemy.fireCooldown = range(game.rng, 1.8, 3.2);
      sound.enemyLaser();
    }
    if (enemy.y > WORLD_H + 60) game.enemies.splice(i, 1);
  }

  for (let i = game.bullets.length - 1; i >= 0; i -= 1) {
    if (updateBullet(game.bullets[i], dt).life <= 0 || game.bullets[i].y < -20) game.bullets.splice(i, 1);
  }
  for (let i = game.enemyBullets.length - 1; i >= 0; i -= 1) {
    const b = updateBullet(game.enemyBullets[i], dt);
    if (b.life <= 0 || b.y > WORLD_H + 20 || b.y < -20 || b.x < -20 || b.x > WORLD_W + 20) game.enemyBullets.splice(i, 1);
  }
  for (let i = game.shards.length - 1; i >= 0; i -= 1) {
    if (updateShard(game.shards[i], dt, game.player, game.player.magnetTimer > 0).life <= 0) game.shards.splice(i, 1);
  }
  for (let i = game.powerups.length - 1; i >= 0; i -= 1) {
    if (updatePowerup(game.powerups[i], dt).life <= 0 || game.powerups[i].y > WORLD_H + 30) game.powerups.splice(i, 1);
  }

  updateCollisions(game, sound);
  if (game.screen !== 'play') return;
}

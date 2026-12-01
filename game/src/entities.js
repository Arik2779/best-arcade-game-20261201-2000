// Entities for VOID HARVEST: the salvage skiff, its bullets, the three enemy
// types, salvage shards, power-ups and particles. Pure data + update rules;
// drawing lives in render.js, spawning and collisions in world.js.

import { range, rangeInt } from './random.js';

export const WORLD_W = 1280;
export const WORLD_H = 800;

export function makePlayer() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H - 120,
    vx: 0,
    vy: 0,
    radius: 16,
    fireCooldown: 0,
    fireInterval: 0.16,
    rapidTimer: 0,
    magnetTimer: 0,
    shield: false,
    invulnerableUntil: 0,
    thrust: 0,
  };
}

// kind: 'drifter' (slow rock), 'stinger' (fast zigzag), 'weaver' (sine, shoots)
export function makeEnemy(kind, rng, wave) {
  const speedScale = 1 + (wave - 1) * 0.09;
  const base = {
    kind,
    x: range(rng, 60, WORLD_W - 60),
    y: -40,
    vx: 0,
    vy: 0,
    radius: 20,
    hp: 1,
    score: 100,
    shards: 1,
    t: 0,
    fireCooldown: range(rng, 1.2, 2.6),
    seed: rng(),
  };
  if (kind === 'drifter') {
    base.radius = range(rng, 26, 40);
    base.vy = range(rng, 55, 95) * speedScale;
    base.vx = range(rng, -30, 30);
    base.hp = 3;
    base.score = 150;
    base.shards = 2;
  } else if (kind === 'stinger') {
    base.radius = 16;
    base.vy = range(rng, 170, 240) * speedScale;
    base.vx = range(rng, -90, 90);
    base.hp = 1;
    base.score = 200;
    base.shards = 2;
  } else {
    base.radius = 22;
    base.vy = range(rng, 70, 110) * speedScale;
    base.hp = 2;
    base.score = 300;
    base.shards = 3;
  }
  return base;
}

export function updateEnemy(enemy, dt, time) {
  enemy.t += dt;
  if (enemy.kind === 'stinger') {
    enemy.vx = Math.sin(enemy.t * 5 + enemy.seed * 9) * 150;
  } else if (enemy.kind === 'weaver') {
    enemy.vx = Math.sin(enemy.t * 2.2 + enemy.seed * 7) * 130;
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  if (enemy.x < enemy.radius) enemy.x = enemy.radius;
  if (enemy.x > WORLD_W - enemy.radius) enemy.x = WORLD_W - enemy.radius;
  enemy.fireCooldown -= dt;
  return enemy;
}

export function makeBullet(x, y, vx, vy, friendly) {
  return { x, y, vx, vy, radius: friendly ? 5 : 6, friendly, life: 2.2 };
}

export function updateBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
  return bullet;
}

export function makeShard(x, y, rng) {
  return {
    x, y,
    vx: range(rng, -40, 40),
    vy: range(rng, 30, 90),
    radius: 9,
    value: 25,
    spin: range(rng, 0, Math.PI * 2),
    spinSpeed: range(rng, 2, 5),
    life: 9,
  };
}

export function updateShard(shard, dt, player, magnet) {
  shard.spin += shard.spinSpeed * dt;
  shard.life -= dt;
  if (magnet) {
    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = 900 / Math.max(60, d);
    shard.vx += (dx / d) * pull * dt * 8;
    shard.vy += (dy / d) * pull * dt * 8;
  } else {
    shard.vx *= 1 - 0.6 * dt;
    shard.vy *= 1 - 0.6 * dt;
  }
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  if (shard.x < shard.radius) shard.x = shard.radius;
  if (shard.x > WORLD_W - shard.radius) shard.x = WORLD_W - shard.radius;
  return shard;
}

// kind: 'shield' | 'rapid' | 'magnet'
export function makePowerup(x, y, rng) {
  const kind = ['shield', 'rapid', 'magnet'][rangeInt(rng, 0, 2)];
  return { x, y, vx: 0, vy: 60, radius: 15, kind, life: 10, spin: 0 };
}

export function updatePowerup(powerup, dt) {
  powerup.y += powerup.vy * dt;
  powerup.spin += 3 * dt;
  powerup.life -= dt;
  return powerup;
}

export function makeParticle(x, y, vx, vy, color, size, life) {
  return { x, y, vx, vy, color, size, life, maxLife: life };
}

export function burst(particles, x, y, color, count, speed, rng) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const sp = range(rng, speed * 0.3, speed);
    particles.push(makeParticle(
      x, y,
      Math.cos(angle) * sp, Math.sin(angle) * sp,
      color, range(rng, 2, 5), range(rng, 0.35, 0.8),
    ));
  }
}

export function updateParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 1 - 1.6 * dt;
  particle.vy *= 1 - 1.6 * dt;
  particle.life -= dt;
  return particle;
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

export function updatePopup(popup, dt) {
  popup.y -= 42 * dt;
  popup.life -= dt;
  return popup;
}

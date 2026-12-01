// Deterministic screenshot scenes for VOID HARVEST.
// ?shot=start shows the title, ?shot=play a busy mid-wave fight, ?shot=end
// the game-over screen — each built from the game's own code and seeded RNG,
// so a screenshot is always a real render of the game.

import { makeEnemy, makeShard, makePowerup, makeBullet } from './entities.js';
import { makeGame, startGame, gameOver } from './world.js';

function seedPlayScene(game, seed, variant = 1) {
  startGame(game);
  const wave = variant === 2 ? 5 : 3;
  game.wave = wave;
  game.score = variant === 2 ? 2480 : 1250;
  game.hiScore = 3420;
  game.combo = variant === 2 ? 17 : 9;
  game.comboTimer = 3.2;
  game.comboBest = game.combo;
  game.kills = variant === 2 ? 39 : 21;
  game.shardsCollected = variant === 2 ? 58 : 34;
  game.waveState = 'fighting';
  game.message = '';
  game.messageTimer = 0;
  game.player.x = variant === 2 ? 420 : 640;
  game.player.y = 620;
  game.player.shield = variant === 2 ? false : true;
  game.player.rapidTimer = variant === 2 ? 0 : 4;
  game.player.magnetTimer = variant === 2 ? 5 : 0;
  const rng = game.rng;
  const kinds = variant === 2
    ? ['weaver', 'stinger', 'drifter', 'weaver', 'stinger', 'drifter', 'weaver', 'stinger', 'drifter']
    : ['drifter', 'drifter', 'stinger', 'stinger', 'weaver', 'weaver', 'drifter', 'stinger'];
  const spots = variant === 2
    ? [
        [980, 170], [760, 120], [520, 190], [300, 140], [1080, 300],
        [640, 260], [180, 200], [880, 330], [420, 320],
      ]
    : [
        [300, 180], [520, 130], [760, 200], [980, 150], [430, 280],
        [860, 300], [180, 320], [1100, 260],
      ];
  kinds.forEach((kind, i) => {
    const enemy = makeEnemy(kind, rng, wave);
    enemy.x = spots[i][0];
    enemy.y = spots[i][1];
    enemy.t = seed * 0.7 + i;
    game.enemies.push(enemy);
  });
  game.bullets.push(makeBullet(game.player.x - 10, 560, -30, -640, true));
  game.bullets.push(makeBullet(game.player.x + 10, 560, 30, -640, true));
  if (variant === 2) {
    game.bullets.push(makeBullet(game.player.x - 18, 600, -140, -590, true));
    game.bullets.push(makeBullet(game.player.x + 18, 600, 140, -590, true));
  } else {
    game.bullets.push(makeBullet(610, 600, -140, -590, true));
    game.bullets.push(makeBullet(670, 600, 140, -590, true));
  }
  game.enemyBullets.push(makeBullet(860, 330, -60, 220, false));
  game.enemyBullets.push(makeBullet(430, 310, 40, 220, false));
  for (let i = 0; i < 7; i += 1) {
    const shard = makeShard(420 + i * 52, 420 + (i % 2) * 46, rng);
    shard.vx = 0;
    shard.vy = 0;
    game.shards.push(shard);
  }
  const powerup = makePowerup(1050, 480, rng);
  powerup.kind = variant === 2 ? 'rapid' : 'magnet';
  game.powerups.push(powerup);
  // A burst of particles so the frame reads as mid-action.
  game.particles.push(
    { x: 520, y: 150, vx: 120, vy: -80, color: '#ff7a3c', size: 4, life: 0.6, maxLife: 0.8 },
    { x: 520, y: 150, vx: -90, vy: 60, color: '#ffd94d', size: 3, life: 0.5, maxLife: 0.8 },
    { x: 760, y: 210, vx: 60, vy: 100, color: '#ff4d6d', size: 4, life: 0.7, maxLife: 0.8 },
    { x: 980, y: 160, vx: -140, vy: -40, color: '#9ff3ff', size: 3, life: 0.6, maxLife: 0.8 },
  );
  game.popups.push({ x: 520, y: 110, text: '+300', color: '#ffd94d', life: 0.7, maxLife: 0.9 });
  game.popups.push({ x: 760, y: 170, text: '+200', color: '#9ff3ff', life: 0.7, maxLife: 0.9 });
}

function seedEndScene(game) {
  startGame(game);
  game.score = 3420;
  game.wave = 6;
  game.kills = 48;
  game.shardsCollected = 71;
  game.comboBest = 17;
  game.hiScore = 3420;
  gameOver(game);
  game.player.x = 640;
  game.player.y = 620;
  game.particles.push(
    { x: 640, y: 620, vx: 160, vy: -120, color: '#ff4d6d', size: 5, life: 0.8, maxLife: 0.9 },
    { x: 640, y: 620, vx: -150, vy: 90, color: '#ffd94d', size: 4, life: 0.8, maxLife: 0.9 },
    { x: 640, y: 620, vx: 40, vy: 180, color: '#ff7a3c', size: 4, life: 0.8, maxLife: 0.9 },
  );
}

// Builds the game for a screenshot scene (or plain play when shot is absent).
// Returns true when a scene was staged and the frame is ready to capture.
export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') ?? '1') || 1;
  if (shot === 'start') {
    game.hiScore = 3420;
    return true;
  }
  if (shot === 'play') {
    seedPlayScene(game, seed, 1);
    return true;
  }
  if (shot === 'play2') {
    seedPlayScene(game, seed, 2);
    return true;
  }
  if (shot === 'end') {
    seedEndScene(game);
    return true;
  }
  return false;
}

export { makeGame };

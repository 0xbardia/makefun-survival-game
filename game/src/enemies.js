// Emberwood — the grey wolves of the wood. One job: spawn at nightfall,
// stalk the player, bite when close, and keep clear of campfire light.
import { CAMPFIRE_WOLF_KEEPOUT, WORLD, WOLF } from './config.js';
import { range } from './random.js';
import { hurtPlayer } from './player.js';

function nearestLitFire(game, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const s of game.structures) {
    if (s.kind !== 'campfire' || !s.lit || s.fuel <= 0) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best ? { fire: best, dist: bestDist } : null;
}

/** How many wolves tonight: more each night the player survives. */
export function wolvesTonight(game) {
  return Math.min(2 + game.day, 5);
}

/** Bring the night's wolves in at the edge of the world, near the player. */
export function spawnWolves(game) {
  const p = game.player;
  const count = wolvesTonight(game);
  for (let i = 0; i < count; i += 1) {
    const angle = range(game.rng, 0, Math.PI * 2);
    const dist = range(game.rng, 420, 600);
    game.wolves.push({
      x: Math.max(40, Math.min(WORLD.width - 40, p.x + Math.cos(angle) * dist)),
      y: Math.max(40, Math.min(WORLD.height - 40, p.y + Math.sin(angle) * dist)),
      hp: WOLF.hp,
      biteCooldown: 0,
      fleeTimer: 0,
      retreatTimer: 0,
      flash: 0,
      phase: range(game.rng, 0, Math.PI * 2),
      state: 'stalk',
    });
  }
  game.audio.howl();
}

/** One wolf's decision for this tick: stalk, circle a fire, flee, or bite. */
export function updateWolves(game, dt) {
  const p = game.player;
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
    if (wolf.fleeTimer > 0) wolf.fleeTimer -= dt;
    if (wolf.retreatTimer > 0) wolf.retreatTimer -= dt;
    if (wolf.flash > 0) wolf.flash -= dt;

    const distToPlayer = Math.hypot(p.x - wolf.x, p.y - wolf.y);
    const fire = nearestLitFire(game, wolf.x, wolf.y);

    let tx = p.x;
    let ty = p.y;
    let speed = WOLF.speed;
    if (wolf.fleeTimer > 0) {
      // Flinching away from a solid hit.
      tx = wolf.x + (wolf.x - p.x);
      ty = wolf.y + (wolf.y - p.y);
      speed = WOLF.speed * 1.5;
    } else if (wolf.retreatTimer > 0) {
      // After a bite, fall back out of reach and circle.
      tx = wolf.x + (wolf.x - p.x) * 2;
      ty = wolf.y + (wolf.y - p.y) * 2;
      speed = WOLF.speed * 0.95;
    } else if (fire && fire.dist < CAMPFIRE_WOLF_KEEPOUT && distToPlayer > 130) {
      // Firelight holds them: circle the fire, waiting for the player to stray.
      const angle = Math.atan2(wolf.y - fire.fire.y, wolf.x - fire.fire.x) + dt * 0.5;
      tx = fire.fire.x + Math.cos(angle) * (CAMPFIRE_WOLF_KEEPOUT + 20);
      ty = fire.fire.y + Math.sin(angle) * (CAMPFIRE_WOLF_KEEPOUT + 20);
      speed = WOLF.speed * 0.55;
    }

    const dx = tx - wolf.x;
    const dy = ty - wolf.y;
    const d = Math.hypot(dx, dy);
    if (d > 1) {
      wolf.x += (dx / d) * speed * dt;
      wolf.y += (dy / d) * speed * dt;
    }
    wolf.x = Math.max(20, Math.min(WORLD.width - 20, wolf.x));
    wolf.y = Math.max(20, Math.min(WORLD.height - 20, wolf.y));

    if (distToPlayer < 34 && wolf.biteCooldown <= 0 && wolf.fleeTimer <= 0) {
      wolf.biteCooldown = WOLF.biteCooldown;
      // Lunge in, bite, then fall back and circle: the pack stays visible
      // and threatening instead of chewing the player down in one spot.
      wolf.retreatTimer = 2.6;
      hurtPlayer(game, WOLF.biteDamage, 'A wolf bit you!');
    }
  }
  // The dead are cleared by the engine each tick.
  game.wolves = game.wolves.filter((w) => w.hp > 0);
}

/** At dawn the pack melts back into the trees. */
export function clearWolves(game) {
  game.wolves = [];
}

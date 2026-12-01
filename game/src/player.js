// Emberwood — Wren, the forager. One job: the player's body and hands:
// moving, swinging the axe (or bare hands), eating, and taking damage.
import { PLAYER_RADIUS, PLAYER_SPEED, SWING_ARC, SWING_COOLDOWN, SWING_RANGE, WOLF } from './config.js';
import { nearestNode, nodeRadius, nodeYield, resolveCollisions } from './world.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    dir: -Math.PI / 2, // facing up at the start
    hp: 100,
    hunger: 100,
    warmth: 100,
    swingTimer: 0,
    swingCooldown: 0,
    swingAngle: 0,
    hurtFlash: 0,
    steps: 0,
  };
}

/** Move the player by the input vector, then keep them out of solid things. */
export function movePlayer(game, input, dt) {
  const p = game.player;
  const v = input.moveVector();
  if (v.x !== 0 || v.y !== 0) {
    p.x += v.x * PLAYER_SPEED * dt;
    p.y += v.y * PLAYER_SPEED * dt;
    p.dir = Math.atan2(v.y, v.x);
    p.steps += dt * 9;
  }
  resolveCollisions(game.world, p, PLAYER_RADIUS);
  if (p.swingCooldown > 0) p.swingCooldown -= dt;
  if (p.swingTimer > 0) p.swingTimer -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
}

/** Where the player is aiming: the mouse in world space, else their facing. */
export function aimAngle(game, input, camera) {
  if (input.mouseX !== undefined && (input.mouseX !== 0 || input.mouseY !== 0)) {
    const wx = camera.x + input.mouseX;
    const wy = camera.y + input.mouseY;
    return Math.atan2(wy - game.player.y, wx - game.player.x);
  }
  return game.player.dir;
}

/** Angle difference wrapped to [-PI, PI]. */
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * One swing of the axe (or hands): hits the nearest wolf or gatherable node
 * inside range and inside the swing arc. Returns what was hit, or null.
 */
export function swingAt(game, angle) {
  const p = game.player;
  if (p.swingCooldown > 0) return null;
  p.swingCooldown = SWING_COOLDOWN;
  p.swingTimer = 0.22;
  p.swingAngle = angle;
  game.audio.swing();

  // Wolves first: a threat in reach is always the priority.
  let bestWolf = null;
  let bestWolfDist = SWING_RANGE + 14;
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    const a = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    if (d < bestWolfDist && Math.abs(angleDiff(a, angle)) < SWING_ARC) {
      bestWolf = wolf;
      bestWolfDist = d;
    }
  }
  if (bestWolf) {
    const damage = game.inv.axe ? WOLF.axeDamage : WOLF.handDamage;
    bestWolf.hp -= damage;
    bestWolf.flash = 0.15;
    bestWolf.fleeTimer = 0.7; // a solid hit makes it flinch back
    if (bestWolf.hp <= 0) {
      game.stats.wolvesSlain += 1;
      game.audio.wolfDie();
      addMessage(game, 'Wolf driven off — it left meat behind.');
      addToInventory(game, 'meat', 2);
    }
    return { type: 'wolf', wolf: bestWolf };
  }

  const found = nearestNode(game.world, p.x, p.y, ['tree', 'rock', 'bush', 'grass'], SWING_RANGE + 26);
  if (!found) return { type: 'miss' };
  const node = found.node;
  const a = Math.atan2(node.y - p.y, node.x - p.x);
  if (Math.abs(angleDiff(a, angle)) > SWING_ARC + 0.35) return { type: 'miss' };
  const hasAxe = game.inv.axe;
  const damage = node.kind === 'grass' ? 1 : hasAxe ? 2 : 1;
  node.hp -= damage;
  const yieldKind = nodeYield(node);
  const amount = node.kind === 'bush' ? 2 : hasAxe ? 2 : 1;
  addToInventory(game, yieldKind, amount);
  game.stats.gathered += amount;
  game.audio.chop();
  if (node.hp <= 0) {
    node.regrow = node.kind === 'bush' ? 45 : node.kind === 'tree' ? 90 : 120;
  }
  return { type: 'node', node, yieldKind, amount };
}

/** Eat one raw berry, or a cooked meal if that is what is asked for. */
export function eatFood(game, kind) {
  const p = game.player;
  if (kind === 'berry') {
    if (game.inv.berry <= 0) return false;
    game.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + 18);
    game.audio.eat();
    addMessage(game, 'Ate a handful of berries. Sweet, a little tart.');
    return true;
  }
  if (kind === 'meal') {
    if (game.inv.meal <= 0) return false;
    game.inv.meal -= 1;
    p.hunger = Math.min(100, p.hunger + 45);
    p.hp = Math.min(100, p.hp + 8);
    game.audio.eat();
    addMessage(game, 'Ate a hot cooked meal by the fire. Strength returns.');
    return true;
  }
  if (kind === 'meat') {
    if (game.inv.meat <= 0) return false;
    game.inv.meat -= 1;
    p.hunger = Math.min(100, p.hunger + 12);
    p.hp = Math.max(1, p.hp - 2); // raw wolf meat is a gamble
    game.audio.eat();
    addMessage(game, 'Ate raw meat. It helps, barely — cook it next time.');
    return true;
  }
  return false;
}

/** Hurt the player; returns true when the hit kills them. */
export function hurtPlayer(game, damage, cause) {
  const p = game.player;
  p.hp -= damage;
  p.hurtFlash = 0.3;
  game.audio.hurt();
  if (cause) addMessage(game, cause);
  if (p.hp <= 0) {
    p.hp = 0;
    game.screen = 'over';
    game.audio.gameOver();
    return true;
  }
  return false;
}

export function addToInventory(game, kind, amount) {
  game.inv[kind] = (game.inv[kind] || 0) + amount;
}

export function addMessage(game, text) {
  game.messages.push({ text, t: game.time });
  if (game.messages.length > 5) game.messages.shift();
}

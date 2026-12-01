// Emberwood — the world itself: a clearing in an old pine wood, a pond, and
// the things in it you can gather. One job: build a seeded world and answer
// questions about it (what is near here, what blocks movement, what can I hit).
import { WORLD } from './config.js';
import { range, rangeInt } from './random.js';

const NODE_HP = { tree: 3, rock: 3, bush: 3, grass: 1 };
const NODE_RADIUS = { tree: 20, rock: 18, bush: 16, grass: 8 };
const NODE_YIELD = { tree: 'wood', rock: 'stone', bush: 'berry', grass: 'fiber' };

function scatter(rng, count, margin, avoidPond) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 40) {
    guard += 1;
    const x = range(rng, margin, WORLD.width - margin);
    const y = range(rng, margin, WORLD.height - margin);
    if (avoidPond && Math.hypot(x - avoidPond.x, y - avoidPond.y) < avoidPond.r + 70) continue;
    let tooClose = false;
    for (const p of points) {
      if (Math.hypot(p.x - x, p.y - y) < 52) { tooClose = true; break; }
    }
    if (!tooClose) points.push({ x, y });
  }
  return points;
}

export function createWorld(rng) {
  const pond = { x: WORLD.width * 0.72, y: WORLD.height * 0.3, r: 150 };
  const nodes = [];
  for (const p of scatter(rng, 96, 90, pond)) {
    nodes.push({ kind: 'tree', ...p, hp: NODE_HP.tree, maxHp: NODE_HP.tree, regrow: 0, variant: rangeInt(rng, 0, 2) });
  }
  for (const p of scatter(rng, 42, 90, pond)) {
    nodes.push({ kind: 'rock', ...p, hp: NODE_HP.rock, maxHp: NODE_HP.rock, regrow: 0, variant: rangeInt(rng, 0, 2) });
  }
  for (const p of scatter(rng, 34, 90, pond)) {
    nodes.push({ kind: 'bush', ...p, hp: NODE_HP.bush, maxHp: NODE_HP.bush, regrow: 0, variant: rangeInt(rng, 0, 1) });
  }
  for (const p of scatter(rng, 70, 60, pond)) {
    nodes.push({ kind: 'grass', ...p, hp: NODE_HP.grass, maxHp: NODE_HP.grass, regrow: 0, variant: rangeInt(rng, 0, 2) });
  }
  const flowers = [];
  for (let i = 0; i < 160; i += 1) {
    flowers.push({ x: range(rng, 40, WORLD.width - 40), y: range(rng, 40, WORLD.height - 40), color: ['#e8a7c3', '#f2d06b', '#b9a7e8'][rangeInt(rng, 0, 2)] });
  }
  const tufts = [];
  for (let i = 0; i < 260; i += 1) {
    tufts.push({ x: range(rng, 30, WORLD.width - 30), y: range(rng, 30, WORLD.height - 30), lean: range(rng, -0.4, 0.4) });
  }
  return { nodes, pond, flowers, tufts, spawn: { x: WORLD.width / 2, y: WORLD.height / 2 } };
}

/** The radius a node occupies for drawing and collision. */
export function nodeRadius(node) {
  return NODE_RADIUS[node.kind];
}

/** What a node gives when you work it. */
export function nodeYield(node) {
  return NODE_YIELD[node.kind];
}

/** Does this node block walking? Trees and rocks do; bushes and grass do not. */
export function nodeBlocks(node) {
  return node.kind === 'tree' || node.kind === 'rock';
}

/** Nearest living node of any of `kinds` within `maxDist` of (x, y). */
export function nearestNode(world, x, y, kinds, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const node of world.nodes) {
    if (node.hp <= 0 || !kinds.includes(node.kind)) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best ? { node: best, dist: bestDist } : null;
}

/** Push a moving circle out of solid nodes and the pond edge; returns nothing. */
export function resolveCollisions(world, body, radius) {
  for (const node of world.nodes) {
    if (node.hp <= 0 || !nodeBlocks(node)) continue;
    const dx = body.x - node.x;
    const dy = body.y - node.y;
    const d = Math.hypot(dx, dy);
    const min = radius + nodeRadius(node) * 0.7;
    if (d > 0.001 && d < min) {
      body.x = node.x + (dx / d) * min;
      body.y = node.y + (dy / d) * min;
    }
  }
  const pond = world.pond;
  const pd = Math.hypot(body.x - pond.x, body.y - pond.y);
  const pondMin = pond.r - 6;
  if (pd < pondMin && pd > 0.001) {
    body.x = pond.x + ((body.x - pond.x) / pd) * pondMin;
    body.y = pond.y + ((body.y - pond.y) / pd) * pondMin;
  }
  body.x = Math.max(24, Math.min(WORLD.width - 24, body.x));
  body.y = Math.max(24, Math.min(WORLD.height - 24, body.y));
}

/** Regrow harvested nodes over time so the wood never runs dry. */
export function updateNodeRegrowth(world, dt) {
  for (const node of world.nodes) {
    if (node.hp > 0) continue;
    node.regrow -= dt;
    if (node.regrow <= 0) node.hp = node.maxHp;
  }
}

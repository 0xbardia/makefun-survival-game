// Emberwood — the deterministic screenshot scenes behind ?shot=. Each scene
// plays the real rules forward from a fresh seeded world for a fixed number
// of steps, steered by a simple autopilot (walk to what is needed, gather it,
// craft a campfire, stand by the fire when the wolves come), so every frame
// is what a short game really looks like and the same seed always gives the
// same frame. The four scenes:
//   start  — the title screen over a fresh dawn wood
//   day    — the cover: midday, campfire built, pack full, HUD complete
//   night  — deep night, wolves circling the firelight
//   gather — early morning, gathering berries by the pond
import { STEP, createGame, resetGame, stepGame } from './engine.js';
import { DAY_LENGTH } from './config.js';
import { nearestNode } from './world.js';
import { tryCraft, tryCook, structureNear } from './craft.js';
import { followCamera } from './render.js';

const SAMPLE = STEP;
const SHOT_SEED = 'emberwood-shot-3'; // a dry day one: no rain over the scenes

/** Aim the autopilot's swing at a point, in screen coordinates. */
function inputToward(game, camera, wx, wy, extra = {}) {
  const pressed = new Set(extra.pressed || []);
  const dx = wx - game.player.x;
  const dy = wy - game.player.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    mouseX: wx - camera.x,
    mouseY: wy - camera.y,
    mouseDown: !!extra.swing,
    clicked: false,
    held: () => false,
    pressed: (name) => pressed.has(name),
    moveVector: () => ({ x: dx / len, y: dy / len }),
    endTick: () => {},
  };
}

function idleInput(extra = {}) {
  const pressed = new Set(extra.pressed || []);
  return {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    held: () => false,
    pressed: (name) => pressed.has(name),
    moveVector: () => ({ x: 0, y: 0 }),
    endTick: () => {},
  };
}

/** How much of each thing a sensible forager wants before stopping. */
const WANT = { wood: 8, stone: 5, berry: 8, fiber: 6, meal: 2 };

/**
 * One autopilot decision: what would a sensible forager do right now?
 * Returns { wx, wy, swing } — walk toward (wx, wy), swinging when close —
 * and performs crafting directly, as if the keys had been pressed.
 * `mode` is 'day', 'night' or 'gather': at night the forager only swings
 * when a wolf is right on top of them, so the pack stays on screen circling
 * the fire; while gathering, no campfire is built yet — it is still morning.
 */
function autopilot(game, camera, mode) {
  const p = game.player;
  const inv = game.inv;
  const fire = game.structures.find((s) => s.kind === 'campfire');

  // A wolf in reach: swing at it — at night, never: the forager stands
  // their ground by the fire and lets the pack circle in view.
  const threatRange = mode === 'night' ? 0 : 110;
  let threat = null;
  let threatDist = threatRange;
  for (const wolf of game.wolves) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d < threatDist) {
      threatDist = d;
      threat = wolf;
    }
  }
  if (threat) return { wx: threat.x, wy: threat.y, swing: true };

  const night = game.time % DAY_LENGTH > 168;

  // Night: stay by the fire; feed it if it is running low.
  if (night && fire) {
    if (fire.fuel < 40 && inv.wood > 0) {
      return { wx: fire.x, wy: fire.y, swing: false, pressE: true };
    }
    if (Math.hypot(fire.x - p.x, fire.y - p.y) > 90) return { wx: fire.x, wy: fire.y, swing: false };
    return { wx: p.x, wy: p.y, swing: false };
  }

  // Keep the fire fed through the day, so it is still burning at nightfall.
  if (fire && fire.fuel < 60 && inv.wood > 0) {
    return { wx: fire.x, wy: fire.y, swing: false, pressE: true };
  }

  // The one campfire this scene ever builds, right where the forager stands.
  // (Not while gathering: it is still morning, and the fire comes later.)
  if (mode !== 'gather' && !fire && inv.wood >= 5 && inv.stone >= 3) {
    tryCraft(game, 'campfire');
    return { wx: p.x, wy: p.y, swing: false };
  }
  // Enough for an axe and none carried: make one.
  if (!inv.axe && inv.wood >= 2 && inv.stone >= 2) {
    tryCraft(game, 'axe');
  }
  // Berries piling up and a fire nearby: cook a meal, but never a stockpile.
  if (fire && inv.berry >= 6 && inv.meal < WANT.meal) tryCook(game);

  // Everything wanted, fire built: settle by the fire and rest. (While
  // gathering, there is no fire yet, so the pack alone is enough.)
  const settled = inv.wood >= WANT.wood && inv.stone >= WANT.stone
    && inv.berry >= 6 && inv.fiber >= 4 && (mode === 'gather' || fire);
  if (settled) {
    if (fire && Math.hypot(fire.x - p.x, fire.y - p.y) > 70) return { wx: fire.x, wy: fire.y, swing: false };
    // Idle by the fire; swing at anything right beside it.
    const near = nearestNode(game.world, p.x, p.y, ['tree', 'rock', 'bush', 'grass'], 62);
    if (near) return { wx: near.node.x, wy: near.node.y, swing: true };
    return { wx: p.x, wy: p.y, swing: false };
  }

  // What is needed next? Wood first, then stone, then berries, then fiber.
  let kinds = ['tree'];
  if (inv.wood >= WANT.wood) kinds = ['rock'];
  if (inv.wood >= WANT.wood && inv.stone >= WANT.stone) kinds = ['bush'];
  if (inv.wood >= WANT.wood && inv.stone >= WANT.stone && inv.berry >= WANT.berry) kinds = ['grass'];
  if (inv.wood >= WANT.wood && inv.stone >= WANT.stone && inv.berry >= WANT.berry && inv.fiber >= WANT.fiber) kinds = ['tree', 'bush'];

  const found = nearestNode(game.world, p.x, p.y, kinds, 1200);
  if (!found) return { wx: p.x, wy: p.y, swing: false };
  const node = found.node;
  const dist = found.dist;
  if (dist < 62) return { wx: node.x, wy: node.y, swing: true };
  return { wx: node.x, wy: node.y, swing: false };
}

/** Run the game forward `seconds` of game time under the autopilot. */
function runAutopilot(game, camera, seconds, mode) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    followCamera(camera, game);
    const plan = autopilot(game, camera, mode);
    const input = inputToward(game, camera, plan.wx, plan.wy, {
      swing: plan.swing,
      pressed: plan.pressE ? ['e'] : [],
    });
    stepGame(game, input, SAMPLE);
    if (game.screen !== 'play') break;
  }
  followCamera(camera, game);
}

/**
 * Set `game` to the named scene and return the screen to draw over it.
 * Any unknown name is the title scene.
 */
export function stageShot(name, game, camera) {
  resetGame(game, SHOT_SEED);
  game.screen = 'play';
  if (name === 'start') {
    for (let i = 0; i < 5 / SAMPLE; i += 1) stepGame(game, idleInput(), SAMPLE);
    game.screen = 'title';
    followCamera(camera, game);
    return { screen: 'title' };
  }
  if (name === 'gather') {
    // Start on the pond's south-west shore, beside a berry bush, so the
    // morning gathering happens by the water; no campfire yet — it is
    // barely past dawn.
    const shore = { x: game.world.pond.x - 190, y: game.world.pond.y + 190 };
    const bush = nearestNode(game.world, shore.x, shore.y, ['bush'], 400);
    if (bush) {
      game.player.x = bush.node.x + 55;
      game.player.y = bush.node.y + 20;
    } else {
      game.player.x = shore.x;
      game.player.y = shore.y;
    }
    runAutopilot(game, camera, 7, 'gather');
    return { screen: 'play' };
  }
  if (name === 'night') {
    // Just into the night: the pack has closed in and is circling the fire.
    runAutopilot(game, camera, 178, 'night');
    return { screen: 'play' };
  }
  // 'day' and anything else: the cover scene, midday with a fire built.
  runAutopilot(game, camera, 96, 'day');
  return { screen: 'play' };
}

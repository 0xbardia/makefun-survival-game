// Emberwood — the engine. One job: own the whole game state, create it from
// a seed, and advance it one fixed step: clock, hunger, warmth, wolves,
// structures, day rollover, and game over. Rendering and input live elsewhere.
import {
  DAY_LENGTH,
  FED_REGEN,
  FREEZE_DAMAGE,
  HUNGER_DRAIN_PER_SECOND,
  STARVE_DAMAGE,
  WARMTH_FIRE_GAIN,
  WARMTH_NIGHT_DRAIN,
  WARMTH_RAIN_EXTRA,
  WARMTH_SHELTER_GAIN,
} from './config.js';
import { createAudio } from './audio.js';
import { createInventory } from './inventory.js';
import { createWorld, updateNodeRegrowth } from './world.js';
import { createPlayer, eatFood, hurtPlayer, movePlayer, swingAt, addMessage } from './player.js';
import { clearWolves, spawnWolves, updateWolves } from './enemies.js';
import { clockLabel, currentPhase, darknessAt, isNight, isRaining, rainLevel, rollWeather, timeOfDay } from './daynight.js';
import { interactWithStructure, structureNear, tryCook, tryCraft, updateStructures } from './craft.js';
import { mulberry32, seedFromString } from './random.js';

export const STEP = 1 / 60;

/** A fresh game from a seed string: same seed, same wood, same weather. */
export function createGame(seedText) {
  const seed = typeof seedText === 'number' ? seedText : seedFromString(seedText || 'emberwood');
  const rng = mulberry32(seed);
  const world = createWorld(rng);
  const game = {
    seed,
    rng,
    time: 0,
    day: 1,
    screen: 'title',
    world,
    player: createPlayer(world.spawn),
    inv: createInventory(),
    structures: [],
    wolves: [],
    weather: { rainStart: -1, rainEnd: -1 },
    messages: [],
    stats: { gathered: 0, crafted: 0, wolvesSlain: 0, daysSurvived: 0 },
    audio: createAudio(),
    wolvesSpawnedTonight: false,
    birdTimer: 8,
    overReason: '',
  };
  rollWeather(game);
  return game;
}

/** Reset a game to a fresh seeded state (used by the title screen and shots). */
export function resetGame(game, seedText) {
  const fresh = createGame(seedText ?? game.seed);
  for (const key of Object.keys(fresh)) game[key] = fresh[key];
  return game;
}

function nearestFireDistance(game) {
  let best = Infinity;
  for (const s of game.structures) {
    if (s.kind !== 'campfire' || !s.lit || s.fuel <= 0) continue;
    best = Math.min(best, Math.hypot(s.x - game.player.x, s.y - game.player.y));
  }
  return best;
}

function nearShelter(game) {
  return structureNear(game, 'shelter', game.player.x, game.player.y, 90) !== null;
}

/** Advance the survival simulation one fixed step. `input` is the live input
 *  object, or a synthetic one from the screenshot autopilot. */
export function stepGame(game, input, dt) {
  if (game.screen !== 'play') return;
  const p = game.player;
  game.time += dt;

  // --- the clock: a new day at dawn, wolves at nightfall ---
  const phase = currentPhase(game);
  if (phase.name === 'Night' && !game.wolvesSpawnedTonight) {
    game.wolvesSpawnedTonight = true;
    spawnWolves(game);
    addMessage(game, 'Night falls. Grey shapes move between the trees…');
  }
  if (phase.name === 'Dawn' && game.wolvesSpawnedTonight) {
    game.wolvesSpawnedTonight = false;
    clearWolves(game);
  }
  const previousDay = game.day;
  game.day = Math.floor(game.time / DAY_LENGTH) + 1;
  if (game.day > previousDay) {
    game.stats.daysSurvived = game.day - 1;
    rollWeather(game);
    addMessage(game, `Dawn of day ${game.day}. You survived another night.`);
    game.audio.dawn();
  }

  // --- movement and the player's hands ---
  movePlayer(game, input, dt);
  if (input.mouseDown || input.clicked) {
    const angle = Math.atan2(
      input.mouseY + (game.camera?.y ?? 0) - p.y,
      input.mouseX + (game.camera?.x ?? 0) - p.x,
    );
    swingAt(game, angle);
  }

  // --- crafting and eating keys (edge-triggered) ---
  if (input.pressed('1')) { const m = tryCraft(game, 'campfire'); if (m) addMessage(game, m); }
  if (input.pressed('2')) { const m = tryCraft(game, 'axe'); if (m) addMessage(game, m); }
  if (input.pressed('3')) { const m = tryCraft(game, 'shelter'); if (m) addMessage(game, m); }
  if (input.pressed('4')) { const m = tryCook(game); if (m) addMessage(game, m); }
  if (input.pressed('e')) {
    const m = interactWithStructure(game);
    if (m) addMessage(game, m);
  }
  if (input.pressed('f')) eatFood(game, 'berry');
  if (input.pressed('g')) eatFood(game, 'meal');
  if (input.pressed('h')) eatFood(game, 'meat');

  // --- hunger always drains; a full belly heals, an empty one hurts ---
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SECOND * dt);
  if (p.hunger <= 0) {
    hurtPlayer(game, STARVE_DAMAGE * dt, '');
    if (game.screen === 'over') { game.overReason = 'Hunger took you in the end.'; return; }
  } else if (p.hunger > 50 && p.hp > 0 && p.hp < 100 && p.warmth > 40) {
    p.hp = Math.min(100, p.hp + FED_REGEN * dt);
  }

  // --- warmth: night and rain chill, fire and shelter warm ---
  const night = isNight(game);
  const raining = isRaining(game);
  if (night) {
    p.warmth -= (WARMTH_NIGHT_DRAIN + (raining ? WARMTH_RAIN_EXTRA : 0)) * dt;
  } else if (p.warmth < 100) {
    p.warmth = Math.min(100, p.warmth + 1.5 * dt);
  }
  const fireDist = nearestFireDistance(game);
  if (fireDist < 200) p.warmth = Math.min(100, p.warmth + WARMTH_FIRE_GAIN * dt);
  if (nearShelter(game)) p.warmth = Math.min(100, p.warmth + WARMTH_SHELTER_GAIN * dt);
  p.warmth = Math.max(0, p.warmth);
  if (p.warmth <= 0) {
    hurtPlayer(game, FREEZE_DAMAGE * dt, '');
    if (game.screen === 'over') { game.overReason = 'The cold night took you.'; return; }
  }

  // --- the world keeps turning without the player ---
  updateNodeRegrowth(game.world, dt);
  updateStructures(game, dt);
  updateWolves(game, dt);
  if (game.screen === 'over') {
    if (!game.overReason) game.overReason = 'The wood keeps your story.';
    return;
  }

  // --- birdsong in the morning, for the mood ---
  if (!night && game.birdTimer > 0) {
    game.birdTimer -= dt;
    if (game.birdTimer <= 0) {
      game.birdTimer = 14 + game.rng() * 20;
      game.audio.bird();
    }
  }

  // Fire crackle follows the nearest campfire.
  game.audio.setFireLevel(fireDist < 260 ? 1 - fireDist / 260 : 0);
}

/** Small helpers the HUD and the tests read. */
export function gameStatus(game) {
  return {
    day: game.day,
    clock: clockLabel(game),
    phase: currentPhase(game).name,
    darkness: darknessAt(game),
    raining: isRaining(game),
    rainLevel: rainLevel(game),
    timeOfDay: timeOfDay(game),
    hp: game.player.hp,
    hunger: game.player.hunger,
    warmth: game.player.warmth,
    wolves: game.wolves.length,
    screen: game.screen,
  };
}

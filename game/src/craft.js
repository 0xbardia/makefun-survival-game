// Emberwood — turning gathered things into built things. One job: the
// crafting recipes (campfire, axe, shelter), cooking at the fire, and
// keeping a campfire fed. Crafting is the bridge between gathering and
// surviving the night, so every recipe answers a danger.
import { CAMPFIRE_FUEL_SECONDS, COOK_COST, MEAL_HUNGER, RECIPES, WOOD_FUEL_SECONDS } from './config.js';
import { currentPhase } from './daynight.js';
import { canAfford, missingFor, payCost } from './inventory.js';
import { addMessage } from './player.js';

/** Is there a structure of this kind near (x, y)? */
export function structureNear(game, kind, x, y, radius) {
  return game.structures.find((s) => s.kind === kind && Math.hypot(s.x - x, s.y - y) < radius) || null;
}

export function nearestStructure(game, x, y, radius) {
  let best = null;
  let bestDist = radius;
  for (const s of game.structures) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

/** Try to craft a recipe. Returns a message for the HUD, or null. */
export function tryCraft(game, recipeName) {
  const recipe = RECIPES[recipeName];
  if (!recipe) return null;
  const p = game.player;

  if (recipeName === 'axe') {
    if (game.inv.axe) return 'You already carry a stone axe.';
    if (!canAfford(game.inv, recipe.cost)) return `Need ${missingFor(game.inv, recipe.cost).join(', ')} for a Stone Axe.`;
    payCost(game.inv, recipe.cost);
    game.inv.axe = true;
    game.stats.crafted += 1;
    game.audio.craft();
    return 'Crafted a Stone Axe — chopping is twice as fast, and wolves think twice.';
  }

  if (!canAfford(game.inv, recipe.cost)) {
    return `Need ${missingFor(game.inv, recipe.cost).join(', ')} for a ${recipe.label}.`;
  }
  payCost(game.inv, recipe.cost);
  game.stats.crafted += 1;
  game.audio.craft();
  if (recipeName === 'campfire') {
    game.structures.push({
      kind: 'campfire', x: p.x + Math.cos(p.dir) * 46, y: p.y + Math.sin(p.dir) * 46,
      lit: true, fuel: CAMPFIRE_FUEL_SECONDS,
    });
    return 'Campfire built — its light holds the wolves back. Feed it wood with E.';
  }
  if (recipeName === 'shelter') {
    game.structures.push({
      kind: 'shelter', x: p.x + Math.cos(p.dir) * 56, y: p.y + Math.sin(p.dir) * 56,
      lit: false, fuel: 0,
    });
    return 'Lean-to raised. Press E inside it at night to sleep till dawn.';
  }
  return null;
}

/** Cook raw berries into a hearty meal at a lit campfire. */
export function tryCook(game) {
  const p = game.player;
  const fire = structureNear(game, 'campfire', p.x, p.y, 110);
  if (!fire || !fire.lit || fire.fuel <= 0) return 'No lit campfire nearby to cook at.';
  if (!canAfford(game.inv, COOK_COST)) return 'Need 3 berries to cook a meal.';
  payCost(game.inv, COOK_COST);
  game.inv.meal += 1;
  game.stats.crafted += 1;
  game.audio.craft();
  return `Cooked a meal (+${MEAL_HUNGER} hunger). Eat it with 4 — or F for berries.`;
}

/** What E does near a structure: feed a fire, or sleep in a shelter. */
export function interactWithStructure(game) {
  const p = game.player;
  const near = nearestStructure(game, p.x, p.y, 110);
  if (!near) return null;
  if (near.kind === 'campfire') {
    if (game.inv.wood <= 0) return 'The fire is hungry — you have no wood to feed it.';
    game.inv.wood -= 1;
    near.fuel += WOOD_FUEL_SECONDS;
    near.lit = true; // feeding a dead fire kindles it again
    game.audio.craft();
    return `Fed the fire (+${WOOD_FUEL_SECONDS}s of light).`;
  }
  if (near.kind === 'shelter') {
    const phaseName = currentPhase(game).name;
    if (phaseName !== 'Night' && phaseName !== 'Dusk') return 'It is still light — no need to sleep yet.';
    // Sleep: skip to dawn, heal a little, pay in hunger.
    game.time += (240 - (game.time % 240)) + 2;
    p.hp = Math.min(100, p.hp + 25);
    p.hunger = Math.max(0, p.hunger - 20);
    p.warmth = 100;
    game.audio.dawn();
    return 'You slept in the lean-to and woke at dawn, stiff but alive.';
  }
  return null;
}

/** Burn campfire fuel; a fire that runs dry goes dark until fed. */
export function updateStructures(game, dt) {
  for (const s of game.structures) {
    if (s.kind !== 'campfire') continue;
    if (s.fuel > 0) {
      s.fuel -= dt;
      if (s.fuel <= 0) {
        s.fuel = 0;
        s.lit = false;
        addMessage(game, 'Your campfire has gone out!');
      }
    }
  }
}

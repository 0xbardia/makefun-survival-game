// Emberwood — the pack on Wren's back. One job: hold what has been
// gathered, and answer whether a recipe can be paid for.
import { ITEM_LABELS } from './config.js';

export function createInventory() {
  return {
    wood: 0,
    stone: 0,
    berry: 0,
    fiber: 0,
    meat: 0,
    meal: 0,
    axe: false, // the one tool: false until a stone axe is crafted
  };
}

/** Can the player pay this cost from the pack right now? */
export function canAfford(inv, cost) {
  for (const [kind, amount] of Object.entries(cost)) {
    if ((inv[kind] || 0) < amount) return false;
  }
  return true;
}

/** Pay a cost, assuming canAfford was checked. */
export function payCost(inv, cost) {
  for (const [kind, amount] of Object.entries(cost)) {
    inv[kind] -= amount;
  }
}

/** What is missing for a cost, for the HUD's "need 2 more wood" hint. */
export function missingFor(inv, cost) {
  const missing = [];
  for (const [kind, amount] of Object.entries(cost)) {
    const have = inv[kind] || 0;
    if (have < amount) missing.push(`${amount - have} ${ITEM_LABELS[kind]}`);
  }
  return missing;
}

/** The pack's contents as a list, for the HUD's inventory bar. */
export function inventoryList(inv) {
  return ['wood', 'stone', 'berry', 'fiber', 'meat', 'meal']
    .map((kind) => ({ kind, label: ITEM_LABELS[kind], count: inv[kind] || 0 }));
}
